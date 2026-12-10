import { GuidedNavigationObject } from '@readium/shared';
export declare function plainTextOf(node: GuidedNavigationObject): string;
export interface TableStructure {
    lines: number;
    columns: number;
    rowNumbers: Map<GuidedNavigationObject, number>;
    cellHeaders: Map<GuidedNavigationObject, string>;
    rowChildren: Map<GuidedNavigationObject, GuidedNavigationObject[]>;
}
export declare function isHeaderRow(row: GuidedNavigationObject, ancestors: GuidedNavigationObject[]): boolean;
export declare function isFooterRow(ancestors: GuidedNavigationObject[]): boolean;
export declare function computeTableStructure(table: GuidedNavigationObject, ancestorChains: Map<GuidedNavigationObject, GuidedNavigationObject[]>): TableStructure;
