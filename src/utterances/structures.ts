import type { GuidedNavigationObject } from "@readium/shared";
import type { GndRole } from "@readium/guided-navigation";
import { edgeNode } from "./blocks.js";
import { nodeRoles } from "./nodeFields.js";
import type { Piece } from "./piece.js";
import { escapableRoles } from "./roles.js";
import type { WalkContext } from "./walkContext.js";

const escapableRoleSet: ReadonlySet<GndRole> = new Set(escapableRoles);

// The utterances, as indexes, an element with one of `escapableRoles` holds.
export interface EscapableStructure {
  role: GndRole;
  start: number;
  end: number;
}

const sourceNodes = (piece: Piece): GuidedNavigationObject[] =>
  piece.source ? [edgeNode(piece.source, "leading"), edgeNode(piece.source, "trailing")] : [];

export function escapableStructures(pieces: Piece[], ctx: WalkContext): EscapableStructure[] {
  const structures = new Map<GuidedNavigationObject, EscapableStructure>();
  pieces.forEach((piece, index) => {
    for (const node of sourceNodes(piece)) {
      for (const ancestor of [node, ...(ctx.ancestorChains.get(node) ?? [])]) {
        const role = nodeRoles(ancestor).find((item) => escapableRoleSet.has(item));
        if (!role) continue;
        const structure = structures.get(ancestor);
        if (structure) structure.end = index;
        else structures.set(ancestor, { role, start: index, end: index });
      }
    }
  });
  return [...structures.values()];
}
