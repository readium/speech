import { ssmlAttrEscape, ssmlTextEscape } from "@readium/helpers";
import type { GuidedNavigationObject } from "@readium/shared";
import type { GndRole } from "@readium/guided-navigation";
import { languageFor, prefixLanguages } from "./language.js";
import { resolveNodeLocate, subLocateFor } from "./locate.js";
import { descriptionOf, nameOf, nodeText } from "./nodeFields.js";
import { roleDropOverrides } from "./roles.js";
import { setQuotedSpan, spokenOwnTextOf } from "./sourceSpans.js";
import { splitOnLangTags } from "./text.js";
import { computeTableStructure, isFooterRow, isHeaderRow } from "./tableStructure.js";
import { captionReadsName, childPrintingName, labelLanguageOf, nameLocate, nameReplacesText } from "./names.js";
import { formatContentText, formatEntryText, push } from "./utteranceOutput.js";
import { valueFoldingRoleSet, type WalkContext } from "./walkContext.js";
import type { Piece } from "./piece.js";

// `variantKey`, when given, picks a nested named-variant leaf (e.g.
// `audio.inline.labelled`); a plain-string entry like `table.block.end`
// ignores variantKey entirely, and an entry without that variant says nothing.
export function resolveEntryText(ctx: WalkContext, base: string, variantKey?: string, params?: Record<string, string>): string | undefined {
  if (variantKey && ctx.i18n.exists(`${base}.${variantKey}`)) return ctx.i18n.t(`${base}.${variantKey}`, params);
  if (typeof ctx.i18n.t(base, { returnObjects: true }) === "string" && ctx.i18n.exists(base)) return ctx.i18n.t(base, params);
  return undefined;
}

export function isRoleContextualized(role: string, ctx: WalkContext): boolean {
  // A data cell's header is structural table content, not a discretionary
  // narration a reader opts into — it always reuses the applicable header.
  if (valueFoldingRoleSet.has(role)) return true;
  return ctx.contextualize.has(role);
}

export function isDroppedByAnotherRole(role: GndRole, roles: GndRole[], ctx: WalkContext): boolean {
  return roles.some((other) => {
    const entry = roleDropOverrides[other];
    const drops = entry?.drops === "*" ? roleDropOverrides[role]?.drops !== "*" : entry?.drops.includes(role);
    if (!entry || other === role || !drops) return false;
    return entry.unconditional || isRoleContextualized(other, ctx);
  });
}

// Narrows utterance's offsets/locate to quoteText, spoken at `at` of its text, if it is.
// Leaves `synthetic` alone — that also gates sentence-splitting/merging.
function scopeToQuote(utterance: Piece, at: number | undefined, quoteText: string, node: GuidedNavigationObject, ctx: WalkContext): void {
  if (at === undefined || at < 0) return;
  const resolved = resolveNodeLocate(node, ctx.ancestorChains);
  if (!resolved) return;
  setQuotedSpan(utterance, node, quoteText, at, ctx);
  utterance.locate = nameReplacesText(node) ? nameLocate(node, ctx) : resolved.own ? resolved.ref : subLocateFor(resolved.ref, { highlight: quoteText });
}

// `value` is always real DOM text, scoped to the node's own content. `name` is scoped as a quote within the child printing it, if any.
function scopeToOwnValue(
  utterance: Piece,
  entry: { base: string; variantKey?: string },
  node: GuidedNavigationObject,
  ctx: WalkContext,
  params?: Record<string, string>,
): void {
  const value = params?.value;
  if (value !== undefined && value === spokenOwnTextOf(node)) {
    // Language reflects the node's own real text regardless of whether a
    // locate can be computed — a node with no textref still lost its language otherwise.
    const language = languageFor(nodeText(node.text)?.language, ctx);
    if (language) utterance.language = language;
    delete utterance.synthetic;
    scopeToQuote(utterance, paramAt(ctx, entry, params, "value"), value, node, ctx);
    return;
  }
  const name = params?.name;
  if (name === undefined || name !== nameOf(node)) return;
  const printing = childPrintingName(name, node, ctx);
  if (printing) scopeToQuote(utterance, paramAt(ctx, entry, params, "name"), name, printing, ctx);
}

// Speaks `role`'s catalog entry for this `phase`: `inline` only has
// something to say "before"; `block` says `start`/`end` at "before"/"after"
// — unless `ctx.contextualizationShapes` overrides this role to "inline"
// here, in which case it reads the same `inline` entry any inline-only
// role uses, not `block.start`.
export function pushRoleContextualization(
  out: Piece[],
  node: GuidedNavigationObject,
  ctx: WalkContext,
  role: string,
  phase: "before" | "after",
  variantKey?: string,
  params?: Record<string, string>,
  kindVariantKey?: string,
): void {
  if (!isRoleContextualized(role, ctx)) return;
  if (readsBlock(role, ctx)) {
    const base = phase === "before" ? `${role}.block.start` : `${role}.block.end`;
    push(out, node, entryUtterances(base, variantKey, params, node, ctx));
  } else if (phase === "before") {
    push(out, node, entryUtterances(`${role}.inline`, variantKey, params, node, ctx));
  }
  if (phase === "before") push(out, node, entryUtterances(`${role}.kind`, kindVariantKey ?? variantKey, params, node, ctx));
}

function readsBlock(role: string, ctx: WalkContext): boolean {
  const isBlock = ctx.i18n.exists(`${role}.block.start`) || ctx.i18n.exists(`${role}.block.end`);
  return isBlock && ctx.contextualizationShapes[role] !== "inline";
}

const paramMarker = "\u0000";

// Where `name`'s value lands in the entry's text: where a marker interpolated in its place does.
function paramAt(ctx: WalkContext, entry: { base: string; variantKey?: string }, params: Record<string, string> | undefined, name: string): number | undefined {
  const at = resolveEntryText(ctx, entry.base, entry.variantKey, { ...params, [name]: paramMarker })?.indexOf(paramMarker);
  return at === undefined || at === -1 ? undefined : at;
}

// Whether the entries `role` speaks before `node` say its name: a custom one may leave it out, to be read on its own.
export function entryReadsName(role: string, node: GuidedNavigationObject, ctx: WalkContext): boolean {
  const { variantKey, kindVariantKey, params } = contextualizationParamsFor(role, node, ctx);
  const entries = [
    { base: readsBlock(role, ctx) ? `${role}.block.start` : `${role}.inline`, variantKey },
    { base: `${role}.kind`, variantKey: kindVariantKey ?? variantKey },
  ];
  return entries.some((entry) => paramAt(ctx, entry, params, "name") !== undefined);
}

// With inline language changes honored, an entry quoting the node's name or description in that text's language (see
// `labelLanguageOf()`): as an inline language change in content, in a `<lang>` in SSML, its own utterance in plain text.
// Undefined when the two languages agree.
function labelInLanguage(
  text: string,
  entry: { base: string; variantKey?: string },
  params: Record<string, string> | undefined,
  key: "name" | "description",
  node: GuidedNavigationObject,
  ctx: WalkContext,
): Piece[] | undefined {
  const label = params?.[key];
  if (ctx.language !== "always" || label === undefined || label !== (key === "name" ? nameOf(node) : descriptionOf(node))) return undefined;
  const declared = labelLanguageOf(label, node, ctx);
  const language = languageFor(declared, ctx);
  if (!language || prefixLanguages(language, ctx.contextualizationLanguage)) return undefined;
  const parts = resolveEntryText(ctx, entry.base, entry.variantKey, { ...params, [key]: paramMarker })?.split(paramMarker);
  if (!parts || parts.length < 2) return undefined;
  const ssml = parts.map((part) => ssmlTextEscape(part)).join(`<lang xml:lang="${ssmlAttrEscape(language)}">${ssmlTextEscape(label)}</lang>`);
  if (ctx.format === "ssml") {
    const utterance = formatEntryText(text, ctx);
    utterance.ssml = ssml;
    scopeToOwnValue(utterance, entry, node, ctx, params);
    return [utterance];
  }
  const printing = childPrintingName(label, node, ctx);
  return splitOnLangTags(ssml, ctx.contextualizationLanguage).map((segment) => {
    if (segment.language !== language) return formatEntryText(segment.plain, ctx);
    const own = formatContentText(segment.plain, ctx, declared);
    if (printing) scopeToQuote(own, segment.plain.indexOf(label), label, printing, ctx);
    return own;
  });
}

function entryUtterances(
  base: string,
  variantKey: string | undefined,
  params: Record<string, string> | undefined,
  node: GuidedNavigationObject,
  ctx: WalkContext,
): Piece[] {
  const text = resolveEntryText(ctx, base, variantKey, params);
  if (!text) return [];
  const split = labelInLanguage(text, { base, variantKey }, params, "name", node, ctx);
  if (split) return split;
  const utterance = formatEntryText(text, ctx);
  scopeToOwnValue(utterance, { base, variantKey }, node, ctx, params);
  return [utterance];
}

// A node's description, through the catalog's `accessibleDescription` entry when its node is contextualized.
export function descriptionUtterance(description: string, node: GuidedNavigationObject, contextualized: boolean, ctx: WalkContext): Piece[] {
  const text = contextualized ? resolveEntryText(ctx, "accessibleDescription", undefined, { description }) : undefined;
  if (text === undefined) return [formatContentText(description, ctx, labelLanguageOf(description, node, ctx))];
  return labelInLanguage(text, { base: "accessibleDescription" }, { description }, "description", node, ctx) ?? [formatEntryText(text, ctx)];
}

// Falls back to the bare number when the catalog has no `parts` entry.
export function resolvePluralPart(ctx: WalkContext, role: string, name: string, count: number): string {
  const key = `${role}.parts.${name}`;
  return ctx.i18n.exists(key, { count }) ? ctx.i18n.t(key, { count }) : String(count);
}

type ContextualizationParams = { variantKey?: string; kindVariantKey?: string; params?: Record<string, string> };
type ContextualizationParamsProvider = (node: GuidedNavigationObject, ctx: WalkContext) => ContextualizationParams;

// Any node with a `name` gets `{{ name }}` interpolated,
// whatever its role, plus a labelled/unlabelled/captioned variant a catalog entry can opt into.
function genericNameParams(node: GuidedNavigationObject, ctx: WalkContext): ContextualizationParams {
  const name = nameOf(node);
  if (name === undefined) return { variantKey: "unlabelled" };
  return { variantKey: captionReadsName(name, node, ctx) ? "captioned" : "labelled", params: { name } };
}

function cellOrRowheaderParams(node: GuidedNavigationObject, ctx: WalkContext): ContextualizationParams {
  const header = ctx.tableCellHeaders.get(node);
  return {
    variantKey: header !== undefined ? "withHeader" : "withoutHeader",
    params: { header: header ?? "", value: spokenOwnTextOf(node) },
  };
}

// Structural data only computable by walking the table, for the roles that need it.
const builtInContextualizationParamProviders: Partial<Record<GndRole, ContextualizationParamsProvider>> = {
  // Recomputed on each lookup for the table (a few per table); not cached, as one pass is cheap.
  table: (node, ctx) => {
    const structure = computeTableStructure(node, ctx.ancestorChains);
    for (const [row, count] of structure.rowNumbers) ctx.tableRowNumbers.set(row, count);
    for (const [cell, header] of structure.cellHeaders) ctx.tableCellHeaders.set(cell, header);
    for (const [row, children] of structure.rowChildren) ctx.tableRowChildren.set(row, children);
    return {
      params: {
        lines: resolvePluralPart(ctx, "table", "lines", structure.lines),
        columns: resolvePluralPart(ctx, "table", "columns", structure.columns),
      },
    };
  },
  row: (node, ctx) => ({
    kindVariantKey: isFooterRow(ctx.ancestorChains.get(node) ?? []) ? "footer" : isHeaderRow(node, ctx.ancestorChains.get(node) ?? []) ? "header" : undefined,
    params: { count: String(ctx.tableRowNumbers.get(node) ?? "") },
  }),
  cell: cellOrRowheaderParams,
  rowheader: cellOrRowheaderParams,
};

// Layers generic name params, then structural params, then the caller's own — later wins per key.
export function contextualizationParamsFor(role: string, node: GuidedNavigationObject, ctx: WalkContext): ContextualizationParams {
  const generic = genericNameParams(node, ctx);
  let variantKey = generic.variantKey;
  let params = generic.params;
  const structural = builtInContextualizationParamProviders[role]?.(node, ctx);
  if (structural) {
    if (structural.variantKey) variantKey = structural.variantKey;
    params = { ...params, ...structural.params };
  }
  const custom = ctx.contextualizationParams?.(role, node);
  if (custom) params = { ...params, ...custom };
  return { variantKey, kindVariantKey: structural?.kindVariantKey, params };
}
