import "../domSetup.js";
import test from "ava";
import { makeGnd, parseMarkup } from "@readium/guided-navigation";
import { decodeTextref } from "@readium/guided-navigation";
import { extractUtterances, extractUtterancesWithSources } from "../../src/utterances/extractUtterances.js";
import type { SentenceBoundary, SentenceSegmenter } from "../../src/utterances/sentenceSegmenter.js";

// Splits on ", " instead of real sentence punctuation — deliberately
// different from Intl.Segmenter's behavior, to prove a caller-supplied
// `segmenter` is what actually ran, not the built-in one.
const commaSegmenter: SentenceSegmenter = async (_language, text) => {
  const boundaries: SentenceBoundary[] = [];
  let start = 0;
  for (const match of text.matchAll(/, /g)) {
    boundaries.push({ text: text.slice(start, match.index), start, contentEnd: match.index, end: match.index + match[0].length });
    start = match.index + match[0].length;
  }
  boundaries.push({ text: text.slice(start), start, contentEnd: text.length, end: text.length });
  return boundaries;
};

const html = "<p>Hello there. This has two sentences.</p><p>And a second paragraph.</p>";

test("segmentation defaults to structure (one utterance per block)", async (t) => {
  const gnd = parseMarkup(html);
  const utterances = await extractUtterances(gnd, { format: "plain" });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Hello there. This has two sentences.", "And a second paragraph."]
  );
});

test("segmentation: structure is explicitly equivalent to the default", async (t) => {
  const gnd = parseMarkup(html);
  const defaultUtterances = await extractUtterances(gnd, { format: "plain" });
  const structureUtterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "structure" } });
  t.deepEqual(structureUtterances, defaultUtterances);
});

test("segmentation: sentence splits a multi-sentence paragraph into one utterance per sentence", async (t) => {
  const gnd = parseMarkup("<p>Hello there. This has two sentences.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Hello there.", "This has two sentences."]
  );
});

test("segmentation: sentence gives each split sentence its own locate/offsets, not the whole paragraph's", async (t) => {
  const doc = new DOMParser().parseFromString(
    "<body><p>Hello there. This has two sentences.</p></body>",
    "text/html"
  );
  const root = doc.querySelector("p")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Hello there.", "This has two sentences."]
  );

  const [first, second] = utterances;
  t.is(first.locate?.text?.highlight, "Hello there.");
  t.is(second.locate?.text?.highlight, "This has two sentences.");
  t.not(first.locate?.text?.highlight, second.locate?.text?.highlight);

  // offsets are positions in the *source* paragraph's own text, not each
  // split sentence's own (so the second sentence's start is non-zero). The
  // one-character gap between them is the separating space: it's part of
  // neither sentence's own text, so it isn't claimed by either offset.
  t.is(first.offsets?.length, 1);
  t.deepEqual(first.offsets?.[0], { start: 0, end: first.plain!.length, locate: first.locate });
  t.is(second.offsets?.length, 1);
  t.deepEqual(second.offsets?.[0], {
    start: first.plain!.length + 1,
    end: first.plain!.length + 1 + second.plain!.length,
    locate: second.locate,
  });
});

test("segmentation: sentence does not split on an abbreviation", async (t) => {
  const gnd = parseMarkup("<p>Mr. Smith stayed. He was tired.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Mr. Smith stayed.", "He was tired."]
  );
});

test("segmentation: sentence leaves a single-sentence paragraph untouched", async (t) => {
  const gnd = parseMarkup("<p>Just one sentence.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Just one sentence."]
  );
});

test("segmentation: sentence never merges sentences across separate paragraphs", async (t) => {
  const gnd = parseMarkup("<p>First one. First two.</p><p>Second one. Second two.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["First one.", "First two.", "Second one.", "Second two."]
  );
});

test("segmentation: sentence does not split synthesized contextualization/label text", async (t) => {
  const gnd = parseMarkup(
    `<table><tr><td>Cell.</td></tr></table>`,
    undefined,
    { textrefs: false }
  );
  const utterances = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence" },
    contextualize: ["table"],
  });
  const label = utterances.find((u) => !u.offsets);
  t.truthy(label);
  t.true((label?.plain ?? "").includes("."));
});

test("segmentation: sentence splits ssml the same way as plain when there's no markup to preserve", async (t) => {
  const gnd = parseMarkup("<p>Hello there. This has two sentences.</p>");
  const utterances = await extractUtterances(gnd, { format: "ssml", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.ssml),
    ["Hello there.", "This has two sentences."]
  );
});

test("segmentation: sentence re-wraps a <lang> span whose inner text spans a sentence boundary", async (t) => {
  const gnd = parseMarkup('<p>See <span lang="fr">Bonjour. Ça va?</span> after that.</p>');
  const utterances = await extractUtterances(gnd, {
    format: "ssml",
    segmentation: { mode: "sentence" },
    language: "always",
  });
  t.deepEqual(
    utterances.map((u) => u.ssml),
    [
      'See <lang xml:lang="fr">Bonjour.</lang>',
      '<lang xml:lang="fr">Ça va?</lang>',
      "after that.",
    ]
  );
});

test("segmentation: sentence attaches a self-closing tag to the sentence following it", async (t) => {
  const gnd = parseMarkup("<p>Line one. <br>Line two after a break.</p>");
  const utterances = await extractUtterances(gnd, { format: "ssml", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.ssml),
    ["Line one.", "<break/>Line two after a break."]
  );
});

test("segmentation: sentence leaves single-sentence ssml untouched", async (t) => {
  const gnd = parseMarkup("<p>Just one sentence.</p>");
  const utterances = await extractUtterances(gnd, { format: "ssml", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.ssml),
    ["Just one sentence."]
  );
});

test("segmentation: a description list's term starts a block, an inline <dfn> doesn't", async (t) => {
  const cases = [
    {
      html: "<dl><dt>Fresnel lens</dt><dd>A compact lens for focusing light.</dd><dt>Lens</dt><dd>A piece of glass.</dd></dl>",
      utterances: ["Fresnel lens", "A compact lens for focusing light.", "Lens", "A piece of glass."],
      blockStarts: [true, false, true, false],
    },
    { html: "<p>A <dfn>WHO</dfn> said.</p>", utterances: ["A WHO said."], blockStarts: [true] },
  ];
  for (const { html, ...expected } of cases) {
    const { utterances, blockStarts } = await extractUtterancesWithSources(parseMarkup(html), { format: "plain", segmentation: { mode: "sentence" } });
    t.deepEqual(utterances.map((u) => u.plain), expected.utterances, html);
    t.deepEqual(blockStarts, expected.blockStarts, html);
  }
});

test("segmentation: sentence keeps blockStarts on only the first sentence of a split paragraph", async (t) => {
  const gnd = parseMarkup("<p>First. Second.</p><p>Third.</p>");
  const { utterances, blockStarts } = await extractUtterancesWithSources(gnd, {
    format: "plain",
    segmentation: { mode: "sentence" },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["First.", "Second.", "Third."]
  );
  t.deepEqual(blockStarts, [true, false, true]);
});

const inlineMarkupParagraphs =
  '<p>First <em>sentence</em> here. Second has a <a href="#x">link</a> inside. Third <span>with span</span> ends.</p><p>Next one. Two.</p>';

const makeGndFrom = (body: string) => {
  const doc = new DOMParser().parseFromString(`<html><body>${body}</body></html>`, "text/html");
  return makeGnd(doc.body, "text/html", { textrefs: { roles: true }, href: "chapter.html" })!.guided!;
};

for (const [label, body] of [
  ["bare", inlineMarkupParagraphs],
  ["in a section", `<section>${inlineMarkupParagraphs}</section>`],
]) {
  test(`segmentation: sentence flags only each paragraph's first sentence with inline markup (${label})`, async (t) => {
    const { utterances, blockStarts } = await extractUtterancesWithSources(makeGndFrom(body), {
      format: "plain",
      segmentation: { mode: "sentence" },
    });
    t.deepEqual(
      utterances.map((u) => u.plain),
      ["First sentence here.", "Second has a link inside.", "Third with span ends.", "Next one.", "Two."]
    );
    t.deepEqual(blockStarts, [true, false, false, true, false]);
  });

  test(`segmentation: structure flags each paragraph with inline markup (${label})`, async (t) => {
    const { blockStarts } = await extractUtterancesWithSources(makeGndFrom(body), {
      format: "plain",
      segmentation: { mode: "structure" },
    });
    t.deepEqual(blockStarts, [true, true]);
  });
}

test("segmentation: sentence flags only the joined sentence, not the rest of the paragraph it joins into", async (t) => {
  const gnd = parseMarkup("<p>The Little Shopwindow</p><p>The lady is ready. Will she come? Not yet.</p><p>Next.</p>");
  const { utterances, blockStarts } = await extractUtterancesWithSources(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", reconstruct: true },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["The Little Shopwindow The lady is ready.", "Will she come?", "Not yet.", "Next."]
  );
  t.deepEqual(blockStarts, [true, false, false, true]);
});

test("segmentation: sentence flags a later joined sentence that holds a paragraph's start", async (t) => {
  const gnd = parseMarkup("<p>Start of</p><p>a sentence. Middle. End of</p><p>another one. Tail.</p>");
  const { utterances, blockStarts } = await extractUtterancesWithSources(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", reconstruct: true },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Start of a sentence.", "Middle.", "End of another one.", "Tail."]
  );
  t.deepEqual(blockStarts, [true, false, true, false]);
});

test("segmentation: sentence flags nested paragraphs, not just their enclosing section", async (t) => {
  const gnd = makeGndFrom("<section><p>One. Two.</p><p>Three. Four.</p></section><section><p>Five.</p></section>");
  const { utterances, blockStarts } = await extractUtterancesWithSources(gnd, {
    format: "plain",
    segmentation: { mode: "sentence" },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["One.", "Two.", "Three.", "Four.", "Five."]
  );
  t.deepEqual(blockStarts, [true, false, true, false, true]);
});

// "Zqxk." is fabricated so these test our own passthrough/scoping, not a
// real gap in a third-party abbreviation list.
test("segmentation: sentence honors suppressions for the utterance's own language", async (t) => {
  const gnd = parseMarkup("<p>We visited Zqxk. University last year.</p>");
  const withoutSuppressions = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.true(withoutSuppressions.length > 1, "baseline: an unrecognized token isn't specially suppressed");

  const withSuppressions = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", suppressions: { en: ["Zqxk."] } },
  });
  t.deepEqual(
    withSuppressions.map((u) => u.plain),
    ["We visited Zqxk. University last year."]
  );
});

test("segmentation: sentence honors built-in suppressions with no caller config", async (t) => {
  const gnd = parseMarkup("<p>He was born in St. Petersburg (d. 1921).</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["He was born in St. Petersburg (d. 1921)."]
  );
});

test("segmentation: sentence merges caller suppressions with built-ins rather than replacing them", async (t) => {
  const gnd = parseMarkup("<p>We visited Zqxk. University in St. Petersburg.</p>");
  const utterances = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", suppressions: { en: ["Zqxk."] } },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["We visited Zqxk. University in St. Petersburg."]
  );
});

test("segmentation: sentence applies the primary language's built-in suppressions to a region-tagged language", async (t) => {
  const gnd = parseMarkup('<p lang="en-US">Mr. Utterson the lawyer was a man.</p>');
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.is(utterances[0].language, "en-US");
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Mr. Utterson the lawyer was a man."]
  );
});

test("segmentation: sentence matches built-in suppressions case-insensitively", async (t) => {
  const gnd = parseMarkup('<p lang="EN-us">Mr. Utterson the lawyer was a man.</p>');
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.is(utterances[0].language, "EN-us");
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Mr. Utterson the lawyer was a man."]
  );
});

test("segmentation: sentence combines caller suppressions for the primary language and the exact tag", async (t) => {
  const gnd = parseMarkup('<p lang="en-US">We visited Zqxk. University and Vwbj. College.</p>');
  const utterances = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", suppressions: { EN: ["Zqxk."], "en-us": ["Vwbj."] } },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["We visited Zqxk. University and Vwbj. College."]
  );
});

test("segmentation: sentence does not apply a region-tagged language's suppressions to another region", async (t) => {
  const gnd = parseMarkup('<p lang="en-GB">We visited Zqxk. University last year.</p>');
  const withoutSuppressions = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  const withOtherRegionSuppressions = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", suppressions: { "en-US": ["Zqxk."] } },
  });
  t.true(withoutSuppressions.length > 1, "baseline: an unrecognized token isn't specially suppressed");
  t.deepEqual(withOtherRegionSuppressions, withoutSuppressions);
});

test("segmentation: sentence reconstructs a sentence split across two sibling paragraphs", async (t) => {
  const gnd = parseMarkup("<p>This sentence continues</p><p>across two paragraphs.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["This sentence continues across two paragraphs."]
  );
});

test("segmentation: joining pieces reads angle brackets in plain text as text, not markup", async (t) => {
  const reconstructed = await extractUtterances(parseMarkup("<p>Use &lt;T&gt;</p><p>here. Next.</p>"), {
    format: "plain",
    segmentation: { mode: "sentence", reconstruct: true },
  });
  t.deepEqual(
    reconstructed.map((u) => u.plain),
    ["Use <T> here.", "Next."]
  );
  for (const mode of ["structure", "sentence"] as const) {
    const merged = await extractUtterances(parseMarkup('<p>Use &lt;T&gt; <a href="#x">here</a> now.</p>'), { format: "plain", segmentation: { mode } });
    t.deepEqual(merged.map((u) => u.plain), ["Use <T> here now."], mode);
  }
});

test("segmentation: sentence keeps a sentence split across two sibling paragraphs apart by default", async (t) => {
  const doc = new DOMParser().parseFromString("<body><div><p>This sentence continues</p><p>across two paragraphs.</p></div></body>", "text/html");
  const gnd = parseMarkup(doc.querySelector("div")!, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(utterances.map((u) => u.plain), ["This sentence continues", "across two paragraphs."]);
  const paragraphs = [...doc.querySelectorAll("p")];
  t.deepEqual(utterances.map((u) => doc.querySelector(u.locate!.domRange!.start.cssSelector)), paragraphs);
});

test("segmentation: sentence joins a sentence split across two unroled divs by default, which aren't blocks", async (t) => {
  const gnd = parseMarkup("<div><div>This sentence continues</div><div>across two divs.</div></div>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(utterances.map((u) => u.plain), ["This sentence continues across two divs."]);
});

test("segmentation: sentence keeps an inline-roled element inside its sentence outside a paragraph by default", async (t) => {
  const gnd = parseMarkup('<ul><li>Read <span role="doc-credit">Moby Dick</span> today. Then rest.</li></ul>');
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(utterances.map((u) => u.plain), ["Read Moby Dick today.", "Then rest."]);
});

test("segmentation: sentence keeps a note reference inside its sentence without reconstruct", async (t) => {
  const gnd = parseMarkup(
    '<p>First with a note<a epub:type="noteref" href="#n1">1</a> here. Second sentence.</p><aside epub:type="footnote" id="n1"><p>The note.</p></aside>',
    undefined,
    { textrefs: true },
  );
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(utterances.map((u) => u.plain), ["First with a note here.", "The note.", "Second sentence."]);
});

test("segmentation: reconstruct has no effect in structure mode", async (t) => {
  const gnd = parseMarkup("<p>This sentence continues</p><p>across two paragraphs.</p>");
  const reconstructed = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "structure", reconstruct: true } });
  t.deepEqual(reconstructed, await extractUtterances(gnd, { format: "plain" }));
});

test("segmentation: sentence reconstruction spans both source elements in the locator", async (t) => {
  const doc = new DOMParser().parseFromString(
    "<body><div><p>This sentence continues</p><p>across two paragraphs.</p></div></body>",
    "text/html"
  );
  const root = doc.querySelector("div")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const { utterances, sources } = await extractUtterancesWithSources(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", reconstruct: true },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["This sentence continues across two paragraphs."]
  );
  const [source] = sources;
  t.true(Array.isArray(source), "sourced from a [first, last] node span");
  const [first, last] = source as [{ textref?: string }, { textref?: string }];
  const firstRef = decodeTextref(first);
  const lastRef = decodeTextref(last);
  t.truthy(firstRef?.domRange);
  t.truthy(lastRef?.domRange);
  t.not(firstRef!.domRange!.start.cssSelector, lastRef!.domRange!.start.cssSelector);

  const locate = utterances[0].locate;
  t.truthy(locate?.domRange);
  t.is(locate!.domRange!.start.cssSelector, firstRef!.domRange!.start.cssSelector);
  t.is(locate!.domRange!.end!.cssSelector, lastRef!.domRange!.end?.cssSelector ?? lastRef!.domRange!.start.cssSelector);

  // Both selectors must actually resolve to the two distinct paragraphs —
  // selectors are anchored at the document, not at `root`.
  const paragraphs = root.querySelectorAll("p");
  t.is(doc.querySelector(locate!.domRange!.start.cssSelector), paragraphs[0]);
  t.is(doc.querySelector(locate!.domRange!.end!.cssSelector), paragraphs[1]);
});

test("segmentation: sentence reconstruction's offsets attribute each half of the sentence to its own element", async (t) => {
  const doc = new DOMParser().parseFromString(
    "<body><div><p>This sentence continues</p><p>across two paragraphs.</p></div></body>",
    "text/html"
  );
  const root = doc.querySelector("div")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.is(utterances.length, 1);

  const offsets = utterances[0].offsets;
  t.is(offsets?.length, 2);
  // Each half is its contributing paragraph's *whole own* text, so its own
  // source-relative range is simply 0..its own length.
  t.is(offsets![0].locate.text?.highlight, "This sentence continues");
  t.deepEqual(offsets![0], { start: 0, end: "This sentence continues".length, locate: offsets![0].locate });
  t.is(offsets![1].locate.text?.highlight, "across two paragraphs.");
  t.deepEqual(offsets![1], { start: 0, end: "across two paragraphs.".length, locate: offsets![1].locate });

  const cssA = offsets![0].locate.cssSelector;
  const cssB = offsets![1].locate.cssSelector;
  t.truthy(cssA);
  t.truthy(cssB);
  t.not(cssA, cssB);

  const paragraphs = root.querySelectorAll("p");
  t.is(doc.querySelector(cssA!), paragraphs[0]);
  t.is(doc.querySelector(cssB!), paragraphs[1]);
});

test("segmentation: sentence does not falsely merge a genuine abbreviation-adjacent sentence end across paragraphs", async (t) => {
  const gnd = parseMarkup("<p>He works at Acme Inc.</p><p>Tomorrow starts early.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["He works at Acme Inc.", "Tomorrow starts early."]
  );
});

test("segmentation: sentence reuses suppression logic across a paragraph boundary", async (t) => {
  const gnd = parseMarkup("<p>Contact Mr.</p><p>Smith for details.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Contact Mr. Smith for details."]
  );
});

test("segmentation: sentence reconstruction chains across three sibling paragraphs", async (t) => {
  const gnd = parseMarkup("<p>One sentence</p><p>split across</p><p>three paragraphs.</p>");
  const { utterances, sources } = await extractUtterancesWithSources(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", reconstruct: true },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["One sentence split across three paragraphs."]
  );
  t.true(Array.isArray(sources[0]));
});

test("segmentation: sentence merges only a paragraph's trailing incomplete sentence into its neighbor, leaving its earlier complete sentences untouched", async (t) => {
  const gnd = parseMarkup("<p>First one. First two. Third begins here</p><p>and finishes here.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["First one.", "First two.", "Third begins here and finishes here."]
  );
});

test("segmentation: sentence reconstruction never double-spaces a boundary that already carries a real space", async (t) => {
  const gnd = parseMarkup("<div>This fragment already ends with a space </div><div>so no second one should be added.</div>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["This fragment already ends with a space so no second one should be added."]
  );
});

test("segmentation: sentence never reconstructs across a table cell boundary", async (t) => {
  const gnd = parseMarkup("<table><tr><td>eSpeak</td><td>Jonathan Duddington</td></tr></table>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["eSpeak", "Jonathan Duddington"]
  );
});

test("segmentation: sentence never reconstructs out of a header into the paragraph after it", async (t) => {
  const gnd = parseMarkup("<header><h1>Title</h1><p>A subtitle</p></header><p>First sentence. Second one.</p>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Title", "A subtitle", "First sentence.", "Second one."]
  );
});

test("segmentation: sentence never reconstructs across a section boundary", async (t) => {
  const gnd = parseMarkup("<section><p>The end of one section</p></section><section><p>the start of another.</p></section>");
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["The end of one section", "the start of another."]
  );
});

test("segmentation: sentence still reconstructs across fragments under different unroled parents", async (t) => {
  const gnd = parseMarkup(
    "<div><div><span>This sentence begins</span><span> in one column</span></div>" +
      "<div><span>and ends</span><span> in another.</span></div></div>"
  );
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["This sentence begins in one column and ends in another."]
  );
});

test("segmentation: sentence never merges an aria-label substitution into the next paragraph regardless of role", async (t) => {
  const doc = new DOMParser().parseFromString(
    `<body><p>Into speech. <a href="#gloss" aria-label="see glossary entry">*</a></p>` +
      `<p>Synthesized speech can be created.</p></body>`,
    "text/html"
  );
  const root = doc.querySelector("body")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Into speech. see glossary entry", "Synthesized speech can be created."]
  );
});

test("segmentation: sentence still merges an ordinary link's own visible text across paragraphs", async (t) => {
  const doc = new DOMParser().parseFromString(
    `<body><p>See the <a href="#appendix">appendix</a></p><p>for more details.</p></body>`,
    "text/html"
  );
  const root = doc.querySelector("body")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["See the appendix for more details."]
  );
});

test("segmentation: sentence still merges plain unterminated prose across two paragraphs with no link involved", async (t) => {
  const doc = new DOMParser().parseFromString(
    "<body><p>This sentence continues</p><p>across two paragraphs.</p></body>",
    "text/html"
  );
  const root = doc.querySelector("body")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["This sentence continues across two paragraphs."]
  );
});

test("segmentation: sentence still blends a mid-sentence aria-label link into its own sentence", async (t) => {
  const doc = new DOMParser().parseFromString(
    `<body><p>See <a href="#c1" aria-label="citation">[1]</a> the reference.</p></body>`,
    "text/html"
  );
  const root = doc.querySelector("body")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["See citation the reference."]
  );
});

test("segmentation: sentence keeps each real sentence's own precise locate in a paragraph ending in a biblioref link", async (t) => {
  const doc = new DOMParser().parseFromString(
    `<body><p>Speech synthesis is the artificial production of human speech. ` +
      `A computer system used for this purpose is called a speech synthesizer, and can be implemented in software or hardware products. ` +
      `A text-to-speech system converts normal language text into speech. ` +
      `<a href="#ref" role="doc-biblioref" aria-label="Source: Wikipedia, Speech synthesis">[source]</a></p>` +
      `<p>Synthesized speech can be created by concatenating pieces.</p></body>`,
    "text/html"
  );
  const root = doc.querySelector("body")!;
  const gnd = parseMarkup(root, undefined, { textrefs: { roles: true, domRange: true } });
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(
    utterances.map((u) => u.plain),
    [
      "Speech synthesis is the artificial production of human speech.",
      "A computer system used for this purpose is called a speech synthesizer, and can be implemented in software or hardware products.",
      "A text-to-speech system converts normal language text into speech.",
      "Source: Wikipedia, Speech synthesis",
      "Synthesized speech can be created by concatenating pieces.",
    ]
  );
  const [s1, s2, s3, biblioref] = utterances;
  const highlights = [s1, s2, s3].map((u) => u.locate?.text?.highlight);
  t.deepEqual(highlights, [s1, s2, s3].map((u) => u.plain));
  t.is(new Set(highlights).size, 3, "each real sentence gets its own distinct quote, not the whole paragraph's");

  // The biblioref's aria-label text never appears in the DOM, so it must
  // never be quote-searched for — only its own link box, no `text`.
  t.truthy(biblioref.locate?.cssSelector);
  t.falsy(biblioref.locate?.text);
  const el = doc.querySelector(biblioref.locate!.cssSelector!);
  t.is(el?.tagName, "A");
  t.is(el?.getAttribute("href"), "#ref");
});

test("segmentation: sentence does not apply another language's suppressions to this utterance's language", async (t) => {
  const gnd = parseMarkup("<p>We visited Zqxk. University last year.</p>");
  const withoutSuppressions = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  const withOtherLanguageSuppressions = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", suppressions: { fr: ["Zqxk."] } },
  });
  t.deepEqual(withOtherLanguageSuppressions, withoutSuppressions);
});

test("segmentation: sentence uses a caller-supplied segmenter instead of the built-in one", async (t) => {
  const gnd = parseMarkup("<p>Apples, oranges, bananas.</p>");
  const utterances = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", segmenter: commaSegmenter },
  });
  t.deepEqual(
    utterances.map((u) => u.plain),
    ["Apples", "oranges", "bananas."]
  );
});

test("segmentation: sentence threads a caller-supplied segmenter through ssml tag re-wrapping too", async (t) => {
  const gnd = parseMarkup('<p>See <span lang="fr">Bonjour, Ça va</span> after that.</p>');
  const utterances = await extractUtterances(gnd, {
    format: "ssml",
    segmentation: { mode: "sentence", segmenter: commaSegmenter },
    language: "always",
  });
  t.deepEqual(
    utterances.map((u) => u.ssml),
    [
      'See <lang xml:lang="fr">Bonjour,</lang>',
      '<lang xml:lang="fr">Ça va</lang> after that.',
    ]
  );
});

test("segmentation: sentence passes the configured suppressions through to a caller-supplied segmenter", async (t) => {
  const received: (string[] | undefined)[] = [];
  const recordingSegmenter: SentenceSegmenter = async (language, text, customSuppressions) => {
    received.push(customSuppressions);
    return commaSegmenter(language, text, customSuppressions);
  };
  const gnd = parseMarkup("<p>Apples, oranges, bananas.</p>");
  await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", segmenter: recordingSegmenter, suppressions: { en: ["Zqxk."] } },
  });
  t.deepEqual(received, [["Zqxk."]]);
});

test("segmentation: sentence passes undefined suppressions to a caller-supplied segmenter when none match the language", async (t) => {
  const received: (string[] | undefined)[] = [];
  const recordingSegmenter: SentenceSegmenter = async (language, text, customSuppressions) => {
    received.push(customSuppressions);
    return commaSegmenter(language, text, customSuppressions);
  };
  const gnd = parseMarkup("<p>Apples, oranges, bananas.</p>");
  await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", segmenter: recordingSegmenter, suppressions: { fr: ["Zqxk."] } },
  });
  t.deepEqual(received, [undefined]);
});

test("segmentation: a caller's suppressions for English apply to content whose invalid language falls back to English", async (t) => {
  const gnd = parseMarkup('<html><body><p lang="-">Hello Zqxk. Smith. Goodbye.</p></body></html>');
  const utterances = await extractUtterances(gnd, {
    format: "plain",
    segmentation: { mode: "sentence", suppressions: { en: ["Zqxk."] } },
  });
  t.deepEqual(utterances.map((u) => u.plain), ["Hello Zqxk. Smith.", "Goodbye."]);
});

test.serial("segmentation: a caller's segmenter runs without Intl.Segmenter, given the suppressions of its input language", async (t) => {
  const gnd = parseMarkup('<html><body><p lang="-">Hello, world</p></body></html>');
  const received: (string[] | undefined)[] = [];
  const segmenter: SentenceSegmenter = async (language, text, customSuppressions) => {
    received.push(customSuppressions);
    return commaSegmenter(language, text, customSuppressions);
  };
  const intlSegmenter = Intl.Segmenter;
  delete (Intl as any).Segmenter;
  try {
    for (const [format, expected] of [["plain", ["Hello", "world"]], ["ssml", ["Hello,", "world"]]] as const) {
      const utterances = await extractUtterances(gnd, {
        format,
        segmentation: { mode: "sentence", segmenter, suppressions: { "-": ["Zqxk."], en: ["Qxzk."] } },
      });
      t.deepEqual(utterances.map((u) => u[format]), expected);
    }
    t.true(received.length > 0);
    t.true(received.every((suppressions) => suppressions?.[0] === "Zqxk."));
  } finally {
    (Intl as any).Segmenter = intlSegmenter;
  }
});

test("segmentation: sentence speaks the same sentences with and without textrefs", async (t) => {
  const inputs = [
    '<p><dfn><abbr title="World Health Organization">WHO</abbr></dfn> <span>said.</span> Then more.</p>',
    '<p><abbr title="World Health Organization"><dfn>WHO</dfn></abbr> said. Then more.</p>',
    '<p>The <em><abbr title="World Health Organization">WHO</abbr></em> said. Then more.</p>',
    '<p>See <a href="chapter.xhtml" aria-label="chapter one">1</a> now. Then more.</p>',
  ];
  for (const html of inputs) {
    for (const abbreviation of ["inline", "after", "never"] as const) {
      for (const format of ["plain", "ssml"] as const) {
        const spoken = async (textrefs: boolean) =>
          (await extractUtterances(parseMarkup(html, undefined, { textrefs }), { format, segmentation: { mode: "sentence" }, interruptions: { abbreviation } })).map(
            (u) => u[format],
          );
        t.deepEqual(await spoken(true), await spoken(false), `${format} ${abbreviation}: ${html}`);
      }
    }
  }
});

test("segmentation: sentence keeps an abbreviation's alias in the sentence holding the abbreviation", async (t) => {
  const cases = [
    {
      html: '<p>The <abbr title="World Health Organization">W.H.O.</abbr> said.</p>',
      after: ["The W.H.O. (World Health Organization) said."],
      inline: ["The World Health Organization said."],
    },
    {
      html: '<p>She joined the <abbr title="World Health Organization">W.H.O.</abbr> Then she left.</p>',
      after: ["She joined the W.H.O. (World Health Organization)", "Then she left."],
      inline: ["She joined the World Health Organization.", "Then she left."],
    },
  ];
  for (const { html, ...expected } of cases) {
    for (const textrefs of [false, true]) {
      for (const format of ["plain", "ssml"] as const) {
        for (const abbreviation of ["after", "inline"] as const) {
          const utterances = await extractUtterances(parseMarkup(html, undefined, { textrefs }), {
            format,
            segmentation: { mode: "sentence" },
            interruptions: { abbreviation },
          });
          t.deepEqual(
            utterances.map((u) => u[format]),
            expected[abbreviation],
            `${format} ${abbreviation} textrefs=${textrefs}: ${html}`,
          );
        }
      }
    }
  }
});

test("segmentation: sentence keeps the text after an inline alias in its sentence when the abbreviation holds a sentence end", async (t) => {
  const cases = [
    { html: '<p>She was born in the <abbr title="United States">U. S.</abbr></p>', expected: ["She was born in the United States."] },
    { html: '<p>She was born in the <abbr title="United States">U. S</abbr>.</p>', expected: ["She was born in the United States."] },
    {
      html: '<p>She was born in the <abbr title="United States">U. S.</abbr>, then left.</p>',
      expected: ["She was born in the United States, then left."],
    },
  ];
  for (const { html, expected } of cases) {
    for (const textrefs of [false, true]) {
      for (const format of ["plain", "ssml"] as const) {
        const utterances = await extractUtterances(parseMarkup(html, undefined, { textrefs }), {
          format,
          segmentation: { mode: "sentence" },
          interruptions: { abbreviation: "inline" },
        });
        t.deepEqual(
          utterances.map((u) => u[format]),
          expected,
          `${format} textrefs=${textrefs}: ${html}`,
        );
      }
    }
  }
});

test("segmentation: sentence keeps the final sentence terminator of an inline alias's abbreviation when it ends the sentence", async (t) => {
  const cases = [
    { html: '<p>She joined the <abbr title="World Health Organization">W.H.O.</abbr></p>', expected: ["She joined the World Health Organization."] },
    { html: '<p><abbr title="World Health Organization">W.H.O.</abbr></p>', expected: ["World Health Organization."] },
    {
      html: '<p>She bought apples, pears, <abbr title="et cetera">etc.</abbr> Then she left.</p>',
      expected: ["She bought apples, pears, et cetera.", "Then she left."],
    },
    {
      html: '<p>She joined the <abbr title="World Health Organization">WHO</abbr>. Then she left.</p>',
      expected: ["She joined the World Health Organization.", "Then she left."],
    },
    {
      html: '<p>She joined <abbr title="Doctors Without Borders!">MSF.</abbr> Then she left.</p>',
      expected: ["She joined Doctors Without Borders!", "Then she left."],
    },
    {
      html: '<p>She said “I joined the <abbr title="World Health Organization">W.H.O.</abbr>” Then she left.</p>',
      expected: ["She said “I joined the World Health Organization.”", "Then she left."],
    },
    {
      html: '<p lang="de">Sie sagte „bei der <abbr title="Weltgesundheitsorganisation">W.H.O.</abbr>“ Dann ging sie.</p>',
      expected: ["Sie sagte „bei der Weltgesundheitsorganisation.“", "Dann ging sie."],
    },
    {
      html: '<p>She joined (the <abbr title="World Health Organization">W.H.O.</abbr>) Then she left.</p>',
      expected: ["She joined (the World Health Organization.)", "Then she left."],
    },
    {
      html: '<p lang="hi">वह <abbr title="विश्व स्वास्थ्य संगठन">डब्ल्यूएचओ।</abbr> फिर चली गई।</p>',
      expected: ["वह विश्व स्वास्थ्य संगठन।", "फिर चली गई।"],
    },
  ];
  for (const { html, expected } of cases) {
    for (const textrefs of [false, true]) {
      for (const format of ["plain", "ssml"] as const) {
        const utterances = await extractUtterances(parseMarkup(html, undefined, { textrefs }), {
          format,
          segmentation: { mode: "sentence" },
          interruptions: { abbreviation: "inline" },
        });
        t.deepEqual(
          utterances.map((u) => u[format]),
          expected,
          `${format} textrefs=${textrefs}: ${html}`,
        );
      }
    }
  }
});

test("segmentation: sentence keeps an inline alias alone in its block whole", async (t) => {
  const html = '<p><abbr title="Martin Luther King Jr. Day">MLK Day</abbr></p>';
  for (const textrefs of [false, true]) {
    for (const format of ["plain", "ssml"] as const) {
      const utterances = await extractUtterances(parseMarkup(html, undefined, { textrefs }), {
        format,
        segmentation: { mode: "sentence" },
        interruptions: { abbreviation: "inline" },
      });
      t.deepEqual(
        utterances.map((u) => u[format]),
        ["Martin Luther King Jr. Day"],
        `${format} textrefs=${textrefs}`,
      );
    }
  }
});

test("segmentation: sentence breaks in the same places whatever an abbreviation's mode", async (t) => {
  const inputs = [
    '<p>First. <abbr title="World Health Organization">WHO</abbr> said.</p>',
    '<p>First <abbr title="World Health Organization">WHO</abbr>. Then said.</p>',
    '<p>First. The <abbr title="World Health Organization">WHO</abbr> said. Third.</p>',
    '<p>First. <abbr title="U.S. Army">USA</abbr> said. Third.</p>',
    '<p>The <abbr title="World Health Organization">W.H.O.</abbr> said.</p>',
    '<p>She joined the <abbr title="World Health Organization">W.H.O.</abbr> Then she left.</p>',
  ];
  for (const html of inputs) {
    for (const textrefs of [false, true]) {
      for (const format of ["plain", "ssml"] as const) {
        const sentences = async (abbreviation: "inline" | "after" | "never") =>
          (await extractUtterances(parseMarkup(html, undefined, { textrefs }), { format, segmentation: { mode: "sentence" }, interruptions: { abbreviation } }))
            .length;
        const never = await sentences("never");
        for (const abbreviation of ["inline", "after"] as const) {
          t.is(await sentences(abbreviation), never, `${format} ${abbreviation} textrefs=${textrefs}: ${html}`);
        }
      }
    }
  }
});

test("a footnote read apart from its announcement starts its block at the announcement", async (t) => {
  const html =
    '<p>See<a href="#a" role="doc-noteref">1</a> and<a href="#b" role="doc-noteref">2</a> now.</p>' +
    '<aside id="a" role="doc-footnote"><p>First.</p></aside>' +
    '<aside id="b" role="doc-footnote"><p>Note<span role="doc-pagebreak" aria-label="5"></span> text.</p></aside>';
  const { utterances, blockStarts } = await extractUtterancesWithSources(parseMarkup(html), { format: "plain", contextualize: ["footnote"] });
  t.deepEqual(
    utterances.map((u, i) => [u.plain, blockStarts[i]]),
    [
      ["See and now.", true],
      ["Start of the footnote. First. End of the footnote.", false],
      ["Start of the footnote.", true],
      ["Note text.", false],
      ["Page 5", false],
      ["End of the footnote.", false],
    ],
  );
});
