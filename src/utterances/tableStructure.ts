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
  // The row the cell is in, which a rowspan carries it down from.
  origin: number;
}

// Lays cells out on the HTML table grid: each fills the first free column of its row, over its colspan and rowspan.
// A header row's slots name their columns for every later row outside the footer.
export function computeTableStructure(table: GuidedNavigationObject, ancestorChains: Map<GuidedNavigationObject, GuidedNavigationObject[]>): TableStructure {
  const rows = tableRows(table);
  const rowNumbers = new Map<GuidedNavigationObject, number>();
  const cellHeaders = new Map<GuidedNavigationObject, string>();
  const rowChildren = new Map<GuidedNavigationObject, GuidedNavigationObject[]>();
  const grid: Slot[][] = rows.map(() => []);
  const columnOf = new Map<GuidedNavigationObject, number>();
  let activeHeader: string[] | undefined;

  let groupEnd = 0;
  rows.forEach(({ row, group }, index) => {
    if (index === groupEnd) while (rows[groupEnd]?.group === group) groupEnd++;
    let column = 0;
    for (const cell of row.children ?? []) {
      while (grid[index][column]) column++;
      columnOf.set(cell, column);
      // HTML caps colspan at 1000.
      const colspan = Math.min(getColspan(cell) ?? 1, 1000);
      const rowspan = Math.min(getRowspan(cell) ?? 1, groupEnd - index);
      const slot = { cell, origin: index };
      for (let r = index; r < index + rowspan; r++) {
        for (let c = column; c < column + colspan; c++) grid[r][c] = slot;
      }
      column += colspan;
    }
  });

  rows.forEach(({ row, inFooter }, index) => {
    rowNumbers.set(row, index + 1);
    const slots = grid[index];
    const cells = row.children ?? [];
    const header = !inFooter && isHeaderRow(row, ancestorChains.get(row) ?? []);

    const carried = header ? [] : slots.filter((slot, column) => slot.origin < index && slot.cell.role?.has("rowheader") && columnOf.get(slot.cell) === column);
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
      activeHeader = Array.from(slots, (slot) => (slot ? plainTextOf(slot.cell) : ""));
      return;
    }
    if (!activeHeader) return;
    cells.forEach((cell) => {
      if (!cell.role?.has("cell") && !cell.role?.has("rowheader")) return;
      const header = activeHeader![columnOf.get(cell)!];
      if (header) cellHeaders.set(cell, header);
    });
  });

  const columns = grid.reduce((widest, slots) => Math.max(widest, slots.length), 0);
  return { lines: rows.length, columns, rowNumbers, cellHeaders, rowChildren };
}
