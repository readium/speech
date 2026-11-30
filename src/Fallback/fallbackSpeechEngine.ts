import { ReadiumSpeechPlaybackEngine } from "../engine.js";
import { ReadiumSpeechEngineProvider } from "../provider.js";
import { ReadiumSpeechPlaybackEvent, ReadiumSpeechPlaybackState } from "../navigator.js";
import { ReadiumSpeechUtterance } from "../utterance.js";
import { ReadiumSpeechVoice } from "../voices/types.js";
import { EventEmitter } from "../utils/eventEmitter.js";
import { isIndexInRange } from "../utils/array.js";
import { isRecoverableFailure } from "./recoverableFailure.js";
import { isVoiceReachable } from "../voices/reachability.js";
import { getVoiceId } from "../voices/voiceId.js";
import { findVoice, uniqueVoices } from "../voices/voiceLookup.js";
import { hasBoundaryEvents } from "../voices/voiceMatching.js";
import { voiceBaseLanguage } from "../voices/languageCode.js";
import { pickFallbackVoice } from "./fallbackVoice.js";
import { playbackEventTypes } from "../playbackEvents.js";

export interface FallbackSpeechEngineOptions {
  primaryEngine: ReadiumSpeechPlaybackEngine;
  primaryProvider: ReadiumSpeechEngineProvider;
  fallbackProvider: ReadiumSpeechEngineProvider;
  // Mirrors SpeechServerEngineOptions.overLengthText's "split" | "error" shape: using this
  // wrapper at all means you want the permissive behavior by default. Default "fallback".
  // "fallbackAndRecover" additionally polls the primary while on the fallback and swaps back
  // once it's reachable again, see healthCheckIntervalMs.
  onFailure?: "fallback" | "error" | "fallbackAndRecover";
  // Only used when onFailure is "fallbackAndRecover". Default 30000.
  healthCheckIntervalMs?: number;
}

const DEFAULT_HEALTH_CHECK_INTERVAL_MS = 30000;

interface ReplacedVoice {
  voice: string;
  replacement: string | undefined;
}

// Every event a wrapped engine can emit, except:
// - "error", intercepted (see handleError) to decide whether to swap engines before forwarding it;
// - "enginefallback" and "enginerecovered": this wrapper sends its own;
// - "languagefallback", which only the navigator sends.
const FORWARDED_EVENTS = playbackEventTypes("error", "languagefallback", "enginefallback", "enginerecovered");

// Wraps a primary engine and swaps to a fallback provider's engine the first time the primary
// reports a recoverable failure, resuming at the same utterance with the best matching voice.
export class FallbackSpeechEngine implements ReadiumSpeechPlaybackEngine {
  private activeEngine: ReadiumSpeechPlaybackEngine;
  private readonly primaryProvider: ReadiumSpeechEngineProvider;
  private readonly fallbackProvider: ReadiumSpeechEngineProvider;
  private readonly onFailure: "fallback" | "error" | "fallbackAndRecover";
  private readonly healthCheckIntervalMs: number;

  // Once true, "error" events are always forwarded as-is — either because we already swapped
  // (nothing left to fall back to), or because falling back itself failed once already.
  // Reset to false after recovering to the primary, so a later failure can fall back again.
  private hasFallenBack = false;

  private healthCheckTimer: ReturnType<typeof setTimeout> | null = null;
  // Set once a health-check probe confirms the primary is reachable again; the actual swap still
  // waits for the active engine to stop playing, see maybeRecoverNow().
  private primaryReachable = false;

  // State the ReadiumSpeechPlaybackEngine interface doesn't expose getters for, kept here so it
  // can be replayed into a freshly created fallback (or recovered primary) engine.
  private currentUtterances: ReadiumSpeechUtterance[] = [];
  private currentIsContextual: ((index: number) => boolean) | undefined;
  private lastVoiceRequest: ReadiumSpeechVoice | string | undefined;
  // While on the fallback: each voice id it met and doesn't have, and the id of the fallback voice speaking it, if any.
  private replacedVoices: ReplacedVoice[] = [];
  // While on the fallback: the primary engine it replaces.
  private replacedEngine: ReadiumSpeechPlaybackEngine | null = null;

  // Live, not a snapshot — a swap in progress reads these at "ready" time, not when it started.
  private desiredIndex = 0;
  private desiredPlaying = false;
  // False the instant a new engine becomes active, true once it's actually been told to speak().
  // While false, playback state/index live here instead of on the (unspoken) active engine.
  private engineStarted = true;

  // True while activeEngine is untrustworthy, so control methods must only update desired state: during
  // swapToFallback()/recoverToPrimary() until the arriving engine is loaded, and while the fallback picks voices for a queue.
  private swapInFlight = false;
  // Bumped only by destroy(), to abort an in-flight swap and destroy the arriving engine instead
  // of adopting it. stop()/loadUtterances()/speak() let an in-flight swap land instead.
  private teardownEpoch = 0;
  // Bumped by every loadUtterances() call, so startEngineWhenReady() can tell its queue is stale.
  private loadToken = 0;

  // Every voice each engine has listed, by id, kept across listings as each lists only what it was asked for.
  private readonly listedVoices = new WeakMap<ReadiumSpeechPlaybackEngine, Map<string, ReadiumSpeechVoice>>();

  private readonly events = new EventEmitter<ReadiumSpeechPlaybackEvent["type"], ReadiumSpeechPlaybackEvent>();
  private unbindActiveEngine: (() => void) | null = null;

  constructor(options: FallbackSpeechEngineOptions) {
    this.activeEngine = options.primaryEngine;
    this.primaryProvider = options.primaryProvider;
    this.fallbackProvider = options.fallbackProvider;
    this.onFailure = options.onFailure ?? "fallback";
    this.healthCheckIntervalMs = options.healthCheckIntervalMs ?? DEFAULT_HEALTH_CHECK_INTERVAL_MS;
    // createEngine(voice) never goes through setVoice(), so pick it up here instead.
    this.lastVoiceRequest = options.primaryEngine.getCurrentVoice() ?? undefined;
    this.bindActiveEngine();
  }

  async initialize(): Promise<unknown> {
    return this.activeEngine.initialize?.();
  }

  // Mid-swap, only records the new queue live — activeEngine is dying/about to be replaced.
  loadUtterances(contents: ReadiumSpeechUtterance[], startIndex?: number, isContextual?: (index: number) => boolean): void {
    this.loadToken++;
    this.currentUtterances = contents;
    this.currentIsContextual = isContextual;
    this.desiredIndex = startIndex ?? 0;
    this.desiredPlaying = false;
    if (this.swapInFlight) return;
    if (this.unmetVoices(this.activeEngine, contents, isContextual).length > 0) {
      void this.loadReplacingVoices(this.activeEngine);
      return;
    }
    this.engineStarted = true;
    this.activeEngine.loadUtterances(this.withEngineVoices(contents, this.activeEngine), startIndex, isContextual);
  }

  setVoice(voice: ReadiumSpeechVoice | string): void {
    this.lastVoiceRequest = voice;
    if (this.replacedEngine) {
      void this.setFallbackVoice(voice);
      return;
    }
    this.activeEngine.setVoice(voice);
  }

  getCurrentVoice(): ReadiumSpeechVoice | null {
    return this.activeEngine.getCurrentVoice();
  }

  // Reachable voices only, on either engine, so content isn't given a voice that fails for lack of network.
  // On the fallback, also the primary voices it picked a voice for, and those of voiceIds.
  async getAvailableVoices(languages?: string[], voiceIds?: string[]): Promise<ReadiumSpeechVoice[]> {
    const engine = this.activeEngine;
    const primaryEngine = this.replacedEngine;
    const replacedIds = [...this.replacedVoices.filter(entry => entry.replacement).map(entry => entry.voice), ...(voiceIds ?? [])];
    const replaced = primaryEngine ? replacedIds.flatMap(id => this.listedVoice(primaryEngine, id) ?? []) : [];
    const voices = await engine.getAvailableVoices(languages, voiceIds);
    this.recordListedVoices(engine, voices);
    return uniqueVoices([this.reachableVoices(voices), replaced]);
  }

  // The navigator advances to the next utterance via speak(nextIndex) — the one gap where we can
  // recover without an audible glitch, so intercept it if the primary is already reachable.
  speak(utteranceIndex?: number): void {
    if (utteranceIndex !== undefined && !isIndexInRange(utteranceIndex, this.currentUtterances.length)) {
      throw new Error("Invalid utterance index");
    }
    this.desiredIndex = utteranceIndex ?? this.desiredIndex;
    this.desiredPlaying = true;
    if (this.swapInFlight) return; // read live once the arriving engine's "ready" fires
    if (this.hasFallenBack && this.primaryReachable && this.activeEngine.getState() !== "playing") {
      void this.recoverToPrimary();
      return;
    }
    this.engineStarted = true;
    this.activeEngine.speak(this.desiredIndex);
  }

  pause(): void {
    this.desiredPlaying = false;
    if (!this.isEngineTrusted()) return;
    this.activeEngine.pause();
  }

  resume(): void {
    this.desiredPlaying = true;
    if (this.swapInFlight) return; // read live once the arriving engine's "ready" fires
    if (!this.engineStarted) {
      this.engineStarted = true;
      this.activeEngine.speak(this.desiredIndex);
      return;
    }
    this.activeEngine.resume();
  }

  // Lets an in-flight swap land rather than aborting it — aborting would strand the wrapper on
  // the already-failed primary in the swapToFallback direction.
  stop(): void {
    this.desiredPlaying = false;
    this.desiredIndex = 0;
    if (this.swapInFlight) return;
    this.engineStarted = true;
    this.activeEngine.stop();
  }

  setRate(rate: number): void {
    this.activeEngine.setRate(rate);
  }

  getRate(): number {
    return this.activeEngine.getRate();
  }

  setPitch(pitch: number): void {
    this.activeEngine.setPitch(pitch);
  }

  getPitch(): number {
    return this.activeEngine.getPitch();
  }

  setVolume(volume: number): void {
    this.activeEngine.setVolume(volume);
  }

  getVolume(): number {
    return this.activeEngine.getVolume();
  }

  // True only when this.activeEngine is safe to read from directly: no swap in flight, and it's
  // actually been told to speak() (otherwise its own state/index don't reflect desired* yet).
  private isEngineTrusted(): boolean {
    return !this.swapInFlight && this.engineStarted;
  }

  getState(): ReadiumSpeechPlaybackState {
    if (!this.isEngineTrusted()) return this.desiredPlaying ? "loading" : "paused";
    return this.activeEngine.getState();
  }

  getCurrentUtteranceIndex(): number {
    if (!this.isEngineTrusted()) return this.desiredIndex;
    return this.activeEngine.getCurrentUtteranceIndex();
  }

  // Keeps desiredIndex authoritative even while trusted, like speak() does — otherwise a seek
  // followed by a failure with no intervening speak() would resume at the stale pre-seek index.
  setCurrentUtteranceIndex(index: number, onComplete?: (success: boolean) => void): void {
    if (!isIndexInRange(index, this.currentUtterances.length)) {
      onComplete?.(false);
      return;
    }
    this.desiredIndex = index;
    if (!this.isEngineTrusted()) {
      onComplete?.(true);
      return;
    }
    this.activeEngine.setCurrentUtteranceIndex(index, onComplete);
  }

  getUtteranceCount(): number {
    if (!this.isEngineTrusted()) return this.currentUtterances.length;
    return this.activeEngine.getUtteranceCount();
  }

  on<T extends ReadiumSpeechPlaybackEvent["type"]>(event: T, callback: (event: ReadiumSpeechPlaybackEvent<T>) => void): () => void {
    return this.events.on(event, callback as (event: ReadiumSpeechPlaybackEvent) => void);
  }

  private emitEvent(event: ReadiumSpeechPlaybackEvent): void {
    this.events.emit(event.type, event);
  }

  private bindActiveEngine(): void {
    const engine = this.activeEngine;
    const unsubscribers = FORWARDED_EVENTS.map(type => engine.on(type, (event) => {
      this.emitEvent(event);
      this.maybeRecoverNow();
    }));
    unsubscribers.push(engine.on("error", (event) => this.handleError(event)));
    this.unbindActiveEngine = () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }

  private handleError(event: ReadiumSpeechPlaybackEvent<"error">): void {
    if (this.hasFallenBack || this.swapInFlight || this.onFailure === "error" || !isRecoverableFailure(event)) {
      this.emitEvent(event);
      return;
    }
    void this.swapToFallback(event);
  }

  // Copies playback parameters onto a freshly created engine — shared by both swap directions so
  // this can't drift between them the way two separately maintained copies did.
  private copyPlaybackParameters(from: ReadiumSpeechPlaybackEngine, to: ReadiumSpeechPlaybackEngine): void {
    to.setRate(from.getRate());
    to.setPitch(from.getPitch());
    to.setVolume(from.getVolume());
  }

  // Starts or defers a freshly loaded engine based on live intent, not a snapshot from before the
  // swap — shared by both swap directions so a racing pause()/speak() is respected either way.
  private startEngineWhenReady(engine: ReadiumSpeechPlaybackEngine): void {
    const loadToken = this.loadToken;
    const unsubscribeReady = engine.on("ready", () => {
      unsubscribeReady();
      if (loadToken !== this.loadToken) return; // a newer loadUtterances() superseded this queue
      if (this.engineStarted) return; // already told to speak, e.g. by another "ready" listener
      if (this.desiredPlaying) {
        this.engineStarted = true;
        engine.speak(this.desiredIndex);
      } else {
        this.engineStarted = false; // stays paused at desiredIndex until resume()
      }
    });
  }

  // Polls the primary provider until it's available again, then hands off to maybeRecoverNow()
  // to swap back at the next safe moment. Chained setTimeout rather than setInterval so a slow
  // probe can't overlap with the next one. A provider without isAvailable() is never recovered.
  private startHealthCheck(): void {
    const isAvailable = this.primaryProvider.isAvailable?.bind(this.primaryProvider);
    if (this.healthCheckTimer !== null || !isAvailable) return;

    this.healthCheckTimer = setTimeout(async () => {
      this.healthCheckTimer = null;
      if (await isAvailable().catch(() => false)) {
        this.primaryReachable = true;
        this.maybeRecoverNow();
      } else {
        this.startHealthCheck();
      }
    }, this.healthCheckIntervalMs);
  }

  // Swaps back to the primary the moment nothing is audibly playing, so a caller never hears a
  // voice change mid-utterance.
  private maybeRecoverNow(): void {
    if (!this.hasFallenBack || !this.primaryReachable || this.swapInFlight) return;
    if (this.activeEngine.getState() === "playing") return;
    void this.recoverToPrimary();
  }

  private async swapToFallback(originalEvent: ReadiumSpeechPlaybackEvent<"error">): Promise<void> {
    let bestVoice: ReadiumSpeechVoice | null = null;
    let replacements: ReplacedVoice[] = [];
    const primaryEngine = this.activeEngine;

    await this.performSwap(
      async () => {
        await this.listUtteranceVoices(primaryEngine, this.currentUtterances);
        const failedId = this.currentUtterances[this.desiredIndex]?.voice;
        const failedVoice = (failedId ? this.listedVoice(primaryEngine, failedId) : undefined)
          ?? primaryEngine.getCurrentVoice()
          ?? (typeof this.lastVoiceRequest === "object" ? this.lastVoiceRequest : null);
        const language = this.currentUtterances[this.desiredIndex]?.language || failedVoice?.language;
        bestVoice = await pickFallbackVoice(this.fallbackProvider, language, failedVoice?.gender, failedVoice ? hasBoundaryEvents(failedVoice) : true);
        if (!bestVoice) throw new Error("no offline-available fallback voice found");
        if (failedId && !this.currentIsContextual?.(this.desiredIndex)) replacements = [{ voice: failedId, replacement: getVoiceId(bestVoice) }];
        return this.fallbackProvider.createEngine(bestVoice);
      },
      () => {
        this.hasFallenBack = true;
        this.replacedVoices = replacements;
        this.replacedEngine = primaryEngine;
        if (this.onFailure === "fallbackAndRecover") {
          this.startHealthCheck();
        }
        return { type: "enginefallback", detail: { reason: originalEvent.detail, voice: bestVoice } };
      },
      () => {
        // Falling back itself failed (e.g. Web Speech API unavailable too) — nothing more we can
        // do, surface the original failure and stop attempting to fall back on future errors.
        this.hasFallenBack = true;
        this.emitEvent(originalEvent);
      }
    );
  }

  // Picks a fallback voice for each voice of the utterances that the fallback neither has nor has met yet.
  // A voice the primary listed gets the fallback's closest voice to it. Another gets the fallback's closest voice
  // in the utterance's language. Without a language or a fallback voice in it, the engine speaks it with its current voice.
  private async fallbackVoicesFor(engine: ReadiumSpeechPlaybackEngine, utterances: ReadiumSpeechUtterance[]): Promise<void> {
    const primaryEngine = this.replacedEngine;
    if (!primaryEngine) return;
    await this.listUtteranceVoices(engine, utterances);
    const languages = new Map<string, string | undefined>();
    this.unmetVoices(engine, utterances).forEach(({ voice, language }) => {
      if (!languages.get(voice!)) languages.set(voice!, language);
    });
    const replaced = await Promise.all([...languages].map(async ([id, language]): Promise<ReplacedVoice> => {
      const voice = this.listedVoice(primaryEngine, id);
      if (voice) {
        const replacement = await pickFallbackVoice(this.fallbackProvider, voice.language, voice.gender, hasBoundaryEvents(voice)).catch(() => null);
        return { voice: id, replacement: replacement ? getVoiceId(replacement) : undefined };
      }
      const replacement = language ? await pickFallbackVoice(this.fallbackProvider, language, undefined, true).catch(() => null) : null;
      const inLanguage = replacement && voiceBaseLanguage(replacement.language) === voiceBaseLanguage(language!);
      return { voice: id, replacement: inLanguage ? getVoiceId(replacement) : undefined };
    }));
    if (engine !== this.activeEngine) return;
    this.replacedVoices.push(...replaced.filter(entry => !this.replacementFor(entry.voice)));
  }

  // The utterances whose voice the fallback neither has nor has met yet, leaving out those another engine speaks.
  private unmetVoices(engine: ReadiumSpeechPlaybackEngine, utterances: ReadiumSpeechUtterance[], isContextual?: (index: number) => boolean): ReadiumSpeechUtterance[] {
    if (!this.replacedEngine) return [];
    return utterances.filter((utterance, index) => utterance.voice && !isContextual?.(index)
      && !this.replacementFor(utterance.voice) && !this.listedVoice(engine, utterance.voice));
  }

  private replacementFor(id: string): ReplacedVoice | undefined {
    return this.replacedVoices.find(entry => entry.voice === id);
  }

  // Loads the live queue into the engine. On the fallback, first picks how to speak the voices it meets for the first time.
  private async loadReplacingVoices(engine: ReadiumSpeechPlaybackEngine): Promise<void> {
    const teardownEpoch = this.teardownEpoch;
    let unmet = this.unmetVoices(engine, this.currentUtterances, this.currentIsContextual);
    const replacing = unmet.length > 0;
    if (replacing) {
      this.swapInFlight = true;
      // The previous queue is silenced without telling listeners, as a load replaces it.
      this.unbindActiveEngine?.();
      if (["playing", "paused", "loading"].includes(engine.getState())) engine.stop();
    }
    while (unmet.length > 0) {
      await this.fallbackVoicesFor(engine, unmet);
      if (teardownEpoch !== this.teardownEpoch) return;
      unmet = this.unmetVoices(engine, this.currentUtterances, this.currentIsContextual); // a load meanwhile can bring others
    }
    if (replacing) this.bindActiveEngine();
    this.swapInFlight = false;
    this.engineStarted = false;
    this.startEngineWhenReady(engine);
    engine.loadUtterances(this.withEngineVoices(this.currentUtterances, engine), this.desiredIndex, this.currentIsContextual);
  }

  // Sets the voice on the fallback by the same rule as an utterance's voice.
  private async setFallbackVoice(voice: ReadiumSpeechVoice | string): Promise<void> {
    const engine = this.activeEngine;
    const utterance = typeof voice === "string" ? { voice } : { voice: getVoiceId(voice), language: voice.language };
    if (this.unmetVoices(engine, [utterance]).length > 0) await this.fallbackVoicesFor(engine, [utterance]);
    if (voice !== this.lastVoiceRequest || engine !== this.activeEngine) return;
    const [spoken] = this.withEngineVoices([utterance], engine);
    if (spoken.voice) engine.setVoice(spoken.voice === utterance.voice ? voice : spoken.voice);
  }

  private async recoverToPrimary(): Promise<void> {
    await this.performSwap(
      () => this.primaryProvider.createEngine(this.lastVoiceRequest),
      (primaryEngine) => {
        this.hasFallenBack = false;
        this.primaryReachable = false;
        this.replacedVoices = [];
        this.replacedEngine = null;
        return { type: "enginerecovered", detail: { voice: primaryEngine.getCurrentVoice() } };
      },
      () => {
        // Still down despite the probe succeeding (e.g. it dropped again in between) — stay on
        // the fallback and keep polling.
        this.primaryReachable = false;
        this.startHealthCheck();
      }
    );
  }

  // Shared by both swap directions so the epoch/teardown races and event-forwarding rebind
  // can't drift between them. createEngine builds the replacement (and may fail, invoking
  // onCreateFailed instead of swapping); onSwapped runs once the new engine is live and
  // returns the event to emit for that direction.
  private async performSwap(
    createEngine: () => Promise<ReadiumSpeechPlaybackEngine>,
    onSwapped: (newEngine: ReadiumSpeechPlaybackEngine) => ReadiumSpeechPlaybackEvent,
    onCreateFailed: () => void
  ): Promise<void> {
    this.swapInFlight = true;
    const teardownEpoch = this.teardownEpoch;
    const oldEngine = this.activeEngine;
    const voiceRequest = this.lastVoiceRequest;

    let newEngine: ReadiumSpeechPlaybackEngine;
    try {
      newEngine = await createEngine();
    } catch {
      this.swapInFlight = false;
      onCreateFailed();
      return;
    }
    await this.listUtteranceVoices(newEngine, this.currentUtterances);

    if (teardownEpoch !== this.teardownEpoch) {
      this.swapInFlight = false;
      await newEngine.destroy();
      return;
    }
    this.copyPlaybackParameters(oldEngine, newEngine);

    this.unbindActiveEngine?.();
    this.activeEngine = newEngine;
    this.engineStarted = false;
    this.bindActiveEngine();

    // Emitted before the calls below, which can synchronously cascade into "ready"/"start".
    this.emitEvent(onSwapped(newEngine));
    // A setVoice() during the swap went to the old engine.
    if (this.lastVoiceRequest !== undefined && this.lastVoiceRequest !== voiceRequest) this.setVoice(this.lastVoiceRequest);

    await this.loadReplacingVoices(newEngine); // live read — picks up any reload that raced the swap

    // Outside the try: a teardown failure here must not be mistaken for the swap itself failing.
    await oldEngine.destroy();
  }

  private reachableVoices(voices: ReadiumSpeechVoice[]): ReadiumSpeechVoice[] {
    return voices.filter(isVoiceReachable);
  }

  private recordListedVoices(engine: ReadiumSpeechPlaybackEngine, voices: ReadiumSpeechVoice[]): void {
    const listed = this.listedVoices.get(engine) ?? new Map<string, ReadiumSpeechVoice>();
    voices.forEach(voice => listed.set(getVoiceId(voice), voice));
    this.listedVoices.set(engine, listed);
  }

  private listedVoice(engine: ReadiumSpeechPlaybackEngine, id: string): ReadiumSpeechVoice | undefined {
    return findVoice(this.listedVoices.get(engine)?.values() ?? [], id);
  }

  // Lists the utterances' own voices on the engine, so withEngineVoices() can tell which it can't reach.
  private async listUtteranceVoices(engine: ReadiumSpeechPlaybackEngine, utterances: ReadiumSpeechUtterance[]): Promise<void> {
    const ids = [...new Set(utterances.flatMap(utterance => utterance.voice ?? []))];
    if (ids.length === 0) return;
    this.recordListedVoices(engine, await engine.getAvailableVoices(undefined, ids).catch(() => []));
  }

  // An utterance's own voice as the engine speaks it: the fallback voice replacing it.
  // It is dropped, so the engine speaks it with its own voice, when the fallback has none for it or the engine lists it as unreachable.
  private withEngineVoices(utterances: ReadiumSpeechUtterance[], engine: ReadiumSpeechPlaybackEngine): ReadiumSpeechUtterance[] {
    return utterances.map(utterance => {
      if (!utterance.voice) return utterance;
      const replacement = this.replacementFor(utterance.voice);
      if (replacement?.replacement) return { ...utterance, voice: replacement.replacement };
      const voice = this.listedVoice(engine, utterance.voice);
      if (!replacement && (!voice || isVoiceReachable(voice))) return utterance;
      const { voice: _unreachable, ...rest } = utterance;
      return rest;
    });
  }

  async destroy(): Promise<void> {
    this.teardownEpoch++;
    if (this.healthCheckTimer !== null) {
      clearTimeout(this.healthCheckTimer);
      this.healthCheckTimer = null;
    }
    this.unbindActiveEngine?.();
    this.events.clear();
    await this.activeEngine.destroy();
  }
}
