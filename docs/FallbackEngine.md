# FallbackEngine

`FallbackEngineProvider` pairs a primary [`ReadiumSpeechEngineProvider`](ProviderRegistry.md) (typically [`SpeechServerEngineProvider`](SpeechServerEngine.md)) with a fallback one (typically [`WebSpeechEngineProvider`](WebSpeechEngine.md)), and transparently swaps to the fallback when the primary is unreachable or stalls — no navigator or app-level retry logic needed.

```ts
import {
  FallbackEngineProvider,
  SpeechServerEngineProvider,
  WebSpeechEngineProvider,
  ReadiumSpeechNavigator
} from "@readium/speech";

const provider = new FallbackEngineProvider({
  primary: new SpeechServerEngineProvider({
    endpoints: { voices: "...", synthesize: "...", service: "..." },
    timeoutMs: 10000 // grace period after the audio buffer would run dry, see SpeechServerEngine.md
  }),
  fallback: new WebSpeechEngineProvider()
});

const engine = await provider.createEngine();
const navigator = new ReadiumSpeechNavigator(engine);

navigator.on("enginefallback", (event) => {
  showToast("Switched to your device's built-in voice");
  console.log(event.detail.voice, event.detail.reason);
});

navigator.on("enginerecovered", (event) => {
  showToast("Reconnected — switched back to the server voice");
  console.log(event.detail.voice);
});
```

## When it falls back

- `getVoices()`/`createEngine()`: the primary is unreachable before anything even starts (e.g. no speech-server configured, DNS failure). The fallback provider's voices/engine are used instead, immediately. A voice object passed to `createEngine()` is swapped for the fallback's closest one, as mid-playback. A voice id is passed to the fallback as is, so a fallback that doesn't have it uses its default voice. If the fallback can't list its voices, its engine is created with its default voice.
- Mid-playback: the primary engine reports a **recoverable** failure — the server never answered at all (network failure) or a `SpeechServerStallError` (see [SpeechServerEngine.md](SpeechServerEngine.md#stall-detection)). A structured error the server actually returned (bad request, unsupported voice, unsupported format, etc.) is **not** recoverable — that's surfaced as a normal `"error"` event instead, since a different engine can't fix a request the server rejected.

On a mid-playback swap:

- The fallback resumes at the same utterance. If the caller paused before the swap finished, it waits for `resume()`.
- `rate`, `pitch` and `volume` carry over.
- `"enginefallback"` fires before the fallback plays anything, with `detail: { reason, voice }`. `voice` replaces the voice that failed.

The failed voice is the failing utterance's own `voice` when the primary has it, else the engine's voice. Its replacement is the fallback's closest reachable voice, by language, then gender, then boundary-event support. A criterion no voice meets is dropped.

With `onFailure: "fallback"` (the default), it only ever falls back once per session — a further failure on the fallback engine itself surfaces as a plain `"error"` event, since there's nothing left to fall back to.

### Voices on the fallback

Until it switches back, the fallback speaks each voice of the content, or set with `setVoice()`, as follows:

| Voice | Spoken with |
|---|---|
| A fallback voice | That voice |
| A primary voice listed before the switch | The closest fallback voice, as above |
| Any other voice | The closest fallback voice in the same language, else the current voice |

Each voice keeps its replacement until the switch back. `getAvailableVoices()` keeps listing the primary voices it replaces.

A voice is reachable when it has `offlineAvailability`, or any voice once `navigator.onLine` is `true`. On either engine, `getAvailableVoices()` lists only reachable voices. An utterance's own `voice` the engine lists as unreachable is dropped, so the engine speaks it with its own voice.

## Custom primary engines

Any `ReadiumSpeechEngineProvider` can be the primary. Before playback, any error its `getVoices()`/`createEngine()` throws falls back. Mid-playback, only an `"error"` event whose `detail` is an `ErrorEventDetail` with `recoverable: true` does:

```ts
interface ErrorEventDetail {
  message: string;
  recoverable: boolean; // true only when the server/API was never reached (network failure, timeout)
  error?: string;       // the SpeechSynthesisErrorEvent's error code, set by WebSpeechEngine only
  status?: number;      // RFC 9457 Problem Details, set by SpeechServerEngine only
  type?: string;
  title?: string;
  instance?: string;
}

isRecoverableFailure(event: ReadiumSpeechPlaybackEvent<"error">): boolean // detail?.recoverable === true
```

An event without `recoverable` is not recoverable, so it's forwarded as a plain `"error"`.

To be recovered to with `onFailure: "fallbackAndRecover"`, the primary provider implements `isAvailable()`:

```ts
isAvailable?(): Promise<boolean> // whether it can speak again
```

`SpeechServerEngineProvider` is available when its server answers, `WebSpeechEngineProvider` when it has a reachable voice. Without `isAvailable()`, the primary is never recovered to.

## Recovering back to the primary

Set `onFailure: "fallbackAndRecover"` to also poll the primary while on the fallback, and swap back once it's reachable again:

```ts
const provider = new FallbackEngineProvider({
  primary: new SpeechServerEngineProvider({ /* ... */ }),
  fallback: new WebSpeechEngineProvider(),
  onFailure: "fallbackAndRecover",
  healthCheckIntervalMs: 30000 // default
});
```

Every `healthCheckIntervalMs`, the primary provider's [`isAvailable()`](#custom-primary-engines) is called. Once it returns `true`, the swap back only happens once the fallback engine is genuinely not playing — an explicit `pause()` (the swap happens silently; the recovered primary only actually starts once `resume()` is called), or the whole queue finishing. It deliberately does **not** swap between utterances mid-queue: that would mean synthesizing the primary's first chunk fast enough to beat the fallback engine's own (much shorter) time-to-next-utterance, a race that can't be won reliably regardless of `timeoutMs` tuning — so recovery waits for a genuinely safe gap instead. It resumes with `rate`/`pitch`/`volume` carried over and the originally requested voice restored. An `"enginerecovered"` event always fires before any playback from the recovered engine, with `detail: { voice }`.

Recovering resets fallback state, so the pair can bounce back and forth any number of times across a session (fallback → recover → fallback → recover...) as connectivity comes and goes.

## Options

```ts
interface FallbackEngineProviderOptions {
  primary: ReadiumSpeechEngineProvider;
  fallback: ReadiumSpeechEngineProvider;
  onFailure?: "fallback" | "error" | "fallbackAndRecover"; // default "fallback"
  healthCheckIntervalMs?: number; // only used with "fallbackAndRecover", default 30000
}
```

Set `onFailure: "error"` to disable swapping entirely and have every primary failure surface as a normal `"error"` event — useful for apps that want to handle recovery themselves, or just want visibility into failures without silently changing voices.
