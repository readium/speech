import { ssmlAttrEscape } from "@readium/helpers";
import { valueForLanguage } from "../utils/language.js";
import {
  bindNamespacesInward,
  declaredLanguage,
  decodeSsmlEntities,
  parseSsml,
  serializeSsml,
  setSsmlAttribute,
  ssmlElements,
  unwrapSsmlElements,
  type SsmlElement,
} from "./ssml.js";
import type { WalkContext } from "./walkContext.js";
import type { Piece } from "./piece.js";

// Removes `<lang xml:lang="...">...</lang>` wrapping from an SSML string,
// keeping the inner text merged into the surrounding flow, and the `xml:lang` of
// any other element (keeping the element) — for the
// `language: "block-level"` (the default) and `"none"` extraction options, which
// ignore a node's own inline language spans (only `"always"` honors them).
export function stripLangTags(ssml: string): string {
  const nodes = parseSsml(bindNamespacesInward(ssml, (element) => element.name === "lang" && declaredLanguage(element) !== undefined));
  const declaring = [...ssmlElements(nodes)].filter((element) => declaredLanguage(element) !== undefined);
  if (declaring.length === 0) return ssml;
  const isLang = (element: SsmlElement) => declaring.includes(element) && element.name === "lang";
  for (const element of declaring) if (!isLang(element)) setSsmlAttribute(element, "xml:lang", undefined);
  return serializeSsml(unwrapSsmlElements(nodes, isLang));
}

// The language content declared in `language` is spoken in, per `languageOverrides`.
export function overriddenLanguage(language: string | undefined, languageOverrides: Record<string, string>): string | undefined {
  return language === undefined ? undefined : (valueForLanguage(languageOverrides, language) ?? language);
}

// The language content declared in `declared` is spoken in: the content's when undeclared, or always with "none".
export function languageFor(declared: string | undefined, ctx: WalkContext): string | undefined {
  return overriddenLanguage(ctx.language === "none" ? ctx.contentLanguage : declared ?? ctx.contentLanguage, ctx.languageOverrides);
}

// The languages of a run of pieces: its worded pieces' and its wordless ones'.
interface RunLanguages {
  content?: string;
  wordless?: string;
}

// Whether one tag is a prefix of the other, subtag by subtag and case-insensitively (RFC 4647 basic filtering):
// "en" and "en-US", not "en-US" and "en-GB".
export function prefixLanguages(a: string | undefined, b: string | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  const [shorter, longer] = [a, b].map((tag) => tag.toLowerCase().split("-")).sort((x, y) => x.length - y.length);
  return shorter.every((subtag, i) => subtag === longer[i]);
}

const moreSpecific = (a: string, b: string) => (b.split("-").length > a.split("-").length ? b : a);

// Whether `piece` is read inside a span in another language, honored inline: SSML wraps it in a `<lang>` there.
function wrappedInline(piece: Piece, ctx: WalkContext): boolean {
  return ctx.language === "always" && !!piece.enclosingLanguage && !!piece.language && !prefixLanguages(piece.language, piece.enclosingLanguage);
}

// Adds `piece` to `run`, `false` when its language disagrees. A run takes the more specific of two prefix tags.
function joinsRun(run: RunLanguages, piece: Piece, ctx: WalkContext): boolean {
  const { language } = piece;
  if (language === undefined || (ctx.format === "ssml" && wrappedInline(piece, ctx))) return true;
  if (isWordless(piece)) {
    run.wordless = language;
    return true;
  }
  if (run.content !== undefined && !prefixLanguages(run.content, language)) return false;
  run.content = run.content === undefined ? language : moreSpecific(run.content, language);
  return true;
}

// A piece with no words (e.g. a template's ": ") takes the language of the text around it.
function isWordless(piece: Piece): boolean {
  return !/[\p{L}\p{N}]/u.test(piece.plain ?? decodeSsmlEntities(piece.ssml ?? ""));
}

// The language a run of pieces is spoken in, `null` if they disagree.
export function runLanguage(pieces: Piece[], ctx: WalkContext): string | undefined | null {
  const run: RunLanguages = {};
  for (const piece of pieces) {
    if (!joinsRun(run, piece, ctx)) return null;
  }
  return run.content ?? run.wordless;
}

// A piece's SSML, in a `<lang>` when it's read inside a span in another language, honored inline.
export function ssmlInLanguage(piece: Piece, ctx: WalkContext): string {
  const ssml = piece.ssml ?? "";
  if (!wrappedInline(piece, ctx)) return ssml;
  return `<lang xml:lang="${ssmlAttrEscape(piece.language!)}">${ssml}</lang>`;
}

// `pieces` read inside text in `language`. Text that extraction writes itself declares no language, so it takes that
// one, unless inline language changes are honored: then SSML wraps whatever differs in a `<lang>` and plain text splits it off.
export function readInside(pieces: Piece[], language: string | undefined, ctx: WalkContext): void {
  if (!language) return;
  for (const piece of pieces) {
    piece.enclosingLanguage = language;
    if (piece.synthetic && ctx.language !== "always") piece.language = language;
  }
}

// Splits `pieces` into consecutive `[start, end)` runs that each have a `runLanguage()`.
export function languageRuns(pieces: Piece[], ctx: WalkContext): [number, number][] {
  const runs: [number, number][] = [];
  let start = 0;
  let run: RunLanguages = {};
  pieces.forEach((piece, i) => {
    if (joinsRun(run, piece, ctx)) return;
    runs.push([start, i]);
    start = i;
    run = {};
    joinsRun(run, piece, ctx);
  });
  if (pieces.length > 0) runs.push([start, pieces.length]);
  return runs;
}

export function overrideLangTags(ssml: string, languageOverrides: Record<string, string>): string {
  const nodes = parseSsml(ssml);
  let changed = false;
  for (const element of ssmlElements(nodes)) {
    const language = declaredLanguage(element);
    const overridden = overriddenLanguage(language, languageOverrides);
    if (overridden === undefined || overridden === language) continue;
    setSsmlAttribute(element, "xml:lang", overridden);
    changed = true;
  }
  return changed ? serializeSsml(nodes) : ssml;
}
