import { WalkContext } from './walkContext.js';
import { Piece } from './piece.js';
export declare function detectGenuineJoins(pieces: Piece[], ctx: WalkContext): Promise<boolean[]>;
export declare function splitIntoSentenceUtterances(out: Piece[], ctx: WalkContext): Promise<Piece[]>;
