import type { GuidedNavigationObject } from "@readium/shared";
import { combineDomRangeTextrefs, decodeTextref, type DecodedTextref } from "@readium/guided-navigation";
import type { LocatorOptions } from "../decorator/createLocator.js";
import type { ReadiumSpeechUtterance } from "../utterance.js";
import type { WalkContext } from "./walkContext.js";
import { toUtterance, type Piece } from "./piece.js";
import { plainOf } from "./mergeUtterances.js";
import { buildOffsets, ownTextLocate, spansOf } from "./sourceSpans.js";
import { contentChildren } from "./names.js";

// Anchors just `quoteText` within the node via a text-quote, since a
// character-offset domRange would need its internal text-node layout.
export function subLocateFor(nodeRef: DecodedTextref, quoteText: string): LocatorOptions {
  const cssSelector = nodeRef.cssSelector ?? nodeRef.domRange?.start.cssSelector;
  if (!cssSelector) return { ...nodeRef, text: { highlight: quoteText } };
  const locate: LocatorOptions = { cssSelector, text: { highlight: quoteText } };
  if (nodeRef.href !== undefined) locate.href = nodeRef.href;
  return locate;
}

// Decodes each utterance's source node textref (if any) into `locate`, for
// a consumer to spread straight into createLocator()/decorate() to drive DOM
// highlighting — see @readium/guided-navigation's textrefFragment.ts. Falls
// back through enclosing ancestors (nearest first) when the source node itself
// has no locator of its own.
// Resolves one node's own locator, falling back through its ancestors
// (nearest first) when it has no textref of its own — `own: false` then,
// since the result describes that ancestor's whole extent, not just this node. Never a reference's, from its target,
// which is printed elsewhere.
export function resolveNodeLocate(node: GuidedNavigationObject, ancestorChains: Map<GuidedNavigationObject, GuidedNavigationObject[]>): { own: boolean; ref: DecodedTextref } | undefined {
  const ref = decodeTextref(node);
  if (ref) return { own: true, ref };
  let child = node;
  for (const ancestor of ancestorChains.get(node) ?? []) {
    if (!contentChildren(ancestor).includes(child)) return undefined;
    const ancestorRef = decodeTextref(ancestor);
    if (ancestorRef) return { own: false, ref: ancestorRef };
    child = ancestor;
  }
  return undefined;
}

// A resolved locate is only safe to use bare when it's the node's own
// textref; an ancestor fallback describes a much larger extent, so it must
// be narrowed to `text` via a text-quote first (see subLocateFor).
export function preciseLocateFor(resolved: { own: boolean; ref: DecodedTextref } | undefined, text: string): LocatorOptions | undefined {
  if (!resolved) return undefined;
  return resolved.own ? resolved.ref : subLocateFor(resolved.ref, text);
}

// Spans `firstRef` to `lastRef` into one continuous DOM range when both
// resolve; drops back to `fallback` (the caller's own single-node locate)
// when they can't be combined this way.
export function spanLocate(
  firstRef: { own: boolean; ref: DecodedTextref } | undefined,
  lastRef: { own: boolean; ref: DecodedTextref } | undefined,
  fallback: LocatorOptions | undefined,
): LocatorOptions | undefined {
  const spanned = firstRef && lastRef ? combineDomRangeTextrefs(firstRef.ref, lastRef.ref) : undefined;
  return spanned ?? fallback;
}

// Builds each utterance's `offsets` from its spans, and resolves `locate` for those not given one:
// a single offset's own, else the source node's, quoting the page text it reads when that is only part of it.
export function attachLocate(pieces: Piece[], ctx: WalkContext): ReadiumSpeechUtterance[] {
  const { ancestorChains } = ctx;
  return pieces.map((u) => {
    const offsets = buildOffsets(u, ctx);
    const result = toUtterance(u);
    if (offsets.length > 0) result.offsets = offsets;
    if (u.locate) return result;
    const { source } = u;
    const text = u.plain ?? plainOf(u.ssml ?? "", "ssml");
    if (Array.isArray(source)) {
      const [first, last] = source;
      const firstRef = resolveNodeLocate(first, ancestorChains);
      const lastRef = resolveNodeLocate(last, ancestorChains);
      const ref = spanLocate(firstRef, lastRef, preciseLocateFor(firstRef, text));
      return ref ? { ...result, locate: ref } : result;
    }
    const resolved = source ? resolveNodeLocate(source, ancestorChains) : undefined;
    if (!resolved) return result;
    if (u.synthetic) return { ...result, locate: resolved.ref };
    if (offsets.length === 1) return { ...result, locate: offsets[0].locate };
    if (offsets.length === 0) return { ...result, locate: preciseLocateFor(resolved, text) };
    return { ...result, locate: ownTextLocate(spansOf(u, ctx), ctx) ?? subLocateFor(resolved.ref, text) };
  });
}
