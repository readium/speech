import "../domSetup.js";
import test from "ava";
import { parseMarkup } from "@readium/guided-navigation";
import { GuidedNavigationObject, TABLE_ROWSPAN } from "@readium/shared";
import { FallbackSpeechEngine, ReadiumSpeechNavigator, ReadiumSpeechVoice, SpeechPreferences } from "../../build/index.js";
import { MockEngine, settled } from "./mockEngine.js";
import { FakeEngine, FakeFallbackProvider, FakePrimaryProvider, stubOnLine } from "../Fallback/testUtils.js";

const gnd = (json: unknown[]): GuidedNavigationObject[] => GuidedNavigationObject.deserializeArray(json)!;

const listTree = gnd([{ role: ["list"], text: { language: "en", plain: "Hello world." } }]);

const twoParagraphTree = gnd([
  { role: ["paragraph"], text: { language: "en", plain: "First." } },
  { role: ["paragraph"], text: { language: "en", plain: "Second." } },
]);

// "few" skips the aside entirely; "most" doesn't — shifts every later index.
const asideThenParagraphsTree = gnd([
  { role: ["aside"], text: { language: "en", plain: "An aside." } },
  { role: ["paragraph"], text: { language: "en", plain: "First." } },
  { role: ["paragraph"], text: { language: "en", plain: "Second." } },
]);

test("navigator defaults to 'few' verbosity when none is set", (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  t.is(navigator.settings.verbosity, "few");
});

const tableTree = gnd([
  {
    role: ["table"],
    children: [
      {
        role: ["row"],
        children: [{ role: ["cell"], text: { language: "en", plain: "Cell." } }],
      },
    ],
  },
]);

test("table contextualization is inline at 'few', block from 'some' on", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "few" }));
  await navigator.loadGndContent(tableTree);
  t.deepEqual(navigator.getContentQueue(), [{ language: "en", plain: "Table. 1 line. 1 column." }]);

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "some" }));
  t.deepEqual(navigator.getContentQueue(), [
    { language: "en", plain: "Table. 1 line. 1 column." },
    { language: "en", plain: "Row: 1" },
    { language: "en", plain: "Cell." },
    { language: "en", plain: "End of the table." },
  ]);

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  t.deepEqual(navigator.getContentQueue(), [
    { language: "en", plain: "Table. 1 line. 1 column." },
    { language: "en", plain: "Row: 1" },
    { language: "en", plain: "Cell." },
    { language: "en", plain: "End of the table." },
  ]);
});

test("submitPreferences re-extracts content loaded via loadGndContent", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(listTree);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  t.deepEqual(navigator.getContentQueue(), [
    { language: "en", plain: "Start of the list." },
    { language: "en", plain: "Hello world." },
    { language: "en", plain: "End of the list." },
  ]);
});

test("substitutions from the configuration apply to content loaded via loadGndContent", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { substitutions: { "fig.": "figure", "(r)": null } });
  await navigator.loadGndContent(gnd([{ role: ["paragraph"], text: { plain: "See fig. 2 (r) at 1/2 size." } }]));
  t.deepEqual(navigator.getContentQueue().map((u) => u.plain), ["See figure 2 (r) at ½ size."]);
});

test("submitPreferences re-extracts when reconstruct changes, joining a sentence split across blocks", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { segmentation: "sentence" } });
  await navigator.loadGndContent(
    gnd([{ role: ["paragraph"], text: { plain: "This sentence continues" } }, { role: ["paragraph"], text: { plain: "across two paragraphs." } }]),
  );
  t.deepEqual(navigator.getContentQueue().map((u) => u.plain), ["This sentence continues", "across two paragraphs."]);
  await navigator.submitPreferences(new SpeechPreferences({ reconstruct: true }));
  t.deepEqual(navigator.getContentQueue().map((u) => u.plain), ["This sentence continues across two paragraphs."]);
});

test("submitPreferences doesn't re-extract when reconstruct changes in structure segmentation", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(twoParagraphTree);
  const loads = engine.loadUtterancesStartIndexCalls.length;
  await navigator.submitPreferences(new SpeechPreferences({ reconstruct: true }));
  t.is(engine.loadUtterancesStartIndexCalls.length, loads);
});

test("submitPreferences re-extracts when languageOverrides changes, not when it's resubmitted equal", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(listTree);
  await navigator.submitPreferences(new SpeechPreferences({ languageOverrides: { en: "fr" } }));
  t.deepEqual(navigator.getContentQueue(), [{ language: "fr", plain: "Hello world." }]);

  const loads = engine.loadUtterancesStartIndexCalls.length;
  await navigator.submitPreferences(new SpeechPreferences({ languageOverrides: { en: "fr" } }));
  t.is(engine.loadUtterancesStartIndexCalls.length, loads);
});

// .serial: this and the next three tests all exercise submitPreferences()'s
// console.warn side effect (an extraction-affecting change with no GND
// source) — now that submitPreferences() is async, letting them run
// concurrently lets one test's warning land in another's mocked console.warn.
test.serial("submitPreferences is a no-op on content loaded via plain loadContent", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello world.", language: "en" }]);
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  t.deepEqual(navigator.getContentQueue(), [{ plain: "Hello world.", language: "en" }]);
});

test.serial("submitPreferences warns when an extraction-affecting preference has no source to re-extract from", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello world.", language: "en" }]);
  await settled();

  const calls: unknown[][] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => calls.push(args);
  try {
    await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  } finally {
    console.warn = original;
  }
  t.is(calls.length, 1);
  t.true(String(calls[0][0]).includes("no effect on content loaded via loadContent()"));
});

test.serial("submitPreferences does not warn when no content has been loaded yet", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);

  const calls: unknown[][] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => calls.push(args);
  try {
    await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  } finally {
    console.warn = original;
  }
  t.is(calls.length, 0);
});

test.serial("submitPreferences does not warn for prosody-only preferences on plain loadContent", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello world.", language: "en" }]);
  await settled();

  const calls: unknown[][] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => calls.push(args);
  try {
    await navigator.submitPreferences(new SpeechPreferences({ rate: 1.5 }));
  } finally {
    console.warn = original;
  }
  t.is(calls.length, 0);
});

test.serial("settings/preferencesEditor reflect submitted preferences", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  t.is(navigator.settings.verbosity, "few");
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  t.is(navigator.settings.verbosity, "most");
  t.is(navigator.preferencesEditor.verbosity.effectiveValue, "most");
});

test("editing the preferencesEditor without submitting does not affect the navigator's settings", (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.preferencesEditor.verbosity.value = "most";
  // Staged on the editor's own (cloned) preferences...
  t.is(navigator.preferencesEditor.preferences.verbosity, "most");
  // ...but not committed to the navigator until submitPreferences() is called.
  t.is(navigator.settings.verbosity, "few");
});

test("editing the preferencesEditor without submitting does not leak into a later, unrelated submitPreferences call", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.preferencesEditor.pauseDuration.value = 500;
  await navigator.submitPreferences(new SpeechPreferences({ rate: 1.5 }));
  t.is(navigator.settings.rate, 1.5);
  t.is(navigator.settings.pauseDuration, 300);
});

test("constructing a navigator pushes the default rate/pitch/volume to the engine", (t) => {
  const engine = new MockEngine();
  new ReadiumSpeechNavigator(engine);
  t.is(engine.rate, 1);
  t.is(engine.pitch, 1);
  t.is(engine.volume, 1);
});

test("submitPreferences pushes rate/pitch/volume to the engine", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ rate: 1.5, pitch: 0.5, volume: 0.2 }));
  t.is(engine.rate, 1.5);
  t.is(engine.pitch, 0.5);
  t.is(engine.volume, 0.2);
  t.is(navigator.settings.rate, 1.5);
  t.is(navigator.preferencesEditor.rate.effectiveValue, 1.5);
});

test("defaults are configurable via the constructor and pushed to the engine on construction", (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { defaults: { rate: 1.5, verbosity: "most" } });
  t.is(engine.rate, 1.5);
  t.is(navigator.settings.rate, 1.5);
  t.is(navigator.settings.verbosity, "most");
});

test("an out-of-range constructor default falls back to the literal default", (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { defaults: { rate: 999 } });
  t.is(engine.rate, 1);
  t.is(navigator.settings.rate, 1);
});

test("initial preferences are configurable via the constructor", (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { rate: 2 } });
  t.is(engine.rate, 2);
  t.is(navigator.settings.rate, 2);
});

test("pauseDuration delays the next speak() call", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ pauseDuration: 60 }));

  const before = Date.now();
  engine.emit({ type: "end" });
  t.is(engine.speakCalls.length, 0, "speak() must not fire synchronously when a pause is configured");

  await new Promise((resolve) => setTimeout(resolve, 120));
  t.is(engine.speakCalls.length, 1);
  t.true(engine.speakCalls[0] - before >= 50);
});

const paragraphWithLanguages = (ssml: string, plain: string) =>
  gnd([{ role: ["paragraph"], text: { language: "en", plain, ssml } }]);

test("pauseDuration doesn't apply in the middle of a sentence cut on a change of language", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "always", pauseDuration: 60 } });
  await navigator.loadGndContent(
    paragraphWithLanguages('He said <lang xml:lang="fr">bonjour</lang> to me.', "He said bonjour to me."),
  );
  t.deepEqual(navigator.getContentQueue()?.map((utterance) => utterance.plain), ["He said", "bonjour", "to me."]);

  engine.emit({ type: "end" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  t.is(engine.speakCalls.length, 1);
});

test("pauseDuration doesn't apply where a sentence after another is cut on a change of language", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "always", segmentation: "structure", pauseDuration: 60 } });
  await navigator.loadGndContent(
    paragraphWithLanguages('He arrived. Then he said <lang xml:lang="fr">bonjour</lang> to all.', "He arrived. Then he said bonjour to all."),
  );
  t.deepEqual(navigator.getContentQueue()?.map((utterance) => utterance.plain), ["He arrived. Then he said", "bonjour", "to all."]);

  engine.emit({ type: "end" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  t.is(engine.speakCalls.length, 1);
});

test("autoPause \"utterance\" doesn't pause in the middle of a sentence cut on a change of language", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "always", autoPause: "utterance", segmentation: "sentence" } });
  await navigator.loadGndContent(
    paragraphWithLanguages('He said <lang xml:lang="fr">bonjour</lang> to me. Then he left.', "He said bonjour to me. Then he left."),
  );
  t.deepEqual(navigator.getContentQueue()?.map((utterance) => utterance.plain), ["He said", "bonjour", "to me.", "Then he left."]);
  const pauses: number[] = [];
  navigator.on("pause", () => pauses.push(engine.getCurrentUtteranceIndex()));

  for (let i = 0; i < 3; i++) {
    engine.emit({ type: "end" });
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  t.deepEqual(pauses, [2], "pauses only after \"to me.\", the end of the sentence");
});

test("pauseDuration still applies where a change of language ends a sentence", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "always", pauseDuration: 60 } });
  await navigator.loadGndContent(
    paragraphWithLanguages(
      'It is stored. <lang xml:lang="fr">Les systèmes diffèrent.</lang> For some domains.',
      "It is stored. Les systèmes diffèrent. For some domains.",
    ),
  );
  t.deepEqual(navigator.getContentQueue()?.map((utterance) => utterance.plain), [
    "It is stored.",
    "Les systèmes diffèrent.",
    "For some domains.",
  ]);

  engine.emit({ type: "end" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  t.is(engine.speakCalls.length, 0);
  await new Promise((resolve) => setTimeout(resolve, 120));
  t.is(engine.speakCalls.length, 1);
});

test("a zero pauseDuration still yields to the event loop, but resolves on the next tick", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ pauseDuration: 0 }));

  engine.emit({ type: "end" });
  t.is(engine.speakCalls.length, 0, "still async even at 0ms — setTimeout, not a synchronous call");

  await new Promise((resolve) => setTimeout(resolve, 0));
  t.is(engine.speakCalls.length, 1);
});

test("content ending naturally resets to utterance 0, so a later play() restarts instead of replaying the last utterance", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();

  engine.setCurrentUtteranceIndex(1); // playback reached the last utterance
  engine.emit({ type: "end" });

  t.is(engine.getCurrentUtteranceIndex(), 0);

  navigator.play();
  t.is(engine.speakCalls.length, 1, "play() from idle calls speak() to restart");
});

test("pause during the pauseDuration gap continues with the next utterance on play()", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();
  engine.emit({ type: "ready" });
  await navigator.submitPreferences(new SpeechPreferences({ pauseDuration: 60 }));
  const pauses: string[] = [];
  navigator.on("pause", () => pauses.push("pause"));

  navigator.play();
  engine.emit({ type: "end" });
  navigator.pause();

  t.is(navigator.getState(), "paused");
  t.is(engine.pauseCalls, 0, "the engine has nothing to pause between utterances");
  t.deepEqual(pauses, ["pause"]);

  await new Promise((resolve) => setTimeout(resolve, 120));
  t.is(engine.speakCalls.length, 1, "the pending advance was cancelled");

  navigator.play();
  t.is(navigator.getState(), "playing");
  t.is(engine.resumeCalls, 0);
  t.is(engine.speakCalls.length, 2);
  t.is(engine.getCurrentUtteranceIndex(), 1);
});

test("next() while paused during the pauseDuration gap is the utterance spoken on play()", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
    { plain: "Third.", language: "en" },
  ]);
  await settled();
  engine.emit({ type: "ready" });
  await navigator.submitPreferences(new SpeechPreferences({ pauseDuration: 60 }));

  navigator.play();
  engine.emit({ type: "end" });
  navigator.pause();
  navigator.next();

  navigator.play();
  t.is(engine.speakCalls.length, 2);
  t.is(engine.getCurrentUtteranceIndex(), 1);
});

test("pause mid-utterance pauses and resumes the engine", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();
  engine.emit({ type: "ready" });

  navigator.play();
  navigator.pause();
  t.is(engine.pauseCalls, 1);

  navigator.play();
  t.is(engine.resumeCalls, 1);
  t.is(engine.speakCalls.length, 1, "resumed, not re-spoken");
});

test("autoPause 'utterance' fully pauses instead of continuing automatically", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ autoPause: "utterance" }));

  engine.emit({ type: "end" });
  t.is(navigator.getState(), "paused");
  t.is(engine.speakCalls.length, 0, "no automatic continuation while auto-paused");

  await new Promise((resolve) => setTimeout(resolve, 50));
  t.is(engine.speakCalls.length, 0, "still paused after a delay — this isn't pauseDuration");

  navigator.play();
  t.is(navigator.getState(), "playing");
  t.is(engine.speakCalls.length, 1);
  t.is(engine.getCurrentUtteranceIndex(), 1);
});

test("autoPause 'block' does not pause when the next utterance doesn't start a new block", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Still the same block.", language: "en" },
  ]);
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ autoPause: "block", pauseDuration: 0 }));

  engine.emit({ type: "end" });
  t.is(engine.speakCalls.length, 0, "still async — setTimeout, not a synchronous call");
  t.not(navigator.getState(), "paused", "no block boundary here, so autoPause never triggers");

  await new Promise((resolve) => setTimeout(resolve, 0));
  t.is(engine.speakCalls.length, 1, "continues automatically, delayed only by pauseDuration");
});

test("autoPause 'block' pauses when the next utterance starts a new block", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(twoParagraphTree);
  await navigator.submitPreferences(new SpeechPreferences({ autoPause: "block" }));

  engine.emit({ type: "end" });
  t.is(navigator.getState(), "paused");
  t.is(engine.speakCalls.length, 0);

  navigator.play();
  t.is(engine.speakCalls.length, 1);
  t.is(engine.getCurrentUtteranceIndex(), 1);
});

test("jumping while auto-paused resumes at the jumped-to index, not the original one", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
    { plain: "Third.", language: "en" },
  ]);
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ autoPause: "utterance" }));

  engine.emit({ type: "end" }); // finishes index 0, auto-pauses before index 1
  t.is(navigator.getState(), "paused");

  navigator.jumpTo(2, false);
  navigator.play();
  t.is(engine.speakCalls.length, 1);
  t.is(engine.getCurrentUtteranceIndex(), 2);
});

test("changing voice while auto-paused resumes at the withheld utterance, not the finished one", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ autoPause: "utterance" }));

  engine.emit({ type: "end" }); // finishes index 0, auto-pauses before index 1
  await navigator.submitPreferences(new SpeechPreferences({ voice: "Samantha" }));
  engine.emit({ type: "ready" });
  t.is(navigator.getState(), "paused");

  navigator.play();
  t.is(engine.speakCalls.length, 1);
  t.is(engine.getCurrentUtteranceIndex(), 1);
});

test("an extraction-affecting change while auto-paused resumes at the withheld utterance, not the finished one", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(asideThenParagraphsTree);
  await navigator.submitPreferences(new SpeechPreferences({ autoPause: "utterance" }));

  engine.emit({ type: "end" }); // finishes "First.", auto-pauses before "Second."
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  engine.emit({ type: "ready" });
  t.is(navigator.getState(), "paused");

  navigator.play();
  const expectedIndex = navigator.getContentQueue().findIndex((u) => u.plain === "Second.");
  t.is(engine.speakCalls.length, 1);
  t.is(engine.getCurrentUtteranceIndex(), expectedIndex);
});

test("changing voice again before the reload is ready still resumes where playback was", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
    { plain: "Third.", language: "en" },
  ]);
  await settled();
  engine.emit({ type: "ready" });
  navigator.play();
  navigator.jumpTo(2, true);

  await navigator.submitPreferences(new SpeechPreferences({ voice: "Samantha" }));
  await navigator.submitPreferences(new SpeechPreferences({ voice: "Daniel" })); // before "ready"
  engine.emit({ type: "ready" });

  t.is(navigator.getState(), "playing");
  t.is(engine.getCurrentUtteranceIndex(), 2);
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Daniel", "Daniel", "Daniel"]);
});

test("an extraction-affecting change before the previous reload is ready still resumes paused at the same content", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(asideThenParagraphsTree);
  engine.emit({ type: "ready" });
  navigator.play();
  navigator.jumpTo(1, true); // "Second." under "few"
  navigator.pause();

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "some" })); // before "ready"
  engine.emit({ type: "ready" });

  t.is(navigator.getState(), "paused");
  const expectedIndex = navigator.getContentQueue().findIndex((u) => u.plain === "Second.");
  t.is(engine.getCurrentUtteranceIndex(), expectedIndex);
});

test("prosody-only submitPreferences mid-playback does not reload the queue", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(twoParagraphTree);
  engine.emit({ type: "ready" });
  navigator.play();

  engine.emit({ type: "end" }); // schedules a delayed speak()
  await navigator.submitPreferences(new SpeechPreferences({ rate: 1.5 }));
  t.is(engine.stopCalls, 0);
  t.is(navigator.getState(), "playing");

  await new Promise((resolve) => setTimeout(resolve, 350));
  t.is(engine.speakCalls.length, 2, "the pre-existing timer still fires normally");
});

test("extraction-affecting submitPreferences mid-playback cancels speech and the pending timer", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(twoParagraphTree);
  engine.emit({ type: "ready" });
  navigator.play();

  engine.emit({ type: "end" }); // schedules a delayed speak()
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  t.is(engine.stopCalls, 1);

  await new Promise((resolve) => setTimeout(resolve, 350));
  t.is(engine.speakCalls.length, 1, "no stale speak() from the pre-reload timer");
});

test("an extraction-affecting change mid-playback resumes at the same content, not index 0", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(asideThenParagraphsTree);
  engine.emit({ type: "ready" });
  navigator.play();
  navigator.jumpTo(1, true); // "Second." under "few" (aside skipped, indices 0/1)

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" })); // aside no longer skipped, shifts indices
  engine.emit({ type: "ready" });

  t.is(navigator.getState(), "playing");
  const expectedIndex = navigator.getContentQueue().findIndex((u) => u.plain === "Second.");
  t.true(expectedIndex > 1, "the aside now takes up earlier slots");
  t.is(engine.getCurrentUtteranceIndex(), expectedIndex);
});

test("an extraction-affecting change mid-pause resumes paused at the same content", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(asideThenParagraphsTree);
  engine.emit({ type: "ready" });
  navigator.play();
  navigator.jumpTo(1, true);
  navigator.pause();

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  engine.emit({ type: "ready" });

  t.is(navigator.getState(), "paused");
  const expectedIndex = navigator.getContentQueue().findIndex((u) => u.plain === "Second.");
  t.is(engine.getCurrentUtteranceIndex(), expectedIndex);
});

test("play() after an extraction-affecting change mid-pause speaks the resumed content instead of resuming the reloaded engine", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(asideThenParagraphsTree);
  engine.emit({ type: "ready" });
  navigator.play();
  navigator.jumpTo(1, true);
  navigator.pause();

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  engine.emit({ type: "ready" });
  const speakCallsBefore = engine.speakCalls.length;

  navigator.play();

  t.is(engine.resumeCalls, 0);
  t.is(engine.speakCalls.length, speakCallsBefore + 1);
  const expectedIndex = navigator.getContentQueue().findIndex((u) => u.plain === "Second.");
  t.is(engine.getCurrentUtteranceIndex(), expectedIndex);
});

test("resuming falls back to the nearest earlier node still present when the current one got skipped", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(asideThenParagraphsTree);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" })); // aside included
  engine.emit({ type: "ready" });
  navigator.play();
  navigator.jumpTo(0, true); // the aside's own utterance

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "few" })); // aside skipped again
  engine.emit({ type: "ready" });

  t.is(navigator.getState(), "playing");
  t.is(engine.getCurrentUtteranceIndex(), 0, "falls back to the start — nothing earlier to land on");
});

const rowheaderSpanningTwoRowsTree = gnd([
  {
    role: ["table"],
    children: [
      {
        role: ["row"],
        children: [
          { role: ["rowheader"], text: { language: "en", plain: "Bakery" }, [TABLE_ROWSPAN]: 2 },
          { role: ["cell"], text: { language: "en", plain: "Bread" } },
        ],
      },
      { role: ["row"], children: [{ role: ["cell"], text: { language: "en", plain: "Cake" } }] },
    ],
  },
]);

test("an extraction-affecting change while a rowheader is read in its second row resumes in that row", async (t) => {
  const queue = ["Table. 2 lines. 2 columns.", "Row: 1", "Bakery", "Bread", "Row: 2", "Bakery", "Cake", "End of the table."];
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "some" }));
  await navigator.loadGndContent(rowheaderSpanningTwoRowsTree);
  engine.emit({ type: "ready" });
  navigator.play();
  t.deepEqual(navigator.getContentQueue().map((u) => u.plain), queue);
  navigator.jumpTo(5, true);

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  engine.emit({ type: "ready" });

  t.deepEqual(navigator.getContentQueue().map((u) => u.plain), queue);
  t.is(engine.getCurrentUtteranceIndex(), 5);
});

// `<table><tr><th scope="row" rowspan="2">Bakery</th><td></td></tr><tr><td>Cake</td></tr></table>`: the blank cell is dropped.
const rowheaderOverBlankRowTree = gnd([
  {
    role: ["table"],
    children: [
      { role: ["row"], children: [{ role: ["rowheader"], text: { language: "en", plain: "Bakery" }, [TABLE_ROWSPAN]: 2 }] },
      { role: ["row"], children: [{ role: ["cell"], text: { language: "en", plain: "Cake" } }] },
    ],
  },
]);

test("turning row announcements on while a rowheader is read right after its first reading resumes on that second reading", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "custom", contextualize: [] }));
  await navigator.loadGndContent(rowheaderOverBlankRowTree);
  engine.emit({ type: "ready" });
  navigator.play();
  t.deepEqual(navigator.getContentQueue().map((u) => u.plain), ["Bakery", "Bakery", "Cake"]);
  navigator.jumpTo(1, true);

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "custom", contextualize: ["row"] }));
  engine.emit({ type: "ready" });

  t.deepEqual(navigator.getContentQueue().map((u) => u.plain), ["Row: 1", "Bakery", "Row: 2", "Bakery", "Cake"]);
  t.is(engine.getCurrentUtteranceIndex(), 3);
});

test("setContentQueue does not call engine.stop() when the navigator is idle", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello world.", language: "en" }]);
  await settled();
  t.is(engine.stopCalls, 0);
});

test("engine 'start' also emits a synthesized 'boundary' with name 'structure' (structure segmentation, the default), before 'start' itself", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello world.", language: "en", locate: { cssSelector: "p" } }]);
  await settled();

  const seen: string[] = [];
  navigator.on("boundary", (event) => seen.push(`boundary:${event.detail.name}`));
  navigator.on("start", () => seen.push("start"));

  engine.emit({ type: "start", detail: { voice: null } });

  t.deepEqual(seen, ["boundary:structure", "start"]);
});

test("engine 'start' is re-emitted with its detail, reporting the voice used", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello world.", language: "en" }]);
  await settled();
  const voice: ReadiumSpeechVoice = { source: "browser", label: "Voice", name: "Voice", originalName: "Voice", language: "en-US", voiceURI: "voice-en-US" };

  let detail: any;
  navigator.on("start", (event) => { detail = event.detail; });
  engine.emit({ type: "start", detail: { voice } });

  t.is(detail?.voice, voice);
});

function captureLastBoundary(navigator: ReadiumSpeechNavigator): { detail?: any } {
  const captured: { detail?: any } = {};
  navigator.on("boundary", (event) => {
    if (event.detail?.name !== "word") captured.detail = event.detail;
  });
  return captured;
}

test("synthesized 'boundary' carries the utterance's own locate in structure mode", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello world.", language: "en", locate: { cssSelector: "p" } }]);
  await settled();
  const captured = captureLastBoundary(navigator);

  engine.emit({ type: "start", detail: { voice: null } });

  t.is(captured.detail.name, "structure");
  t.deepEqual(captured.detail.locate, [{ cssSelector: "p" }]);
});

test("synthesized 'boundary' carries one locate per offsets piece in sentence mode", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { segmentation: "sentence" } });
  navigator.loadContent([{
    plain: "Hello world.",
    language: "en",
    locate: { cssSelector: "p" },
    offsets: [
      { start: 0, end: 6, locate: { cssSelector: "p", text: { highlight: "Hello " } } },
      { start: 6, end: 12, locate: { cssSelector: "p", text: { highlight: "world." } } },
    ],
  }]);
  await settled();
  const captured = captureLastBoundary(navigator);

  engine.emit({ type: "start", detail: { voice: null } });

  t.is(captured.detail.name, "sentence");
  t.is(captured.detail.locate.length, 2);
});

test("synthesized 'boundary' is not emitted for an utterance with nothing to locate", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Some synthesized announcement." }]);
  await settled();

  let fired = false;
  navigator.on("boundary", () => { fired = true; });

  engine.emit({ type: "start", detail: { voice: null } });

  t.false(fired);
});

test("skipping to another utterance while paused also emits the synthesized 'boundary'", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en", locate: { cssSelector: "p:nth-child(1)" } },
    { plain: "Second.", language: "en", locate: { cssSelector: "p:nth-child(2)" } },
  ]);
  await settled();
  engine.emit({ type: "ready" });
  navigator.play();
  navigator.pause();
  const captured = captureLastBoundary(navigator);

  navigator.next();

  t.is(captured.detail.name, "structure");
  t.deepEqual(captured.detail.locate, [{ cssSelector: "p:nth-child(2)" }]);
});

test("voice stamps loadContent() utterances without their own voice, a record by their language", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { fr: "Thomas", "en-GB": "Daniel" } } });
  navigator.loadContent([
    { plain: "Bonjour.", language: "fr-FR" },
    { plain: "Hello.", language: "en-GB" },
    { plain: "Hi.", language: "en-US" },
    { plain: "Salut.", language: "fr", voice: "Amelie" },
    { plain: "No language." },
  ]);
  await settled();
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Thomas", "Daniel", undefined, "Amelie", undefined]);
});

test("a single voice stamps every utterance without its own, announcements included", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: "Samantha", verbosity: "most" } });
  await navigator.loadGndContent(listTree);
  t.deepEqual(navigator.getContentQueue().map((u) => u.voice), ["Samantha", "Samantha", "Samantha"]);
});

test("changing voice re-stamps the loaded queue without re-extracting, resuming at the current utterance", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "One.", language: "fr" }, { plain: "Two.", language: "fr" }]);
  await settled();
  engine.emit({ type: "ready" });
  navigator.play();
  engine.emit({ type: "end" });
  await new Promise((resolve) => setTimeout(resolve, 350));

  await navigator.submitPreferences(new SpeechPreferences({ voice: { fr: "Thomas" } }));
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Thomas", "Thomas"]);
  t.is(engine.loadUtterancesStartIndexCalls.at(-1), 1);

  const loads = engine.loadUtterancesStartIndexCalls.length;
  await navigator.submitPreferences(new SpeechPreferences({ voice: { fr: "Thomas" } }));
  t.is(engine.loadUtterancesStartIndexCalls.length, loads, "an equal voice doesn't reload");
});

// German text wrongly declared English, with a genuinely French paragraph
const mixedLanguageTree = gnd([
  { role: ["paragraph"], text: { language: "en", plain: "Es war einmal." } },
  { role: ["paragraph"], text: { language: "fr", plain: "Il était une fois." } },
  { role: ["paragraph"], text: { plain: "Undeclared." } },
]);

test("language: none speaks every utterance in the content's language, which a voice record follows", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "none", voice: { en: "Karen", fr: "Thomas" } } });
  await navigator.loadGndContent(mixedLanguageTree, { language: "en-AU" });
  t.deepEqual(engine.loadedUtterances.map((u) => u.language), ["en-AU", "en-AU", "en-AU"]);
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Karen", "Karen", "Karen"]);
});

test("language: none without the content's language leaves utterances without one", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "none" } });
  await navigator.loadGndContent(mixedLanguageTree);
  t.deepEqual(engine.loadedUtterances.map((u) => u.language), [undefined, undefined, undefined]);
});

test("other language modes keep declared languages, the content's going to utterances without one", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "block-level" } });
  await navigator.loadGndContent(mixedLanguageTree, { language: "de" });
  t.deepEqual(engine.loadedUtterances.map((u) => u.language), ["en", "fr", "de"]);
});

test("sentence segmentation gives the content's language to undeclared sentences, not English", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { segmentation: "sentence", voice: { de: "Anna", en: "Karen" } } });
  const tree = gnd([{ role: ["paragraph"], children: [{ text: { plain: "Es war " } }, { text: { plain: "einmal. Ein König." } }] }]);
  await navigator.loadGndContent(tree, { language: "de" });
  t.deepEqual(engine.loadedUtterances.map((u) => [u.plain, u.language, u.voice]), [["Es war einmal.", "de", "Anna"], ["Ein König.", "de", "Anna"]]);
});

test("a malformed content language doesn't stop sentence segmentation", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { segmentation: "sentence" } });
  await navigator.loadGndContent(gnd([{ role: ["paragraph"], text: { plain: "Hello world. Goodbye." } }]), { language: "en_US" });
  t.deepEqual(engine.loadedUtterances.map((u) => u.plain), ["Hello world.", "Goodbye."]);
});

test("with language: none, sentences are segmented in the content's language", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { segmentation: "sentence", language: "none" } });
  await navigator.loadGndContent(gnd([{ role: ["paragraph"], text: { language: "en", plain: "Das steht im Buch, vgl. Kapitel zwei." } }]), { language: "de" });
  t.deepEqual(engine.loadedUtterances.map((u) => u.plain), ["Das steht im Buch, vgl. Kapitel zwei."], "vgl. is a German abbreviation, not an ending");
  t.deepEqual(engine.loadedUtterances.map((u) => u.language), ["de"]);
});

test("languageOverrides applies to the content's language", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { language: "none" } });
  await navigator.loadGndContent(mixedLanguageTree, { language: "en" });
  await navigator.submitPreferences(new SpeechPreferences({ languageOverrides: { en: "de" } }));
  t.deepEqual(engine.loadedUtterances.map((u) => u.language), ["de", "de", "de"]);
});

test("loadContent() gives the content's language to utterances without one", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { en: "Karen" } } });
  navigator.loadContent([{ plain: "Hello." }, { plain: "Bonjour.", language: "fr" }], { language: "en-AU" });
  await settled();
  t.deepEqual(engine.loadedUtterances.map((u) => u.language), ["en-AU", "fr"]);
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Karen", undefined]);
});

const listedVoice = (name: string, language: string, boundary = true): ReadiumSpeechVoice => ({
  source: "json", label: name, name, originalName: name, language, voiceURI: `${name}-${language}`,
  ...(boundary ? {} : { controls: { boundary: false } }),
}) as ReadiumSpeechVoice;

const alba = listedVoice("Alba", "en-US");
const nora = listedVoice("Nora", "en-US", false);
const lea = listedVoice("Lea", "fr-FR");
const amelie = listedVoice("Amelie", "fr-FR", false);
const thomas = listedVoice("Thomas", "fr-FR");
const chantal = listedVoice("Chantal", "fr-CA");

class VoicedMockEngine extends MockEngine {
  constructor(public listed: ReadiumSpeechVoice[]) {
    super();
  }
  async getAvailableVoices(): Promise<ReadiumSpeechVoice[]> {
    return this.listed;
  }
}

test("settings.voice has a voice picked for each of the content's languages", async (t) => {
  const navigator = new ReadiumSpeechNavigator(new VoicedMockEngine([alba, lea]), { languages: ["en", "fr"] });
  await settled();

  t.deepEqual(navigator.settings.voice, { en: "Alba-en-US", fr: "Lea-fr-FR" });
});

test("a preference's voice wins over the pick for its language, unless the engine doesn't have it", async (t) => {
  const engine = new VoicedMockEngine([alba, lea, thomas]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en", "fr"], preferences: { voice: { fr: "Thomas-fr-FR" } } });
  await settled();
  t.deepEqual(navigator.settings.voice, { fr: "Thomas-fr-FR", en: "Alba-en-US" });

  await navigator.submitPreferences(new SpeechPreferences({ voice: { fr: "Unknown" } }));
  t.deepEqual(navigator.settings.voice, { en: "Alba-en-US", fr: "Lea-fr-FR" }, "a voice of another browser shows the one speaking");
  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  await settled();
  t.is(engine.loadedUtterances[0].voice, "Lea-fr-FR");
});

test("content gets the preference's voice by exact tag then primary subtag, else the one picked for its language", async (t) => {
  const engine = new VoicedMockEngine([alba, lea, thomas]);
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { fr: "Thomas-fr-FR" } } });
  navigator.loadContent([{ plain: "Bonjour.", language: "fr-CA" }, { plain: "Hello.", language: "en-GB" }]);
  await settled();

  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Thomas-fr-FR", "Alba-en-US"], "en-GB without an en-GB voice gets an en-US one");
});

test("a voice of the content's region wins over the preference's base language, as an exact tag does", async (t) => {
  const engine = new VoicedMockEngine([lea, chantal, thomas]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["fr-CA"], preferences: { voice: { fr: "Thomas-fr-FR" } } });
  navigator.loadContent([{ plain: "Bonjour.", language: "fr-CA" }, { plain: "Bonjour.", language: "fr-BE" }]);
  await settled();
  t.deepEqual(navigator.settings.voice, { fr: "Thomas-fr-FR", "fr-CA": "Chantal-fr-CA" });
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Chantal-fr-CA", "Thomas-fr-FR"], "fr-BE without a voice of its region falls back to the base language");

  await navigator.submitPreferences(new SpeechPreferences({ voice: { fr: "Thomas-fr-FR", "fr-CA": "Lea-fr-FR" } }));
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Lea-fr-FR", "Thomas-fr-FR"], "an exact tag in the preference wins over the pick");
});

test("an utterance in a language without a region gets the voice of the content in that language's region", async (t) => {
  const engine = new VoicedMockEngine([alba, listedVoice("Daniel", "en-GB")]);
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "custom", contextualize: ["table", "row", "image"] }));
  await navigator.loadGndContent(gnd([
    { role: ["table"], children: [{ role: ["row"], children: [{ role: ["cell"], text: { language: "en-GB", plain: "Cell." } }] }] },
    { role: ["paragraph"], text: { language: "en", plain: "Hello." } },
    {
      role: ["paragraph"],
      text: { language: "en", plain: "A said.", ssml: 'A <readium:image id="i" /> said.' },
      children: [{ role: ["image"], id: "i", imgref: "dot.png", name: "dot" }],
    },
  ]));
  await settled();

  t.deepEqual(engine.loadedUtterances.map((u) => [u.plain, u.language, u.voice]), [
    ["Table. 1 line. 1 column.", "en", "Daniel-en-GB"],
    ["Row: 1", "en", "Daniel-en-GB"],
    ["Cell.", "en-GB", "Daniel-en-GB"],
    ["End of the table.", "en", "Daniel-en-GB"],
    ["Hello.", "en", "Daniel-en-GB"],
    ["A Image with a label: dot said.", "en", "Daniel-en-GB"],
  ]);
});

test("a language without a region gets the voice of the content's region, whatever the voice preference's key order", async (t) => {
  const daniel = listedVoice("Daniel", "en-GB");
  for (const voice of [{ "en-GB": "Daniel-en-GB", "en-US": "Alba-en-US" }, { "en-US": "Alba-en-US", "en-GB": "Daniel-en-GB" }]) {
    const engine = new VoicedMockEngine([alba, daniel]);
    const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice } });
    await navigator.loadGndContent(gnd([
      { role: ["paragraph"], text: { language: "en-GB", plain: "Colour." } },
      { role: ["paragraph"], text: { language: "en", plain: "Hello." } },
    ]));
    await settled();
    t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Daniel-en-GB", "Daniel-en-GB"], JSON.stringify(voice));
  }
});

test("content in a language without a region waits for the voice of the main language's region of it", async (t) => {
  const engine = new VoicedMockEngine([listedVoice("Daniel", "en-GB"), alba]);
  const loads: (string | undefined)[][] = [];
  const loadUtterances = engine.loadUtterances.bind(engine);
  engine.loadUtterances = (contents, startIndex) => {
    loads.push(contents.map((u) => u.voice));
    loadUtterances(contents, startIndex);
  };
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en-GB"] });
  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  await settled();

  t.deepEqual(loads, [["Daniel-en-GB"]]);
});

test("a main language without a region keeps its own voice next to content in a region of it", async (t) => {
  const engine = new VoicedMockEngine([alba, listedVoice("Daniel", "en-GB")]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en"] });
  await navigator.loadGndContent(gnd([
    { role: ["paragraph"], text: { language: "en-GB", plain: "Colour." } },
    { role: ["paragraph"], text: { language: "en", plain: "Hello." } },
  ]));
  await settled();

  t.deepEqual(engine.loadedUtterances.map((u) => [u.plain, u.voice]), [
    ["Colour.", "Daniel-en-GB"],
    ["Hello.", "Alba-en-US"],
  ]);
});

test("a voice chosen for a language speaks its region's content over the pick for that region, not another region's", async (t) => {
  const samantha = listedVoice("Samantha", "en-US");
  const engine = new VoicedMockEngine([alba, samantha, listedVoice("Daniel", "en-GB")]);
  const navigator = new ReadiumSpeechNavigator(engine, {
    languages: ["en"],
    preferences: { verbosity: "custom", contextualize: ["list"], voice: { en: "Samantha-en-US" } },
  });
  await navigator.loadGndContent(gnd([
    { role: ["list"], children: [{ role: ["listItem"], text: { language: "en-US", plain: "One." } }] },
    { role: ["paragraph"], text: { language: "en-GB", plain: "Colour." } },
  ]), { language: "en" });
  await settled();

  t.deepEqual(engine.loadedUtterances.map((u) => [u.plain, u.voice]), [
    ["Start of the list.", "Samantha-en-US"],
    ["One.", "Samantha-en-US"],
    ["End of the list.", "Samantha-en-US"],
    ["Colour.", "Daniel-en-GB"],
  ]);
  t.deepEqual(navigator.settings.voice, { en: "Samantha-en-US", "en-GB": "Daniel-en-GB" });
});

test("settings.voice has a language without a region read with its region's voice under that region only", async (t) => {
  const engine = new VoicedMockEngine([alba, listedVoice("Daniel", "en-GB")]);
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.loadGndContent(gnd([
    { role: ["paragraph"], text: { language: "en", plain: "Hello." } },
    { role: ["paragraph"], text: { language: "en-GB", plain: "Colour." } },
  ]));
  await settled();
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Daniel-en-GB", "Daniel-en-GB"]);
  t.deepEqual(navigator.settings.voice, { "en-GB": "Daniel-en-GB" });
});

test("a voice chosen for a language of another region leaves its region's content the pick for it", async (t) => {
  const engine = new VoicedMockEngine([lea, chantal]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["fr"], preferences: { voice: { fr: "Lea-fr-FR" } } });
  await navigator.loadGndContent(gnd([
    { role: ["paragraph"], text: { language: "fr-CA", plain: "Bonjour." } },
    { role: ["paragraph"], text: { language: "fr", plain: "Salut." } },
  ]), { language: "fr" });
  await settled();

  t.deepEqual(engine.loadedUtterances.map((u) => [u.plain, u.voice]), [
    ["Bonjour.", "Chantal-fr-CA"],
    ["Salut.", "Lea-fr-FR"],
  ]);
});

test("the main language's voice prefers boundary events, the others match its boundary support", async (t) => {
  const engine = new VoicedMockEngine([nora, alba, amelie, lea]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en", "fr"] });
  await settled();
  t.deepEqual(navigator.settings.voice, { en: "Alba-en-US", fr: "Lea-fr-FR" });

  await navigator.submitPreferences(new SpeechPreferences({ voice: { en: "Nora-en-US" } }));
  t.deepEqual(navigator.settings.voice, { en: "Nora-en-US", fr: "Amelie-fr-FR" }, "picked again for a main voice without boundary events");
});

test("without a main language, other languages match the boundary support of the preference's voices", async (t) => {
  const engine = new VoicedMockEngine([alba, nora, lea, amelie]);
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { en: "Nora-en-US" } } });
  navigator.loadContent([{ plain: "Hello.", language: "en" }, { plain: "Bonjour.", language: "fr" }]);
  await settled();
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Nora-en-US", "Amelie-fr-FR"]);

  await navigator.submitPreferences(new SpeechPreferences({ voice: { en: "Alba-en-US" } }));
  await settled();
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Alba-en-US", "Lea-fr-FR"]);
});

test("without a main language, preferred voices of differing boundary support leave other languages preferring boundary events", async (t) => {
  const engine = new VoicedMockEngine([nora, lea, amelie, listedVoice("Anna", "de-DE")]);
  for (const voice of [{ en: "Nora-en-US", de: "Anna-de-DE" }, { de: "Anna-de-DE", en: "Nora-en-US" }]) {
    const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice } });
    navigator.loadContent([{ plain: "Hello.", language: "en" }, { plain: "Bonjour.", language: "fr" }]);
    await settled();
    t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Nora-en-US", "Lea-fr-FR"], JSON.stringify(voice));
  }
});

const serverVoice = (name: string, language: string): ReadiumSpeechVoice => ({
  source: "server", label: name, name, originalName: name, language, identifier: `urn:readium:tts:pocket:${name.toLowerCase()}`,
  quality: "veryHigh", controls: { boundary: false },
}) as ReadiumSpeechVoice;
const estelle = serverVoice("Estelle", "fr-FR");
const frVoice = (navigator: ReadiumSpeechNavigator) => (navigator.settings.voice as Record<string, string> | null)?.fr;

test("other languages' voices come from the same kind of source as the main language's voice", async (t) => {
  const engine = new VoicedMockEngine([alba, nora, amelie, estelle, serverVoice("Anna", "en-US")]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en", "fr"], preferences: { voice: { en: "Nora-en-US" } } });
  await settled();
  t.is(frVoice(navigator), "Amelie-fr-FR", "a browser voice, as the main one, over a better server voice");

  await navigator.submitPreferences(new SpeechPreferences({ voice: { en: "urn:readium:tts:pocket:anna" } }));
  t.is(frVoice(navigator), "urn:readium:tts:pocket:estelle", "a server voice, as the main one");
});

test("without a voice of the main voice's kind of source, another language's voice comes from any", async (t) => {
  const engine = new VoicedMockEngine([nora, estelle]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en", "fr"], preferences: { voice: { en: "Nora-en-US" } } });
  await settled();
  t.is(frVoice(navigator), "urn:readium:tts:pocket:estelle");
});

test("without a main language, other languages' voices come from the kind of source the preference's voices share", async (t) => {
  const engine = new VoicedMockEngine([nora, amelie, estelle, serverVoice("Anna", "en-US"), listedVoice("Hans", "de-DE", false)]);
  for (const [voice, fr] of [
    [{ en: "Nora-en-US" }, "Amelie-fr-FR"],
    [{ en: "urn:readium:tts:pocket:anna" }, "urn:readium:tts:pocket:estelle"],
  ] as const) {
    const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice } });
    navigator.loadContent([{ plain: "Hello.", language: "en" }, { plain: "Bonjour.", language: "fr" }]);
    await settled();
    t.is(engine.loadedUtterances[1].voice, fr, JSON.stringify(voice));
  }
});

test("languageOverrides changes the languages voices are picked for", async (t) => {
  const navigator = new ReadiumSpeechNavigator(new VoicedMockEngine([alba, lea]), { languages: ["en"] });
  await settled();
  await navigator.submitPreferences(new SpeechPreferences({ languageOverrides: { en: "fr" } }));

  t.deepEqual(navigator.settings.voice, { fr: "Lea-fr-FR" });
});

test("a fallback engine taking over doesn't reload the content with other voices", async (t) => {
  const engine = new VoicedMockEngine([alba, lea]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en", "fr"] });
  navigator.loadContent([{ plain: "Hello.", language: "en" }, { plain: "Bonjour.", language: "fr" }]);
  await settled();
  const loads = engine.loadUtterancesStartIndexCalls.length;

  engine.listed = [nora, amelie];
  engine.emit({ type: "enginefallback", detail: { reason: undefined, voice: nora } } as any);
  await settled();
  t.is(engine.loadUtterancesStartIndexCalls.length, loads);
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Alba-en-US", "Lea-fr-FR"]);
});

test("languagefallback fires once for a language the engine has no voice for", async (t) => {
  const engine = new VoicedMockEngine([alba]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en", "de"] });
  const fallbacks: unknown[] = [];
  navigator.on("languagefallback", (event) => fallbacks.push(event.detail));
  await settled();
  t.deepEqual(fallbacks, [], "not for languages picked ahead, only for content");

  navigator.loadContent([{ plain: "Hallo.", language: "de" }, { plain: "Tschüss.", language: "de" }]);
  await settled();
  t.deepEqual(fallbacks, [{ language: "de", reason: "no-matching-voice" }]);
  t.is(engine.loadedUtterances[0].voice, undefined);
});

test("languagefallback waits for the language's voice to be picked", async (t) => {
  const engine = new VoicedMockEngine([alba]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en"] });
  const fallbacks: unknown[] = [];
  navigator.on("languagefallback", (event) => fallbacks.push(event.detail));
  await settled();

  const getAvailableVoices = engine.getAvailableVoices;
  engine.getAvailableVoices = () => Promise.reject(new Error("unavailable"));
  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  await settled();
  t.deepEqual(fallbacks, [], "not while the pick for fr failed");

  engine.getAvailableVoices = getAvailableVoices;
  engine.listed = [alba, lea];
  engine.emit({ type: "voiceschanged" } as any);
  await settled();
  t.is(engine.loadedUtterances[0].voice, "Lea-fr-FR");
  t.deepEqual(fallbacks, []);
});

test("languagefallback fires for a language without a region read with the voice of a region of it the engine lacks", async (t) => {
  const engine = new VoicedMockEngine([lea]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["fr"] });
  const fallbacks: unknown[] = [];
  navigator.on("languagefallback", (event) => fallbacks.push(event.detail));
  navigator.loadContent([{ plain: "Colour.", language: "en-GB" }, { plain: "Hello.", language: "en" }]);
  await settled();
  t.deepEqual(fallbacks, [{ language: "en-GB", reason: "no-matching-voice" }, { language: "en", reason: "no-matching-voice" }]);
});

test("play() while the content's voices are picked plays once the engine is ready", async (t) => {
  const engine = new VoicedMockEngine([alba]);
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  navigator.play();
  t.is(engine.speakCalls.length, 0);

  await settled();
  engine.emit({ type: "ready" });
  t.is(engine.speakCalls.length, 1);
  t.is(engine.loadedUtterances[0].voice, "Alba-en-US");
});

test("pause() after play() while the content's voices are picked keeps it from playing once ready", async (t) => {
  const engine = new VoicedMockEngine([alba]);
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  navigator.play();
  navigator.pause();

  await settled();
  engine.emit({ type: "ready" });
  t.is(engine.speakCalls.length, 0);
  t.is(navigator.getState(), "paused");

  navigator.play();
  t.is(engine.speakCalls.length, 1);
});

test("the previous content's ready while the content's voices are picked doesn't play it", async (t) => {
  const engine = new VoicedMockEngine([alba, lea]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en"] });
  await settled();
  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  navigator.play();
  engine.emit({ type: "ready" });
  t.is(engine.speakCalls.length, 0);
  t.is(navigator.getState(), "loading");

  await settled();
  engine.emit({ type: "ready" });
  t.is(engine.speakCalls.length, 1);
  t.is(engine.loadedUtterances[0].plain, "Bonjour.");
});

test("voiceschanged fires and preferencesEditor is rebuilt, staged edits kept, once voices are picked", async (t) => {
  const navigator = new ReadiumSpeechNavigator(new VoicedMockEngine([alba]), { languages: ["en"] });
  let changes = 0;
  navigator.on("voiceschanged", () => changes++);
  const editor = navigator.preferencesEditor;
  t.is(editor.voice.effectiveValue, null);
  editor.rate.value = 1.5;

  await settled();
  const rebuilt = navigator.preferencesEditor;
  t.is(changes, 1);
  t.deepEqual(rebuilt.voice.effectiveValue, { en: "Alba-en-US" });
  t.is(rebuilt.preferences.rate, 1.5);
  t.is(navigator.preferencesEditor, rebuilt, "not rebuilt again while the voices stay the same");
});

test("voiceschanged fires once content in another language gets its voice picked", async (t) => {
  const navigator = new ReadiumSpeechNavigator(new VoicedMockEngine([alba, lea]), { languages: ["en"] });
  await settled();
  let changes = 0;
  navigator.on("voiceschanged", () => changes++);

  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  await settled();
  t.is(changes, 1);
  t.deepEqual(navigator.settings.voice, { en: "Alba-en-US", fr: "Lea-fr-FR" });

  navigator.loadContent([{ plain: "Salut.", language: "fr" }]);
  await settled();
  t.is(changes, 1, "not again for content whose voices are the same");
});

test("voiceschanged fires when a voice preference changes the voices, without content loaded", async (t) => {
  const navigator = new ReadiumSpeechNavigator(new VoicedMockEngine([alba, lea, thomas]), { languages: ["en", "fr"] });
  await settled();
  let changes = 0;
  navigator.on("voiceschanged", () => changes++);

  await navigator.submitPreferences(new SpeechPreferences({ voice: { fr: "Thomas-fr-FR" } }));
  t.is(changes, 1);
  t.deepEqual(navigator.settings.voice, { fr: "Thomas-fr-FR", en: "Alba-en-US" });

  await navigator.submitPreferences(new SpeechPreferences({ rate: 1.5 }));
  t.is(changes, 1, "not for preferences leaving the voices the same");
});

test("Chinese variants get their own voice, keyed by their own tags", async (t) => {
  const engine = new VoicedMockEngine([listedVoice("Sinji", "yue"), listedVoice("Tingting", "cmn-CN")]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["zh-HK", "zh-TW"] });
  await settled();
  t.deepEqual(navigator.settings.voice, { "zh-HK": "Sinji-yue", zh: "Tingting-cmn-CN" });

  navigator.loadContent([{ plain: "a", language: "zh-HK" }, { plain: "b", language: "zh-TW" }]);
  await settled();
  t.deepEqual(engine.loadedUtterances.map((u) => u.voice), ["Sinji-yue", "Tingting-cmn-CN"]);
});

test("Chinese content tagged with its script gets its variant's voice", async (t) => {
  const engine = new VoicedMockEngine([listedVoice("Sinji", "yue-HK"), listedVoice("Tingting", "cmn-CN")]);
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "a", language: "zh-Hant-HK" }]);
  await settled();

  t.is(engine.loadedUtterances[0].voice, "Sinji-yue-HK");
  t.deepEqual(navigator.settings.voice, { "zh-Hant-HK": "Sinji-yue-HK" });
});

test("a voice preference keyed by a Chinese variant's alias applies to it", async (t) => {
  const engine = new VoicedMockEngine([listedVoice("Sinji", "yue-HK"), listedVoice("Aasing", "yue-HK")]);
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { "yue-HK": "Aasing-yue-HK" } } });
  navigator.loadContent([{ plain: "a", language: "zh-HK" }]);
  await settled();

  t.is(engine.loadedUtterances[0].voice, "Aasing-yue-HK");
  t.deepEqual(navigator.settings.voice, { "yue-HK": "Aasing-yue-HK" }, "the pick under the same tag gives way");
});

test("a voice preference's keys match content tags case-insensitively", async (t) => {
  const engine = new VoicedMockEngine([listedVoice("Daniel", "en-GB"), listedVoice("Kate", "en-GB")]);
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { "en-gb": "Daniel-en-GB" } } });
  navigator.loadContent([{ plain: "Colour.", language: "en-GB" }]);
  await settled();

  t.is(engine.loadedUtterances[0].voice, "Daniel-en-GB");
});

test("a voice preference keyed by a Chinese variant applies to content tagged with its alias", async (t) => {
  const voices = [listedVoice("Sinji", "yue-HK"), listedVoice("Aasing", "yue-HK")];
  for (const [key, language] of [["zh-HK", "yue-HK"], ["yue", "zh-HK"]]) {
    const engine = new VoicedMockEngine(voices);
    const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { [key]: "Aasing-yue-HK" } } });
    navigator.loadContent([{ plain: "a", language }]);
    await settled();
    t.is(engine.loadedUtterances[0].voice, "Aasing-yue-HK", `${key} for ${language}`);
  }
});

test("a voice preference for Cantonese doesn't apply to Mandarin", async (t) => {
  const voices = [listedVoice("Tingting", "cmn-CN"), listedVoice("Yushu", "cmn-CN"), listedVoice("Sinji", "yue-HK")];
  const engine = new VoicedMockEngine(voices);
  const navigator = new ReadiumSpeechNavigator(engine, { preferences: { voice: { yue: "Sinji-yue-HK" } } });
  navigator.loadContent([{ plain: "a", language: "zh-TW" }]);
  await settled();
  t.is(engine.loadedUtterances[0].voice, "Tingting-cmn-CN");

  const both = new VoicedMockEngine(voices);
  const bothNavigator = new ReadiumSpeechNavigator(both, { preferences: { voice: { "zh-HK": "Sinji-yue-HK", zh: "Yushu-cmn-CN" } } });
  bothNavigator.loadContent([{ plain: "a", language: "zh-CN" }]);
  await settled();
  t.is(both.loadedUtterances[0].voice, "Yushu-cmn-CN");
});

test("voices listed later are picked for content whose language is only on its utterances", async (t) => {
  const engine = new VoicedMockEngine([alba]);
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  await settled();
  t.is(engine.loadedUtterances[0].voice, undefined);

  engine.listed = [alba, lea];
  engine.emit({ type: "voiceschanged" });
  await settled();
  t.is(engine.loadedUtterances[0].voice, "Lea-fr-FR");
});

test("a voice list resolving after a newer one doesn't replace it", async (t) => {
  let listFirst!: () => void;
  const firstListed = new Promise<void>((resolve) => (listFirst = resolve));
  let calls = 0;
  const engine = new (class extends VoicedMockEngine {
    async getAvailableVoices(): Promise<ReadiumSpeechVoice[]> {
      if (++calls === 1) {
        await firstListed;
        return [alba];
      }
      return this.listed;
    }
  })([nora]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en"] });
  engine.emit({ type: "voiceschanged" });
  await settled();
  t.deepEqual(navigator.settings.voice, { en: "Nora-en-US" });

  listFirst();
  await settled();
  t.deepEqual(navigator.settings.voice, { en: "Nora-en-US" });
});

test.serial("after an engine fallback, the queue is played once, with the swapped-in engine's voice", async (t) => {
  t.teardown(stubOnLine(true));
  const primary = new FakeEngine({ synchronous: true });
  primary.availableVoices = [listedVoice("Server", "fr-FR")];
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = [listedVoice("Web", "fr-FR")];
  fallbackProvider.engineOptions = { synchronous: true };
  const spokenVoices: (string | undefined)[] = [];
  const createEngine = fallbackProvider.createEngine.bind(fallbackProvider);
  fallbackProvider.createEngine = async (voice?: any) => {
    const engine = await createEngine(voice);
    engine.availableVoices = [listedVoice("Web", "fr-FR")];
    const speak = engine.speak.bind(engine);
    engine.speak = (index?: number) => {
      spokenVoices.push(engine.loadUtterancesCalls.at(-1)?.[0]?.voice);
      speak(index);
    };
    return engine;
  };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const navigator = new ReadiumSpeechNavigator(wrapper, { languages: ["fr"] });
  await settled();
  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  await settled();
  navigator.play();
  t.is(primary.loadUtterancesCalls.at(-1)?.[0]?.voice, "Server-fr-FR");

  primary.emit("error", { message: "network failure", recoverable: true });
  await settled();
  await settled();
  t.deepEqual(spokenVoices, ["Web-fr-FR"]);
});

test.serial("content in a new language loaded after an engine fallback keeps the chosen server voice, spoken with its fallback voice", async (t) => {
  t.teardown(stubOnLine(true));
  const primary = new FakeEngine({ synchronous: true });
  primary.availableVoices = [{ ...listedVoice("Server", "fr-FR"), gender: "male" }];
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.engineOptions = { synchronous: true };
  const createEngine = fallbackProvider.createEngine.bind(fallbackProvider);
  fallbackProvider.createEngine = async (voice?: any) => {
    const engine = await createEngine(voice);
    engine.availableVoices = fallbackProvider.voices;
    return engine;
  };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const navigator = new ReadiumSpeechNavigator(wrapper, { languages: ["fr"], preferences: { voice: { fr: "Server-fr-FR" } } });
  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  await settled();
  navigator.play();
  primary.emit("error", { message: "network failure", recoverable: true });
  await settled();

  navigator.loadContent([{ plain: "Au revoir.", language: "fr" }, { plain: "Goodbye.", language: "en" }]);
  await settled();

  t.is(fallbackProvider.engine!.loadUtterancesCalls.at(-1)?.[0]?.voice, "French Male");
});

test.serial("when the speech-server fails in a French chapter, the next English chapter is read with the fallback's English voice, not its French one", async (t) => {
  t.teardown(stubOnLine(true));
  const primary = new FakeEngine({ synchronous: true });
  primary.availableVoices = [listedVoice("Server", "fr-FR"), listedVoice("Server", "en-US")];
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.engineOptions = { synchronous: true };
  const createEngine = fallbackProvider.createEngine.bind(fallbackProvider);
  fallbackProvider.createEngine = async (voice?: any) => {
    const engine = await createEngine(voice);
    engine.availableVoices = fallbackProvider.voices;
    return engine;
  };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const navigator = new ReadiumSpeechNavigator(wrapper, { languages: ["fr", "en"], preferences: { voice: { fr: "Server-fr-FR", en: "Server-en-US" } } });
  navigator.loadContent([{ plain: "Bonjour.", language: "fr" }]);
  await settled();
  navigator.play();
  primary.emit("error", { message: "network failure", recoverable: true });
  await settled();

  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  await settled();

  t.is(fallbackProvider.engine!.loadUtterancesCalls.at(-1)?.[0]?.voice, "English Female");
});

test.serial("after an engine fallback, a queue with nothing to stamp again plays on", async (t) => {
  t.teardown(stubOnLine(true));
  const primary = new FakeEngine({ synchronous: true });
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.engineOptions = { synchronous: true };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const navigator = new ReadiumSpeechNavigator(wrapper);
  navigator.loadContent([{ plain: "Bonjour.", language: "fr", voice: "Own" }]);
  await settled();
  navigator.play();

  primary.emit("error", { message: "network failure", recoverable: true });
  await settled();
  await settled();
  t.deepEqual(fallbackProvider.engine!.speakCalls, [0]);
  t.is(navigator.getState(), "playing");
});

test.serial("an engine fallback between utterances plays the next one once, with the swapped-in engine's voice", async (t) => {
  t.teardown(stubOnLine(true));
  const primary = new FakeEngine({ synchronous: true });
  primary.availableVoices = [listedVoice("Server", "fr-FR")];
  const fallbackProvider = new FakeFallbackProvider();
  fallbackProvider.voices = [listedVoice("Web", "fr-FR")];
  fallbackProvider.engineOptions = { synchronous: true };
  const spoken: [number | undefined, string | undefined][] = [];
  const createEngine = fallbackProvider.createEngine.bind(fallbackProvider);
  fallbackProvider.createEngine = async (voice?: any) => {
    const engine = await createEngine(voice);
    engine.getAvailableVoices = async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
      return [listedVoice("Web", "fr-FR")];
    };
    const speak = engine.speak.bind(engine);
    engine.speak = (index?: number) => {
      spoken.push([index, engine.loadUtterancesCalls.at(-1)?.[index ?? 0]?.voice]);
      speak(index);
    };
    return engine;
  };
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const navigator = new ReadiumSpeechNavigator(wrapper, { languages: ["fr"], preferences: { pauseDuration: 30 } });
  await settled();
  navigator.loadContent([{ plain: "Un.", language: "fr" }, { plain: "Deux.", language: "fr" }]);
  await settled();
  navigator.play();

  primary.emit("end");
  primary.emit("error", { message: "network failure", recoverable: true });
  await new Promise((resolve) => setTimeout(resolve, 240));
  t.deepEqual(spoken, [[1, "Web-fr-FR"]]);
});

test.serial("an engine fallback to a buffering engine, with nothing to stamp again, plays once it's ready", async (t) => {
  t.teardown(stubOnLine(true));
  const primary = new FakeEngine({ synchronous: true });
  const fallbackProvider = new FakeFallbackProvider();
  const wrapper = new FallbackSpeechEngine({ primaryEngine: primary as any, primaryProvider: new FakePrimaryProvider() as any, fallbackProvider: fallbackProvider as any });
  const navigator = new ReadiumSpeechNavigator(wrapper);
  navigator.loadContent([{ plain: "Bonjour.", language: "fr", voice: "Own" }]);
  await settled();
  navigator.play();

  primary.emit("error", { message: "network failure", recoverable: true });
  await settled();
  await settled();
  fallbackProvider.engine!.emit("ready");
  await settled();
  t.deepEqual(fallbackProvider.engine!.speakCalls, [0]);
});

test("a voice preference by name is the engine's voice of that name", async (t) => {
  const engine = new VoicedMockEngine([alba, nora]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en"], preferences: { voice: "Nora" } });
  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  await settled();

  t.is(navigator.settings.voice, "Nora-en-US");
  t.is(engine.loadedUtterances[0].voice, "Nora-en-US");
});

test("destroy() drops a load still waiting for its voices", async (t) => {
  const engine = new VoicedMockEngine([alba]);
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  await navigator.destroy();
  await settled();

  t.deepEqual(engine.loadedUtterances, []);
});

test("destroy() drops a reload by voices listed after it", async (t) => {
  let listVoices!: () => void;
  const listed = new Promise<void>((resolve) => (listVoices = resolve));
  const engine = new (class extends VoicedMockEngine {
    async getAvailableVoices(): Promise<ReadiumSpeechVoice[]> {
      await listed;
      return this.listed;
    }
  })([alba]);
  const navigator = new ReadiumSpeechNavigator(engine, { languages: ["en"] });
  navigator.loadContent([{ plain: "Hello.", language: "en" }]);
  await navigator.destroy();
  listVoices();
  await settled();

  t.deepEqual(engine.loadedUtterances, []);
});

test("\"waiting\" tells an utterance asked to play is still loading its audio, not content loading", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  const waiting: string[] = [];
  navigator.on("waiting", () => waiting.push(navigator.getState()));

  navigator.loadContent([{ plain: "First." }, { plain: "Second." }]);
  await settled();
  engine.emit({ type: "loading" });
  t.deepEqual(waiting, [], "content loading isn't waiting");

  engine.emit({ type: "ready" });
  navigator.play();
  engine.emit({ type: "loading" });
  t.deepEqual(waiting, ["playing"], "the navigator stays playing");
});

test("\"waiting\" tells a play() while content loads, and a reload while playing, once", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  const waiting: string[] = [];
  navigator.on("waiting", () => waiting.push(navigator.getState()));

  await navigator.loadGndContent(twoParagraphTree);
  t.is(navigator.getState(), "loading", "until the engine is ready");
  navigator.play();
  navigator.play();
  t.deepEqual(waiting, ["loading"], "the first play() waits for the content");

  engine.emit({ type: "ready" });
  engine.emit({ type: "start", detail: { voice: null } });
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  t.deepEqual(waiting, ["loading", "loading"], "a reload while playing waits for the new content");
});

test("\"waiting\" isn't told again when a reload while playing then waits for the utterance's audio", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  const events: string[] = [];
  for (const type of ["waiting", "start"] as const) navigator.on(type, () => events.push(type));

  await navigator.loadGndContent(twoParagraphTree);
  engine.emit({ type: "ready" });
  navigator.play();
  engine.emit({ type: "start", detail: { voice: null } });
  events.length = 0;

  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "most" }));
  engine.emit({ type: "ready" });
  engine.emit({ type: "loading" });
  engine.emit({ type: "start", detail: { voice: null } });
  t.deepEqual(events, ["waiting", "start"]);
});

test("loading empty content leaves the navigator idle", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);

  navigator.loadContent([]);
  await settled();
  engine.emit({ type: "ready" });

  t.is(navigator.getState(), "idle");
});

test("a play() while empty content loads ends its wait with \"stop\"", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  const events: string[] = [];
  for (const type of ["waiting", "stop"] as const) navigator.on(type, () => events.push(type));

  navigator.loadContent([]);
  navigator.play();
  await settled();
  engine.emit({ type: "ready" });

  t.deepEqual(events, ["waiting", "stop"]);
  t.is(navigator.getState(), "idle");
});

test("pause() while waiting for content to load tells \"pause\"", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  const events: string[] = [];
  for (const type of ["waiting", "pause"] as const) navigator.on(type, () => events.push(type));

  await navigator.loadGndContent(twoParagraphTree);
  navigator.play();
  navigator.pause();
  t.deepEqual(events, ["waiting", "pause"]);

  engine.emit({ type: "ready" });
  t.is(navigator.getState(), "paused");
});

// 0 Intro. | 1–3 table: A. B. C. | 4–7 aside: Aside start., list 5–6: One. Two., Aside end. | 8–9 Outro one. Outro two.
const structuresTree = gnd([
  { role: ["paragraph"], text: { language: "en", plain: "Intro." } },
  {
    role: ["table"],
    children: [
      { role: ["row"], children: [{ role: ["cell"], text: { language: "en", plain: "A." } }, { role: ["cell"], text: { language: "en", plain: "B." } }] },
      { role: ["row"], children: [{ role: ["cell"], text: { language: "en", plain: "C." } }] },
    ],
  },
  {
    role: ["aside"],
    children: [
      { role: ["paragraph"], text: { language: "en", plain: "Aside start." } },
      {
        role: ["list"],
        children: [
          { role: ["listItem"], text: { language: "en", plain: "One." } },
          { role: ["listItem"], text: { language: "en", plain: "Two." } },
        ],
      },
      { role: ["paragraph"], text: { language: "en", plain: "Aside end." } },
    ],
  },
  { role: ["paragraph"], text: { language: "en", plain: "Outro one. Outro two." } },
]);

const structuresNavigator = async (preferences: ConstructorParameters<typeof SpeechPreferences>[0] = {}) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "custom", skip: [], contextualize: [], segmentation: "sentence", ...preferences }));
  await navigator.loadGndContent(structuresTree);
  engine.emit({ type: "ready" });
  // Where next() or previous() lands from `from`, or null when it doesn't move.
  const move = (direction: "next" | "previous", from: number): number | null => {
    navigator.jumpTo(from);
    return navigator[direction]() ? engine.getCurrentUtteranceIndex() : null;
  };
  return { navigator, engine, move };
};

test("next() and previous() move by utterance and enter no structure by default", async (t) => {
  const { navigator, move } = await structuresNavigator();
  t.is(navigator.getContentQueue().length, 10);
  t.deepEqual(navigator.settings.escapable, []);
  t.is(navigator.settings.nextStep, "utterance");
  t.is(navigator.settings.previousStep, "utterance");
  t.is(move("next", 2), 3);
  t.is(move("previous", 4), 3);
  t.is(move("next", 5), 6);
  t.is(move("previous", 9), 8);
});

test("next() and previous() leave an escapable structure whole, and enter it at its start", async (t) => {
  const { move } = await structuresNavigator({ escapable: ["table"] });
  t.is(move("next", 0), 1);
  t.is(move("next", 1), 4);
  t.is(move("next", 2), 4);
  t.is(move("previous", 3), 0);
  t.is(move("previous", 2), 0);
  t.is(move("previous", 1), 0);
  t.is(move("previous", 4), 1);
});

test("nested escapable structures are left from the nearest, and entered at the outermost's start", async (t) => {
  const { move } = await structuresNavigator({ escapable: ["aside", "list"] });
  t.is(move("next", 5), 7);
  t.is(move("next", 4), 8);
  t.is(move("next", 7), 8);
  t.is(move("previous", 6), 4);
  t.is(move("previous", 5), 4);
  t.is(move("previous", 8), 4);
  t.is(move("previous", 4), 3);
});

test("the 'block' step moves to the next block, or back to the start of the current or previous one", async (t) => {
  const { move } = await structuresNavigator({ nextStep: "block", previousStep: "block" });
  t.is(move("next", 8), null);
  t.is(move("next", 7), 8);
  t.is(move("previous", 9), 8);
  t.is(move("previous", 8), 7);
  t.is(move("previous", 0), null);
});

test("the 'block' step leaves an escapable structure for the block before or after it", async (t) => {
  const { move } = await structuresNavigator({ nextStep: "block", previousStep: "block", escapable: ["table"] });
  t.is(move("previous", 2), 0);
  t.is(move("next", 2), 4);
  t.is(move("previous", 4), 1);
});

test("each direction has its own step", async (t) => {
  const { move } = await structuresNavigator({ previousStep: "block" });
  t.is(move("next", 8), 9);
  t.is(move("previous", 9), 8);
});

test("the 'block' step moves by utterance in loadContent() content", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ nextStep: "block", previousStep: "block", escapable: ["table"] }));
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
    { plain: "Third.", language: "en" },
  ]);
  await settled();
  engine.emit({ type: "ready" });
  navigator.jumpTo(1);
  navigator.next();
  t.is(engine.getCurrentUtteranceIndex(), 2);
  navigator.previous();
  t.is(engine.getCurrentUtteranceIndex(), 1);
});

test("a footnote read in a table cell is part of the table, and an escapable aside of its own", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "custom", skip: [], contextualize: [], escapable: ["table", "aside"] }));
  await navigator.loadGndContent(parseMarkup(
    '<p>Before.</p><table><tr><td>Cell with a note<a epub:type="noteref" href="#n1">1</a>.</td><td>Other cell.</td></tr></table>' +
    '<p>Middle.</p><aside epub:type="footnote" id="n1"><p>The note.</p></aside>',
  ));
  engine.emit({ type: "ready" });
  t.deepEqual(navigator.getContentQueue().map((utterance) => utterance.plain), ["Before.", "Cell with a note.", "The note.", "Other cell.", "Middle."]);
  navigator.jumpTo(2);
  navigator.next();
  t.is(engine.getCurrentUtteranceIndex(), 3);
  navigator.next();
  t.is(engine.getCurrentUtteranceIndex(), 4);
});

test("jumpTo(), next() and previous() move without speaking before play(), which speaks from there", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
    { plain: "Third.", language: "en" },
  ]);
  await settled();
  engine.emit({ type: "ready" });

  t.true(navigator.jumpTo(2));
  t.true(navigator.previous());
  t.is(engine.speakCalls.length, 0);
  t.is(navigator.getState(), "ready");
  t.is(engine.getCurrentUtteranceIndex(), 1);

  navigator.play();
  t.is(engine.speakCalls.length, 1);
  t.is(engine.getCurrentUtteranceIndex(), 1);
});

test("next() with forcePlay speaks before play()", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  navigator.loadContent([
    { plain: "First.", language: "en" },
    { plain: "Second.", language: "en" },
  ]);
  await settled();
  engine.emit({ type: "ready" });
  navigator.next(true);
  t.is(navigator.getState(), "playing");
  t.is(engine.speakCalls.length, 1);
});

test("jumpTo() the queue's length is after the last utterance: previous() moves back into the content from there", async (t) => {
  const { navigator, engine, move } = await structuresNavigator({ escapable: ["aside"] });
  t.true(navigator.jumpTo(10));
  t.true(navigator.previous());
  t.is(engine.getCurrentUtteranceIndex(), 9);
  t.is(move("next", 9), null);

  const blocks = await structuresNavigator({ previousStep: "block", escapable: ["aside"] });
  t.true(blocks.navigator.jumpTo(10));
  t.true(blocks.navigator.previous());
  t.is(blocks.engine.getCurrentUtteranceIndex(), 8);
});

test("jumpTo() the queue's length enters a structure the content ends with at its start, and play() from there starts over", async (t) => {
  const engine = new MockEngine();
  const navigator = new ReadiumSpeechNavigator(engine);
  await navigator.submitPreferences(new SpeechPreferences({ verbosity: "custom", skip: [], contextualize: [], escapable: ["table"] }));
  await navigator.loadGndContent(gnd([
    { role: ["paragraph"], text: { language: "en", plain: "Before." } },
    { role: ["table"], children: [{ role: ["row"], children: [{ role: ["cell"], text: { language: "en", plain: "A." } }, { role: ["cell"], text: { language: "en", plain: "B." } }] }] },
  ]));
  engine.emit({ type: "ready" });
  t.true(navigator.jumpTo(3));
  t.true(navigator.previous());
  t.is(engine.getCurrentUtteranceIndex(), 1);

  t.true(navigator.jumpTo(3));
  navigator.play();
  t.is(engine.getCurrentUtteranceIndex(), 0);
  t.is(navigator.getState(), "playing");
  t.false(navigator.jumpTo(3));
});
