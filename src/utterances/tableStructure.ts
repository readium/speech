import { getColspan, getRowspan, type GuidedNavigationObject } from "@readium/shared";
import { spokenText } from "./nodeFields.js";
import { resolveNodeText } from "./text.js";
import { stripSsmlTags } from "./plainText.js";

export function plainTextOf(node: GuidedNavigationObject): string {
  const resolved = resolveNodeText(spokenText(node));
  if (!resolved) return "";
  return resolved.plain ?? (resolved.ssml ? stripSsmlTags(resolved.ssml) : "");
}

export interface TableStructure {
  lines: number;
  columns: number;
  rowNumbers: Map<GuidedNavigationObject, number>;
  cellHeaders: Map<GuidedNavigationObject, string>;
  // Only for non-header rows a rowheader spans into from above: their children, with that rowheader at its column.
  rowChildren: Map<GuidedNavigationObject, GuidedNavigationObject[]>;
}

const sectionRoles = ["tableHead", "tableBody", "tableFooter"];

interface TableRow {
  row: GuidedNavigationObject;
  // The section holding the row, or the table: a rowspan ends with it.
  group: GuidedNavigationObject;
  inFooter: boolean;
}

// The table's rows, through its sections and any other wrapper, but not a nested table's.
function tableRows(node: GuidedNavigationObject, group = node, inFooter = false): TableRow[] {
  return (node.children ?? []).flatMap((child) => {
    if (child.role?.has("row")) return [{ row: child, group, inFooter }];
    if (child.role?.has("table")) return [];
    const section = sectionRoles.some((role) => child.role?.has(role));
    return tableRows(child, section ? child : group, inFooter || !!child.role?.has("tableFooter"));
  });
}

// `ancestors` nearest first. A row of a table nested in a section isn't in that section.
function inSection(ancestors: GuidedNavigationObject[], section: string): boolean {
  return !!ancestors.find((ancestor) => ancestor.role?.has(section) || ancestor.role?.has("table"))?.role?.has(section);
}

export function isHeaderRow(row: GuidedNavigationObject, ancestors: GuidedNavigationObject[]): boolean {
  return inSection(ancestors, "tableHead") || (row.children ?? []).some((cell) => cell.role?.has("columnheader"));
}

export function isFooterRow(ancestors: GuidedNavigationObject[]): boolean {
  return inSection(ancestors, "tableFooter");
}

interface Slot {
  cell: GuidedNavigationObject;
  // Its columns, from `start` up to `end`.
  start: number;
  end: number;
  // The first row past its rowspan.
  until: number;
}

// The cell at `column`: on overlapping spans, the one laid last, as in HTML.
function slotAt(slots: Slot[], column: number): Slot | undefined {
  for (let i = slots.length - 1; i >= 0; i--) if (slots[i].start <= column && column < slots[i].end) return slots[i];
  return undefined;
}

// Lays cells out on the HTML table grid: each fills the first free column of its row, over its colspan and rowspan.
// A header row's slots name their columns for every later row outside the footer.
export function computeTableStructure(table: GuidedNavigationObject, ancestorChains: Map<GuidedNavigationObject, GuidedNavigationObject[]>): TableStructure {
  const rows = tableRows(table);
  const rowNumbers = new Map<GuidedNavigationObject, number>();
  const cellHeaders = new Map<GuidedNavigationObject, string>();
  const rowChildren = new Map<GuidedNavigationObject, GuidedNavigationObject[]>();
  const columnOf = new Map<GuidedNavigationObject, number>();
  let activeHeader: Slot[] | undefined;
  // In the order they were laid.
  let slots: Slot[] = [];
  let columns = 0;

  let groupEnd = 0;
  rows.forEach(({ row, group, inFooter }, index) => {
    if (index === groupEnd) while (rows[groupEnd]?.group === group) groupEnd++;
    const above = slots.filter((slot) => slot.until > index);
    const taken = [...above].sort((a, b) => a.start - b.start);
    const cells = row.children ?? [];
    slots = [...above];
    let column = 0;
    let next = 0;
    for (const cell of cells) {
      for (; next < taken.length && taken[next].start <= column; next++) column = Math.max(column, taken[next].end);
      columnOf.set(cell, column);
      // HTML caps colspan at 1000.
      const colspan = Math.min(getColspan(cell) ?? 1, 1000);
      const rowspan = Math.min(getRowspan(cell) ?? 1, groupEnd - index);
      slots.push({ cell, start: column, end: column + colspan, until: index + rowspan });
      column += colspan;
    }
    for (const slot of slots) columns = Math.max(columns, slot.end);

    rowNumbers.set(row, index + 1);
    const header = !inFooter && isHeaderRow(row, ancestorChains.get(row) ?? []);

    const carried = header ? [] : taken.filter((slot) => slot.cell.role?.has("rowheader") && slotAt(slots, slot.start) === slot);
    if (carried.length > 0) {
      const children = [...cells];
      for (const { cell } of carried) {
        const column = columnOf.get(cell)!;
        const at = children.findIndex((child) => (columnOf.get(child) ?? Infinity) > column);
        children.splice(at === -1 ? children.length : at, 0, cell);
      }
      rowChildren.set(row, children);
    }

    if (inFooter) return;
    if (header) {
      activeHeader = slots;
      return;
    }
    if (!activeHeader) return;
    cells.forEach((cell) => {
      if (!cell.role?.has("cell") && !cell.role?.has("rowheader")) return;
      const slot = slotAt(activeHeader!, columnOf.get(cell)!);
      const header = slot ? plainTextOf(slot.cell) : "";
      if (header) cellHeaders.set(cell, header);
    });
  });

  return { lines: rows.length, columns, rowNumbers, cellHeaders, rowChildren };
}
