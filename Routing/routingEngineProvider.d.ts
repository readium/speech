import { ReadiumSpeechEngineProvider } from '../provider.js';
import { ReadiumSpeechPlaybackEngine } from '../engine.js';
import { ReadiumSpeechVoice } from '../voices/types.js';
export interface RoutingEngineProviderOptions {
    providers: ReadiumSpeechEngineProvider[];
}
export declare class RoutingEngineProvider implements ReadiumSpeechEngineProvider {
    readonly id: string;
    readonly name: string;
    private readonly providers;
    constructor(options: RoutingEngineProviderOptions);
    getVoices(forceRefresh?: boolean): Promise<ReadiumSpeechVoice[]>;
    isAvailable(): Promise<boolean>;
    createEngine(voice?: ReadiumSpeechVoice | string): Promise<ReadiumSpeechPlaybackEngine>;
    destroy(): Promise<void>;
    private ownerOf;
}
