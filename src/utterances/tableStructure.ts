import type { GuidedNavigationObject } from "@readium/shared";
import { nameOf, nodeRoles, spokenText } from "./nodeFields.js";
import { resolveNodeText } from "./text.js";
import { stripSsmlTags } from "./plainText.js";

export function plainTextOf(node: GuidedNavigationObject): string {
  const resolved = resolveNodeText(spokenText(node));
  if (!resolved) return "";
  return resolved.plain ?? (resolved.ssml ? stripSsmlTags(resolved.ssml) : "");
}

const collapsed = (text: string): string => text.replace(/\s+/g, " ").trim();

// A table's caption with the same text as its name, e.g. the one its aria-labelledby points to.
function namingCaptionOf(node: GuidedNavigationObject): GuidedNavigationObject | undefined {
  const name = nameOf(node);
  if (name === undefined || !nodeRoles(node).includes("table")) return undefined;
  return node.children?.find((child) => nodeRoles(child).includes("caption") && collapsed(plainTextOf(child)) === collapsed(name));
}

// Children or markup, e.g. a noteref or a language change, that a plain name can't say.
function holdsMoreThanText(caption: GuidedNavigationObject): boolean {
  return !!caption.children?.length || spokenText(caption)?.ssml !== undefined;
}

// A naming caption holding only its text is skipped, read as the name; one holding more is read instead of it.
export function redundantCaptionOf(node: GuidedNavigationObject): GuidedNavigationObject | undefined {
  const caption = namingCaptionOf(node);
  return caption && !holdsMoreThanText(caption) ? caption : undefined;
}

export function spokenNameOf(node: GuidedNavigationObject): string | undefined {
  const caption = namingCaptionOf(node);
  return caption && holdsMoreThanText(caption) ? undefined : nameOf(node);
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
