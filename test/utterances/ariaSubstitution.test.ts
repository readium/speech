import "../domSetup.js";
import test from "ava";
import { parseMarkup } from "@readium/guided-navigation";
import { GuidedNavigationObject } from "@readium/shared";
import { extractUtterances } from "../../src/utterances/extractUtterances.js";
import { resolveBoundaryLocate } from "../../src/utterances/boundaryLocate.js";
import { resolveUtteranceSourceText } from "../../src/utterances/utteranceLocate.js";

function parse(html: string): GuidedNavigationObject[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return parseMarkup(doc.querySelector("body")!, undefined, { textrefs: { roles: true, domRange: true } });
}

function roundTrip(gnd: GuidedNavigationObject[]): GuidedNavigationObject[] {
  return GuidedNavigationObject.deserializeArray(JSON.parse(JSON.stringify(gnd.map((node) => node.serialize()))))!;
}

test("a link's aria-label is read in place of its text, which is what's located", async (t) => {
  const gnd = parse(`<body><p>Into speech. <a href="#ref" aria-label="Source: Wikipedia">[source]</a></p></body>`);
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const [utterance] = await extractUtterances(nodes, { format: "plain" });
    t.is(utterance.plain, "Into speech. Source: Wikipedia");
    const link = utterance.offsets!.find((offset) => offset.locate.text?.highlight === "[source]");
    t.deepEqual(link?.locate.text, { highlight: "[source]", before: "Into speech. " });
  }
});

test("segmentation: sentence locates a paragraph's leading link label on the link's text", async (t) => {
  const gnd = parse(`<body><p><a href="#ref" aria-label="See note one.">[1]</a> Into speech.</p></body>`);
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const utterances = await extractUtterances(nodes, { format: "plain", segmentation: { mode: "sentence" } });
    t.deepEqual(utterances.map((u) => u.plain), ["See note one.", "Into speech."]);
    t.is(utterances[0].locate?.text?.highlight, "[1]");
  }
});

test("segmentation: sentence locates a sentence holding a link label on its page text", async (t) => {
  const gnd = parse(`<body><p>Read here first. <a href="#ref" aria-label="This link">here</a> is the link.</p></body>`);
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const utterances = await extractUtterances(nodes, { format: "plain", segmentation: { mode: "sentence" } });
    t.deepEqual(utterances.map((u) => u.plain), ["Read here first.", "This link is the link."]);
    t.deepEqual(utterances[1].locate?.text, { highlight: "here is the link.", before: "Read here first. " });
  }
});

test("segmentation: sentence never merges a link's aria-labelledby label into the next paragraph", async (t) => {
  const gnd = parse(
    `<body><p>Into speech. <a href="#gloss" aria-labelledby="lbl">*</a></p>` +
      `<p>synthesized speech can be created.</p><span id="lbl" hidden>see glossary entry</span></body>`,
  );
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const utterances = await extractUtterances(nodes, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
    t.deepEqual(utterances.map((u) => u.plain), ["Into speech. see glossary entry", "synthesized speech can be created."]);
  }
});

test("segmentation: sentence locates every sentence of a multi-sentence link label on the link's text", async (t) => {
  const gnd = parse(`<body><p><a href="#ref" aria-label="First part. Second part.">[source]</a></p></body>`);
  const utterances = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(utterances.map((u) => u.plain), ["First part.", "Second part."]);
  for (const utterance of utterances) t.is(utterance.locate?.text?.highlight, "[source]");
});

test("a heading's aria-label is read in place of its text and the links in it", async (t) => {
  const gnd = parse(`<body><h1 aria-label="Chapter One">Chapter <a href="#toc">1</a></h1></body>`);
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const utterances = await extractUtterances(nodes, { format: "plain" });
    t.deepEqual(utterances.map((u) => u.plain), ["Chapter One"]);
  }
});

test("a link's aria-label is read in place of the image it holds", async (t) => {
  const gnd = parse(`<body><p>See <a href="/" aria-label="Home"><img src="logo.png" alt="Logo"></a> for more.</p></body>`);
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const utterances = await extractUtterances(nodes, { format: "plain", contextualize: ["image"] });
    t.deepEqual(utterances.map((u) => u.plain), ["See Home for more."]);
  }
});

test("a link holding a paragraph with a page break is read as written, its aria-label left out", async (t) => {
  const gnd = parse(
    `<body><a href="/story" aria-label="Read the story"><div><p>A lighthouse keeper<span role="doc-pagebreak" aria-label="12"></span> stays.</p></div></a></body>`,
  );
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const utterances = await extractUtterances(nodes, { format: "plain" });
    t.deepEqual(utterances.map((u) => u.plain), ["A lighthouse keeper stays.", "Page 12"]);
  }
});

test("a heading holding a noteref is read as written, its aria-label left out", async (t) => {
  const gnd = parse(
    `<body><h1 aria-label="Chapter One">Chapter 1<a href="#n1" role="doc-noteref">*</a></h1>` +
      `<aside id="n1" role="doc-footnote"><p>The note.</p></aside></body>`,
  );
  for (const nodes of [gnd, roundTrip(gnd)]) {
    const utterances = await extractUtterances(nodes, { format: "plain", contextualize: ["heading1"] });
    t.deepEqual(utterances.map((u) => u.plain), ["Heading level 1.", "Chapter 1", "The note."]);
  }
});

test("a paragraph starting with a link is located on the paragraph, whether or not the link is labelled", async (t) => {
  for (const link of [`<a href="#ref">here</a>`, `<a href="#ref" aria-label="This link">here</a>`]) {
    const gnd = parseMarkup(`<p>${link} is the answer.</p>`, undefined, { textrefs: true });
    const [utterance] = await extractUtterances(gnd, { format: "plain" });
    t.deepEqual(utterance.locate, { cssSelector: "p" }, link);
  }
});

test("an icon link's label is read with the words around it and leaves the page text as printed", async (t) => {
  const gnd = parse(`<body><p>Go to <a href="/" aria-label="Home"><img src="home.png" alt=""></a> now. Then stop.</p></body>`);
  const [utterance] = await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
  t.is(utterance.plain, "Go to Home now.");
  t.is(resolveUtteranceSourceText(utterance), "Go to now.");
  t.deepEqual(utterance.locate?.text, { highlight: "Go to now.", after: " Then stop." });
});

test("an icon link's label is read in a table cell's value as in running text, and highlights the link", async (t) => {
  const gnd = parseMarkup(`<table><tr><th>Site</th></tr><tr><td>See <a href="/" aria-label="Home"><img src="home.png" alt=""></a> here</td></tr></table>`, undefined, {
    textrefs: true,
  });
  const utterances = await extractUtterances(gnd, { format: "plain" });
  const cell = utterances.find((u) => u.plain?.startsWith("Site:"))!;
  t.is(cell.plain, "Site: See Home here");
  t.deepEqual(resolveBoundaryLocate(cell, cell.plain!.indexOf("Home"), "Home".length)?.locate, { cssSelector: "a" });
});

test("a sentence cut by an inline note after a leading icon link is located on its own words", async (t) => {
  const gnd = parse(
    `<body><p><a href="/" aria-label="Home"><img src="home.png" alt=""></a> Start text<a href="#n1" role="doc-noteref">1</a> more text.</p>` +
      `<aside id="n1" role="doc-footnote"><p>The note.</p></aside></body>`,
  );
  const utterances = await extractUtterances(gnd, { format: "plain", interruptions: { noteref: "inline" } });
  t.is(utterances[0].plain, "Home Start text");
  t.is(utterances[0].locate?.text?.highlight, "Start text");
});
