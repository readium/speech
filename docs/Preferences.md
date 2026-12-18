# Preferences

`ReadiumSpeechNavigator` implements Readium's [Preferences API](https://readium.org/architecture/proposals/009-preferences-api.html) pattern: submit a `SpeechPreferences` object, read back the resolved `SpeechSettings`, or use a `SpeechPreferencesEditor` for per-field `value`/`effectiveValue`/`isEffective` handles.

```typescript
await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
navigator.settings.verbosity; // "most"

const editor = navigator.preferencesEditor;
editor.verbosity.effectiveValue; // "most"
editor.pauseDuration.value = 500;
await navigator.submitPreferences(editor.preferences);
```

`submitPreferences()` always resolves `navigator.settings`. Prosody (`pauseDuration`, `autoPause`, `rate`, `pitch`, `volume`) and navigation (`nextStep`, `previousStep`, `escapable`) apply regardless of how content was loaded, except that `autoPause: "block"` only has block boundaries to work with on content loaded via `loadGndContent()` — content loaded via `loadContent()` has none, so it never triggers there, and navigation moves by utterance there. The extraction group (`format`, `interruptions`, `verbosity`, `skip`, `contextualize`, `language`, `languageOverrides`, `segmentation`, `reconstruct`) only takes effect on content loaded via `loadGndContent()` — see [Playback](Playback.md) — and only reloads the queue when one of those fields actually changes value. A reload during playback resumes at the same content rather than restarting, falling back to the nearest earlier point still present if that exact content got skipped by the new settings.

## Editor

`navigator.preferencesEditor` stages edits on a copy of the submitted preferences; nothing changes until `editor.preferences` is passed to `submitPreferences()`, which also replaces the editor. Each field is a handle:

```typescript
interface IPreference<T> {
  value: T | null | undefined;          // the staged preference; assigning stages it
  effectiveValue: T | null | undefined; // the resolved setting as of the last submission
  isEffective: boolean;                 // whether `value` is set and applies
  clear(): void;                        // stages `null`
}

interface IEnumPreference<T> extends IPreference<T> {
  supportedValues: readonly T[];
}

interface IRangePreference<T> extends IPreference<T> {
  supportedRange: readonly [T, T];
  step: number;
  increment(): void; // by `step`, clamped to `supportedRange`
  decrement(): void;
  format(value: T): string;
}
```

| Handle | Fields |
| --- | --- |
| `EnumPreference` | `format`, `verbosity`, `language`, `segmentation`, `autoPause`, `nextStep`, `previousStep` |
| `RangePreference` | `pauseDuration`, `rate`, `pitch`, `volume` |
| `BooleanPreference` | `reconstruct` |
| `StringArrayPreference` | `skip`, `contextualize`, `escapable` |
| `Preference` | `interruptions`, `languageOverrides`, `voice` |

Assigning an unsupported enum value, an out-of-range number, or a wrong type throws; `Preference` handles don't check. `increment()`/`decrement()` do nothing while `value` is unset. `reconstruct.isEffective` is `false` unless `segmentation` is `"sentence"`, `skip`/`contextualize.isEffective` unless `verbosity` is `"custom"`. `editor.clear()` stages `null` for every field.

`submitPreferences()` merges into the current preferences: an `undefined` field keeps the current preference, a `null` one clears it so the default applies.

```typescript
const editor = navigator.preferencesEditor;
editor.rate.supportedRange;        // [0.1, 10]
editor.rate.value ??= editor.rate.effectiveValue;
editor.rate.increment();
editor.autoPause.clear();
await navigator.submitPreferences(editor.preferences);
```

## Defaults

Every default (`"few"` verbosity, 300ms `pauseDuration`, rate/pitch/volume of `1.0`, ...) is itself configurable — pass a `defaults` object to `ReadiumSpeechNavigator`'s constructor, alongside optional initial `preferences`:

```typescript
const navigator = new ReadiumSpeechNavigator(engine, {
  preferences: { verbosity: "most" },
  defaults: { pauseDuration: 500, rate: 1.2 },
});
```

Both `preferences` and `defaults` go through the same validation as `submitPreferences()`: an out-of-range or unsupported value is dropped, falling back to the built-in literal default rather than propagating.

## Validation

Every field on `SpeechPreferences` (and `SpeechDefaults`) is checked against its declared range/enum/type when constructed — an out-of-range number, an unrecognized enum value, or a wrong-typed value is dropped to `undefined` (or, for `SpeechDefaults`, falls back to the built-in literal) rather than silently accepted. This applies however the value arrives — `new SpeechPreferences(...)`, `submitPreferences(...)`, or a value deserialized from storage — not just when set through `SpeechPreferencesEditor`, whose per-field setters additionally throw immediately for interactive feedback (e.g. a UI slider going out of bounds).

`skip`/`contextualize` are only checked for shape (an array of strings), not role membership — GND roles are an open vocabulary, not a fixed catalog. `languageOverrides` is likewise only checked for shape (a record of strings), not for valid language tags.

## Verbosity

```typescript
type VerbosityPreset = "none" | "few" | "some" | "most" | "custom";
```

Each preset resolves to a fixed set of roles that are skipped and a fixed set whose contextualizations fire, from `skippedAtVerbosity`/`contextualizedAtVerbosity` — `"few"` (the default) covers non-textual/math content only; `"most"` covers everything with a catalog entry. It also resolves each role's contextualization shape (`contextualizationShapesAtVerbosity`) — e.g. `table` is `"inline"` at `"few"`, `"block"` at `"some"`/`"most"` (see [Utterance Extraction](UtteranceExtraction.md#options)). `shapeableRoles` lists which roles ever switch shape this way (`table` today) — every other role with a `block` catalog entry is a fixed block always. Per-role tables: [Verbosity](Verbosity.md). `skip`/`contextualize` on `SpeechPreferences` only apply under `"custom"`; every other preset uses its own fixed sets and ignores them:

```typescript
new SpeechPreferences({ verbosity: "custom", contextualize: ["chapter", "footnote"] });
```

## Prosody

```typescript
pauseDuration?: number;                          // ms, default 300
autoPause?: "none" | "utterance" | "block";      // fully pause instead of continuing automatically, default "none"
rate?: number;                                   // default 1.0, range [0.1, 10]
pitch?: number;                                  // default 1.0, range [0, 2]
volume?: number;                                 // default 1.0, range [0, 1]
```

`pauseDuration` and `autoPause` are unrelated. `pauseDuration` delays the navigator's next automatic `speak()` call after an utterance ends — it's just a gap, playback keeps going on its own. `autoPause` decides whether that automatic continuation happens at all: `"none"` (the default) never interrupts it; `"utterance"` stops playback after every utterance; `"block"` stops it only where the next utterance starts a new element with a role in `blockLevelRoles` (a paragraph, heading, list item, table cell, ...; see [Role sets](UtteranceExtraction.md#role-sets)). On content loaded via `loadGndContent()`, a sentence cut at a change of language (`language: "always"` with `format: "plain"`) plays on with neither: no gap, no auto-pause. An auto-pause fires a `pause` event and moves `navigator.getState()` to `"paused"`, exactly like calling `pause()` yourself — nothing plays again until `play()` is called.

`rate`/`pitch`/`volume` are pushed straight to the engine's own `setRate`/`setPitch`/`setVolume` on every `submitPreferences()` call — unlike the extraction-time preferences, no reload. An engine that needs to re-synthesize already-buffered content on parameter changes handles that itself inside those setters.

`language` (`"none" | "block-level" | "always"`, default `"block-level"`) is the same option documented in [Utterance Extraction](UtteranceExtraction.md#options).

`segmentation` (`"structure" | "sentence"`, default `"structure"`) is the same option documented in [Utterance Extraction](UtteranceExtraction.md#segmentation) — only its `mode`; per-language `suppressions` and a custom `segmenter` are construction-only (see [`segmentationOverrides`](Playback.md#segmentationoverrides)), not a live preference.

`reconstruct` (`boolean`, default `false`) is [`segmentation.reconstruct`](UtteranceExtraction.md#segmentation): with `segmentation: "sentence"`, it joins a sentence split across blocks, e.g. fixed-layout text fragments. A live preference, so an app can offer it where extraction splits sentences badly on a page or publication.

## Navigation

```typescript
nextStep?: "utterance" | "block";      // how far next() moves, default "utterance"
previousStep?: "utterance" | "block";  // how far previous() moves, default "utterance"
escapable?: GndRole[];                 // structures moved over whole, from escapableRoles, default []
```

With `"utterance"`, `next()` and `previous()` move to the next or previous utterance. With `"block"`, `next()` moves to the next utterance starting a block (see `blockLevelRoles` in [Role sets](UtteranceExtraction.md#role-sets)), and `previous()` to the start of the current block, or of the previous one when already there.

`escapable` lists elements, from `escapableRoles` (`aside`, `figure`, `list`, `panelGroup`, `table`), that `next()` and `previous()` treat as one unit. Their parts, such as a table's rows and cells or a list's items, are never units of their own:

- inside one, `next()` moves to what follows it, and `previous()` to what precedes it;
- moving into one, in either direction, lands on its start;
- nested in another listed element, it's left first, and the outermost one is entered.

```typescript
await navigator.submitPreferences(new SpeechPreferences({ escapable: ["table", "list"] }));
navigator.next(); // from a table cell, to what follows the table
```

A footnote read at its reference, inside a table, is part of the table, and with `aside` listed, an element of its own: `next()` leaves the note and goes on with the cell.

## Voice

```typescript
voice?: string | Record<string, string>; // a voice id for all content, or one per language, default none
```

The voice of every utterance without its own [`voice`](Playback.md#speaking-an-utterance-with-its-own-voice), for content loaded via `loadContent()` and `loadGndContent()` alike. A voice id is a voice's `voiceURI`, or its `identifier` for a server voice, as `getVoiceId(voice)` returns it. A record picks it by the utterance's `language`, keys matching like `languageOverrides`: by primary subtag, an exact tag winning over it. A `language` without a region, e.g. `en`, that isn't one of [`languages`](Playback.md#languages) takes the voice of the content's first region of it, e.g. `en-GB`. It keeps the defaults' voice for each tag it has none for, while a single voice replaces them. A voice the engine doesn't have, e.g. one saved in another browser, is skipped. The voices the navigator picks for each language (see [Playback](Playback.md#speaking-in-an-utterances-own-content-language)) are its defaults, under the language's tag when the voice is of its region, else under its primary subtag: `fr-CA` content with a `fr-CA` voice gets it over a `fr` preference, and with only `fr-FR` voices gets the `fr` preference. A `fr` preference for a `fr-CA` voice speaks `fr-CA` content too.

`navigator.settings.voice` is the voice each of the navigator's [`languages`](Playback.md#languages) and the loaded content's is spoken with: the preference merged over the picks, e.g. `{ en: "alba-en-US", fr: "lea-fr-FR" }`. A preference voice the engine doesn't have shows the picked one instead, while the preference keeps it for wherever it's available. Its `"voiceschanged"` event fires when those voices change, e.g. once they're picked.

```typescript
await navigator.submitPreferences(new SpeechPreferences({ voice: "Samantha" }));
await navigator.submitPreferences(new SpeechPreferences({ voice: { en: "Samantha", fr: "Thomas" } }));
```

Changing it reloads the queue with the new voices, resuming at the same utterance during playback, without re-extracting. `getContentQueue()` returns the utterances with their voice.

## `format` / `interruptions`

Set once via `submitPreferences()` instead of on every `extractUtterances()` call:

```typescript
format?: "plain" | "ssml";     // default "plain"
interruptions?: Partial<Record<GndRole, "never" | "inline" | "after">>; // default each "after", see interruptionRoles
```

`interruptions` applies under every `verbosity`, `"custom"` or not.

## Constants

The values the editor's handles check against, exported for building UIs without a navigator:

```typescript
verbosityPresets;   // ["none", "few", "some", "most", "custom"]
languageModes;      // ["none", "block-level", "always"]
segmentationModes;  // ["structure", "sentence"]
autoPauseScopes;    // ["none", "utterance", "block"]
navigationSteps;    // ["utterance", "block"]
extractionFormats;  // ["plain", "ssml"]
interruptionValues; // ["never", "inline", "after"]

pauseDurationRangeConfig; // { range: [0, 5000], step: 100 }
rateRangeConfig;          // { range: [0.1, 10], step: 0.1 }
pitchRangeConfig;         // { range: [0, 2], step: 0.1 }
volumeRangeConfig;        // { range: [0, 1], step: 0.05 }
```

`extractionPreferenceKeys` lists the extraction group: `format`, `interruptions`, `verbosity`, `skip`, `contextualize`, `language`, `languageOverrides`, `segmentation`, `reconstruct`.
