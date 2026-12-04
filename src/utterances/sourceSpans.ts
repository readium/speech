import type { GuidedNavigationObject } from "@readium/shared";
import type { LocatorOptions } from "../decorator/createLocator.js";
import type { UtteranceOffset } from "../utterance.js";
import type { Piece } from "./piece.js";
import { preciseLocateFor, quoteLocate, resolveNodeLocate, type QuotePlace } from "./locate.js";
import { pieceText } from "./mergeUtterances.js";
import { recordPage, type PageChar, type PageRun } from "./pageRecord.js";
import { collapseSpaces, stripSsmlTags } from "./plainText.js";
import { plainTextOf } from "./tableStructure.js";
import { nameLocate, nameReplacesText } from "./names.js";
import { splitOnPlaceholders } from "./text.js";
import { embeddedTargetRoleSet, interruptionRoleSet, textReferenceRoleSet, type WalkContext } from "./walkContext.js";
import { nameOf, nodeRoles, nodeText } from "./nodeFields.js";

// In a span's `map`: a spoken space, and a spoken character its node's own text dropped (e.g. a bracket).
const SPACE = -1;
const DROPPED = -2;

// Where a stretch of an utterance's plain text, from `at`, comes from in `node`'s own text.
export type SourceSpan = TextSpan | AliasSpan;

// `block`: the outermost element whose own text holds `node`'s, where `node`'s starts in it, and where that text isn't the page's.
// `offPage`: where the node's own text isn't the page's: the point a marker's text is left out at.
type InBlock = { block?: { node: GuidedNavigationObject; at: number; offPage: Range[] }; offPage?: Range[] };

interface TextSpan extends InBlock {
  node: GuidedNavigationObject;
  ownText: string;
  at: number;
  // The own-text position of each character spoken from `at`, or SPACE/DROPPED.
  map: number[];
  // Taken from text other than the node's own (a figure's or table's name), so never located bare.
  quotedOnly?: boolean;
}

// Spoken text that isn't on the page, located on `[start, end)` of the own text, and never cut.
interface AliasSpan extends InBlock {
  node: GuidedNavigationObject;
  at: number;
  start: number;
  end: number;
  alias: LocatorOptions;
  // Unset on the piece reading it: the piece's whole text, whatever gets appended to it.
  length?: number;
}

const isText = (span: SourceSpan): span is TextSpan => "map" in span;

// An alias of an element without text, e.g. a named icon link, reads none of the page.
const readsNoPage = (span: AliasSpan) => span.end === span.start;

// An utterance's spans, an alias's sized to the text it's on.
export function spansOf(utterance: Piece, ctx: WalkContext): SourceSpan[] {
  const spans = utterance.spans ?? [];
  return spans.map((span) => (isText(span) || span.length !== undefined ? span : { ...span, length: pieceText(utterance, ctx).length }));
}

export function setSpans(utterance: Piece, spans: SourceSpan[]): void {
  if (spans.length > 0) utterance.spans = spans;
}

export function setAliasSpan(piece: Piece, node: GuidedNavigationObject, range: { start: number; end: number }, alias: LocatorOptions): void {
  setSpans(piece, [{ node, at: 0, alias, ...range }]);
}

const positions = (from: number, to: number) => Array.from({ length: to - from }, (_, k) => from + k);

// `ownText` spoken whole from `at` in the utterance: e.g. a cell's value in its header's announcement.
// In the node's own text, an inline element's name is read in place of its text, as in running text.
export function setQuotedSpan(utterance: Piece, node: GuidedNavigationObject, ownText: string, at: number, ctx: WalkContext): void {
  if (nameReplacesText(node)) {
    const alias = nameLocate(node, ctx);
    if (alias) setSpans(utterance, [{ node, at, start: 0, end: plainTextOf(node).length, alias, length: ownText.length }]);
    return;
  }
  if (ownText !== spokenOwnTextOf(node)) {
    setSpans(utterance, [{ node, ownText, at, map: positions(0, ownText.length), quotedOnly: true }]);
    return;
  }
  const page = plainTextOf(node);
  const embedded = embeddedRanges(node);
  const offPage = ownOffPage(embedded);
  const named = embedded.filter(({ child }) => nameReadInText(child));
  if (named.length === 0) {
    setSpans(utterance, [{ node, ownText, at, map: positions(0, ownText.length), offPage }]);
    return;
  }
  // Spaces around a name are spoken, not its element's text, as the aligner places running text.
  const ownMap = (from: number, to: number) => positions(from, to).map((p) => (isSpace(page[p]) ? SPACE : p));
  const spans: SourceSpan[] = [];
  let from = 0;
  // Where the page text at `from` is spoken, names being read in place of their elements' text.
  let spokenAt = at;
  for (const { child, start, end } of named) {
    if (start > from) spans.push({ node, ownText: page, at: spokenAt, map: ownMap(from, start), offPage });
    spokenAt += start - from;
    const name = nameInText(page, start, end, nameOf(child)!);
    const alias = nameLocate(child, ctx);
    if (alias) spans.push({ node: child, at: spokenAt, start: 0, end: end - start, alias, length: name.length, block: { node, at: start, offPage } });
    spokenAt += name.length;
    from = end;
  }
  if (from < page.length) spans.push({ node, ownText: page, at: spokenAt, map: ownMap(from, page.length), offPage });
  setSpans(utterance, spans);
}

// An inline child whose name is read in its parent's text, in place of its own; a marker's is read apart.
const nameReadInText = (child: GuidedNavigationObject) => nameReplacesText(child) && !holdsMarker(child);

// A name read where an element without text sits, e.g. an icon link, is set apart from the words around it.
function nameInText(page: string, start: number, end: number, name: string): string {
  if (end > start) return name;
  const before = start > 0 && !isSpace(page[start - 1]) ? " " : "";
  const after = end < page.length && !isSpace(page[end]) ? " " : "";
  return before + name + after;
}

// A node's own text as spoken: as printed, but with a name read in place of an inline element's text.
export function spokenOwnTextOf(node: GuidedNavigationObject): string {
  if (nameReplacesText(node)) return nameOf(node)!;
  const page = plainTextOf(node);
  let spoken = "";
  let from = 0;
  for (const { child, start, end } of embeddedRanges(node)) {
    if (!nameReadInText(child)) continue;
    spoken += page.slice(from, start) + nameInText(page, start, end, child.name!);
    from = end;
  }
  return spoken + page.slice(from);
}

type Range = { start: number; end: number };

// Where each inline child's text sits in `node`'s own text, placed as the walk places running text; none if any can't be.
function embeddedRanges(node: GuidedNavigationObject): { child: GuidedNavigationObject; start: number; end: number }[] {
  const ssml = nodeText(node.text)?.ssml;
  if (!ssml) return [];
  const children = new Map((node.children ?? []).map((child) => [child.id, child] as const));
  const aligner = ownTextAligner(node);
  const embedded: Embedding[] = [];
  for (const segment of splitOnPlaceholders(ssml)) {
    if (segment.abbreviation === "alias") continue;
    const child = segment.placeholderId === undefined ? undefined : children.get(segment.placeholderId);
    if (child) {
      embedded.push(aligner.embed(child));
      continue;
    }
    const text = stripSsmlTags(segment.ssml ?? "");
    if (text && !aligner.place(text)) return [];
  }
  aligner.finish();
  return embedded.flatMap(({ child, range }) => (range ? [{ child, ...range }] : []));
}

// A noteref's or page break's own text is a marker, not prose in the node's text, unlike a link's or text reference's words.
export function holdsMarker(child: GuidedNavigationObject): boolean {
  return nodeRoles(child).some((role) => interruptionRoleSet.has(role) && !textReferenceRoleSet.has(role));
}

const ownOffPage = (embedded: ReturnType<typeof embeddedRanges>): Range[] =>
  embedded.filter(({ child }) => holdsMarker(child)).map(({ start, end }) => ({ start, end }));

const lengthOf = (span: SourceSpan) => (isText(span) ? span.map.length : span.length!);

// `spans` cut to `[from, to)` of the text they're in, positioned in that slice; an alias is kept whole if it's in it.
export function sliceSpans(spans: SourceSpan[], from: number, to: number): SourceSpan[] {
  const sliced: SourceSpan[] = [];
  for (const span of spans) {
    const spanEnd = span.at + lengthOf(span);
    if (spanEnd <= from || span.at >= to) continue;
    if (!isText(span)) {
      sliced.push({ ...span, at: span.at - from });
      continue;
    }
    const start = Math.max(span.at, from);
    const map = span.map.slice(start - span.at, Math.min(spanEnd, to) - span.at);
    if (map.some((position) => position >= 0)) sliced.push({ ...span, at: start - from, map });
  }
  return sliced;
}

// The spans of `pieces` joined into one text, each piece at `ranges[k]` of it.
export function joinedSpans(pieces: Piece[], ranges: { start: number; end: number }[], ctx: WalkContext): SourceSpan[] {
  return pieces.flatMap((piece, k) =>
    sliceSpans(spansOf(piece, ctx), 0, ranges[k].end - ranges[k].start).map((span) => ({ ...span, at: span.at + ranges[k].start })),
  );
}

const isSpace = (char: string) => /\s/.test(char);
const isDroppable = (char: string) => /[\p{Ps}\p{Pe}\p{Pi}\p{Pf}"']/u.test(char);

// Places, in order, the texts read out of `node`'s own text, skipping whitespace and the brackets it drops.
// Between two texts, only an embedded child's text can be skipped (e.g. a link's words): that places the child.
// `finish()` places the children left at the end.
export interface OwnTextAligner {
  place(text: string): TextSpan | undefined;
  embed(child: GuidedNavigationObject): Embedding;
  finish(): void;
}

// One occurrence of a child in the node's text. `range`, once placed: where the child's own text sits in the node's,
// from its first character matched, its whitespace included; for a marker, the empty point its text is left out at, and
// for an element without text, e.g. an icon link, the empty point it sits at.
export interface Embedding {
  child: GuidedNavigationObject;
  range?: Range;
}

export function ownTextAligner(node: GuidedNavigationObject): OwnTextAligner {
  const ownText = plainTextOf(node);
  let cursor = 0;
  let embedded: Embedding[] = [];
  const matchFrom = (text: string, from: number): { map: number[]; end: number } | undefined => {
    const map = new Array<number>(text.length);
    let j = from;
    let end = -1;
    for (let i = 0; i < text.length; i++) {
      if (isSpace(text[i])) {
        map[i] = SPACE;
        continue;
      }
      while (j < ownText.length && isSpace(ownText[j])) j++;
      if (ownText[j] === text[i]) {
        map[i] = j;
        end = ++j;
      } else if (isDroppable(text[i])) map[i] = DROPPED;
      else return undefined;
    }
    // Only spaces and dropped brackets, e.g. ") (" between two notes, read none of the own text.
    if (end === -1) return text === "" ? undefined : { map, end: from };
    return { map, end };
  };
  // The embedded children's text the node holds, each from where the previous one found ends.
  const skipEmbedded = () => {
    const skipped: { embedding: Embedding; range?: Range; end: number }[] = [];
    for (const embedding of embedded) {
      const from = skipped.length ? skipped[skipped.length - 1].end : cursor;
      const text = plainTextOf(embedding.child);
      if (holdsMarker(embedding.child) || !/\S/.test(text)) {
        skipped.push({ embedding, range: { start: from, end: from }, end: from });
        continue;
      }
      const match = matchFrom(text, from);
      if (!match) continue;
      const first = match.map.findIndex((position) => position >= 0);
      const start = match.map[first] - first;
      // Placed only where the node holds its text as is: skipped over, but not placed, where it differs.
      const verbatim = ownText.slice(start, start + text.length) === text;
      skipped.push({ embedding, range: verbatim ? { start, end: start + text.length } : undefined, end: match.end });
    }
    embedded = [];
    return skipped;
  };
  return {
    embed(child) {
      const embedding: Embedding = { child };
      embedded.push(embedding);
      return embedding;
    },
    place(text) {
      // Right after the children's text the node holds, else before it, in case a child's text isn't there but reads the same.
      const skipped = skipEmbedded();
      const starts = [cursor, ...skipped.map(({ end }) => end)];
      for (let k = starts.length - 1; k >= 0; k--) {
        const match = matchFrom(text, starts[k]);
        if (!match) continue;
        skipped.slice(0, k).forEach(({ embedding, range }) => (embedding.range = range));
        cursor = match.end;
        return { node, ownText, at: 0, map: match.map };
      }
      return undefined;
    },
    finish() {
      for (const { embedding, range, end } of skipEmbedded()) {
        embedding.range = range;
        cursor = end;
      }
    },
  };
}

// `piece`'s spans read from `child`'s own text, placed in `block`'s, where `child`'s starts at `at`.
export function placeInBlock(piece: Piece, child: GuidedNavigationObject, block: GuidedNavigationObject, at: number, offPage: Range[]): void {
  piece.spans = piece.spans?.map((span) => {
    const inner = span.block ?? { node: span.node, at: 0 };
    return inner.node === child ? { ...span, block: { node: block, at: at + inner.at, offPage } } : span;
  });
}

// Where a node's own text isn't the page's, from its `embedded` children: a marker, or one in the text of a child placed in it.
export function offPageOf(embedded: { embedding: Embedding; pieces: Piece[] }[]): Range[] {
  return embedded.flatMap(({ embedding: { child, range }, pieces }) => {
    if (!range) return [];
    if (holdsMarker(child)) return [range];
    return ownOffPageIn(pieces, child).map((stop) => ({ start: range.start + stop.start, end: range.start + stop.end }));
  });
}

// `node`'s stretches that aren't the page's, as the spans of its pieces carry them.
function ownOffPageIn(pieces: Piece[], node: GuidedNavigationObject): Range[] {
  for (const span of pieces.flatMap((piece) => piece.spans ?? [])) {
    if (span.node === node && !span.block) return span.offPage ?? [];
    if (span.block?.node === node) return span.block.offPage;
  }
  return [];
}

// Gives the spans read from `node`'s own text where it isn't the page's.
export function markOffPage(pieces: Piece[], node: GuidedNavigationObject, offPage: Range[]): void {
  if (offPage.length === 0) return;
  for (const piece of pieces) piece.spans = piece.spans?.map((span) => (span.node === node ? { ...span, offPage } : span));
}

// The stretch of own text that `spans` were placed on, if any.
export function ownRange(spans: (SourceSpan | undefined)[]): { start: number; end: number } | undefined {
  let start = Infinity;
  let end = -1;
  for (const span of spans) {
    if (!span || !isText(span)) continue;
    for (const position of span.map) {
      if (position < 0) continue;
      if (position < start) start = position;
      if (position + 1 > end) end = position + 1;
    }
  }
  return end === -1 ? undefined : { start, end };
}

// Places each of `pieces`, read in order out of `node`'s own text.
export function placeInOwnText(pieces: Piece[], node: GuidedNavigationObject, ctx: WalkContext): void {
  const aligner = ownTextAligner(node);
  for (const piece of pieces) {
    const span = aligner.place(pieceText(piece, ctx));
    if (span) setSpans(piece, [span]);
  }
}

// A span's stretches of its own text, split where a dropped character or unspoken own text lies between.
function ownRuns(span: TextSpan): { start: number; end: number }[] {
  // Empty own text (e.g. an empty cell read with its header) still marks real content, unlike an announcement.
  if (span.ownText === "") return [{ start: 0, end: 0 }];
  const runs: { start: number; end: number }[] = [];
  let previous = -1;
  span.map.forEach((position, i) => {
    if (position < 0) return;
    const run = runs[runs.length - 1];
    const joins = run && span.ownText.slice(run.end, position).trim() === "" && span.map.slice(previous + 1, i).every((between) => between === SPACE);
    if (joins) run.end = position + 1;
    else runs.push({ start: position, end: position + 1 });
    previous = i;
  });
  return runs;
}

// Where a span's own text is quoted: in its block's text when the block takes the same textref, else in its own.
function quotePlace(span: SourceSpan, nodeRef: ResolvedRef, ctx: WalkContext): QuotePlace {
  const { block } = span;
  const quoted = isText(span) && span.quotedOnly;
  if (block && !nodeRef.own && !quoted && resolveNodeLocate(block.node, ctx.ancestorChains)?.owner === nodeRef.owner) {
    return { node: block.node, text: plainTextOf(block.node), at: block.at, offPage: block.offPage };
  }
  return { node: span.node, text: isText(span) ? span.ownText : plainTextOf(span.node), at: 0, offPage: span.offPage ?? [] };
}

type ResolvedRef = NonNullable<ReturnType<typeof resolveNodeLocate>>;

// The node whose own text all of `spans` read, text embedded in it counted where it's embedded, the stretch they read,
// whether they leave other words of it unread, and the first marker the text leaves out inside the stretch, where the
// stretch stops being one stretch of the page.
function ownTextPart(
  spans: SourceSpan[],
): { node: GuidedNavigationObject; start: number; end: number; partial: boolean; markerAt?: number } | undefined {
  const node = spans[0] && (spans[0].block?.node ?? spans[0].node);
  if (!node) return undefined;
  let start = Infinity;
  let end = -1;
  for (const span of spans) {
    const at = span.node === node ? 0 : span.block?.node === node ? span.block.at : undefined;
    if (at === undefined) return undefined;
    const positions = isText(span) ? span.map.filter((position) => position >= 0) : readsNoPage(span) ? [] : [span.start, span.end - 1];
    for (const position of positions) {
      start = Math.min(start, at + position);
      end = Math.max(end, at + position + 1);
    }
  }
  if (end === -1) return undefined;
  const ownText = plainTextOf(node);
  const markers = embeddedRanges(node).filter(({ child }) => holdsMarker(child));
  const leftUnread = (from: number, to: number) => {
    for (let i = from; i < to; ) {
      const char = String.fromCodePoint(ownText.codePointAt(i)!);
      if (/[\p{L}\p{N}]/u.test(char) && !markers.some((marker) => i >= marker.start && i < marker.end)) return true;
      i += char.length;
    }
    return false;
  };
  const markerAt = markers.find((marker) => marker.start > start && marker.start < end)?.start;
  return { node, start, end, partial: leftUnread(0, start) || leftUnread(end, ownText.length), markerAt };
}

// Where `spans` reading one node's own text are: the stretch they read, quoted with the text around it up to any marker
// inside it, e.g. "Built in 1698" of "Built in 1698." read before a note, or, when they read all of it, the node, its
// text quoted when its textref is an ancestor's.
export function ownTextLocate(spans: SourceSpan[], ctx: WalkContext): LocatorOptions | undefined {
  const part = ownTextPart(spans);
  if (!part) return undefined;
  if (part.partial) return locateInOwnText(part.node, part.start, part.markerAt ?? part.end, ctx);
  return preciseLocateFor(resolveNodeLocate(part.node, ctx.ancestorChains), plainTextOf(part.node));
}

// `start`–`end` of `node`'s own text quoted with the text around it, which tells it apart from the same text elsewhere there.
export function locateInOwnText(node: GuidedNavigationObject, start: number, end: number, ctx: WalkContext): LocatorOptions | undefined {
  const nodeRef = resolveNodeLocate(node, ctx.ancestorChains);
  if (!nodeRef) return undefined;
  return quoteLocate(nodeRef.ref, { node, text: plainTextOf(node), at: 0, offPage: ownOffPage(embeddedRanges(node)) }, start, end);
}

// An alias of an inline element's text, quoted in its block; none when the element has its own box.
function aliasLocateInBlock(span: AliasSpan, ctx: WalkContext): LocatorOptions | undefined {
  if (!span.block || readsNoPage(span) || resolveNodeLocate(span.node, ctx.ancestorChains)?.own) return undefined;
  return locateInOwnText(span.block.node, span.block.at + span.start, span.block.at + span.end, ctx);
}

// An utterance's `offsets`: one per stretch of a node's own text it speaks.
export function buildOffsets(utterance: Piece, ctx: WalkContext): UtteranceOffset[] {
  type Run = { span: SourceSpan; nodeRef?: ResolvedRef; place?: QuotePlace; start: number; end: number };
  type Located = Run & { nodeRef: ResolvedRef; place: QuotePlace };
  const spans = spansOf(utterance, ctx);
  const runsBySpan = spans.map((span): Run[] => {
    const nodeRef = resolveNodeLocate(span.node, ctx.ancestorChains);
    const place = nodeRef && quotePlace(span, nodeRef, ctx);
    return isText(span) ? ownRuns(span).map((run) => ({ span, nodeRef, place, ...run })) : [{ span, nodeRef, place, start: span.start, end: span.end }];
  });
  const located = runsBySpan.flat().filter((run): run is Located => !!run.nodeRef);
  const text = pieceText(utterance, ctx);
  const only = located.length === 1 ? located[0].span : undefined;
  const speaksAll = !!only && isText(only) && only.at === 0 && only.map.length === text.length && !only.map.includes(DROPPED);
  const chars: PageChar[] = Array.from({ length: text.length }, () => ({ offset: -1, at: -1 }));
  const quotes = located.map(({ place, nodeRef, start, end }) => quoteLocate(nodeRef.ref, place, place.at + start, place.at + end));
  const offsets: UtteranceOffset[] = located.map(({ span, nodeRef, start, end }, k) => {
    if (!isText(span)) {
      for (let i = span.at; i < Math.min(span.at + span.length!, text.length); i++) chars[i] = { offset: k, at: -1 };
      return { start, end, locate: aliasLocateInBlock(span, ctx) ?? span.alias };
    }
    span.map.forEach((position, i) => {
      if (position >= start && position < end && span.at + i < text.length) chars[span.at + i] = { offset: k, at: position - start };
    });
    // Bare only when the run is all the utterance speaks: next to other text, its quote is what places it in the spoken text.
    const bare = speaksAll && start === 0 && end === span.ownText.length && nodeRef.own && !span.quotedOnly;
    return { start, end, locate: bare ? nodeRef.ref : quotes[k] };
  });
  if (offsets.length > 0) {
    // SSML is measured with its spacing kept; engines report positions in `stripSsmlTags()` text.
    const collapsed = ctx.format === "ssml" ? collapseSpaces(text) : undefined;
    const spoken = collapsed ? collapsed.text : text;
    const runs = pageRuns(spans, runsBySpan, ctx);
    recordPage(offsets, { spoken, measured: text, runs, quotes, chars: collapsed ? collapsed.kept.map((i) => chars[i]) : chars });
  }
  return offsets;
}

// A reference's children are its targets, printed elsewhere: they're on this page text only if all of it is under the reference.
function printedWith(node: GuidedNavigationObject, spans: SourceSpan[], ctx: WalkContext): boolean {
  const refs = (ctx.ancestorChains.get(node) ?? []).filter((n) => nodeRoles(n).some((role) => embeddedTargetRoleSet.has(role)));
  return refs.every((ref) => spans.every((span) => span.node === ref || ctx.ancestorChains.get(span.node)?.includes(ref)));
}

// Each span's runs as read from the page, in spoken order, placed in their block's text. An alias's abbreviation, or the
// text a name is read in place of, is on the page; a target read in place of its reference isn't.
function pageRuns(spans: SourceSpan[], runsBySpan: Range[][], ctx: WalkContext): PageRun[] {
  const order = spans.map((_, s) => s).sort((a, b) => spans[a].at - spans[b].at);
  return order.flatMap((s): PageRun[] => {
    const span = spans[s];
    const { node } = span;
    const spokenEnd = span.at + lengthOf(span);
    if (!printedWith(node, spans, ctx) || (isText(span) && span.quotedOnly)) return [{ offPage: true, spokenEnd }];
    const { node: block, at } = span.block ?? { node, at: 0 };
    const blockText = block === node && isText(span) ? span.ownText : plainTextOf(block);
    if (!isText(span)) return readsNoPage(span) ? [] : [{ block, blockText, start: at + span.start, end: at + span.end, spokenStart: span.at, spokenEnd }];
    return runsBySpan[s].flatMap(({ start, end }): PageRun[] => {
      const spoken = span.map.flatMap((position, i) => (position >= start && position < end ? [span.at + i] : []));
      if (spoken.length === 0) return [];
      return [{ block, blockText, start: at + start, end: at + end, spokenStart: spoken[0], spokenEnd: spoken[spoken.length - 1] + 1 }];
    });
  });
}
