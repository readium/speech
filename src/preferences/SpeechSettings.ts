import type { GndRole } from "@readium/guided-navigation";
import type { ConfigurableSettings } from "./Configurable.js";
import { SpeechDefaults } from "./SpeechDefaults.js";
import type { AutoPauseScope, NavigationStep, SpeechPreferences, VerbosityPreset, VoicePreference } from "./SpeechPreferences.js";
import { contextualizedAtVerbosity, skippedAtVerbosity } from "./verbosityTables.js";
import type { ExtractionFormat, Interruption, LanguageMode, Segmentation } from "../utterances/types.js";
import { normalizeLanguageCode } from "../voices/languageCode.js";

// A record keeps the default's voice for each tag it has none for, so an exact tag still wins over its base language.
const mergedVoice = (preference: VoicePreference | null | undefined, fallback: VoicePreference | null): VoicePreference | null => {
  if (!preference || (typeof preference === "object" && Object.keys(preference).length === 0)) return fallback;
  if (typeof preference === "string" || !fallback || typeof fallback === "string") return preference;
  const tags = new Set(Object.keys(preference).map(normalizeLanguageCode));
  const merged = { ...preference };
  for (const [language, id] of Object.entries(fallback)) {
    if (!tags.has(normalizeLanguageCode(language))) merged[language] = id;
  }
  return merged;
};

export class SpeechSettings implements ConfigurableSettings {
  [key: string]: unknown;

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

  constructor(preferences: SpeechPreferences, defaults: SpeechDefaults) {
    this.format = preferences.format ?? defaults.format;
    this.interruptions = preferences.interruptions ?? defaults.interruptions;
    this.verbosity = preferences.verbosity ?? defaults.verbosity;

    // `skip`/`contextualize` only apply under "custom" — every other preset
    // uses its own fixed table, ignoring whatever `skip`/`contextualize`
    // were set to.
    if (this.verbosity === "custom") {
      this.skip = preferences.skip ?? defaults.skip;
      this.contextualize = preferences.contextualize ?? defaults.contextualize;
    } else {
      this.skip = [...skippedAtVerbosity[this.verbosity]];
      this.contextualize = [...contextualizedAtVerbosity[this.verbosity]];
    }
    this.language = preferences.language ?? defaults.language;
    this.languageOverrides = preferences.languageOverrides ?? defaults.languageOverrides;
    this.segmentation = preferences.segmentation ?? defaults.segmentation;
    this.reconstruct = preferences.reconstruct ?? defaults.reconstruct;
    this.voice = mergedVoice(preferences.voice, defaults.voice);
    this.pauseDuration = preferences.pauseDuration ?? defaults.pauseDuration;
    this.autoPause = preferences.autoPause ?? defaults.autoPause;
    this.nextStep = preferences.nextStep ?? defaults.nextStep;
    this.previousStep = preferences.previousStep ?? defaults.previousStep;
    this.escapable = preferences.escapable ?? defaults.escapable;
    this.rate = preferences.rate ?? defaults.rate;
    this.pitch = preferences.pitch ?? defaults.pitch;
    this.volume = preferences.volume ?? defaults.volume;
  }
}
