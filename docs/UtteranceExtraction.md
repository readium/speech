# Utterance Extraction

{% raw %}

`extractUtterances` walks a [Guided Navigation](GuidedNavigation.md) tree into a flat, ordered list of `ReadiumSpeechUtterance`s ready for playback.

```typescript
import { parseMarkup } from "@readium/guided-navigation";
import { extractUtterances } from "@readium/speech";

const gnd = parseMarkup(`<p lang="en">It was a dark and stormy night.</p>`);

await extractUtterances(gnd, { format: "plain" });
// [{ language: "en", plain: "It was a dark and stormy night." }]
```

Takes `GuidedNavigationObject[]` (`parseMarkup()`'s return / `GuidedNavigationDocument.guided`), not a wrapped `GuidedNavigationDocument`.

```typescript
interface ReadiumSpeechUtterance {
  id?: string;
  plain?: string;
  ssml?: string;
  language?: string; // BCP 47
  voice?: string; // never set by extraction, see Playback.md
  locate?: LocatorOptions; // Decoded from the source node's textref — spread into createLocator()/decorate(), see GuidedNavigation.md
  offsets?: UtteranceOffset[]; // Ranges of each source node's own text, each with that node's locate
}

interface UtteranceOffset {
  start: number;
  end: number;
  locate: LocatorOptions;
}
```

Some roles get a synthesized navigational contextualization spoken around their content (entering/leaving a table, a pagebreak label...) — see [`defaultContextualizations`](../src/utterances/contextualizations.ts), sourced from [`locales/en.json`](../locales/en.json). Most announcements carry no `offsets`, since their text isn't on the page; `locate` is still safe for element-scoped highlighting.

## Options

```typescript
interface ExtractUtterancesOptions {
  format?: "plain" | "ssml"; // default "plain"
  skip?: GndRole[];
  contextualize?: GndRole[];
  contextualizationLocale?: string;
  contextualization?: ContextualizationOptions;
  language?: "none" | "block-level" | "always";
  contentLanguage?: string;
  languageOverrides?: Record<string, string>;
  interruptions?: Partial<Record<GndRole, "never" | "inline" | "after">>;
  segmentation?: SegmentationOptions;
  substitutions?: SubstitutionTable;
}

interface ContextualizationOptions {
  contextualizations?: Contextualizations;
  shapes?: Partial<Record<GndRole, "inline" | "block">>;
  params?: (role: GndRole, node: GuidedNavigationObject) => Record<string, string> | undefined;
}

interface SegmentationOptions {
  mode?: "structure" | "sentence"; // default "structure"
  reconstruct?: boolean; // default false, sentence mode only
  suppressions?: Record<string, string[]>; // per-language sentence-ending exceptions, keyed like `language`
  segmenter?: SentenceSegmenter; // replaces the built-in Intl.Segmenter-based sentence splitter
}

type SentenceSegmenter = (
  language: string,
  text: string,
  customSuppressions?: string[]
) => Promise<SentenceBoundary[]>;

interface SentenceBoundary {
  text: string;
  start: number;
  end: number; // reaches through trailing whitespace to the next sentence
  contentEnd: number; // start + text.length, no trailing separator — offsets use this, not `end`
}

type SubstitutionRule = string | { pattern: RegExp; replace: string | ((...match: string[]) => string) };
type SubstitutionTable = Record<string, SubstitutionRule | null>;
```

Quick reference:

| Option | Default | Purpose |
| --- | --- | --- |
| `format` | `"plain"` | which field (`plain`/`ssml`) every utterance carries |
| `skip` | none skipped | drop a role and its subtree entirely |
| `contextualize` | none contextualized | which roles get a spoken announcement |
| `contextualizationLocale` | `"en"` | which shipped wording/plural-rules catalog to start from |
| `contextualization.contextualizations` | shipped catalog | reword or add announcement text, per role, on top of that catalog |
| `contextualization.shapes` | per the catalog | which of a role's shapes (single line vs. bounded pair) is spoken — the piece [verbosity levels](Preferences.md#verbosity) drive to make a role's announcement vary by level |
| `contextualization.params` | none | supply a placeholder value the extractor has no built-in source for |
| `language` | `"block-level"` | how a node's own inline-language spans render |
| `contentLanguage` | none | the language of content without `lang`/`xml:lang` |
| `languageOverrides` | none | the language content declared in a given language is spoken in |
| `interruptions` | each `"after"` | whether a note, page break, abbreviation expansion, definition or bibliography entry is read never, inline or after |
| `segmentation.mode` | `"structure"` | one utterance per structural unit, or split at real sentence boundaries |
| `segmentation.reconstruct` | `false` | in sentence mode, join a sentence split across blocks (fixed layout) |
| `segmentation.suppressions` | none | per-language abbreviations (e.g. `"d."`) that sentence mode won't treat as endings |
| `segmentation.segmenter` | built-in `Intl.Segmenter`-based splitter | swap in a different sentence segmenter |
| `substitutions` | `builtInSubstitutions` | ASCII imitations of Unicode symbols (`"1/2"`, `"(c)"`, `"100deg"`) to rewrite before speaking |

### `format`

Picks the one field every utterance in the result carries, so a consumer never has to check per-utterance which of `plain`/`ssml` is populated. Whichever a `GuidedNavigationObject` doesn't natively have is synthesized (`plain` → escaped `ssml`; `ssml` → tags stripped to `plain`).

A node's `<p>` and `<s>` are not kept in `ssml`: paragraphs come from GND roles, and sentences from [`segmentation`](#segmentation). One declaring `xml:lang` becomes a `<lang>`. A root `<speak>` is unwrapped too, its `xml:lang` giving the text its language when it declares none.

### `skip`

Drops a role and its whole subtree — content and announcement both — from the output. The exported [`skippableRoles`](#role-sets) lists the roles meant to be skipped. `skip` ignores the roles [`interruptions`](#interruptions) controls.

A role a more specific one on the same node drops isn't skipped either: skipping `aside` keeps `<aside epub:type="footnote">`, which `skip: ["footnote"]` drops instead. A `pullquote` or a `cover` drops its `aside`/`blockquote` or `image` this way only when contextualized, and a comics role (`panelGroup`, `panel`, `bubble`, `sound`) or a `description` every other role on its node. Roles that drop every other role don't drop each other.

### `contextualize`

Which roles get an announcement. The wording comes from the shipped catalog by default — no need to supply your own `contextualizations` entry unless you want to change it (see below); a role with no entry at all, shipped or custom, just stays silent. Unlike `skip`, the underlying content still plays either way — only the extra announcement is gated by this.

```typescript
// <p>...in the middle <span epub:type="pagebreak" title="5"/> of a sentence.</p>
await extractUtterances(gnd, { format: "plain" });
// [{ plain: "Page 4" }, { language: "en", plain: "...in the middle of a sentence." }, { plain: "Page 5" }]

await extractUtterances(gnd, { format: "plain", contextualize: ["pagebreak"] });
// [{ plain: "Pagebreak. Page 4." }, { language: "en", plain: "...in the middle of a sentence." }, { plain: "Pagebreak. Page 5." }]

await extractUtterances(gnd, { format: "plain", skip: ["pagebreak"] });
// [{ language: "en", plain: "...in the middle of a sentence." }]
```

### Contextualization

`contextualizationLocale` and `contextualization` are unrelated to each other:

- **`contextualizationLocale`** just retrieves a default shipped JSON catalog — it's a data-source switch, nothing more. Most consumers only need this one. Every announcement carries that locale as its `language`, shipped or not, unless `language` is `"none"`, which gives it `contentLanguage`; `languageOverrides` doesn't apply to the catalog's. Merged with content, e.g. a footnote's, it takes the content's language, unless `language` is `"always"`: then one in another language is wrapped in a `<lang>` tag in SSML, and stays its own utterance in plain text.
- **`contextualization`** (`contextualizations`/`shapes`/`params`) *overrides* whatever catalog ends up loaded — these three depend on each other, not on which locale you picked, which is why they're grouped into one object instead of three flat top-level options:
  - **`contextualizations`** rewords or extends the loaded catalog, for any subset of roles.
  - **`shapes`** picks, for a role whose entry (after that reword) has both forms, which one actually gets spoken.
  - **`params`** supplies data for a placeholder that wording references but the extractor has no built-in source for.

#### `contextualizationLocale`

Which shipped catalog to use (wording + plural rules). Falls back to the `"en"` wording if the given locale isn't shipped, and for any key its catalog lacks. Distinct from `language` further below, which governs the content's own inline spans, not the catalog's.

#### `contextualization.contextualizations`

Override or extend the shipped wording catalog for any subset of roles, at any depth (e.g. just `table.block.start`) — merged over the locale's default. See [Contextualization catalog](#contextualization-catalog) below for its shape.

```typescript
// Reword one existing role...
await extractUtterances(gnd, {
  format: "plain",
  contextualize: ["figure"],
  contextualization: { contextualizations: { figure: { inline: "Illustration: {{ name }}" } } },
});

// ...or add wording for a role the shipped catalog has no entry for at all,
// e.g. a custom GND extension role not in the spec.
await extractUtterances(gnd, {
  format: "plain",
  contextualize: ["sidebar"],
  contextualization: { contextualizations: { sidebar: { block: { start: "Sidebar.", end: "End of sidebar." } } } },
});
```

#### `contextualization.shapes`

Exists so a role's announcement can be a single upfront line (`"inline"`) or a bounded pair (`"block"`, start before the content/end after) — for a role whose catalog entry defines *both* forms. A role with just one form always uses that one; this field has nothing to switch for it.

At the raw `extractUtterances` level this is just the resolved choice for *one call* — a flat `{ role: "inline" | "block" }` map, not something that varies on its own. A caller that wants a role's shape to vary by context (e.g. by [verbosity level](Preferences.md#verbosity)) re-resolves this map and re-calls `extractUtterances` each time that context changes — which is exactly what `ReadiumSpeechNavigator` does internally, see [Playback](Playback.md#contextualizationoverrides).

Define both forms for a role of your own via `contextualization.contextualizations`, then pick which one speaks:

```typescript
// Give a custom "sidebar" role both an inline and a block form:
const options = {
  format: "plain",
  contextualize: ["sidebar"],
  contextualization: {
    contextualizations: {
      sidebar: { inline: "Sidebar.", block: { start: "Start of the sidebar.", end: "End of the sidebar." } },
    },
  },
};

await extractUtterances(gnd, options);
// "Start of the sidebar." ... content ... "End of the sidebar." (block is the default when both forms exist)

// No verbosity level here — this is a single call, forced to "inline" outright.
// A shape that varies by verbosity level is a navigator concept, not this
// function's: see contextualizationOverrides.shapes in Playback.md.
await extractUtterances(gnd, { ...options, contextualization: { ...options.contextualization, shapes: { sidebar: "inline" } } });
// "Sidebar." ... content.
```

#### `contextualization.params`

Extra `{{ placeholder }}` values for a role, computed from its `GuidedNavigationObject` fields — for a placeholder the extractor has no built-in source for at all.

`table`/`row`/`cell`/`rowheader`'s own `lines`/`columns`/`count`/`header`/`value` don't need this: reference them directly in your `contextualizations` wording and they resolve on their own, since the extractor always computes table structure regardless of whether this field is set.

```typescript
// No params at all — {{ lines }}/{{ columns }} just work.
await extractUtterances(gnd, {
  format: "plain",
  contextualize: ["table"],
  contextualization: {
    shapes: { table: "inline" },
    contextualizations: { table: { inline: "Custom table, {{ lines }} by {{ columns }}." } },
  },
});
// → "Custom table, 3 lines by 2 columns."
```

`params` is for a role/placeholder the extractor has no built-in source for — e.g. `list` has no built-in item count the way `table` has `lines`/`columns`:

```typescript
await extractUtterances(gnd, {
  format: "plain",
  contextualize: ["list"],
  contextualization: {
    contextualizations: { list: { block: { start: "List, {{ count }} items." } } },
    params: (role, node) => (role === "list" ? { count: node.children?.length ?? 0 } : undefined),
  },
});
```

### `language`

How a node's own inline spans (`<em lang="fr">`) render. Never merges across sibling utterances — each already has its own utterance and keeps it regardless.

- `"block-level"` (default) — inline spans merge untagged into the surrounding text; block-level `language` kept.
- `"always"` — `ssml` keeps spans tagged; `plain` splits into one utterance per language run.
- `"none"` — same merge as `"block-level"`, and every utterance's `language` is `contentLanguage`, or none without it.

### `contentLanguage`

The language of the content as a whole: content without `lang`/`xml:lang` is in it, and with `language: "none"`, all content is. Sentences are segmented in it, with its suppressions, and `languageOverrides` applies to it. Without it, that content has no `language`, and sentence segmentation falls back to English. [`loadGndContent()`](Playback.md)'s `{ language }` is passed as this option.

```typescript
// <p>Es war einmal.</p><p lang="fr">Il était une fois.</p>
await extractUtterances(gnd, { format: "plain", contentLanguage: "de" });
// [{ language: "de", plain: "Es war einmal." }, { language: "fr", plain: "Il était une fois." }]
await extractUtterances(gnd, { format: "plain", language: "none", contentLanguage: "de" });
// [{ language: "de", plain: "Es war einmal." }, { language: "de", plain: "Il était une fois." }]
```

### `languageOverrides`

The language content declared in a given language is spoken in, for content whose `lang`/`xml:lang` is wrong. Keys match like `segmentation.suppressions`: by primary subtag, an exact tag winning over it. Content declared in any other language is left as is, and an override applies before sentence segmentation, so segmenter and suppressions follow the spoken language.

```typescript
// <html lang="en"><p>Bonjour <span lang="la">carpe diem</span>.</p></html>
await extractUtterances(gnd, { format: "plain", language: "always", languageOverrides: { en: "fr" } });
// [{ language: "fr", plain: "Bonjour" }, { language: "la", plain: "carpe diem." }]
```

### `interruptions`

How each role in [`interruptionRoles`](#role-sets) (`abbreviation`, `biblioref`, `glossref`, `noteref`, `pagebreak`) is read where it interrupts the text: `"never"`, `"inline"` at that exact point, or `"after"` (the default) — after the sentence holding it with `segmentation: { mode: "sentence" }`, after its whole block otherwise, but before its block when nothing of it comes first. Read inline or after, it's its own utterances, located on it. Inline, it cuts the text holding it into separate utterances there, punctuation set against it, or after it across a no-break space, staying before the cut: `Built in 1698<a role="doc-noteref">1</a>.` reads "Built in 1698." then the note. Independent of `skip` and of verbosity presets.

- `noteref`: its footnote. `"never"` drops it. It takes the brackets or quotes it leaves empty with it: `前（<a role="doc-noteref">1</a>）後` reads "前後", `Text (<a role="doc-noteref">1</a>, <a role="doc-noteref">2</a>) after.` "Text after.".
- `pagebreak`: its label. `"never"` drops it. A label that's only a page number is read through the catalog's `pagebreak.number` (`"Page {{ number }}"`), contextualized or not. A page number is one of:
  - a run of digits of any script (`5`, `٥`, `५`), or of letter-number characters (`Ⅻ`);
  - a Roman numeral, any case (`iv`, `XII`);
  - CJK numerals (`五`, `十二`) or Ethiopic numerals (`፭`);
  - letter numerals with their numeral mark: Hebrew geresh or gershayim (`ה׳`, `י״ב`), Greek keraia (`εʹ`), Armenian overline (`Ե̅`), Cyrillic titlo (`е҃`). Without the mark, they can't be told apart from words.
- `biblioref`/`glossref`: the bibliography entry or definition they embed; their own text is always read in place. With `"after"`, a definition is read as "term: definition" (catalog's `glossref.term`). With them in `contextualize`, "Bibliographic reference." or "Glossary definition." is read before the entry or definition.
- `abbreviation`: its `<sub alias>` expansion, in parentheses after the abbreviation with `"after"`, in place of it with `"inline"`; `"never"` reads the abbreviation only. Unlike the other roles, the expansion is read in the abbreviation's sentence, not as its own utterance. Text in the same word, combining marks included, goes with the abbreviation: with `"inline"`, `<abbr>API</abbr>s` reads "application programming interfaces", `non-<abbr>EU</abbr>` "non-European Union"; with `"after"`, `<abbr>API</abbr>ओं` reads "APIओं (…)". Where it meets a script written without spaces, e.g. Japanese or Thai, nothing attaches: `บริษัท<abbr>ABC</abbr>จำกัด` reads "บริษัทABC (…) จำกัด". With `"inline"`, the expansion keeps a period or other terminator of the abbreviation that ends the sentence. A table `cell` or `rowheader` reads its abbreviations as written, whatever this setting.

```typescript
// <p>The <abbr title="World Health Organization">WHO</abbr> said.</p>
await extractUtterances(gnd, { format: "plain" });
// [{ plain: "The WHO (World Health Organization) said." }]

await extractUtterances(gnd, { format: "plain", interruptions: { abbreviation: "inline" } });
// [{ plain: "The World Health Organization said." }]
```

```typescript
// <p>...in the middle <span epub:type="pagebreak" title="Page 5"/> of a sentence.</p>
await extractUtterances(gnd, { format: "plain" });
// [{ language: "en", plain: "...in the middle of a sentence." }, { plain: "Page 5" }]

await extractUtterances(gnd, { format: "plain", interruptions: { pagebreak: "inline" } });
// [{ language: "en", plain: "...in the middle" }, { plain: "Page 5" }, { language: "en", plain: "of a sentence." }]
```

```typescript
// <p>The light passes through a <a role="doc-glossref" href="#fresnel">Fresnel lens</a> at the top.</p>
// <dl role="doc-glossary"><dt id="fresnel"><dfn>Fresnel lens</dfn></dt><dd>A compact lens for focusing light.</dd></dl>
await extractUtterances(gnd, { format: "plain" });
// [{ plain: "The light passes through a Fresnel lens at the top." }, { plain: "Fresnel lens: A compact lens for focusing light." }, ...]
```

With `segmentation: { mode: "sentence" }`, an inline footnote or pagebreak cuts the sentence holding it, or is read between two sentences:

```typescript
// <p>First with a note<a epub:type="noteref" href="#n1">1</a> here. Second sentence.</p>
// <aside epub:type="footnote" id="n1"><p>The note.</p></aside>
const options = { format: "plain", contextualize: ["footnote"], segmentation: { mode: "sentence" } };
await extractUtterances(gnd, { ...options, interruptions: { noteref: "inline" } });
// [{ plain: "First with a note" }, { plain: "Start of the footnote. The note. End of the footnote." }, { plain: "here." }, { plain: "Second sentence." }]

await extractUtterances(gnd, options);
// [{ plain: "First with a note here." }, { plain: "Start of the footnote. The note. End of the footnote." }, { plain: "Second sentence." }]
```

A pagebreak opening a block is spoken before its first sentence.

### `segmentation`

- `"structure"` (default) — one utterance per structural/block-level unit, whatever its sentence count.
- `"sentence"` — split at real sentence boundaries instead: a multi-sentence node becomes several utterances.

```typescript
// <p>Hello there. This has two sentences.</p>
await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
// [{ plain: "Hello there. " }, { plain: "This has two sentences." }]
```

Without `reconstruct`, a sentence only joins pieces of its own block, the nearest element with a role in the exported [`blockLevelRoles`](#role-sets) (`paragraph`, `listItem`, `cell`, …), e.g. a `<dfn>` and the text after it. Unroled `<div>`s aren't blocks, so their pieces join when a sentence runs across them. With `reconstruct: true`, a sentence genuinely split across blocks (e.g. a fixed-layout document with no enclosing paragraph, just positioned text fragments) is reconstructed into one utterance covering both:

```typescript
// <p>This sentence continues</p><p>across two paragraphs.</p>
await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence" } });
// [{ plain: "This sentence continues" }, { plain: "across two paragraphs." }]
await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", reconstruct: true } });
// [{ plain: "This sentence continues across two paragraphs." }]
```

Each utterance's `offsets` (see above) says which source element(s) it was built from — one entry per stretch of each contributing node's own text, so a sentence reconstructed across two elements gets at least two entries, each with its own `locate`.

`suppressions` lists, per language, abbreviations (with trailing period, e.g. `"d."`) that shouldn't be mistaken for sentence endings:

```typescript
await extractUtterances(gnd, {
  format: "plain",
  segmentation: { mode: "sentence", suppressions: { en: ["approx."] } },
});
```

#### `segmenter`

The built-in sentence splitter is [`Intl.Segmenter`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter) with `granularity: "sentence"`, plus this library's own corrections on top:

- **Abbreviations.** A sentence ending in one of `suppressions`, merged with the exported `builtInSuppressions`, joins the next. It must end at a token boundary, after whitespace or an opening bracket or quote: `"See (Mr. Smith) here."` stays whole, and a suppression `"rd."` never matches inside `"Word."`.
- **Abbreviation expansions.** Sentences are found on an abbreviation as written, not on its `"inline"` expansion, which is never split: `She joined the <abbr>W.H.O.</abbr> Then she left.` → `"She joined the World Health Organization."`, `"Then she left."`, where `"never"` breaks too.
- **Short markers.** A sentence with fewer than 2 letters, such as a `"1."` list marker, joins the next.
- **Literal ellipsis.** `"..."` is a continuation, like `"…"`: `"Wait... Then it came."` stays whole.
- **Glued opening quotes.** An opening `“`, or an unmatched `"`, glued to the end of a sentence moves to the next one: `"He said.“Next one.”"` → `"He said."`, `"“Next one.”"`.
- **Em dash attributions.** After `.`/`!`/`?` and an optional closing quote or bracket, ` — ` before a capital letter splits the attribution off: `"A quote. — Author"` → `"A quote. —"`, `"Author"`. An em dash without that punctuation before it is left alone.
- **Closing guillemets.** A `»` split off after the terminator moves back to the previous sentence while a `«` is still open: `"« Il n’y a rien ! Vraiment rien ! » Elle se tut."` → `"« Il n’y a rien !"`, `"Vraiment rien ! »"`, `"Elle se tut."`. The same goes for `«` in German-style `»…«` quotes, and for `›`/`‹`.

Risks worth knowing before relying on it:

- **ICU data availability.** `Intl.Segmenter`'s sentence-break behavior depends on the JS engine's bundled ICU/CLDR data. Runtimes that ship reduced ICU (some mobile WebViews, some server builds configured with `small-icu`) can produce different — sometimes worse — boundaries than a desktop browser, with no error raised.
- **Locale coverage is uneven.** The Unicode sentence-break algorithm behind it is tuned mainly for widely-used languages; boundary quality for less common locales can be noticeably weaker, and there's no per-locale opt-out — the same algorithm runs regardless of `language`.
- **No built-in abbreviation handling.** `Intl.Segmenter` has no concept of "d." or "Mr." not ending a sentence; every such case is caught only by `suppressions`/`builtInSuppressions`, a fixed list rather than real disambiguation — an abbreviation missing from both lists still gets split on.

Supply `segmenter` to replace the built-in splitter entirely for `"sentence"` mode, and in any mode for telling whether an `"inline"` abbreviation's final terminator ends a sentence:

```typescript
interface SentenceBoundary {
  text: string;
  start: number;
  end: number;       // reaches through trailing whitespace to the next sentence
  contentEnd: number; // start + text.length, no trailing separator — offsets use this, not `end`
}

type SentenceSegmenter = (
  language: string,
  text: string,
  customSuppressions?: string[]
) => Promise<SentenceBoundary[]>;
```

```typescript
const mySegmenter: SentenceSegmenter = async (language, text, customSuppressions) => {
  // e.g. call out to a different sentence-boundary library
  return mySentenceLibrary.segment(text, { locale: language });
};

await extractUtterances(gnd, { format: "plain", segmentation: { mode: "sentence", segmenter: mySegmenter } });
```

A supplied `segmenter` fully replaces the built-in one — it's handed the same per-language `suppressions` (as its own `customSuppressions` argument) but owns deciding what to do with them; `builtInSuppressions` is not merged in automatically, since that list exists specifically to patch `Intl.Segmenter`'s gaps. It's keyed by primary subtag, while `language` is the utterance's full tag:

```typescript
const mySegmenter: SentenceSegmenter = async (language, text, customSuppressions = []) => {
  const suppressions = [...(builtInSuppressions[new Intl.Locale(language).language] ?? []), ...customSuppressions];
  return mySentenceLibrary.segment(text, { locale: language, suppressions });
};
```

#### Reconstruction heuristics

With `reconstruct: true` only. Input: the flat, ordered utterance list the walk (above) produced, plus each utterance's source node's ancestors in the GND tree.

**Step 1 — eligibility.** For each pair of adjacent utterances A, B, A may extend a run into B only if all of the following hold:

- Both A and B have real source text (not missing/empty).
- Neither A nor B was authored by extraction itself rather than lifted from the source — e.g. an image's `name` (its alt text) is extraction-authored, since it stands in for text the document doesn't have.
- A and B have the same `language`, treating a missing `language` on either one as `"en"`.
- Neither A's nor B's source node carries a role where missing punctuation is not meaningful: `cell`, `rowheader`, `row`, `table`, `list`, `listItem`, `heading1`–`heading6`.
- A and B sit in the same roled containers: no ancestor with a role other than `presentation` holds one but not the other. `<p>A subtitle</p>` inside a `<header>` never joins the `<p>` after it, and neither do two `listItem`s. Unroled and `presentation` wrappers don't count, so fixed-layout fragments under separate positioning `<div>`s still join.

A maximal run of pairwise-eligible utterances is built by scanning forward while eligibility holds.

**Step 2 — confirmation.** Take the whole run's text, joined into one string, and run the real sentence segmenter on it once — segmentation is never decided any other way. For each gap between two pieces in the run:

- The gap is a genuine join only if some detected sentence boundary extends past the gap into the next piece's own text. A boundary that lands exactly at the gap, consuming none of the next piece's text, does not count.
- Consecutive genuine-join gaps chain into one merge group. That group is then resegmented on its own, self-contained text — a confirmed group is not guaranteed to collapse into exactly one utterance; it can still yield more than one.

Anything left outside a merge group is split on its own sentence boundaries independently.

### `substitutions`

Rewrites ASCII-typed imitations of Unicode symbols in `plain`/`ssml` before an utterance is returned, so the imitation is spoken as the symbol it stands in for rather than read literally. Merged by key on top of the exported `builtInSubstitutions` — a caller-supplied key replaces the built-in rule of the same name rather than adding to it.

```typescript
// <p>See page 5, fig. 2.</p>
await extractUtterances(gnd, { format: "plain", substitutions: { "fig.": "figure" } });
// plain: "See page 5, figure 2."
```

A rule value is either a plain string, matched as a whole token (like `"fig."` above), or `{ pattern, replace }` for a match that needs its own regex:

```typescript
type SubstitutionRule = string | { pattern: RegExp; replace: string | ((...match: string[]) => string) };
type SubstitutionTable = Record<string, SubstitutionRule | null>;
```

```typescript
// <p>See p.5 for details.</p>
await extractUtterances(gnd, {
  format: "plain",
  substitutions: { "p.": { pattern: /p\.(?=\d)/g, replace: "page " } },
});
// plain: "See page 5 for details."
```

`null` removes a key's rule, e.g. to leave a built-in one's text as it is:

```typescript
// <p>Copyright (c) 2026, (r) and (tm).</p>
await extractUtterances(gnd, { format: "plain", substitutions: { "(c)": null } });
// plain: "Copyright (c) 2026, ® and ™."
```

Unlike `segmentation.suppressions`, this table is flat, not per-language — the voice speaks the resulting symbol correctly regardless of the utterance's own language.

## Names and descriptions

A node's `name` (alt text, an ARIA label, a caption) and `description` are each spoken as their own utterance, `languageOverrides` applied. GND gives neither a language: each is in its node's text language, else that of a caption printing it, else `contentLanguage`.

- **After the node's announcements, before its content**: "Start of the aside.", "Lighthouse facts", then the sidebar's text for `<aside epub:type="sidebar" aria-label="Lighthouse facts">`.
- **Only when the node is announced**: one of its roles is in `contextualize`. Otherwise it's not spoken, e.g. a `<section aria-label="Intro">` or a link's `aria-description`, at every [verbosity](Verbosity.md) level. A name read in place of the node's text, e.g. a heading's or a link's, and `math`'s are spoken unannounced too.
- **In place of the node's content** for a link, a heading, a table cell or header, a reference or a page break: its links and images included, e.g. `<a aria-label="Home"><img alt="Logo"></a>` reads "Home". A reference's target isn't its content. Not when that content holds a noteref, biblioref, glossref or page break, which the name would lose: `<h1 aria-label="Chapter One">Chapter 1<a role="doc-noteref">*</a></h1>` reads "Chapter 1", then the footnote.
- **Not when the content reads it**, e.g. a caption printing the same text.
- **In the announcement, when its wording holds `{{ name }}`**: `"Table: {{ name }}. {{ lines }}. {{ columns }}."` reads "Table: Team roster. 3 lines. 2 columns.", and the name isn't spoken on its own. Wording without `{{ name }}`, e.g. a custom `"Picture."`, leaves the name spoken on its own, or its caption read as content. With `language: "always"`, the name keeps its own language inside the announcement: in a `<lang>` in SSML, its own utterance in plain text.
- **A description through the catalog's `accessibleDescription` entry**, `"Description: {{ description }}"`, when one of the node's own roles is contextualized. With `language: "always"`, the description keeps its own language inside it, as a name does in an announcement.

`math` never speaks its own text, since math markup can't be voiced reliably: only its name, or "Math formula with no label." when contextualized without one.

## Joining text

Text from several elements, announcements or descriptions merged into one utterance keeps the source's spacing. Where the source doesn't tell, a space is added between them, unless one is already there, or:

- the text after starts with closing punctuation, a closing quote or `.,;:!?` (CJK and Arabic forms included), or the text before ends with an opening bracket or quote, `¿` or `¡`;
- both sides are in a script written without spaces (Han, Hiragana, Katakana, Thai, Lao, Khmer, Myanmar), CJK punctuation or fullwidth forms: `彼女は<em>東京</em>へ` reads "彼女は東京へ".

A lone punctuation mark repeating the one the text before ends with is dropped.

## Contextualization catalog

Each entry is keyed by `GndRole` and resolved through [i18next](https://www.i18next.com/), so wording is a translatable JSON resource, not code:

```jsonc
{
  "figure": { "inline": "Figure: {{ name }}" },
  "table": {
    "block": {
      "start": {
        "labelled": "Table: {{ name }}. {{ lines }}. {{ columns }}.",
        "unlabelled": "Table. {{ lines }}. {{ columns }}."
      },
      "end": "End of the table."
    },
    "inline": {
      "labelled": "Table: {{ name }}. {{ lines }}. {{ columns }}.",
      "unlabelled": "Table. {{ lines }}. {{ columns }}."
    },
    "parts": { "lines_one": "1 line", "lines_other": "{{ count }} lines", ... }
  },
  "row": {
    "inline": "Row: {{ count }}",
    "kind": { "header": "Header:", "footer": "Footer:" }
  }
}
```

### `inline` vs `block`

- `inline` — spoken once, before the node's content.
- `block: { start, end }` — `start` spoken before the content, `end` spoken after.

A role can have either one or both. `table` has both — see [`contextualization.shapes`](#contextualizationshapes) above for how that choice is made.

### `kind`

Spoken as its own utterance right after `inline` or `block.start`, through the variant the node picks, except for a footnote read at its reference, a page break, a text reference, or a definition or bibliography entry read at a reference whose own wording is read. A header row reads "Row: 1", then "Header:".

### Variants

A catalog value can be a plain string, or a small object of named variants — `labelled`/`unlabelled`/`captioned`, `header`/`footer`, `withHeader`/`withoutHeader` — that the extractor picks between based on the node:

- Any role picks `labelled` when the node has a name, `unlabelled` otherwise. It picks `captioned` when a caption that reads the name holds more than text, e.g. a noteref or emphasis: the caption is read as content, so the announcement leaves the name out. An entry without the variant a node picks says nothing.
- `row.kind` picks `footer` for a row in a `tableFooter`, `header` for any other row in a `tableHead` or holding a `columnheader`.
- `cell`/`rowheader` pick `withHeader` when a column header was found for that cell, `withoutHeader` otherwise. Cells are laid out by their `colspan` and `rowspan` ([Table extension](https://readium.org/guided-navigation/extensions/table)), a rowspan ending with its `tableHead`, `tableBody` or `tableFooter`. A row in a `tableHead` or with a `columnheader` is the header row for the rows after it, until the next one. A cell's header is the text of the header row's cell over its first column, if not empty. Cells before the first header row, and in a `tableFooter`, have none.

### `parts`

Pluralizable fragments a role's own wording references as tokens (`{{ lines }}`), using i18next's plural-category key suffixes (`lines_one`, `lines_other`, ...) so each locale supplies its own plural forms.

### Built-in placeholders

Each placeholder below is filled in automatically — no `contextualization.params` needed:

- `{{ name }}` — for any node with a `name`, whatever its role.
- `{{ description }}` — the node's `description`, in `accessibleDescription` only.
- `{{ lines }}` / `{{ columns }}` — `table`'s row count, header and footer rows included, and its column count, spans included.
- `{{ count }}` — a `row`'s 1-based position.
- `{{ header }}` / `{{ value }}` — a `cell`/`rowheader`'s column-header text and content, the header over the cell's first column (see [Variants](#variants)).

Any other placeholder — one not in this list, or on a role of your own — needs a [`contextualization.params`](#contextualizationparams) entry.

### Implicit accessible names

A caption that is a node's name, e.g. a `<table>`'s `<caption>` or an `<img>`'s `<figcaption>` in GND, is read once: through `{{ name }}` when the node is contextualized and its entry says it, the caption then skipped. A caption holding more than text, e.g. a noteref, is read as content instead, after the `captioned` announcement.

## Role sets

Generated by `npm run generate-role-sets`.

`skippableRoles`, the roles meant to be skipped (see [`skip`](#skip)):

<!-- generated:skippableRoles -->
`aside`, `audio`, `bibliography`, `cell`, `columnheader`, `description`, `details`, `endnotes`, `figure`, `footnote`, `glossary`, `image`, `landmarks`, `loa`, `loi`, `lot`, `lov`, `pullquote`, `row`, `rowheader`, `table`, `toc`, `video`
<!-- /generated:skippableRoles -->

`interruptionRoles`, the roles [`interruptions`](#interruptions) places:

<!-- generated:interruptionRoles -->
`abbreviation`, `biblioref`, `glossref`, `noteref`, `pagebreak`
<!-- /generated:interruptionRoles -->

`blockLevelRoles`, the roles that start a block, for [`segmentation`](#segmentation) and `autoPause: "block"` (see [Preferences](Preferences.md#prosody)):

<!-- generated:blockLevelRoles -->
`abstract`, `acknowledgments`, `afterword`, `appendix`, `article`, `aside`, `audio`, `bibliography`, `blockquote`, `bubble`, `cell`, `chapter`, `colophon`, `columnheader`, `conclusion`, `dedication`, `description`, `endnotes`, `epigraph`, `epilogue`, `errata`, `example`, `figure`, `footnote`, `foreword`, `glossary`, `heading1`, `heading2`, `heading3`, `heading4`, `heading5`, `heading6`, `image`, `index`, `introduction`, `list`, `listItem`, `math`, `notice`, `panel`, `panelGroup`, `paragraph`, `part`, `preface`, `preformatted`, `prologue`, `pullquote`, `qna`, `row`, `rowheader`, `section`, `sound`, `summary`, `table`, `tableBody`, `tableFooter`, `tableHead`, `tip`, `video`
<!-- /generated:blockLevelRoles -->

A `term` followed by a `definition` among its siblings, like `<dt>`, also starts a block; an inline `<dfn>`, also a `term`, doesn't.

`escapableRoles`, the structures [`escapable`](Preferences.md#navigation) lets `next()` and `previous()` move over whole:

<!-- generated:escapableRoles -->
`aside`, `figure`, `list`, `panelGroup`, `table`
<!-- /generated:escapableRoles -->

## Fixtures

Each fixture's `utterances.json` is the hand-reviewed expected output for one option combo — see [fixtures/README.md](../fixtures/README.md#utterance-extraction-options) and [Testing](../README.md#testing).

{% endraw %}
