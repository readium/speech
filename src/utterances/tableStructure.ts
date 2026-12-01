import type { GuidedNavigationObject } from "@readium/shared";
import { nameOf, nameReplacesText, nodeRoles, nodeText, spokenText } from "./nodeFields.js";
import { resolveNodeText } from "./text.js";
import { stripSsmlTags } from "./plainText.js";
import { parseSsml, ssmlElements } from "./ssml.js";
import { embeddedTargetRoleSet, type WalkContext } from "./walkContext.js";

export function plainTextOf(node: GuidedNavigationObject): string {
  const resolved = resolveNodeText(spokenText(node));
  if (!resolved) return "";
  return resolved.plain ?? (resolved.ssml ? stripSsmlTags(resolved.ssml) : "");
}

// A node's own text as printed, also where a name is read in its place.
export function pageTextOf(node: GuidedNavigationObject): string {
  if (!nameReplacesText(node)) return plainTextOf(node);
  const resolved = resolveNodeText(nodeText(node.text));
  if (!resolved) return "";
  return resolved.plain ?? (resolved.ssml ? stripSsmlTags(resolved.ssml) : "");
}

const collapsed = (text: string): string => text.replace(/\s+/g, " ").trim();

const marker = "";

// A node's text as printed, which GND builds names from: each placeholder replaced by its child's text, tags stripped,
// other children's text after it, set apart by a space. A reference's targets are printed elsewhere, so left out.
export function fullTextOf(node: GuidedNavigationObject): string {
  const text = nodeText(node.text);
  const children = node.children ?? [];
  const embedded = new Set<GuidedNavigationObject>();
  let own = text?.plain ?? "";
  if (text?.ssml) {
    const byId = new Map(children.map((child) => [child.id, child] as const));
    const placeholders = [...ssmlElements(parseSsml(text.ssml))].filter((element) => element.name.startsWith("readium:"));
    let ssml = text.ssml;
    for (const element of [...placeholders].reverse()) ssml = ssml.slice(0, element.start) + marker + ssml.slice(element.end);
    const [first, ...rest] = stripSsmlTags(ssml).split(marker);
    own = first + rest.map((after, i) => {
      const child = byId.get(placeholders[i].attrs.get("id"));
      if (child) embedded.add(child);
      return (child ? fullTextOf(child) : "") + after;
    }).join("");
  }
  const targets = nodeRoles(node).some((role) => embeddedTargetRoleSet.has(role));
  const blocks = targets ? [] : children.filter((child) => !embedded.has(child)).map(fullTextOf);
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

// A child holding only text that prints the name an announcement says, e.g. a table's caption: it's skipped, said there.
export function childPrintingName(name: string, node: GuidedNavigationObject, ctx: WalkContext): GuidedNavigationObject | undefined {
  for (const holder of contentHolders(node, ctx)) {
    const child = holder.children?.find((child) => !holdsMoreThanText(child) && prints(child, name));
    if (child) return child;
  }
  return undefined;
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

export interface TableStructure {
  lines: number;
  columns: number;
  rowNumbers: Map<GuidedNavigationObject, number>;
  cellHeaders: Map<GuidedNavigationObject, string>;
}

// GND publishes no colspan/rowspan, so header association is purely
// positional: a header row's Nth cell governs every later row's Nth cell.
export function computeTableStructure(rows: GuidedNavigationObject[]): TableStructure {
  const rowNumbers = new Map<GuidedNavigationObject, number>();
  const cellHeaders = new Map<GuidedNavigationObject, string>();
  let columns = 0;
  let activeHeader: string[] | undefined;

  rows.forEach((row, index) => {
    rowNumbers.set(row, index + 1);
    const cells = row.children ?? [];
    columns = Math.max(columns, cells.length);

    if (cells.some((cell) => cell.role?.has("columnheader"))) {
      activeHeader = cells.map(plainTextOf);
      return;
    }
    if (!activeHeader) return;
    cells.forEach((cell, position) => {
      if (!cell.role?.has("cell") && !cell.role?.has("rowheader")) return;
      const header = activeHeader![position];
      if (header) cellHeaders.set(cell, header);
    });
  });

  return { lines: rows.length, columns, rowNumbers, cellHeaders };
}
