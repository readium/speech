import test from "ava";
import { FallbackSpeechEngine } from "../../build/index.js";
import { FakeEngine, FakeFallbackProvider, FakePrimaryProvider, makeReadiumVoice, tick, wait, deferred, stubOnLine } from "./testUtils.js";

// =============================================
// Basic delegation
// =============================================

test.serial("loadUtterances(contents, startIndex) forwards startIndex to the active engine and updates desiredIndex", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });

  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }, { plain: "three" }], 2);

  t.is(primary.loadUtterancesStartIndexCalls[0], 2, "forwarded to the active engine — e.g. a navigator reextract() resuming mid-chapter");
  t.is(wrapper.getCurrentUtteranceIndex(), 2);
});

test.serial("delegates playback methods to the active engine", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });

  wrapper.setRate(1.5);
  wrapper.setPitch(0.8);
  wrapper.setVolume(0.5);
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }]);
  wrapper.speak(1);

  t.is(primary.getRate(), 1.5);
  t.is(primary.getPitch(), 0.8);
  t.is(primary.getVolume(), 0.5);
  t.deepEqual(primary.speakCalls, [1]);
});

// =============================================
// Swapping to the fallback
// =============================================

test.serial("swaps to the fallback engine on a recoverable error, matching language and gender, and resumes at the same utterance", async (t) => {
  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female" });

  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });

  const utterances = [{ plain: "one" }, { plain: "two" }, { plain: "three", language: "fr-FR" }];
  wrapper.loadUtterances(utterances);
  wrapper.speak(2); // playing utterance 2 when the primary fails

  const fallbackEvents: any[] = [];
  wrapper.on("enginefallback", (e: any) => fallbackEvents.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice?.name, "French Female", "picked the matching-language, matching-gender voice");
  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls[0], utterances, "utterances replayed into the fallback engine");
  t.is(fallbackProvider.engine!.loadUtterancesStartIndexCalls[0], 2, "desiredIndex passed as a start-index hint, so the fallback engine warms the right utterance");
  t.is(fallbackEvents.length, 1);
  t.is(fallbackEvents[0].detail.voice?.name, "French Female");
  t.is(primary.destroyCalls, 1, "old primary engine torn down after swapping away");

  // Playback only resumes once the fallback engine reports "ready".
  t.deepEqual(fallbackProvider.engine!.speakCalls, []);
  fallbackProvider.engine!.emit("ready");
  t.deepEqual(fallbackProvider.engine!.speakCalls, [2], "resumed at the utterance that was active when the primary failed");
});

test.serial("falls back to a language-only match when no voice satisfies both language and gender", async (t) => {
  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "neutral" }); // no neutral fr voice seeded

  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.truthy(fallbackProvider.receivedVoice, "a voice was still picked");
  t.is(fallbackProvider.receivedVoice.language, "fr-FR", "language-only match, gender requirement dropped");
});

test.serial("prefers a fallback voice matching the failed voice's boundary-event support", async (t) => {
  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female", controls: { boundary: false } });

  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = [
    makeReadiumVoice({ name: "French Female, boundary", language: "fr-FR", gender: "female", offlineAvailability: true }),
    makeReadiumVoice({ name: "French Female, no boundary", language: "fr-FR", gender: "female", offlineAvailability: true, controls: { boundary: false } })
  ];
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice?.name, "French Female, no boundary", "matched language, gender and boundary-event support");
});

test.serial("falls back to a language-and-gender-only match when no voice satisfies boundary-event support", async (t) => {
  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female", controls: { boundary: false } }); // no non-boundary fr female voice seeded

  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice?.name, "French Female", "boundary requirement dropped, language and gender still matched");
});

test.serial("while offline, only considers offline-available voices, since an online one would risk the same network failure", async (t) => {
  const restoreOnLine = stubOnLine(false);
  t.teardown(restoreOnLine);

  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female" });

  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = fallbackProvider.voices.map(voice =>
    voice.name === "French Female" ? { ...voice, offlineAvailability: false } : voice
  );
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice?.name, "French Male", "skipped the best language+gender match because it needs network, picked the offline-available one instead");
});

test.serial("while offline, getAvailableVoices() lists only offline-available voices, before and after falling back", async (t) => {
  const restoreOnLine = stubOnLine(false);
  t.teardown(restoreOnLine);

  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female" });
  primary.availableVoices = [
    makeReadiumVoice({ name: "Online", language: "fr-FR" }),
    makeReadiumVoice({ name: "Offline", language: "fr-FR", offlineAvailability: true })
  ];

  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);
  t.deepEqual((await wrapper.getAvailableVoices()).map(voice => voice.name), ["Offline"], "on the primary");

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.availableVoices = [
    makeReadiumVoice({ name: "French Online", language: "fr-FR", offlineAvailability: false }),
    makeReadiumVoice({ name: "French Offline", language: "fr-FR", offlineAvailability: true })
  ];

  t.deepEqual((await wrapper.getAvailableVoices()).map(voice => voice.name), ["French Offline"]);
});

test.serial("when navigator.onLine is unimplemented, defaults to restricting to offline-available voices", async (t) => {
  const restoreOnLine = stubOnLine(undefined as unknown as boolean);
  t.teardown(restoreOnLine);

  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female" });

  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = fallbackProvider.voices.map(voice =>
    voice.name === "French Female" ? { ...voice, offlineAvailability: false } : voice
  );
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice?.name, "French Male", "unknown connectivity is not treated as confirmed online");
});

test.serial("while offline, forwards the original error instead of swapping when nothing offline-available is left", async (t) => {
  const restoreOnLine = stubOnLine(false);
  t.teardown(restoreOnLine);

  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female" });

  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = fallbackProvider.voices.map(voice => ({ ...voice, offlineAvailability: false }));
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const errors: any[] = [];
  wrapper.on("error", (e: any) => errors.push(e));
  const fallbackEvents: any[] = [];
  wrapper.on("enginefallback", (e: any) => fallbackEvents.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice, undefined, "no engine created, since it would only fail again the same way");
  t.is(fallbackEvents.length, 0);
  t.is(errors.length, 1);
  t.is(errors[0].detail.message, "network failure", "the original failure, not a generic wrapper error");
});

test.serial("while offline, forwards the original error when the fallback provider never reports offline availability at all (e.g. an always-online provider)", async (t) => {
  const restoreOnLine = stubOnLine(false);
  t.teardown(restoreOnLine);

  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female" });

  const fallbackProvider = new FakeFallbackProvider();
  // Simulates a provider like SpeechServerEngineProvider, which never sets offlineAvailability
  // on any voice (always undefined), rather than WebSpeech's true/false.
  fallbackProvider.voices = fallbackProvider.voices.map(({ offlineAvailability, ...voice }) => voice);
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const errors: any[] = [];
  wrapper.on("error", (e: any) => errors.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice, undefined, "no engine created for an always-online-style provider");
  t.is(errors.length, 1);
  t.is(errors[0].detail.message, "network failure");
});

test.serial("while online, does not restrict to offline-available voices", async (t) => {
  const restoreOnLine = stubOnLine(true);
  t.teardown(restoreOnLine);

  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "fr-FR", gender: "female" });

  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = fallbackProvider.voices.map(voice =>
    voice.name === "French Female" ? { ...voice, offlineAvailability: false } : voice
  );
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice?.name, "French Female", "picked the best language+gender match even though it needs network, since the device is online");
});

test.serial("does not swap on a non-recoverable error, forwards it as-is", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const errors: any[] = [];
  wrapper.on("error", (e: any) => errors.push(e));

  primary.emit("error", { message: "bad request", status: 400, recoverable: false });
  await tick();

  t.is(errors.length, 1);
  t.is(errors[0].detail.status, 400);
  t.is(fallbackProvider.receivedVoice, undefined, "no swap attempted");
});

test.serial("onFailure: \"error\" disables swapping entirely", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any, onFailure: "error" });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const errors: any[] = [];
  wrapper.on("error", (e: any) => errors.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(errors.length, 1, "forwarded as a normal error despite being recoverable");
  t.is(fallbackProvider.receivedVoice, undefined);
});

test.serial("a further error from the fallback engine after swapping is forwarded normally, no second swap", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  const errors: any[] = [];
  wrapper.on("error", (e: any) => errors.push(e));

  fallbackProvider.engine!.emit("error", { message: "fallback also failed", recoverable: true });
  await tick();

  t.is(errors.length, 1, "forwarded, not treated as another swap trigger");
});

test.serial("if creating the fallback engine itself fails, the original error is forwarded instead", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.shouldFail = true;
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const errors: any[] = [];
  wrapper.on("error", (e: any) => errors.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(errors.length, 1);
  t.is(errors[0].detail.message, "network failure", "the original failure, not a generic wrapper error");
});

test.serial("a second error while swapToFallback() is already in flight does not start a second, concurrent swap", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;
  let createEngineCalls = 0;
  const originalCreateEngine = fallbackProvider.createEngine.bind(fallbackProvider);
  fallbackProvider.createEngine = async (voice?: any) => {
    createEngineCalls++;
    return originalCreateEngine(voice);
  };

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick(); // swapToFallback is now blocked inside createEngine()

  primary.emit("error", { message: "network failure again", recoverable: true }); // races the in-flight swap
  await tick();

  gate.resolve();
  await tick();

  t.is(createEngineCalls, 1, "only one swap attempt — the second error was ignored while a swap was already in flight");
});

// =============================================
// Races during swapToFallback()'s async gap
// =============================================

test.serial("swapToFallback respects a pause() that races the original failure", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }]);
  wrapper.speak(1); // playing utterance 1 when the primary fails

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick(); // swapToFallback is now blocked inside fallbackProvider.createEngine()

  wrapper.pause(); // races the swap, before the fallback engine even exists yet
  gate.resolve();
  await tick();

  t.truthy(fallbackProvider.engine, "swap still creates the fallback engine");
  fallbackProvider.engine!.emit("ready");

  t.deepEqual(fallbackProvider.engine!.speakCalls, [], "pause() during the swap must not be overridden by a delayed speak()");
  t.is(wrapper.getState(), "paused");
});

// The primary fails while it plays "two": the wrapper swaps to the fallback engine, held mid-creation until `releaseSwap()`.
async function swappingWhilePlayingTwo() {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }]);
  wrapper.speak(1);
  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  const releaseSwap = async () => {
    gate.resolve();
    await tick();
    fallbackProvider.engine!.emit("ready");
    return fallbackProvider.engine!;
  };
  return { wrapper, releaseSwap };
}

test.serial("during a swap, speak() with an index outside the queue throws at once, and the fallback engine then speaks \"two\"", async (t) => {
  const { wrapper, releaseSwap } = await swappingWhilePlayingTwo();

  t.throws(() => wrapper.speak(2), { message: "Invalid utterance index" }, "there are 2 utterances");
  const fallbackEngine = await releaseSwap();

  t.deepEqual(fallbackEngine.speakCalls, [1]);
});

test.serial("during a swap, setCurrentUtteranceIndex() with an index outside the queue calls onComplete(false)", async (t) => {
  const { wrapper, releaseSwap } = await swappingWhilePlayingTwo();

  let moved: boolean | undefined;
  wrapper.setCurrentUtteranceIndex(2, (success) => { moved = success; });
  t.false(moved, "there are 2 utterances");
  const fallbackEngine = await releaseSwap();

  t.deepEqual(fallbackEngine.speakCalls, [1], "still \"two\"");
});

test.serial("loadUtterances() racing swapToFallback()'s gap lands the new content on the arriving engine, not the dying primary", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }]);
  wrapper.speak(0);

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick(); // swapToFallback is blocked inside fallbackProvider.createEngine()

  wrapper.loadUtterances([{ plain: "new one" }]); // a fresh content load races the in-flight swap
  gate.resolve();
  await tick();

  t.truthy(fallbackProvider.engine, "swap still creates and adopts the fallback engine");
  t.is(fallbackProvider.engine!.destroyCalls, 0, "adopted, not torn down");
  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls[0], [{ plain: "new one" }], "the new content, not the stale queue");
  t.is(primary.loadUtterancesCalls.length, 1, "the dying primary never saw the racing load");
  t.deepEqual(fallbackProvider.engine!.speakCalls, [], "a fresh load never auto-plays");

  fallbackProvider.engine!.emit("ready");
  t.is(wrapper.getState(), "paused", "loaded but not playing, matching ordinary loadUtterances() semantics");

  wrapper.speak(0); // proves the new content is genuinely usable now, not just silently accepted
  t.deepEqual(fallbackProvider.engine!.speakCalls, [0]);
});

test.serial("speak() racing swapToFallback()'s gap does not strand the wrapper on the dead primary", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }, { plain: "three" }]);
  wrapper.speak(0);

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick(); // swapToFallback is blocked inside fallbackProvider.createEngine()

  wrapper.speak(2); // an explicit jump races the in-flight swap
  t.is(primary.speakCalls.filter(i => i === 2).length, 0, "never forwarded to the dying primary");

  gate.resolve();
  await tick();

  t.truthy(fallbackProvider.engine, "the swap still creates and adopts the fallback engine");
  t.is(fallbackProvider.engine!.destroyCalls, 0, "not stranded — the arriving engine is adopted, not destroyed");

  fallbackProvider.engine!.emit("ready");
  t.deepEqual(fallbackProvider.engine!.speakCalls, [2], "the racing speak()'s index takes effect once ready");
});

test.serial("pause() racing swapToFallback()'s gap is deferred, not forwarded to the dying primary", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }]);
  wrapper.speak(0);

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.pause();
  t.not(primary.getState(), "paused", "pause() during the swap never reaches the dying primary");

  gate.resolve();
  await tick();

  t.is(fallbackProvider.engine!.destroyCalls, 0);
  fallbackProvider.engine!.emit("ready");
  t.deepEqual(fallbackProvider.engine!.speakCalls, [], "stays paused");
  t.is(wrapper.getState(), "paused");
});

test.serial("setCurrentUtteranceIndex() racing swapToFallback()'s gap is deferred, takes effect once ready", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }]);
  wrapper.speak(0);

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  let completed = false;
  wrapper.setCurrentUtteranceIndex(1, (success) => { completed = success; });
  t.true(completed, "reports success immediately, matching not-started semantics");
  t.is(primary.getCurrentUtteranceIndex(), 0, "never forwarded to the dying primary");

  gate.resolve();
  await tick();

  fallbackProvider.engine!.emit("ready");
  t.deepEqual(fallbackProvider.engine!.speakCalls, [1], "deferred index took effect once the arriving engine was ready");
});

test.serial("stop() racing swapToFallback()'s gap lets the swap land in idle instead of aborting it", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }]);
  wrapper.speak(0);

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.stop();
  gate.resolve();
  await tick();

  t.truthy(fallbackProvider.engine, "swap still creates and adopts the fallback engine");
  t.is(fallbackProvider.engine!.destroyCalls, 0, "adopted, not aborted-and-destroyed");
  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls[0], [{ plain: "one" }]);

  fallbackProvider.engine!.emit("ready");
  t.deepEqual(fallbackProvider.engine!.speakCalls, [], "stop() means desiredPlaying is false — never told to speak");
  t.is(wrapper.getState(), "paused", "resting idle-equivalent");
});

test.serial("destroy() racing swapToFallback()'s gap aborts the swap and tears down the arriving engine", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }]);

  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  const destroyPromise = wrapper.destroy();
  gate.resolve();
  await destroyPromise;
  await tick(); // destroy() doesn't await the in-flight swap; give it a turn to notice and unwind

  t.truthy(fallbackProvider.engine, "the swap still creates the fallback engine before noticing it's stale");
  t.is(fallbackProvider.engine!.destroyCalls, 1, "torn down, not adopted");
  t.deepEqual(fallbackProvider.engine!.speakCalls, []);
});

// =============================================
// enginefallback / enginerecovered event ordering
// =============================================

test.serial("enginefallback fires before start, even when the fallback engine's ready/start are synchronous (like real WebSpeechEngine)", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.engineOptions = { synchronous: true };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "one" }]);
  wrapper.speak(0);

  const order: string[] = [];
  wrapper.on("enginefallback", () => order.push("enginefallback"));
  wrapper.on("start", () => order.push("start"));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.deepEqual(order, ["enginefallback", "start"]);
});

test.serial("enginerecovered fires before start, even when the recovered primary's ready/start are synchronous", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = false;
  primaryProvider.engineOptions = { synchronous: true };
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "one" }]);
  wrapper.speak(0);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.emit("ready");
  await tick();
  fallbackProvider.engine!.setStateForTest("idle"); // opens the recovery window

  const order: string[] = [];
  wrapper.on("enginerecovered", () => order.push("enginerecovered"));
  wrapper.on("start", () => order.push("start"));

  primaryProvider.reachable = true;
  await wait(60); // health check fires, recreates the primary synchronously readying/starting
  await tick();

  t.deepEqual(order, ["enginerecovered", "start"]);
});

// =============================================
// fallbackAndRecover
// =============================================

test.serial("onFailure: \"fallback\" (default) never polls or recovers, even long after swapping", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = true;
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: primaryProvider as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const recovered: any[] = [];
  wrapper.on("enginerecovered", (e: any) => recovered.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.setStateForTest("idle");

  await wait(120);

  t.is(primaryProvider.isAvailableCalls, 0, "never polled the primary");
  t.is(recovered.length, 0);
});

test.serial("fallbackAndRecover never recovers to a primary without isAvailable()", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  (primaryProvider as any).isAvailable = undefined;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const recovered: any[] = [];
  wrapper.on("enginerecovered", (e: any) => recovered.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.setStateForTest("idle");
  await wait(120);

  t.is(recovered.length, 0);
  t.is(primaryProvider.engine, null, "the primary was never recreated");
  await wrapper.destroy();
});

test.serial("fallbackAndRecover: waits until nothing is playing before swapping back, then resumes on a fresh primary engine", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = false;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }, { plain: "three" }]);

  const recovered: any[] = [];
  wrapper.on("enginerecovered", (e: any) => recovered.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  const fallbackEngine = fallbackProvider.engine!;
  fallbackEngine.setStateForTest("playing");

  primaryProvider.reachable = true;
  await wait(80);
  await tick();

  t.is(recovered.length, 0, "primary reachable, but still speaking — no swap yet");
  t.is(primaryProvider.engine, null, "no primary engine created while still playing");

  fallbackEngine.setStateForTest("idle");
  fallbackEngine.emit("end");
  await tick();

  t.is(recovered.length, 1);
  t.truthy(primaryProvider.engine, "recreated the primary engine via the provider");
  t.deepEqual(primaryProvider.engine!.loadUtterancesCalls[0], [{ plain: "one" }, { plain: "two" }, { plain: "three" }]);
  t.is(fallbackEngine.destroyCalls, 1, "old fallback engine torn down");
});

test.serial("fallbackAndRecover: an explicit speak() (mimicking the navigator's advance-to-next call) intercepts and recovers instead of continuing on the fallback", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = false;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }]);
  wrapper.speak(0);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.emit("ready"); // starts playing utterance 0 on the fallback

  primaryProvider.reachable = true;
  await wait(60); // health check succeeds; fallback is mid-utterance — no swap yet
  await tick();

  t.is(primaryProvider.engine, null, "primary reachable, but mid-utterance — no swap yet");

  // Utterance 0 ends: real engines go idle before firing "end", which is what actually makes
  // the navigator's next speak() call land in a safe (non-audible) gap.
  fallbackProvider.engine!.setStateForTest("idle");
  fallbackProvider.engine!.emit("end");

  wrapper.speak(1); // the navigator advancing to utterance 1
  await tick();

  t.truthy(primaryProvider.engine, "speak() advancing to the next utterance was intercepted into a recovery");
  t.deepEqual(fallbackProvider.engine!.speakCalls, [0], "the fallback engine was never told to speak utterance 1");
});

test.serial("fallbackAndRecover: resumes at the utterance jumped to before pausing, when it swaps back mid-pause", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = true;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }]);
  wrapper.speak(0);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.emit("ready");
  await tick();

  wrapper.setCurrentUtteranceIndex(1); // jump to utterance 1 while still on the fallback
  wrapper.pause();
  fallbackProvider.engine!.emit("pause"); // the fallback engine confirming the pause — triggers maybeRecoverNow()
  await wait(80);
  await tick();

  t.truthy(primaryProvider.engine, "swapped back while paused");
  primaryProvider.engine!.emit("ready");

  t.deepEqual(primaryProvider.engine!.speakCalls, [], "stays paused, doesn't auto-play");
  t.is(wrapper.getCurrentUtteranceIndex(), 1, "resumed at the utterance jumped to before pausing");
  t.is(primaryProvider.engine!.loadUtterancesStartIndexCalls[0], 1, "recovered primary was told to warm utterance 1, not cold-buffer from 0");
});

test.serial("stop() racing recoverToPrimary()'s gap lets the swap land in idle instead of aborting it", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = false;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "one" }]);
  wrapper.speak(0);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.emit("ready");
  await tick();
  fallbackProvider.engine!.setStateForTest("idle"); // opens the recovery window

  const gate = deferred();
  primaryProvider.createEngineGate = gate.promise;
  primaryProvider.reachable = true;
  await wait(60); // health check fires, createEngine() called, now blocked on the gate

  wrapper.stop(); // races the in-flight recovery
  gate.resolve();
  await tick();

  t.truthy(primaryProvider.engine, "recovery still creates and adopts the primary engine");
  t.is(primaryProvider.engine!.destroyCalls, 0, "adopted, not aborted-and-destroyed");

  primaryProvider.engine!.emit("ready");
  t.deepEqual(primaryProvider.engine!.speakCalls, [], "stop() means desiredPlaying is false — never told to speak");
});

test.serial("loadUtterances() racing recoverToPrimary()'s gap lands the new content on the arriving primary, not the (still functional) fallback", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = false;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "one" }, { plain: "two" }, { plain: "three" }]);
  wrapper.speak(2);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  const fallbackEngine = fallbackProvider.engine!;
  fallbackEngine.emit("ready");
  await tick();
  fallbackEngine.setStateForTest("idle"); // opens the recovery window

  const gate = deferred();
  primaryProvider.createEngineGate = gate.promise;
  primaryProvider.reachable = true;
  await wait(60); // health check fires, createEngine() called, now blocked on the gate

  // A completely different, shorter queue loads while the old recovery is still in flight — index
  // 2 wouldn't even exist in it, and the deferral must not forward it to the dead-end recovery
  // gap the way it would to a dying primary in the swapToFallback direction.
  wrapper.loadUtterances([{ plain: "new one" }]);
  t.is(fallbackEngine.loadUtterancesCalls.length, 1, "not forwarded to the fallback either — deferred uniformly, same rule both directions");

  gate.resolve();
  await tick();

  t.truthy(primaryProvider.engine, "recovery still creates and adopts the primary engine");
  t.is(primaryProvider.engine!.destroyCalls, 0);
  t.deepEqual(primaryProvider.engine!.loadUtterancesCalls[0], [{ plain: "new one" }], "the new content, not the stale queue");
  t.deepEqual(primaryProvider.engine!.speakCalls, [], "a fresh load never auto-plays");
});

test.serial("fallbackAndRecover: if recreating the primary fails despite a successful probe, stays on the fallback and keeps polling", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = true;
  primaryProvider.shouldFailCreateEngine = true;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const recovered: any[] = [];
  wrapper.on("enginerecovered", (e: any) => recovered.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.setStateForTest("idle");

  await wait(80);
  await tick();
  const callsAfterFirstFailedRecovery = primaryProvider.isAvailableCalls;

  t.is(recovered.length, 0, "recreating the primary failed, no swap happened");
  t.is(primaryProvider.engine, null);
  t.true(callsAfterFirstFailedRecovery >= 1, "kept probing");

  await wait(80);
  t.true(primaryProvider.isAvailableCalls > callsAfterFirstFailedRecovery, "polling resumed after the failed recovery attempt");

  await wrapper.destroy();
});

test.serial("fallbackAndRecover: after recovering, a further primary failure falls back again (bounce allowed)", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = true;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "hello" }]);

  const fallbackEvents: any[] = [];
  wrapper.on("enginefallback", (e: any) => fallbackEvents.push(e));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.setStateForTest("idle");
  fallbackProvider.engine!.emit("end");
  await wait(80);
  await tick();

  t.is(fallbackEvents.length, 1);
  const recoveredPrimary = primaryProvider.engine!;

  recoveredPrimary.emit("error", { message: "network failure again", recoverable: true });
  await tick();

  t.is(fallbackEvents.length, 2, "fell back again after recovering");

  await wrapper.destroy();
});

test.serial("destroy() clears the health-check timer", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  primaryProvider.reachable = false;
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "hello" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  await wait(60);

  await wrapper.destroy();
  const callsAtDestroy = primaryProvider.isAvailableCalls;

  await wait(120);

  t.is(primaryProvider.isAvailableCalls, callsAtDestroy, "no further polling after destroy");
});

test.serial("the fallback voice matches the failing utterance's own voice, not the engine's", async (t) => {
  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "en-US", gender: "female" });
  primary.availableVoices = [makeReadiumVoice({ name: "Server French Male", voiceURI: "server-fr-male", language: "fr-FR", gender: "male" })];
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", voice: "server-fr-male" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.is(fallbackProvider.receivedVoice?.name, "French Male");
});

test.serial("on a swap, each utterance's voice is replaced by its own closest fallback voice", async (t) => {
  const primary = new FakeEngine();
  primary.availableVoices = [
    makeReadiumVoice({ name: "Server English Male", voiceURI: "server-en-male", language: "en-US", gender: "male" }),
    makeReadiumVoice({ name: "Server French Female", voiceURI: "server-fr-female", language: "fr-FR", gender: "female" })
  ];
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = [...fallbackProvider.voices, makeReadiumVoice({ name: "English Male", language: "en-US", gender: "male", offlineAvailability: true })];
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const fallbacks: any[] = [];
  wrapper.on("enginefallback", (event: any) => fallbacks.push(event.detail.voice.name));
  wrapper.loadUtterances([{ plain: "Hello.", voice: "server-en-male" }, { plain: "Bonjour.", voice: "server-fr-female" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.deepEqual(fallbacks, ["English Male"]);
  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Hello.", voice: "English Male" }, { plain: "Bonjour.", voice: "French Female" }]);
});

test.serial("after a swap, content loaded with the primary's voices is spoken with their fallback voices", async (t) => {
  const primary = new FakeEngine();
  primary.availableVoices = [makeReadiumVoice({ name: "Server French Male", voiceURI: "server-fr-male", language: "fr-FR", gender: "male" })];
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", voice: "server-fr-male" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Au revoir.", voice: "server-fr-male" }]);

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Au revoir.", voice: "French Male" }]);
});

test.serial("while offline, an utterance's network voice is given neither to the fallback nor to the recovered primary", async (t) => {
  t.teardown(stubOnLine(false));
  const voices = [
    makeReadiumVoice({ name: "Network", voiceURI: "network", language: "fr-FR" }),
    makeReadiumVoice({ name: "Local", voiceURI: "local", language: "fr-FR", offlineAvailability: true })
  ];
  const primary = new FakeEngine();
  primary.availableVoices = voices;
  const listing = <P extends { createEngine(voice?: any): Promise<FakeEngine> }>(provider: P): P => {
    const createEngine = provider.createEngine.bind(provider);
    provider.createEngine = async (voice?: any) => {
      const engine = await createEngine(voice);
      engine.availableVoices = voices;
      return engine;
    };
    return provider;
  };
  const fallbackProvider = listing(new FakeFallbackProvider());
  const primaryProvider = listing(new FakePrimaryProvider());
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  wrapper.loadUtterances([{ plain: "Bonjour.", voice: "network" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Bonjour.", voice: fallbackProvider.receivedVoice.name }], "on the fallback");

  fallbackProvider.engine!.setStateForTest("idle");
  await wait(80);
  await tick();
  t.deepEqual(primaryProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Bonjour." }], "on the recovered primary");
  await wrapper.destroy();
});

test.serial("on the fallback engine, a primary voice that wasn't in the queue at the switch is replaced by the closest fallback voice", async (t) => {
  const primary = new FakeEngine();
  primary.availableVoices = [
    makeReadiumVoice({ name: "Server French Male", voiceURI: "server-fr-male", language: "fr-FR", gender: "male" }),
    makeReadiumVoice({ name: "Server English Female", voiceURI: "server-en-female", language: "en-US", gender: "female" })
  ];
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  await wrapper.getAvailableVoices();
  wrapper.loadUtterances([{ plain: "Bonjour.", voice: "server-fr-male" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Hello.", voice: "server-en-female" }]);
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Hello.", voice: "English Female" }]);
});

test.serial("content loaded while switching to the fallback engine has its primary voices replaced by the closest fallback voices", async (t) => {
  const primary = new FakeEngine();
  primary.availableVoices = [
    makeReadiumVoice({ name: "Server French Male", voiceURI: "server-fr-male", language: "fr-FR", gender: "male" }),
    makeReadiumVoice({ name: "Server English Female", voiceURI: "server-en-female", language: "en-US", gender: "female" })
  ];
  const fallbackProvider = new FakeFallbackProvider();
  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  await wrapper.getAvailableVoices();
  wrapper.loadUtterances([{ plain: "Bonjour.", voice: "server-fr-male" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Hello.", voice: "server-en-female" }]);
  gate.resolve();
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Hello.", voice: "English Female" }]);
});

test.serial("on the fallback engine, a voice id neither engine lists is replaced by a fallback voice in the utterance's language", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Hello.", language: "en-US", voice: "other-en" }]);
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Hello.", language: "en-US", voice: "English Female" }]);
});

test.serial("on the fallback engine, a voice id neither engine lists is removed from an utterance without a language", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Hello.", voice: "other-en" }]);
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Hello." }]);
});

test.serial("on the fallback engine, a voice id neither engine lists is removed from an utterance in a language the fallback has no voice for", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Hallo.", language: "de-DE", voice: "other-de" }]);
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Hallo.", language: "de-DE" }]);
});

test.serial("setVoice() with a primary voice sets the closest fallback voice on the fallback engine, and the primary voice again after recovery", async (t) => {
  const primary = new FakeEngine();
  primary.availableVoices = [makeReadiumVoice({ name: "Server English Female", voiceURI: "server-en-female", language: "en-US", gender: "female" })];
  const fallbackProvider = new FakeFallbackProvider();
  const primaryProvider = new FakePrimaryProvider();
  const wrapper = new FallbackSpeechEngine({
    primaryEngine: primary as any,
    primaryProvider: primaryProvider as any,
    fallbackProvider: fallbackProvider as any,
    onFailure: "fallbackAndRecover",
    healthCheckIntervalMs: 20
  });
  await wrapper.getAvailableVoices();
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.setVoice("server-en-female");
  await tick();
  t.deepEqual(fallbackProvider.engine!.setVoiceCalls, ["English Female"], "on the fallback");

  await wait(60);
  await tick();
  t.is(primaryProvider.receivedVoice, "server-en-female", "on the recovered primary");
  await wrapper.destroy();
});

test.serial("on the fallback engine, content in a voice it hasn't used yet is spoken once when speak() is called on its \"ready\" event", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.engineOptions = { synchronous: true };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.on("ready", () => wrapper.speak(0));
  wrapper.loadUtterances([{ plain: "Hello.", language: "en-US", voice: "other-en" }]);
  await tick();

  t.deepEqual(fallbackProvider.engine!.speakCalls, [0]);
});

test.serial("on the fallback engine, loading content in a voice it hasn't used yet stops what it's speaking", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.engineOptions = { synchronous: true };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  wrapper.speak(0);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  t.is(fallbackProvider.engine!.getState(), "playing");

  wrapper.loadUtterances([{ plain: "Hello.", language: "en-US", voice: "other-en" }]);

  t.is(fallbackProvider.engine!.getState(), "idle");
});

test.serial("on the fallback engine, setVoice() with a voice object neither engine lists sets the fallback voice closest to its language", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.setVoice(makeReadiumVoice({ name: "Other English", voiceURI: "other-en", language: "en-US" }));
  await tick();

  t.deepEqual(fallbackProvider.engine!.setVoiceCalls, ["English Female"]);
});

test.serial("on the fallback engine, a voice id neither engine lists uses the language of its first utterance that has one", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Chapter 2", voice: "other-en" }, { plain: "Hello.", language: "en-US", voice: "other-en" }]);
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [
    { plain: "Chapter 2", voice: "English Female" },
    { plain: "Hello.", language: "en-US", voice: "English Female" }
  ]);
});

test.serial("setVoice() called while switching to the fallback engine is applied to the fallback engine", async (t) => {
  const primary = new FakeEngine();
  primary.availableVoices = [makeReadiumVoice({ name: "Server English Female", voiceURI: "server-en-female", language: "en-US", gender: "female" })];
  const fallbackProvider = new FakeFallbackProvider();
  const gate = deferred();
  fallbackProvider.createEngineGate = gate.promise;
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  await wrapper.getAvailableVoices();
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.setVoice("server-en-female");
  gate.resolve();
  await tick();

  t.deepEqual(fallbackProvider.engine!.setVoiceCalls, ["English Female"]);
});

test.serial("on the fallback engine, loading content in a voice it hasn't used yet sends no \"stop\" event", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  wrapper.speak(0);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();
  fallbackProvider.engine!.emit("ready");
  t.is(fallbackProvider.engine!.getState(), "loading", "asked to speak, its audio not there yet");
  const stops: unknown[] = [];
  wrapper.on("stop", (event) => stops.push(event));

  wrapper.loadUtterances([{ plain: "Hello.", language: "en-US", voice: "other-en" }]);
  await tick();

  t.deepEqual(stops, []);
});

test.serial("content an app loads on \"enginefallback\" is loaded into the fallback engine once", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  wrapper.on("enginefallback", () => wrapper.loadUtterances([{ plain: "Hello.", language: "en-US", voice: "other-en" }]));

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls, [[{ plain: "Hello.", language: "en-US", voice: "English Female" }]]);
});

test.serial("on the fallback engine, getUtteranceCount() counts content in a voice it hasn't used yet as soon as it's loaded", async (t) => {
  const primary = new FakeEngine();
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR" }]);
  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  wrapper.loadUtterances([{ plain: "Hello.", language: "en-US", voice: "other-en" }, { plain: "Goodbye.", language: "en-US", voice: "other-en" }]);

  t.is(wrapper.getUtteranceCount(), 2);
});

test.serial("when the primary fails on a voice id it doesn't list, \"enginefallback\" names the fallback voice that reads it", async (t) => {
  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "en-US", gender: "female" });
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = [
    makeReadiumVoice({ name: "English Female", language: "en-GB", gender: "female", offlineAvailability: true }),
    makeReadiumVoice({ name: "English Male", language: "en-US", gender: "male", offlineAvailability: true })
  ];
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const fallbacks: string[] = [];
  wrapper.on("enginefallback", (event: any) => fallbacks.push(event.detail.voice.name));
  wrapper.loadUtterances([{ plain: "Hello.", language: "en-US", voice: "my-voice" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.deepEqual(fallbacks, [fallbackProvider.engine!.loadUtterancesCalls.at(-1)![0].voice]);
});

test.serial("when the primary fails on a voice id it doesn't list, the fallback reads it with a voice in the utterance's language", async (t) => {
  const primary = new FakeEngine();
  primary.setCurrentVoiceForTest({ language: "en-US", gender: "female" });
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  wrapper.loadUtterances([{ plain: "Bonjour.", language: "fr-FR", voice: "my-voice" }]);

  primary.emit("error", { message: "network failure", recoverable: true });
  await tick();

  t.deepEqual(fallbackProvider.engine!.loadUtterancesCalls.at(-1), [{ plain: "Bonjour.", language: "fr-FR", voice: "French Female" }]);
});
