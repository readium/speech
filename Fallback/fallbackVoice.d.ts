import { ReadiumSpeechEngineProvider } from '../provider.js';
import { ReadiumSpeechVoice } from '../voices/types.js';
export declare function pickFallbackVoice(fallbackProvider: ReadiumSpeechEngineProvider, language: string | undefined, gender: ReadiumSpeechVoice["gender"], needsBoundary: boolean): Promise<ReadiumSpeechVoice | null>;
