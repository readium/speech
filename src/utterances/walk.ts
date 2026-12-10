import { BINDING_PUNCT_CLASS } from "@readium/helpers";
import type { GuidedNavigationObject } from "@readium/shared";
import type { GndRole } from "@readium/guided-navigation";
import type { Interruption } from "./types.js";
import { languageFor, overrideLangTags, readInside, runLanguage, stripLangTags } from "./language.js";
import { descriptionOf, nameOf, nodeRoles, nodeText, spokenText } from "./nodeFields.js";
import {
  hasLangTag,
  hasPlaceholder,
  removeEmptiedPairs,
  resolveNodeText,
  splitOnLangTags,
  splitOnPlaceholders,
  type SsmlSegment,
} from "./text.js";
import { stripSsmlTags } from "./plainText.js";
import { closeTags, openTags } from "./ssml.js";
import {
  contextualizationParamsFor,
  descriptionUtterance,
  entryReadsName,
  isDroppedByAnotherRole,
  isRoleContextualized,
  pushRoleContextualization,
  resolveEntryText,
} from "./contextualization.js";
import { applyFormat, mergeUtterances, pieceText } from "./mergeUtterances.js";
import { holdsMarker, markOffPage, ownRange, ownTextAligner, placeInBlock, locateInOwnText, setAliasSpan, setSpans, sliceSpans, type Embedding } from "./sourceSpans.js";
import { isPageNumber } from "./pageNumber.js";
import { childSaidByAnnouncement, contentChildren, contentPrints, embeddedChildren, labelLanguageOf, namedFromContent, namePieces, nameReplacesText } from "./names.js";
import { formatContentText, formatEntryText, push, pushMergedRuns, pushPiecesOrMerged } from "./utteranceOutput.js";
import { endsWithSentenceTerminator } from "./abbreviationAlias.js";
import { nestTags, type InterruptionTag, type Piece } from "./piece.js";
import { isBlockNode } from "./blocks.js";
import {
  contentlessRoleSet,
  interruptionRoleSet,
  textReferenceRoleSet,
  valueFoldingRoleSet,
  type WalkContext,
} from "./walkContext.js";

// A role another one on the node drops (e.g. a footnote's `aside`) doesn't skip it,
// nor does a role `interruptions` controls instead.
function isSkipped(roles: GndRole[], ctx: WalkContext): boolean {
  return (
    ctx.skip.size > 0 &&
    roles.some((role) => ctx.skip.has(role) && !interruptionRoleSet.has(role) && !isDroppedByAnotherRole(role, roles, ctx))
  );
}

// The roles whose catalog entries `walkNode()` speaks around the node: footnotes, page breaks and text references
// say theirs on their own paths.
function announcedRoles(node: GuidedNavigationObject, ctx: WalkContext): GndRole[] {
  if (announcedTargets.has(node)) return [];
  const roles = nodeRoles(node);
  return roles.filter(
    (role) => !isDroppedByAnotherRole(role, roles, ctx) && role !== "footnote" && role !== "pagebreak" && !textReferenceRoleSet.has(role),
  );
}

// Whether a firing role folds the node's name into its own announcement.
function foldsNameOf(node: GuidedNavigationObject, ctx: WalkContext): boolean {
  return announcedRoles(node, ctx).some((role) => ctx.contextualize.has(role) && entryReadsName(role, node, ctx));
}

// The `interruptions` setting of a node's interruption role, undefined when it has none.
function interruptionOf(roles: GndRole[], ctx: WalkContext): Interruption | undefined {
  const role = roles.find((r) => interruptionRoleSet.has(r));
  return role === undefined ? undefined : (ctx.interruptions[role] ?? "after");
}

// A rowheader read again in a row it spans into: its notes, page breaks and reference targets were read in its own row.
function carriedContext(ctx: WalkContext): WalkContext {
  const interruptions = { ...ctx.interruptions };
  for (const role of interruptionRoleSet) if (role !== "abbreviation") interruptions[role] = "never";
  return { ...ctx, interruptions };
}

// A bare page-number label is always spoken as "Page N", contextualized or not.
function buildPagebreakLabel(node: GuidedNavigationObject, ctx: WalkContext): Piece[] {
  const resolved = resolveNodeText(nodeText(node.text));
  const label = nameOf(node) ?? resolved?.plain ?? stripSsmlTags(resolved?.ssml ?? "");
  if (!label) return [];
  if (isPageNumber(label)) {
    const text = resolveEntryText(ctx, "pagebreak.number", undefined, { number: label.trim() });
    if (text !== undefined) return [formatEntryText(text, ctx)];
  }
  if (nameReplacesText(node)) return namePieces(node, ctx);
  return resolved ? applyFormat(node, resolved, ctx.format, ctx.language, ctx) : [];
}

function appendPeriod(utterance: Piece): void {
  if (utterance.plain !== undefined) utterance.plain += ".";
  if (utterance.ssml !== undefined) utterance.ssml += ".";
}

// A pagebreak's label merges into its "Pagebreak." contextualization as one
// utterance, with a synthesized trailing period, kept when the label can't merge (e.g. in another language).
function buildPagebreakUtterance(node: GuidedNavigationObject, ctx: WalkContext): Piece[] {
  const own = buildPagebreakLabel(node, ctx);
  if (!ctx.contextualize.has("pagebreak")) return own;
  const base = ctx.i18n.exists("pagebreak.block.start") ? "pagebreak.block.start" : "pagebreak.inline";
  const text = resolveEntryText(ctx, base);
  if (text === undefined) return own;
  const contextualization = formatEntryText(text, ctx);
  if (own.length === 0) return [contextualization];
  for (const piece of own) piece.source = node;
  const merged = mergeUtterances([contextualization, ...own], ctx);
  if (!merged) {
    appendPeriod(own[own.length - 1]);
    return [contextualization, ...own];
  }
  appendPeriod(merged);
  return [merged];
}

// A reference's own text, as read in place in its sentence.
function textReferenceText(ref: GuidedNavigationObject, ctx: WalkContext): Piece[] {
  if (nameReplacesText(ref)) return namePieces(ref, ctx);
  const resolved = resolveNodeText(spokenText(ref));
  return resolved ? applyFormat(ref, resolved, ctx.format, ctx.language, ctx) : [];
}

const termMarker = "\u0001";
const valueMarker = "\u0002";

function holdsTerm(node: GuidedNavigationObject): boolean {
  return nodeRoles(node).includes("term") || (node.children ?? []).some(holdsTerm);
}

// Targets whose own contextualization a text reference's announcement or template already says.
const announcedTargets = new Set<GuidedNavigationObject>();

function termPath(node: GuidedNavigationObject): GuidedNavigationObject[] {
  if (!holdsTerm(node)) return [];
  return [node, ...(node.children ?? []).flatMap(termPath)];
}

// A text reference's targets, as one utterance: its `<role>.inline` contextualization, then the targets,
// a glossary term among them worded once deferred through `<role>.term` (e.g. "{{ term }}: {{ value }}").
// Read in place, the term is skipped, the reference's own text just read being it.
function pushTextReferenceTargets(
  ref: GuidedNavigationObject,
  targets: GuidedNavigationObject[],
  out: Piece[],
  ctx: WalkContext,
  suppress: boolean,
  deferred: boolean,
): void {
  if (targets.length === 0) return;
  const role = nodeRoles(ref).find((r) => textReferenceRoleSet.has(r));
  const term = targets.length > 1 ? targets.find(holdsTerm) : undefined;
  const values = targets.filter((target) => target !== term);
  const contextualization = role && ctx.contextualize.has(role) ? resolveEntryText(ctx, `${role}.inline`) : undefined;
  const template =
    role && deferred && term ? resolveEntryText(ctx, `${role}.term`, undefined, { term: termMarker, value: valueMarker }) : undefined;
  const walked = deferred ? targets : values;
  if (contextualization === undefined && !template) {
    walk(walked, out, ctx, suppress);
    return;
  }
  const eligible = isBlockNode(walked[0], ctx) && !suppress;
  const pieces: Piece[] = [];
  if (contextualization !== undefined) push(pieces, ref, [formatEntryText(contextualization, ctx)]);
  // Their own walk would otherwise claim the block boundary instead of this utterance's start.
  const walkSuppress = suppress || eligible;
  const announced = [...walked, ...(term ? termPath(term) : [])];
  announced.forEach((node) => announcedTargets.add(node));
  for (const part of (template ?? valueMarker).split(new RegExp(`(${termMarker}|${valueMarker})`))) {
    if (part === termMarker) walk([term!], pieces, ctx, walkSuppress);
    else if (part === valueMarker) walk(values, pieces, ctx, walkSuppress);
    else if (part) push(pieces, ref, [formatEntryText(part, ctx)]);
  }
  announced.forEach((node) => announcedTargets.delete(node));
  if (eligible && pieces.length > 0) pieces[0].blockStart = true;
  pushMergedRuns(out, ctx, ref, pieces);
}

// Walks an interruption of `node`'s text at its placeholder, tagging its pieces with where they're read.
// A text reference's own text isn't the interruption: only its targets are.
function walkInterruption(
  child: GuidedNavigationObject,
  tag: InterruptionTag,
  out: Piece[],
  ctx: WalkContext,
  suppress: boolean,
): void {
  const before = out.length;
  if (!nodeRoles(child).some((role) => textReferenceRoleSet.has(role))) walkNode(child, out, ctx, suppress);
  else if (child.children?.length) pushTextReferenceTargets(child, child.children, out, ctx, suppress, tag.kind === "after");
  for (const piece of out.slice(before)) piece.interruptions = [tag, ...(piece.interruptions ?? [])];
}

// An alias isn't on the page, so it's located on its abbreviation instead, at `range` in the node's own text.
function locateOnAbbreviation(
  aliasPieces: Piece[],
  range: { start: number; end: number },
  node: GuidedNavigationObject,
  ctx: WalkContext,
): void {
  const locate = locateInOwnText(node, range.start, range.end, ctx);
  if (!locate) return;
  ctx.aliasLocates.add(locate);
  for (const piece of aliasPieces) {
    piece.locate = locate;
    setAliasSpan(piece, node, range, locate);
    piece.edgeLocates = { leading: locate, trailing: locate };
  }
}

// A piece of SSML cut at an inline interruption, without the elements it closes before its text
// or opens after it, nor the space at that edge, which stand empty once cut.
function trimCutEdge(piece: Piece, edge: "leading" | "trailing", ctx: WalkContext): void {
  const { tags, ssml } = piece;
  if (ssml === undefined) return;
  const text = pieceText(piece, ctx);
  if (edge === "leading") {
    const [skipped] = ssml.match(/^(?:\s|<\/[^>]+>)*/)!;
    piece.ssml = ssml.slice(skipped.length).replace(/^((?:<[^/!?][^>]*>)*)\s+/, "$1");
    if (tags) piece.tags = { ...tags, open: tags.open.slice(0, tags.open.length - (skipped.split("</").length - 1)) };
  } else {
    const [skipped] = ssml.match(/(?:\s|<[^/!?][^>]*(?<!\/)>)*$/)!;
    piece.ssml = ssml.slice(0, ssml.length - skipped.length).replace(/\s+((?:<\/[^>]+>)*)$/, "$1");
    if (tags) piece.tags = { ...tags, close: tags.close.slice(0, tags.close.length - (skipped.split("<").length - 1)) };
  }
  const trimmed = pieceText(piece, ctx);
  const from = edge === "leading" ? text.length - trimmed.length : 0;
  if (piece.spans) piece.spans = sliceSpans(piece.spans, from, from + trimmed.length);
}

// Punctuation set against an interruption, or after it across a no-break space, binds to the text before it.
const bindingPunctuationRe = new RegExp(`^(?:[\u00A0\u202F]*[${BINDING_PUNCT_CLASS}])+`, "u");

// Takes off the start of `piece`, the text after an inline interruption, the punctuation binding to the text before it.
function bindingPunctuation(piece: Piece, textAfter: string, ctx: WalkContext): Piece | undefined {
  const bound = textAfter.match(bindingPunctuationRe)?.[0];
  const marks = bound?.trimStart();
  const text = piece[ctx.format];
  if (!marks || text === undefined) return undefined;
  // In SSML, the marks may be in elements opening at the start of the text.
  const [opening] = ctx.format === "ssml" ? text.match(/^(?:<[^/!?][^>]*(?<!\/)>)*/)! : [""];
  if (!text.startsWith(marks, opening.length)) return undefined;
  const closing = [...opening.matchAll(/<([^\s/>]+)/g)].map(([, name]) => `</${name}>`).reverse().join("");
  let rest = opening + text.slice(opening.length + marks.length);
  for (let emptied = rest; (emptied = rest.replace(/^((?:<[^/!?][^>]*>)*)<([^\s/>]+)[^>]*><\/\2>/, "$1")) !== rest; ) rest = emptied;
  piece[ctx.format] = rest.replace(/^((?:<[^/!?][^>]*>)*)\s+/, "$1");
  const punctuation: Piece = { ...piece, [ctx.format]: opening + marks + closing, spacing: bound === marks ? "touching" : "spaced" };
  if (piece.tags) punctuation.tags = { open: piece.tags.open, close: piece.tags.open, around: [] };
  return punctuation;
}

// Splits the node's text on its placeholders, walking its interruptions where they stand,
// for `splitIntoSentenceUtterances()` or `mergeIntoStructureUtterances()` to order and merge.
function emitWithPlaceholders(
  node: GuidedNavigationObject,
  rawSsml: string,
  out: Piece[],
  ctx: WalkContext,
  suppress: boolean,
  isBlockRole: boolean,
): void {
  const declaredLanguage = nodeText(node.text)?.language;
  const language = languageFor(declaredLanguage, ctx);
  const childrenById = new Map((node.children ?? []).map((child) => [child.id, child] as const));
  const pieces: Piece[] = [];
  let interruptionCount = 0;
  // The inline interruption the text next read follows: where its pieces start, and the text after it.
  let cut: { at: number; textAfter: string } | undefined;
  const aliases = new Map<Piece, string | undefined>();
  const nested = new Set<Piece>();
  const isSentence = ctx.segmentation === "sentence";
  const abbreviationSkipped = ctx.interruptions.abbreviation === "never";
  const abbreviationInline = ctx.interruptions.abbreviation === "inline";
  const aligner = ownTextAligner(node);
  // Each inline child occurrence's pieces, placed in this node's text once the aligner has placed it.
  const embeddedPieces: { embedding: Embedding; pieces: Piece[] }[] = [];
  // Where the last abbreviation read as its own text was placed, for its alias read after it.
  let abbreviationRange: { start: number; end: number } | undefined;
  const placeInOwnText = (segment: SsmlSegment, before: number) => {
    if (segment.abbreviation === "alias") return;
    const spans = pieces.slice(before).map((piece) => {
      const span = aligner.place(pieceText(piece, ctx));
      if (span) setSpans(piece, [span]);
      return span;
    });
    if (segment.abbreviation === "text") abbreviationRange = ownRange(spans);
  };
  // An alias's pieces, pushed since `before`, stay whole in their sentence.
  const placeAlias = (segment: SsmlSegment, before: number) => {
    if (segment.abbreviation !== "alias") return;
    const aliasPieces = pieces.slice(before);
    const abbreviationText = stripSsmlTags(segment.abbreviationText!);
    const range = abbreviationInline ? ownRange([aligner.place(abbreviationText)]) : abbreviationRange;
    if (range) locateOnAbbreviation(aliasPieces, range, node, ctx);
    const abbreviation = abbreviationInline ? abbreviationText : undefined;
    aliasPieces.forEach((piece, k) => aliases.set(piece, k === 0 ? abbreviation : undefined));
  };
  // Words and opening brackets touching an abbreviation don't touch the parenthesized expansion read after it; other punctuation does.
  const markTouching = (segment: SsmlSegment, before: number) => {
    const followsExpansion = !abbreviationInline && aliases.has(pieces[before - 1]) && !/^(?!\p{Ps})\p{P}/u.test(stripSsmlTags(segment.ssml ?? ""));
    if (segment.touchesPrevious && before > 0 && pieces.length > before && !followsExpansion) pieces[before].spacing = "touching";
  };
  // Spacing the source puts before a piece never overrides a touching join already set on it.
  const markSpaced = (piece: Piece) => {
    if (piece.spacing !== "touching") piece.spacing = "spaced";
  };
  // An interruption leaves no words of its own in the text, nor brackets or quotes around nothing; a text reference leaves its own.
  const isDropped = (id: string) => {
    const child = childrenById.get(id);
    if (!child) return false;
    const roles = nodeRoles(child);
    return interruptionOf(roles, ctx) !== undefined && !roles.some((role) => textReferenceRoleSet.has(role));
  };
  // How the next text meets what precedes it across placeholders: spaced where the source spaces a dropped one.
  let pending: { spaceAcross?: boolean } | undefined;
  const meetPending = (before: number) => {
    const piece = pieces[before];
    if (!pending || !piece) return;
    if (pending.spaceAcross) markSpaced(piece);
    pending = undefined;
  };
  // `piece`, the text read next after an inline interruption, gives the text before it the punctuation binding to it:
  // `false` when that empties `piece`.
  const meetCut = (piece: Piece): boolean => {
    if (!cut) return true;
    const punctuation = bindingPunctuation(piece, cut.textAfter, ctx);
    if (punctuation) {
      pieces.splice(cut.at, 0, punctuation);
      punctuation.source = node;
      const span = aligner.place(pieceText(punctuation, ctx));
      if (span) setSpans(punctuation, [span]);
    }
    cut = undefined;
    return !!pieceText(piece, ctx);
  };
  const removed = removeEmptiedPairs(rawSsml, isDropped, declaredLanguage);
  const { spaced } = removed;
  let ssml = removed.ssml;
  // On the whole text, since segments are slices of it whose tags may open or close in another segment.
  if (ctx.format === "ssml") {
    ssml = overrideLangTags(ssml, ctx.languageOverrides);
    if (ctx.language === "block-level" || ctx.language === "none") ssml = stripLangTags(ssml);
  }
  for (let segment of splitOnPlaceholders(ssml)) {
    if (segment.abbreviation && (segment.abbreviation === "text" ? abbreviationInline : abbreviationSkipped)) continue;
    if (segment.abbreviation === "alias" && !abbreviationInline) segment = { ...segment, ssml: segment.parenthesizedSsml, touchesPrevious: false };
    if (segment.placeholderId !== undefined) {
      const child = childrenById.get(segment.placeholderId);
      if (!child) continue;
      const embeddedFrom = pieces.length;
      const embedding = aligner.embed(child);
      pending = isDropped(segment.placeholderId) ? { spaceAcross: spaced.has(segment.placeholderId) } : undefined;
      // Interruptions next to each other make one cut.
      const cutBefore = cut;
      cut = undefined;
      const childRoles = nodeRoles(child);
      const interruption = interruptionOf(childRoles, ctx);
      if (interruption === undefined) {
        const before = pieces.length;
        // Interruptions inside an inline child (e.g. a link) are read in this node's text.
        walkNode(child, pieces, ctx, suppress);
        const own = pieces.slice(before).filter((piece) => !piece.interruptions);
        nestTags(own, segment.open!);
        own.forEach((piece) => piece.placement && nested.add(piece));
        // Its text keeps the source's spacing, which joining wouldn't add in text written without spaces.
        if (own.length > 0) {
          if (/\s$/.test(segment.textBefore!)) markSpaced(own[0]);
          pending = { spaceAcross: /^\s/.test(segment.textAfter!) };
        }
      } else {
        if (childRoles.some((role) => textReferenceRoleSet.has(role))) push(pieces, child, textReferenceText(child, ctx));
        if (interruption !== "never") {
          const last = pieces[pieces.length - 1];
          if (interruption === "inline" && last?.source === node && !last.interruptions) {
            trimCutEdge(last, "trailing", ctx);
            if (!pieceText(last, ctx)) pieces.pop();
          }
          if (interruption === "inline") cut = { at: cutBefore?.at ?? pieces.length, textAfter: segment.textAfter! };
          const interruptionSuppress = interruptionCount++ === 0 && (suppress || isBlockRole);
          walkInterruption(child, { kind: interruption, node }, pieces, ctx, interruptionSuppress);
        }
        // One leaving no words in the text keeps the cut before it.
        if (interruption !== "inline" && cutBefore && isDropped(segment.placeholderId)) cut = { at: cutBefore.at, textAfter: segment.textAfter! };
      }
      embeddedPieces.push({ embedding, pieces: pieces.slice(embeddedFrom) });
      continue;
    }
    if (!segment.ssml) continue;
    let before = pieces.length;
    const readable = openTags(segment.open ?? []) + segment.ssml + closeTags(segment.close ?? []);
    if (
      ctx.format === "plain" &&
      ctx.language !== "block-level" &&
      ctx.language !== "none" &&
      hasLangTag(readable)
    ) {
      const langPieces = splitOnLangTags(readable, declaredLanguage).map((langSegment) => {
        const piece: Piece = { plain: langSegment.plain };
        const segmentLanguage = languageFor(langSegment.language, ctx);
        if (segmentLanguage) piece.language = segmentLanguage;
        return piece;
      });
      if (langPieces.length === 0) cut = undefined;
      else if (!meetCut(langPieces[0])) langPieces.shift();
      before = pieces.length;
      push(pieces, node, langPieces);
      placeInOwnText(segment, before);
      meetPending(before);
      placeAlias(segment, before);
      markTouching(segment, before);
      continue;
    }
    const piece: Piece = {};
    if (language) piece.language = language;
    if (ctx.format === "ssml") {
      piece.ssml = segment.ssml;
      if (segment.open?.length || segment.close?.length) piece.tags = { open: segment.open!, close: segment.close!, around: [] };
      if (cut) trimCutEdge(piece, "leading", ctx);
    } else piece.plain = stripSsmlTags(readable);
    const kept = meetCut(piece);
    before = pieces.length;
    if (!kept) continue;
    push(pieces, node, [piece]);
    placeInOwnText(segment, before);
    meetPending(before);
    placeAlias(segment, before);
    markTouching(segment, before);
  }
  aligner.finish();
  for (const { embedding: { child, range }, pieces: childPieces } of embeddedPieces) {
    // A marker's text isn't in this node's, so nothing read from it is placed there.
    if (range && !holdsMarker(child)) childPieces.forEach((piece) => placeInBlock(piece, child, node, range.start));
  }
  markOffPage(pieces, node, embeddedPieces.map(({ embedding }) => embedding));
  const interrupted = pieces.some((piece) => piece.interruptions);
  // Without sentence segmentation, a node whose inline alias may end a sentence is merged once segmented (see `mergeIntoStructureUtterances()`).
  const awaitsSegmentation =
    !isSentence && (interrupted || nested.size > 0 || pieces.some((piece) => endsWithSentenceTerminator(aliases.get(piece) ?? "")));
  if ((isSentence && (interrupted || aliases.size + nested.size > 0)) || awaitsSegmentation) {
    pieces.forEach((piece) => {
      // An inline child's interruptions are this node's.
      if (piece.interruptions) {
        piece.interruptions[0].node = node;
        return;
      }
      const own = aliases.has(piece)
        ? { kind: "alias" as const, abbreviation: aliases.get(piece) }
        : nested.has(piece)
          ? piece.placement
          : undefined;
      piece.placement = { ...own, node };
    });
    pushPiecesOrMerged(out, node, pieces, undefined);
    return;
  }
  pushMergedRuns(out, ctx, node, pieces);
}

// With `ownTextInValue`, its own text was already spoken in an ancestor's folded value: only what it embeds is.
function walkNode(
  node: GuidedNavigationObject,
  out: Piece[],
  ctx: WalkContext,
  suppress: boolean,
  ownTextInValue = false,
): void {
  const roles = nodeRoles(node);
  const name = nameOf(node);
  // A text reference read "never" keeps its own text, without its embedded target.
  const never = interruptionOf(roles, ctx) === "never";
  const skipsTarget = never && roles.some((role) => textReferenceRoleSet.has(role));
  if (isSkipped(roles, ctx) || (never && !skipsTarget)) return;

  // A node carrying a block-level role opens a new block — unless
  // `suppress` says an ancestor already claimed this same boundary. That
  // happens when the ancestor is itself a block-level node reached with
  // nothing in between: nested containers with no content of their own
  // (e.g. a bare <blockquote> around a <p>) collapse onto whichever
  // descendant utterance turns out to be first; a container that *did*
  // speak something of its own (e.g. a contextualization)
  // claims the boundary itself and suppresses every nested block reached
  // through it, so entering deeply nested markup never stacks pauses.
  const isBlockRole = isBlockNode(node, ctx);
  const eligible = isBlockRole && !suppress;
  const beforeLength = out.length;

  // Footnote and pagebreak are handled specially below (merged with their
  // own content/label), text references with their deferred target, so they're excluded from the generic loop here.
  const keptRoles = roles.filter((role) => !isDroppedByAnotherRole(role, roles, ctx));
  const contextualizedRoles = announcedRoles(node, ctx);

  // Every role this node carries gets looked up in the contextualization
  // catalog and its "before" half spoken now, whatever shape that entry
  // is (see `pushRoleContextualization` and `contextualizations.ts`) — a
  // no-op for the vast majority of roles, which have no entry at all.
  for (const role of contextualizedRoles) {
    const { variantKey, kindVariantKey, params } = contextualizationParamsFor(role, node, ctx);
    pushRoleContextualization(out, node, ctx, role, "before", variantKey, params, kindVariantKey);
  }

  // Names and descriptions are said only where the verbosity announces the node. Math is read only through its name.
  const announced = keptRoles.some((role) => ctx.contextualize.has(role));
  // Unless it's read in place of the text or not at all, a firing role folded it into its own announcement (e.g. "Table: Team roster. 3 lines..."), or the content reads it.
  if (
    name !== undefined &&
    (announced || roles.includes("math")) &&
    !namedFromContent(node) &&
    !foldsNameOf(node, ctx) &&
    !contentPrints(name, node, ctx)
  ) {
    push(out, node, [formatContentText(name, ctx, labelLanguageOf(name, node, ctx))]);
  }
  const description = descriptionOf(node);
  if (description !== undefined && announced && !contentPrints(description, node, ctx)) {
    const contextualized = contextualizedRoles.some((role) => ctx.contextualize.has(role));
    push(out, node, descriptionUtterance(description, node, contextualized, ctx));
  }

  // A noteref's own visible text (e.g. "[1]") is a visual marker only,
  // never spoken. Its footnote target's contextualization and content are
  // pushed as separate utterances, same as any other block role, so the
  // note's real content stays its own (non-synthetic) utterance; any other
  // kind of child is walked as-is.
  if (roles.includes("noteref")) {
    for (const child of node.children ?? []) {
      const childRoles = nodeRoles(child);
      if (isSkipped(childRoles, ctx)) continue;
      if (childRoles.includes("footnote")) {
        const footnoteContextualized = ctx.contextualize.has("footnote");
        const footnoteBlock = ctx.i18n.exists("footnote.block.start") || ctx.i18n.exists("footnote.block.end");
        const childEligible = isBlockNode(child, ctx) && !suppress;
        const startText = footnoteContextualized ? resolveEntryText(ctx, footnoteBlock ? "footnote.block.start" : "footnote.inline") : undefined;
        const hasEntry = footnoteContextualized && (startText !== undefined || footnoteBlock);
        const pieces: Piece[] = [];
        if (startText !== undefined) push(pieces, child, [formatEntryText(startText, ctx)]);
        const inner: Piece[] = [];
        // The child's own walk() would otherwise claim this same boundary on its first
        // content utterance instead of the start text pushed above.
        walk([child], inner, ctx, suppress || childEligible);
        pieces.push(...inner);
        if (childEligible && inner.length > 0) pieces[0].blockStart = true;
        if (hasEntry && footnoteBlock) {
          const endText = resolveEntryText(ctx, "footnote.block.end");
          if (endText !== undefined) push(pieces, child, [formatEntryText(endText, ctx)]);
        }
        readInside(pieces.filter((piece) => !inner.includes(piece)), runLanguage(inner, ctx) ?? undefined, ctx);
        const merged = hasEntry && pieces.length > 1 ? mergeUtterances(pieces, ctx) : undefined;
        pushPiecesOrMerged(out, child, pieces, merged);
      } else {
        walk([child], out, ctx, suppress);
      }
    }
  } else if (roles.some((role) => contentlessRoleSet.has(role))) {
    // Ignored entirely — see `contentlessRoles`.
  } else {
    const rawSsml = nameReplacesText(node) ? undefined : spokenText(node)?.ssml;
    const foldsValue = ownTextInValue || keptRoles.some((role) => valueFoldingRoleSet.has(role) && isRoleContextualized(role, ctx));
    if (rawSsml && hasPlaceholder(rawSsml) && !foldsValue) {
      emitWithPlaceholders(node, rawSsml, out, ctx, suppress, isBlockRole);
    } else if (roles.includes("pagebreak")) {
      push(out, node, buildPagebreakUtterance(node, ctx));
      if (node.children) {
        const childSuppress = suppress || (isBlockRole && out.length > beforeLength);
        walk(node.children, out, ctx, childSuppress);
      }
    } else {
      if (!foldsValue && nameReplacesText(node)) {
        push(out, node, namePieces(node, ctx));
      } else {
        const resolved = foldsValue ? undefined : resolveNodeText(spokenText(node));
        if (resolved) push(out, node, applyFormat(node, resolved, ctx.format, ctx.language, ctx));
      }
      const named = nameReplacesText(node) ? new Set(contentChildren(node)) : undefined;
      const children = named ? node.children?.filter((child) => !named.has(child)) : (ctx.tableRowChildren.get(node) ?? node.children);
      if (children && !skipsTarget) {
        const childSuppress = suppress || (isBlockRole && out.length > beforeLength);
        if (roles.some((role) => textReferenceRoleSet.has(role))) {
          pushTextReferenceTargets(node, children, out, ctx, childSuppress, interruptionOf(roles, ctx) === "after");
        } else if (foldsValue && rawSsml && hasPlaceholder(rawSsml)) {
          // A value's plain text holds the words of the links and text references its placeholders embed.
          const embedded = new Set(embeddedChildren(node));
          children.forEach((child, index) => {
            const childRoles = nodeRoles(child);
            const inValue =
              embedded.has(child) &&
              (childRoles.length === 0 || childRoles.some((role) => textReferenceRoleSet.has(role)));
            walkNode(child, out, ctx, index === 0 ? childSuppress : false, inValue);
          });
        } else {
          const said = childSaidByAnnouncement(node, ctx, (n) => !isSkipped(nodeRoles(n), ctx) && foldsNameOf(n, ctx));
          const walked = said ? children.filter((child) => child !== said) : children;
          const carried = ctx.tableRowChildren.has(node) ? carriedContext(ctx) : undefined;
          walked.forEach((child, index) => {
            const childCtx = carried && !node.children?.includes(child) ? carried : ctx;
            walkNode(child, out, childCtx, index === 0 ? childSuppress : false);
          });
        }
      }
    }
  }

  if (eligible && out.length > beforeLength) {
    out[beforeLength].blockStart = true;
  }

  for (const role of contextualizedRoles) {
    const { variantKey, params } = contextualizationParamsFor(role, node, ctx);
    pushRoleContextualization(out, node, ctx, role, "after", variantKey, params);
  }
}

// `suppress` only carries forward to the first node — once we move on to a
// sibling, whatever a prior sibling's subtree spoke has already broken any
// "nothing in between" chain, so each subsequent sibling is free to open
// its own boundary.
export function walk(nodes: GuidedNavigationObject[], out: Piece[], ctx: WalkContext, suppress: boolean): void {
  nodes.forEach((node, index) => walkNode(node, out, ctx, index === 0 ? suppress : false));
}
