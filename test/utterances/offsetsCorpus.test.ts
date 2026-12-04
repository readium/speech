import "../domSetup.js";
import test from "ava";
import { parseMarkup } from "@readium/guided-navigation";
import { GuidedNavigationObject } from "@readium/shared";
import { loadFixtureInput, loadManifest } from "../testUtils.js";
import { extractUtterances } from "../../src/utterances/extractUtterances.js";
import { resolveBoundaryLocate } from "../../src/utterances/boundaryLocate.js";
import { descriptionOf, nameOf } from "../../src/utterances/nodeFields.js";
import { stripSsmlTags } from "../../src/utterances/plainText.js";
import { plainTextOf } from "../../src/utterances/tableStructure.js";
import type { ExtractUtterancesOptions } from "../../src/utterances/types.js";
import type { LocatorOptions } from "../../src/decorator/createLocator.js";
import { decodeTextFragmentDirective, processTextFragmentDirective } from "@readium/helpers";

const optionSets: Record<string, ExtractUtterancesOptions> = {
  structure: {},
  sentence: { segmentation: { mode: "sentence" } },
  inline: { interruptions: { noteref: "inline", pagebreak: "inline", abbreviation: "inline" } },
  after: { interruptions: { noteref: "after", pagebreak: "after", abbreviation: "after" }, segmentation: { mode: "sentence" } },
  language: { language: "always", segmentation: { mode: "sentence" } },
  contextualized: { contextualize: ["table", "figure", "footnote", "pagebreak", "list", "cell", "rowheader"], segmentation: { mode: "sentence" } },
};

// Every text an offset can be in: each node's own text, its name and its description.
function sourceTexts(nodes: GuidedNavigationObject[], out: string[] = []): string[] {
  for (const node of nodes) {
    out.push(plainTextOf(node));
    const name = nameOf(node);
    if (name !== undefined) out.push(name);
    const description = descriptionOf(node);
    if (description !== undefined) out.push(description);
    if (node.children) sourceTexts(node.children, out);
  }
  return out;
}

for (const entry of loadManifest()) {
  test(`fixture "${entry.id}": every quoted offset is its range of a source text`, async (t) => {
    const gnd = parseMarkup(loadFixtureInput(entry), undefined, { textrefs: true });
    const texts = sourceTexts(gnd);
    for (const [name, options] of Object.entries(optionSets)) {
      for (const format of ["plain", "ssml"] as const) {
        for (const utterance of await extractUtterances(gnd, { ...options, format })) {
          for (const { start, end, locate } of utterance.offsets ?? []) {
            const highlight = locate.text?.highlight;
            if (highlight === undefined) continue;
            t.true(texts.some((text) => text.slice(start, end) === highlight), `${name} ${format}: ${JSON.stringify(highlight)} at ${start}-${end}`);
          }
        }
      }
    }
    t.pass();
  });
}

// The media type parseMarkup sniffs for a string, so the page parses as it does there.
const mediaTypeOf = (input: string) =>
  /<\?xml\b|xmlns:epub=|DOCTYPE\s+html\s+PUBLIC\s+"-\/\/W3C\/\/DTD XHTML/i.test(input.slice(0, 500)) ? "application/xhtml+xml" : "text/html";

const collapse = (text: string) => text.replace(/\s+/g, " ").trim();

// The text `locate` highlights in `doc`, anchored as navigator-html-injectables' rangeFromLocator does: its domRange,
// else its text directive, else its quote within its element (exactly, whitespace aside), else that element. Undefined if
// it anchors nowhere.
function anchoredText(doc: Document, locate: LocatorOptions): string | undefined {
  if (locate.domRange) {
    const point = ({ cssSelector, textNodeIndex, charOffset }: { cssSelector: string; textNodeIndex: number; charOffset?: number }) => {
      const texts = [...(doc.querySelector(cssSelector)?.childNodes ?? [])].filter((node) => node.nodeType === Node.TEXT_NODE);
      return texts[textNodeIndex] && { node: texts[textNodeIndex], offset: charOffset };
    };
    const start = point(locate.domRange.start);
    const end = locate.domRange.end ? point(locate.domRange.end) : start;
    if (start && end) {
      const range = doc.createRange();
      if (start.offset !== undefined) range.setStart(start.node, start.offset);
      else range.setStartBefore(start.node);
      if (end.offset !== undefined) range.setEnd(end.node, end.offset);
      else range.setEndBefore(end.node);
      return range.toString();
    }
  }
  const element = locate.cssSelector ? doc.querySelector(locate.cssSelector) : (doc.body ?? doc.documentElement);
  if (!element) return undefined;
  const directive = decodeTextFragmentDirective(locate.fragment);
  const [range] = directive ? processTextFragmentDirective(directive, doc, element) : [];
  if (range) return range.toString();
  if (!locate.text?.highlight) return element.textContent ?? "";
  const page = collapse(element.textContent ?? "");
  const highlight = collapse(locate.text.highlight);
  const before = collapse(locate.text.before ?? "");
  const after = collapse(locate.text.after ?? "");
  let found: number | undefined;
  for (let i = page.indexOf(highlight); i !== -1; i = page.indexOf(highlight, i + 1)) {
    found ??= i;
    if (page.slice(0, i).trimEnd().endsWith(before) && page.slice(i + highlight.length).trimStart().startsWith(after)) return highlight;
  }
  return found === undefined ? undefined : highlight;
}

const textFragment = { roles: true, textFragment: true } as const;
const textrefForms = { css: true, roles: { roles: true }, domRange: { roles: true, domRange: true }, textFragment, textDirectiveOnly: textFragment } as const;

// Textrefs as another producer may write them: the text directive alone, with no selector.
const keepTextDirectiveOnly = (nodes: GuidedNavigationObject[]): GuidedNavigationObject[] =>
  GuidedNavigationObject.deserializeArray(
    JSON.parse(JSON.stringify(nodes.map((node) => node.serialize())), (key, value) => {
      if (key !== "textref") return value;
      const directive = value.match(/:~:text=.*$/)?.[0];
      return directive && `#${directive}`;
    }),
  )!;

// guided-navigation's output for these doesn't match the page: it moves the <math> out of `OE<math>c</math>D` and
// writes <sub>OED</sub>, and gives `<abbr><dfn>Dr</dfn>.</abbr>`'s term the text "Dr." but the <dfn>'s textref.
// Enable each once guided-navigation's output matches its page.
const unanchorableFixtures = new Set(["abbreviation-with-svg-and-math", "abbreviation-nested-term-punctuation"]);

for (const entry of loadManifest().filter(({ id }) => !unanchorableFixtures.has(id))) {
  test(`fixture "${entry.id}": every locate, offset and word anchors in the page`, async (t) => {
    const input = loadFixtureInput(entry);
    const doc = new DOMParser().parseFromString(input, mediaTypeOf(input));
    for (const [form, textrefs] of Object.entries(textrefForms)) {
      const parsed = parseMarkup(doc.body ?? doc.documentElement, undefined, { textrefs });
      const gnd = form === "textDirectiveOnly" ? keepTextDirectiveOnly(parsed) : parsed;
      for (const [name, options] of Object.entries(optionSets)) {
        for (const format of ["plain", "ssml"] as const) {
          for (const utterance of await extractUtterances(gnd, { ...options, format })) {
            const spoken = utterance.plain ?? stripSsmlTags(utterance.ssml ?? "");
            const at = `${form} ${name} ${format}: ${JSON.stringify(spoken)}`;
            if (utterance.locate) t.not(anchoredText(doc, utterance.locate), undefined, `${at} locate ${JSON.stringify(utterance.locate)}`);
            for (const { locate } of utterance.offsets ?? []) t.not(anchoredText(doc, locate), undefined, `${at} offset ${JSON.stringify(locate)}`);
            for (const match of spoken.matchAll(/\S+/g)) {
              const word = resolveBoundaryLocate(utterance, match.index, match[0].length);
              if (!word) continue;
              const anchored = anchoredText(doc, word.locate);
              t.not(anchored, undefined, `${at} word ${JSON.stringify(match[0])} ${JSON.stringify(word.locate)}`);
              const { text } = word.locate;
              if (!text?.highlight) continue;
              // A word's quote with its context is its offset's (CHANGELOG 0.23.0), or its element's text when the offset is the bare element.
              const quote = (text.before ?? "") + text.highlight + (text.after ?? "");
              const ofOffset = (utterance.offsets ?? []).some(
                ({ locate }) =>
                  locate.cssSelector === word.locate.cssSelector &&
                  (!locate.text?.highlight || (locate.text.before ?? "") + locate.text.highlight + (locate.text.after ?? "") === quote),
              );
              t.true(ofOffset, `${at} word ${JSON.stringify(match[0])} quote ${JSON.stringify(quote)}`);
            }
          }
        }
      }
    }
    t.pass();
  });
}
