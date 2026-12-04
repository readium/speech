import { ssmlTextEscape } from "@readium/helpers";
import type { GndRole } from "@readium/guided-navigation";
import type { GuidedNavigationObject } from "@readium/shared";
import type { LocatorOptions } from "../decorator/createLocator.js";
import { languageFor } from "./language.js";
import { resolveNodeLocate, subLocateFor } from "./locate.js";
import { nameOf, nodeRoles, nodeText, spokenText } from "./nodeFields.js";
import type { Piece } from "./piece.js";
import { stripSsmlTags } from "./plainText.js";
import { nameReplacingRoles } from "./roles.js";
import { setAliasSpan } from "./sourceSpans.js";
import { parseSsml, ssmlElements } from "./ssml.js";
import { placeholderIdOf } from "./text.js";
import { plainTextOf } from "./tableStructure.js";
import { embeddedTargetRoleSet, type WalkContext } from "./walkContext.js";

const nameReplacingRoleSet: ReadonlySet<GndRole> = new Set(nameReplacingRoles);

const placeholdersOf = (ssml: string) => [...ssmlElements(parseSsml(ssml))].filter((element) => placeholderIdOf(element) !== undefined);

// The children `node`'s text embeds through placeholders, e.g. a paragraph's links.
export function embeddedChildren(node: GuidedNavigationObject): GuidedNavigationObject[] {
  const ssml = nodeText(node.text)?.ssml;
  if (!ssml) return [];
  const ids = new Set(placeholdersOf(ssml).map(placeholderIdOf));
  return (node.children ?? []).filter((child) => child.id !== undefined && ids.has(child.id));
}

// The children that are `node`'s content: all of them, but for a reference, whose other children are its targets.
export function contentChildren(node: GuidedNavigationObject): GuidedNavigationObject[] {
  return nodeRoles(node).some((role) => embeddedTargetRoleSet.has(role)) ? embeddedChildren(node) : (node.children ?? []);
}

// Whether `node`'s content holds what a name can't say: a reference's target or a page break, read on their own.
function nameLosesContent(node: GuidedNavigationObject): boolean {
  return contentChildren(node).some(
    (child) => nodeRoles(child).some((role) => embeddedTargetRoleSet.has(role) || role === "pagebreak") || nameLosesContent(child),
  );
}

// A named link (the only named node without a role) or a node of `nameReplacingRoles`: its name is read in place of its
// text or not at all.
export function namedFromContent(node: GuidedNavigationObject): boolean {
  if (node.name === undefined) return false;
  const roles = nodeRoles(node);
  return roles.length === 0 || roles.some((role) => nameReplacingRoleSet.has(role));
}

// Whether `node`'s name is read in place of its content: not when that loses what a name can't say.
export function nameReplacesText(node: GuidedNavigationObject): boolean {
  return namedFromContent(node) && !nameLosesContent(node);
}

// Where a name read in place of a node's text is located: on the node's own box, else on its text quoted in its nearest
// ancestor's, else, with no text, on that ancestor's box.
export function nameLocate(node: GuidedNavigationObject, ctx: WalkContext): LocatorOptions | undefined {
  const resolved = resolveNodeLocate(node, ctx.ancestorChains);
  if (!resolved) return undefined;
  const pageText = plainTextOf(node);
  return resolved.own || !pageText ? resolved.ref : subLocateFor(resolved.ref, { highlight: pageText });
}

// The language declared for `node`'s name or description `label`, which GND gives none: its node's text's, else that
// of a caption printing it.
export function labelLanguageOf(label: string, node: GuidedNavigationObject, ctx: WalkContext): string | undefined {
  const own = nodeText(node.text)?.language;
  if (own !== undefined) return own;
  const printing = childPrintingName(label, node, ctx);
  return printing ? nodeText(printing.text)?.language : undefined;
}

// A name read in place of a node's text, in that text's language: an alias of the text, as an abbreviation's expansion
// is of the abbreviation, but its own sentence edge.
export function namePieces(node: GuidedNavigationObject, ctx: WalkContext): Piece[] {
  const name = nameOf(node)!;
  const piece: Piece = ctx.format === "ssml" ? { ssml: ssmlTextEscape(name) } : { plain: name };
  const language = languageFor(labelLanguageOf(name, node, ctx), ctx);
  if (language) piece.language = language;
  const locate = nameLocate(node, ctx);
  if (!locate) return [piece];
  setAliasSpan(piece, node, { start: 0, end: plainTextOf(node).length }, locate);
  piece.locate = locate;
  piece.edgeLocates = { leading: locate, trailing: locate };
  return [piece];
}

const collapsed = (text: string): string => text.replace(/\s+/g, " ").trim();

// A private-use character `text` doesn't hold, to mark where placeholders were once tags are stripped.
function markerAbsentFrom(text: string): string {
  let code = 0xe000;
  while (text.includes(String.fromCharCode(code))) code++;
  return String.fromCharCode(code);
}

// A node's text as printed, which GND builds names from: each placeholder replaced by its child's text, tags stripped,
// other children's text after it, set apart by a space. A reference's targets are printed elsewhere, so left out.
function fullTextOf(node: GuidedNavigationObject): string {
  const text = nodeText(node.text);
  const children = node.children ?? [];
  const embedded = new Set(embeddedChildren(node));
  let own = text?.plain ?? "";
  if (text?.ssml) {
    const byId = new Map(children.map((child) => [child.id, child] as const));
    const placeholders = placeholdersOf(text.ssml);
    const marker = markerAbsentFrom(stripSsmlTags(text.ssml));
    let ssml = text.ssml;
    for (const element of [...placeholders].reverse()) ssml = ssml.slice(0, element.start) + marker + ssml.slice(element.end);
    const [first, ...rest] = stripSsmlTags(ssml).split(marker);
    own = first + rest.map((after, i) => {
      const child = byId.get(placeholderIdOf(placeholders[i]));
      return (child ? fullTextOf(child) : "") + after;
    }).join("");
  }
  const blocks = contentChildren(node).filter((child) => !embedded.has(child)).map(fullTextOf);
  return [own, ...blocks].filter((part) => part !== "").join(" ");
}

// The elements whose content can print `node`'s name or description: the node, and the figure it's in, e.g. its caption.
function contentHolders(node: GuidedNavigationObject, ctx: WalkContext): GuidedNavigationObject[] {
  const parent = ctx.ancestorChains.get(node)?.[0];
  return parent && nodeRoles(parent).includes("figure") ? [node, parent] : [node];
}

const prints = (node: GuidedNavigationObject, text: string): boolean => collapsed(fullTextOf(node)) === collapsed(text);

// Math is only spoken through its name, so its own text is never what reads it.
const readsPrinting = (node: GuidedNavigationObject, text: string): boolean => !nodeRoles(node).includes("math") && prints(node, text);

// Whether a descendant prints `text`, whitespace aside. A reference's targets are printed elsewhere, so not looked into.
function printedUnder(node: GuidedNavigationObject, text: string): boolean {
  if (nodeRoles(node).some((role) => embeddedTargetRoleSet.has(role))) return false;
  return (node.children ?? []).some((child) => readsPrinting(child, text) || printedUnder(child, text));
}

// Whether the content already reads `text`, a name or description spoken on its own, which is then left out.
export function contentPrints(text: string, node: GuidedNavigationObject, ctx: WalkContext): boolean {
  return contentHolders(node, ctx).some((holder) => readsPrinting(holder, text) || printedUnder(holder, text));
}

// Children or markup, e.g. a noteref or a language change, that a plain name can't say.
function holdsMoreThanText(child: GuidedNavigationObject): boolean {
  return !!child.children?.length || spokenText(child)?.ssml !== undefined;
}

const captionsOf = (node: GuidedNavigationObject, ctx: WalkContext): GuidedNavigationObject[] =>
  contentHolders(node, ctx).flatMap((holder) => (holder.children ?? []).filter((child) => nodeRoles(child).includes("caption")));

// A caption holding only text that prints the name an announcement says: it's skipped, said there.
export function childPrintingName(name: string, node: GuidedNavigationObject, ctx: WalkContext): GuidedNavigationObject | undefined {
  return captionsOf(node, ctx).find((caption) => !holdsMoreThanText(caption) && prints(caption, name));
}

// Whether a caption holding more than text prints the name: it's read as content, and an announcement leaves the name out.
export function captionReadsName(name: string, node: GuidedNavigationObject, ctx: WalkContext): boolean {
  return captionsOf(node, ctx).some((caption) => holdsMoreThanText(caption) && prints(caption, name));
}

// Among `node`'s children, the one an announcement already says: through `node`'s name, or a child's name in a figure.
export function childSaidByAnnouncement(
  node: GuidedNavigationObject,
  ctx: WalkContext,
  foldsName: (node: GuidedNavigationObject) => boolean,
): GuidedNavigationObject | undefined {
  const announced = [node, ...(nodeRoles(node).includes("figure") ? (node.children ?? []) : [])].filter(foldsName);
  for (const said of announced) {
    const name = nameOf(said);
    const child = name === undefined ? undefined : childPrintingName(name, said, ctx);
    if (child && node.children?.includes(child)) return child;
  }
  return undefined;
}
