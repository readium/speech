import type { GndRole } from "@readium/guided-navigation";
import {
  autoPauseScopes,
  extractionFormats,
  interruptionValues,
  languageModes,
  navigationSteps,
  pauseDurationRangeConfig,
  pitchRangeConfig,
  rateRangeConfig,
  segmentationModes,
  verbosityPresets,
  volumeRangeConfig,
} from "./constraints.js";
import { ensureBoolean, ensureEnumRecord, ensureEnumValue, ensureStringArray, ensureStringOrStringRecord, ensureStringRecord, ensureValueInRange } from "./guards.js";
import type { AutoPauseScope, NavigationStep, VerbosityPreset, VoicePreference } from "./SpeechPreferences.js";
import type { ExtractionFormat, Interruption, LanguageMode, Segmentation } from "../utterances/types.js";

// Guarded like ISpeechPreferences — an invalid value here falls back to the literal default below.
export interface ISpeechDefaults {
  format?: ExtractionFormat | null;
  interruptions?: Partial<Record<GndRole, Interruption>> | null;
  verbosity?: VerbosityPreset | null;
  skip?: GndRole[] | null;
  contextualize?: GndRole[] | null;
  language?: LanguageMode | null;
  languageOverrides?: Record<string, string> | null;
  segmentation?: Segmentation | null;
  reconstruct?: boolean | null;
  voice?: VoicePreference | null;
  pauseDuration?: number | null;
  autoPause?: AutoPauseScope | null;
  nextStep?: NavigationStep | null;
  previousStep?: NavigationStep | null;
  escapable?: GndRole[] | null;
  rate?: number | null;
  pitch?: number | null;
  volume?: number | null;
}

export class SpeechDefaults {
  public readonly format: ExtractionFormat;
  public readonly interruptions: Partial<Record<GndRole, Interruption>>;
  public readonly verbosity: VerbosityPreset;
  public readonly skip: GndRole[];
  public readonly contextualize: GndRole[];
  public readonly language: LanguageMode;
  public readonly languageOverrides: Record<string, string>;
  public readonly segmentation: Segmentation;
  public readonly reconstruct: boolean;
  public readonly voice: VoicePreference | null;
  public readonly pauseDuration: number;
  public readonly autoPause: AutoPauseScope;
  public readonly nextStep: NavigationStep;
  public readonly previousStep: NavigationStep;
  public readonly escapable: GndRole[];
  public readonly rate: number;
  public readonly pitch: number;
  public readonly volume: number;

  constructor(defaults: ISpeechDefaults = {}) {
    this.format = ensureEnumValue(defaults.format, extractionFormats) ?? "plain";
    this.interruptions = ensureEnumRecord(defaults.interruptions, interruptionValues) ?? {};
    this.verbosity = ensureEnumValue(defaults.verbosity, verbosityPresets) ?? "few";
    this.skip = ensureStringArray(defaults.skip) ?? [];
    this.contextualize = ensureStringArray(defaults.contextualize) ?? [];
    this.language = ensureEnumValue(defaults.language, languageModes) ?? "block-level";
    this.languageOverrides = ensureStringRecord(defaults.languageOverrides) ?? {};
    this.segmentation = ensureEnumValue(defaults.segmentation, segmentationModes) ?? "structure";
    this.reconstruct = ensureBoolean(defaults.reconstruct) ?? false;
    this.voice = ensureStringOrStringRecord(defaults.voice) ?? null;
    this.pauseDuration = ensureValueInRange(defaults.pauseDuration, pauseDurationRangeConfig.range) ?? 300;
    this.autoPause = ensureEnumValue(defaults.autoPause, autoPauseScopes) ?? "none";
    this.nextStep = ensureEnumValue(defaults.nextStep, navigationSteps) ?? "utterance";
    this.previousStep = ensureEnumValue(defaults.previousStep, navigationSteps) ?? "utterance";
    this.escapable = ensureStringArray(defaults.escapable) ?? [];
    this.rate = ensureValueInRange(defaults.rate, rateRangeConfig.range) ?? 1.0;
    this.pitch = ensureValueInRange(defaults.pitch, pitchRangeConfig.range) ?? 1.0;
    this.volume = ensureValueInRange(defaults.volume, volumeRangeConfig.range) ?? 1.0;
  }
}
