import { ReadiumSpeechPlaybackEvent, ReadiumSpeechPlaybackState } from './navigator.js';
import { ReadiumSpeechUtterance } from './utterance.js';
import { ReadiumSpeechVoice } from './voices/types.js';
export interface ReadiumSpeechPlaybackEngine {
    initialize?(): Promise<unknown>;
    loadUtterances(contents: ReadiumSpeechUtterance[], startIndex?: number, isContextual?: (index: number) => boolean): void;
    setVoice(voice: ReadiumSpeechVoice | string): void;
    getCurrentVoice(): ReadiumSpeechVoice | null;
    getAvailableVoices(languages?: string[], voiceIds?: string[]): Promise<ReadiumSpeechVoice[]>;
    speak(utteranceIndex?: number): void;
    pause(): void;
    resume(): void;
    stop(): void;
    setRate(rate: number): void;
    getRate(): number;
    setPitch(pitch: number): void;
    getPitch(): number;
    setVolume(volume: number): void;
    getVolume(): number;
    getState(): ReadiumSpeechPlaybackState;
    getCurrentUtteranceIndex(): number;
    setCurrentUtteranceIndex(index: number, onComplete?: (success: boolean) => void): void;
    getUtteranceCount(): number;
    on<T extends ReadiumSpeechPlaybackEvent["type"]>(event: T, callback: (event: ReadiumSpeechPlaybackEvent<T>) => void): () => void;
    destroy(): Promise<void>;
}
