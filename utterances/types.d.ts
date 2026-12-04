import { GuidedNavigationObject } from '@readium/shared';
import { GndRole } from '@readium/guided-navigation';
import { SentenceSegmenter } from './sentenceSegmenter.js';
export type ExtractionFormat = "plain" | "ssml";
export type LanguageMode = "none" | "block-level" | "always";
export type Segmentation = "structure" | "sentence";
export type Interruption = "never" | "inline" | "after";
export type ContextualizationEntry = string | {
    [key: string]: ContextualizationEntry;
};
export type Contextualizations = Record<GndRole | "accessibleDescription", ContextualizationEntry>;
export interface ContextualizationOptions {
    contextualizations?: Contextualizations;
    shapes?: Partial<Record<GndRole, "inline" | "block">>;
    params?: (role: GndRole, node: GuidedNavigationObject) => Record<string, string> | undefined;
}
export type SubstitutionRule = string | {
    pattern: RegExp;
    replace: string | ((...match: string[]) => string);
};
export type SubstitutionTable = Record<string, SubstitutionRule | null>;
export interface SegmentationOptions {
    mode?: Segmentation;
    reconstruct?: boolean;
    suppressions?: Record<string, string[]>;
    segmenter?: SentenceSegmenter;
}
export interface ExtractUtterancesOptions {
    format?: ExtractionFormat;
    contextualization?: ContextualizationOptions;
    contextualizationLocale?: string;
    skip?: GndRole[];
    contextualize?: GndRole[];
    language?: LanguageMode;
    contentLanguage?: string;
    languageOverrides?: Record<string, string>;
    interruptions?: Partial<Record<GndRole, Interruption>>;
    segmentation?: SegmentationOptions;
    substitutions?: SubstitutionTable;
}
