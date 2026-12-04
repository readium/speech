import type { InterruptionTag, Piece } from "./piece.js";

// The pieces one interruption reads, found before host piece `at`.
export interface InterruptionRun {
  tag: InterruptionTag;
  at: number;
  pieces: Piece[];
}

// Pieces to read at a host piece index.
export type PiecesAt = Map<number, Piece[]>;

export function addAt(map: PiecesAt, index: number, pieces: Piece[]): void {
  map.set(index, [...(map.get(index) ?? []), ...pieces]);
}

export function pushAt(map: PiecesAt, index: number, out: Piece[]): void {
  out.push(...(map.get(index) ?? []));
  map.delete(index);
}

// Splits `pieces` into the host's own and the runs of its outermost interruptions, each run's pieces stripped of that interruption.
export function separateInterruptions(pieces: Piece[]): { host: Piece[]; runs: InterruptionRun[] } {
  const host: Piece[] = [];
  const runs: InterruptionRun[] = [];
  for (const piece of pieces) {
    const [tag, ...inner] = piece.interruptions ?? [];
    if (!tag) {
      host.push(piece);
      continue;
    }
    const stripped: Piece = { ...piece };
    if (inner.length > 0) stripped.interruptions = inner;
    else delete stripped.interruptions;
    const last = runs[runs.length - 1];
    if (last?.tag === tag && last.at === host.length) last.pieces.push(stripped);
    else runs.push({ tag, at: host.length, pieces: [stripped] });
  }
  return { host, runs };
}

// The host piece an interruption read "after" follows: its node's piece right before it.
// Undefined when read "inline", or with nothing of its node before it.
export function hostPieceBefore(run: InterruptionRun, host: Piece[]): number | undefined {
  if (run.tag.kind !== "after") return undefined;
  return host[run.at - 1]?.placement?.node === run.tag.node ? run.at - 1 : undefined;
}

// Where an interruption with nothing of its node's text before it is read: before its node's own announcement when read "after".
export function readBeforeAt(run: InterruptionRun, host: Piece[]): number {
  let at = run.at;
  if (run.tag.kind === "after") while (host[at - 1]?.source === run.tag.node && !host[at - 1].placement) at--;
  return at;
}
