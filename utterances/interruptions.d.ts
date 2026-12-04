import { InterruptionTag, Piece } from './piece.js';
export interface InterruptionRun {
    tag: InterruptionTag;
    at: number;
    pieces: Piece[];
}
export type PiecesAt = Map<number, Piece[]>;
export declare function addAt(map: PiecesAt, index: number, pieces: Piece[]): void;
export declare function pushAt(map: PiecesAt, index: number, out: Piece[]): void;
export declare function separateInterruptions(pieces: Piece[]): {
    host: Piece[];
    runs: InterruptionRun[];
};
export declare function hostPieceBefore(run: InterruptionRun, host: Piece[]): number | undefined;
export declare function readBeforeAt(run: InterruptionRun, host: Piece[]): number;
