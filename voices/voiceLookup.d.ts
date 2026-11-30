import { ReadiumSpeechVoice } from './types.js';
export declare const findVoice: (voices: Iterable<ReadiumSpeechVoice>, id: string) => ReadiumSpeechVoice | undefined;
export declare const uniqueVoices: (listings: ReadiumSpeechVoice[][]) => ReadiumSpeechVoice[];
