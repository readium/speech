import { ReadiumSpeechVoice } from './types.js';
export declare const hasBoundaryEvents: (voice: ReadiumSpeechVoice) => boolean;
export declare const preferMatching: (voices: ReadiumSpeechVoice[], test: (voice: ReadiumSpeechVoice) => boolean) => ReadiumSpeechVoice[];
