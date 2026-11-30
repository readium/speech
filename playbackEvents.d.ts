import { ReadiumSpeechPlaybackEvent } from './navigator.js';
type PlaybackEventType = ReadiumSpeechPlaybackEvent["type"];
export declare const playbackEventTypes: (...excluded: PlaybackEventType[]) => PlaybackEventType[];
export {};
