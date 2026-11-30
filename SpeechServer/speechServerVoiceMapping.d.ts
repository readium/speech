import { ReadiumSpeechVoice, TServerVoiceControls } from '../voices/types.js';
import { SpeechServerServiceInfo, SpeechServerVoice } from './types.js';
export declare function mapServerVoice(voice: SpeechServerVoice, providerControls?: TServerVoiceControls): ReadiumSpeechVoice;
export declare function mapServerVoices(voices: SpeechServerVoice[], serviceInfo: SpeechServerServiceInfo, voiceProviders?: string[]): ReadiumSpeechVoice[];
export declare function withVoiceProviders(voices: ReadiumSpeechVoice[], voiceProviders?: string[]): ReadiumSpeechVoice[];
export declare function isOfVoiceProviders(voice: ReadiumSpeechVoice, voiceProviders?: string[]): boolean;
