import type { GndRole } from "@readium/guided-navigation";

// https://github.com/readium/guided-navigation/blob/main/roles.md#list-of-skippable-roles
// Roles a reader may choose to skip past during playback — ancillary
// content (asides, footnotes...) and navigational aids (tables of
// contents, page lists...) that aren't part of the primary reading flow.
// Nothing is skipped by default: pass a subset of this list (or all of
// it) via `ExtractUtterancesOptions.skip` to opt in. Roles `interruptions` controls aren't here.
export const skippableRoles: GndRole[] = [
  "aside",
  "audio",
  "bibliography",
  "cell",
  "columnheader",
  "description",
  "details",
  "endnotes",
  "figure",
  "footnote",
  "glossary",
  "image",
  "landmarks",
  "loa",
  "loi",
  "lot",
  "lov",
  "pullquote",
  "row",
  "rowheader",
  "table",
  "toc",
  "video"
];

// Roles that constitute their own block for pause purposes — a node
// carrying one of these starts a new "paragraph-like" unit whenever it
// isn't a continuation of the block already in progress. Reference-only
// roles (`backlink`, `biblioref`, `glossref`, `noteref`, `term`) are
// intentionally excluded: they're inline, not their own block.
export const blockLevelRoles: GndRole[] = [
  // Headings
  "heading1",
  "heading2",
  "heading3",
  "heading4",
  "heading5",
  "heading6",
  // Text blocks
  "paragraph",
  "blockquote",
  "preformatted",
  "pullquote",
  // Lists
  "list",
  "listItem",
  // Tables
  "table",
  "row",
  "cell",
  "columnheader",
  "rowheader",
  // Media
  "audio",
  "video",
  "figure",
  "image",
  "math",
  // Comics
  "panelGroup",
  "panel",
  "bubble",
  "sound",
  "description",
  // Sectioning / landmark containers
  "abstract",
  "acknowledgments",
  "afterword",
  "appendix",
  "article",
  "aside",
  "bibliography",
  "chapter",
  "colophon",
  "conclusion",
  "dedication",
  "endnotes",
  "epigraph",
  "epilogue",
  "errata",
  "example",
  "footnote",
  "foreword",
  "glossary",
  "index",
  "introduction",
  "notice",
  "part",
  "preface",
  "prologue",
  "qna",
  "section",
  "summary",
  "tip",
];

// role -> role(s) it drops from the loop when both are on one node, `"*"` for every other one but another `"*"` one —
// `unconditional` drops them regardless of reachability, else only once reachable.
export const roleDropOverrides: Partial<Record<GndRole, { drops: GndRole[] | "*"; unconditional?: boolean }>> = {
  footnote: { drops: ["aside"], unconditional: true },
  cover: { drops: ["image"] },
  pullquote: { drops: ["blockquote", "aside"] },
  epigraph: { drops: ["blockquote"] },
  panelGroup: { drops: "*" },
  panel: { drops: "*" },
  bubble: { drops: "*" },
  sound: { drops: "*" },
  description: { drops: "*" },
};

// Placeholder roles `interruptions` can speak mid-sentence, after, or not at all;
// every other placeholder role always stays inline.
export const interruptionRoles: GndRole[] = ["abbreviation", "biblioref", "glossref", "noteref", "pagebreak"];

// References whose own text belongs to the sentence: their `interruptions`
// setting only moves or drops the target embedded as their children.
export const textReferenceRoles: GndRole[] = ["biblioref", "glossref"];

// Roles whose children are the targets they point to, printed elsewhere.
export const embeddedTargetRoles: GndRole[] = ["biblioref", "glossref", "noteref"];

// Roles whose contextualization template folds `node.name` into its
// own text (a labelled/unlabelled variant, `{{ name }}`, or both)
// instead of the node's name being spoken as a separate utterance
// before its content — see the `foldsName` check in `walkNode()`.
export const nameFoldingRoles: GndRole[] = ["audio", "video", "image", "figure", "math", "table", "cover", "panel"];

// Roles named from their content (WAI-ARIA 1.2 §5.2.8.6, DPUB-ARIA 1.1 for references): a name the author gives them is read in place of their text.
export const nameReplacingRoles: GndRole[] = ["heading1", "heading2", "heading3", "heading4", "heading5", "heading6", "cell", "columnheader", "rowheader", "row", "noteref", "biblioref", "glossref", "backlink", "pagebreak"];

// cell/rowheader's own contextualization template already embeds the
// cell's text (`{{ value }}`, with or without a `{{ header }}` prefix) —
// so once it fires, the node's own text must not also be spoken, or the
// value is heard twice.
export const valueFoldingRoles: GndRole[] = ["cell", "rowheader"];

// Roles whose subtree carries no content worth speaking, whatever markup an
// author put inside it — only the role's own contextualization, if
// requested, is ever heard.
export const contentlessRoles: GndRole[] = ["separator"];
