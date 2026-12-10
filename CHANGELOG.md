# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- With an element's own textref pointing to a range of text (`:~:text=start,end`), a `"word"` boundary's `locate` highlighted the whole range instead of the word.
- When an element's own textref has only a text directive with a range (no id, `css()` or `domrange()`), an `offsets` entry for part of the element, and the `locate` of an utterance reading part of it, like a sentence, highlighted the whole range. They're now quoted.
- Under an ancestor's textref with a range of text and no id, `css()` or `domrange()`, an element without a textref of its own had its `locate`, `offsets` and words highlight the ancestor's whole range. They're now quoted.
- An `offsets` entry for an element without a textref of its own, like a link, quoted its text alone, so of two links reading the same text in a paragraph (`Go <a>here</a> and <a>here</a> now.`), both highlighted the first. It's now quoted with the text around it in its paragraph, or other block holding it, when that block takes the same textref, as are its words.
- An abbreviation's `locate` in an element without a textref of its own, like a link, was quoted in that element's text alone, so of two links reading the same abbreviation in a paragraph, both highlighted the first. It's now quoted with the paragraph's text around it.
- An utterance's `locate` reading part of a paragraph without a textref of its own, under its section's, like a sentence, quoted the text spoken with no text around it. With an abbreviation's expansion read in it, nothing on the page matched, and of two sentences reading the same text (`Go <a>home</a>. Go <a>home</a>.`), both highlighted the first. It now quotes the page's text the utterance reads, with the text around it.
- An `offsets` entry for part of an element whose own textref quotes the element's text with a prefix or suffix (`:~:text=sea.-,Call%20me%20Ishmael.,-Bye`), and its words, left that prefix or suffix out of `before`/`after` where they reach the element's start or end.
- When an element's own textref quotes its text with a text directive without a range (`:~:text=` with no end), its `locate`, and its `offsets` entry when read whole, highlighted the polyfill's lowercased, accent-stripped quote: `10 print "hello"` for `<pre>10 PRINT "HELLO"</pre>`, which a consumer matching quotes may not find. They're now located on the element's selector, or, without one, on the directive, as their `fragment`.

## [0.27.0] - 2026-12-10

### Added

- `tableHead`, `tableBody` and `tableFooter` roles: block-level.
- A `kind` entry in the contextualization catalog, said right after a role's `inline` or `block.start` announcement, except for a footnote read at its reference, a page break, a text reference, or a definition or bibliography entry read at a reference whose own wording is read. `row.kind` announces a row in a `tableHead` or holding a `columnheader` as "Header:", and a row in a `tableFooter` as "Footer:", after its "Row: N".

### Changed

- `@readium/guided-navigation` is `~1.7.0`, which produces table sections and spans, `@readium/shared` `~2.11.0` and `@readium/decorator` `~1.4.6`.
- A table's rows are found inside its `tableHead`, `tableBody` and `tableFooter`.
- Cells are matched to their column header through their `colspan` and `rowspan`, from the Guided Navigation Table extension: a header spanning two columns is the header of both, and a cell spanning rows moves the cells after it in those rows to the next column.
- A `rowheader` spanning several rows is read again in each of them, located on itself: `<th scope="row" rowspan="2">Bakery</th>` reads "Bakery" in both rows, after its column header if it has one. Its description, notes, page breaks and glossary or bibliography targets are read only in its first row.
- Every row in a `tableHead` is a header row: with `<thead><tr><th rowspan="2">Region</th><th colspan="2">2024</th></tr><tr><th>Q1</th><th>Q2</th></tr></thead>`, a body cell under "Q1" reads "Q1: 12", not "2024: 12".
- Cells in a `tableFooter` get no column header: `<tfoot><tr><th>Totals</th><td>21,000</td></tr></tfoot>` reads "Totals" then "21,000".

### Fixed

- An extraction-affecting preference changed while a node read in several parts is past its first resumes at that part, if the new extraction reads the node in as many parts, instead of at its first: with `interruptions: { noteref: "inline" }`, `<p>Built in 1698<a role="doc-noteref">1</a>. It still stands.</p>` resumes at "It still stands.", not "Built in 1698.", and a table's "End of the table." resumes there, not at the table's announcement.

## [0.26.0] - 2026-12-04

### Added

- `description` role, proposed in [w3c/epub-specs#2936](https://github.com/w3c/epub-specs/issues/2936): skippable, block-level, and announced "Description." at `"most"`. Like a comics role, it drops every other role on its node.
- A `captioned` variant for the `audio`, `cover`, `figure`, `image`, `math`, `panel` and `table` contextualization entries: an announcement whose name a caption reads, holding more than text, e.g. a noteref, takes it, and the caption is read as content after it. `<figure><img src="a.png"><figcaption>A cat face<a role="doc-noteref">1</a></figcaption></figure>` with `contextualize: ["image"]` reads "Image." then "A cat face".

### Changed

- A key a shipped catalog lacks is read from the English catalog.
- `@readium/decorator`, `@readium/guided-navigation`, `@readium/helpers` and `@readium/shared` are required with tilde ranges, as their minor versions can contain breaking changes.
- **Breaking:** the contextualization catalog's entry for a node's description is `accessibleDescription`, no longer `description`, which is now the `description` role's.
- **Breaking:** the contextualization catalog's `{{ description }}` placeholder is `{{ name }}`, filled with the node's name. A custom entry or `contextualization.params` still using `description` loses the label.
- A `contextualizationLocale` with no shipped catalog is no longer replaced by `"en"` in announcements' `language`.
- A note, page break, bibliography entry or definition read `"after"` at the very start of its block, with nothing of the block before it, is read before the block, as with `segmentation: { mode: "sentence" }`, instead of after it: `<p><span role="doc-pagebreak" aria-label="5"></span>First sentence.</p>` reads "Page 5" then "First sentence.".
- With `interruptions` set to `"inline"`, a note, page break, bibliography entry or definition is read as its own utterances where it stands, located on it, instead of merged into the text around it, which it cuts into separate utterances there. Punctuation set against it, or after it across a no-break space, stays before the cut: `Built in 1698<a role="doc-noteref">1</a>.` reads "Built in 1698." then the note. Brackets or quotes it leaves empty are dropped, as with `"after"`. An abbreviation's `"inline"` expansion is still read in its sentence.
- A node's name, unless read in place of its text, and its description are spoken only when one of its roles is in `contextualize`, so per `verbosity`: none at `"none"`, an image's or a table's from `"few"`, a blockquote's from `"some"`, an aside's at `"most"`. A name or description on a node no level announces, e.g. `<section aria-label="Intro">` or a link's `aria-description`, isn't spoken. A heading's or a link's name, read in place of its text, and a `math` element's are spoken as before.
- A name read in place of a node's content, e.g. a heading's, a cell's or a link's, stands for all of it, its links and images included: `<h1 aria-label="Chapter One">Chapter <a href="#toc">1</a></h1>` reads "Chapter One", not "Chapter One" then "1", and `<a aria-label="Home"><img alt="Logo"></a>` reads "Home", not "Home" then the image. It isn't used when that content holds a noteref, biblioref, glossref or page break, which it would lose: the content is read instead.

### Fixed

- A note, bibliography entry or definition without a textref of its own has no `locate`, instead of being located in its reference's text, where it isn't printed: `<span id="entry">Author <a href="book.html">Title</a>. Year</span>` read after `<a role="doc-biblioref" href="#entry">1</a>` was quoted inside that link.
- An utterance starting with an inline element, e.g. `<p><a href="#ref">here</a> is the answer.</p>`, is located on its paragraph, `{ cssSelector: "p" }`, instead of on that element's text alone, `highlight: "here"`.
- A contextualization entry without the variant a node picks, e.g. a custom `{ inline: { labelled: "Note: {{ name }}" } }` for an unnamed node, says nothing, instead of reading i18next's "returned an object instead of string" message.
- With `autoPause: "block"`, a footnote whose announcement is read apart from its text, e.g. a footnote holding a page break, pauses before "Start of the footnote.", not between it and the footnote's text.
- A custom contextualization entry without `{{ name }}` for an `audio`, `cover`, `figure`, `image`, `math`, `panel`, `table` or `video` no longer drops the node's name: `<img alt="A cat face">` with `contextualizations: { image: { inline: "Picture." } }` reads "Picture." then "A cat face", and a caption printing the name is read as content.
- With `segmentation: { mode: "sentence" }`, a footnote or bibliography entry read after its sentence is split into sentences, unless merged with its announcement, and a page break inside a footnote read after its sentence is read after its own sentence, instead of where it stands.
- A page break or other interruption inside a footnote is read as its own utterance, instead of merged into the footnote's announcements, which are then read apart from the footnote's text.

## [0.25.0] - 2026-11-30

### Added

- `RoutingEngineProvider` and `RoutingSpeechEngine`: one engine over several providers, speaking each utterance with the provider whose voice it is, so a navigator mixes e.g. Web Speech and speech-server voices across a publication's languages without restarting. See [RoutingEngine](docs/RoutingEngine.md).
- A `"waiting"` navigator event: playback is asked for, but the utterance's audio isn't there yet, e.g. while `SpeechServerEngine` synthesizes it or content loads. Its `"start"` ends the wait. See [`"waiting"` events](docs/Playback.md#waiting-events).
- An optional `isContextual(index)` argument to `ReadiumSpeechPlaybackEngine.loadUtterances()`: true when another engine speaks that utterance, so it's only context, e.g. for a speech-server's `prev_utterance`/`next_utterance`. `SpeechServerEngine` doesn't fetch it ahead.
- `voiceProviders` option on `SpeechServerEngine` and `SpeechServerEngineProvider`: only voices of these server providers, e.g. `["pocket"]`, are listed and spoken with. See [SpeechServerEngine](docs/SpeechServerEngine.md#options).
- `ReadiumSpeechNavigator` picks other languages' voices from the same kind of source as the voice they follow, the browser or a server, before matching boundary events, e.g. a browser voice for French when a browser voice is chosen for English. `pickLanguageVoice()` takes that `source`, and `filterBySource()` and `voiceSourceKind()` are new.

### Changed

- `ReadiumSpeechNavigator` no longer picks voices again when `FallbackSpeechEngine` switches engines. Instead, the fallback engine replaces each voice it doesn't have with its closest own voice, and `"enginefallback"` gives the failed voice's replacement. See [Voices on the fallback](docs/FallbackEngine.md#voices-on-the-fallback).

### Fixed

- `SpeechServerEngine` with `adaptBitrateToNetwork` requests its reduced bitrates in kbps, as `output.bitrate` is, instead of 1000 times them.
- A paused `SpeechServerEngine` stays paused when an upcoming utterance it prefetches arrives, instead of playing on.
- `SpeechServerEngine.pause()` pauses an utterance still being synthesized, instead of being ignored: its audio waits for `resume()`, and its `"start"` comes then.
- `ReadiumSpeechNavigator.pause()` while content loads for a `play()` tells `"pause"`, as a pause between utterances does.
- `ReadiumSpeechNavigator` goes `"idle"` once empty content is loaded, as at the end of the queue, instead of staying `"loading"`. Playback waiting for it, a `play()` or a reload while playing, ends with `"stop"`.
- With `timeoutMs`, time `SpeechServerEngine` spends paused no longer counts toward a stall, so a long pause doesn't end in a `SpeechServerStallError`.
- `SpeechServerEngine.resume()` after moving to another utterance while paused (`setCurrentUtteranceIndex()`, a navigator skip while paused) plays that utterance, instead of nothing.
- `SpeechServerEngine.setCurrentUtteranceIndex()` while an utterance loads or plays drops it and tells `"stop"`, as `WebSpeechEngine` does, instead of playing it once its audio arrives or staying `"playing"` in silence.
- `FallbackSpeechEngine.speak(index)` with an index outside the queue throws at once, as an engine does, instead of when the engine it swaps to is ready, and no longer keeps that index to speak after a later swap. `setCurrentUtteranceIndex()` with one calls `onComplete(false)` during a swap too, instead of `onComplete(true)`.
- `WebSpeechEngine.setCurrentUtteranceIndex()` while an utterance plays tells `"idle"` and `"stop"` at once, after moving and before `onComplete`, as `SpeechServerEngine` does, instead of when the browser reports the cancel: later in most browsers, and in Safari before moving, so that a `speak()` from a `"stop"` listener was undone by the move. An utterance Safari was about to speak after a cancel is no longer spoken.
- `WebSpeechEngine.stop()` ends the timer that pauses and resumes speech every 5 seconds for voices without pause events, e.g. Chrome's Google voices, instead of leaving it to pause and resume `speechSynthesis` until the next utterance.
- `SpeechServerEngine` no longer requests prefetches queued before the queue, voice, rate or pitch changed, and a skip past the prefetched window fetches the utterance skipped to first, instead of after the old window.
- `SpeechServerEngineProvider` keeps a voice listing that is empty, e.g. when `voiceProviders` leaves no voice, instead of requesting `/voices` again on each `getVoices()` and `createEngine()`.
- Without `languages` or a content language, `ReadiumSpeechNavigator` picks voices with the boundary support of the `voice` preference's voices when they agree, e.g. one without boundary events for French when the one preferred for English has none, instead of always preferring boundary events.
- `ReadiumSpeechNavigator` no longer waits `pauseDuration`, nor auto-pauses with `autoPause: "utterance"`, in the middle of a sentence cut at a change of language (`language: "always"` with `format: "plain"`).
- `FallbackEngineProvider.createEngine(voice)` with a voice object and a primary that fails to create its engine gives the fallback its closest voice, as a mid-playback fallback does, instead of the primary's voice. A fallback that can't list its voices gets none, so it uses its default one.

## [0.24.0] - 2026-11-24

### Added

- Contextualizations for comics roles: a `panel` reads its label, or "Panel." without one; `panelGroup` reads "Panel group.", `bubble` "Speech bubble." and `sound` "Sound:". `panel` is contextualized from the `few` verbosity preset, the others at `most`.
- A comics role (`panelGroup`, `panel`, `bubble`, `sound`) drops every other role on its node when contextualized, e.g. the `region` of `<section role="region" epub:type="panel">` or the `image` of a panel with `role="img"`. Roles that drop every other role don't drop each other, so two comics roles on one node are both read.

### Changed

- `@readium/guided-navigation` is `^1.5.0`, which produces the comics roles, and `@readium/decorator` `^1.4.4`.
- A node's description is read after its announcements and before its content, instead of after its content.

## [0.23.0] - 2026-11-23

### Changed

- A `"word"` boundary's `locate.text` quotes the word with its offset's context: `before + highlight + after` equals the offset's `before + highlight + after`, not its `highlight` alone. A word in a sentence its element repeats (`He ran. He ran.`) is located where it's read, not on the first one.
- `resolveBoundaryLocate()` returns `undefined` for deep copies of an utterance (after `structuredClone()`, a JSON round trip or `postMessage()`), as `resolveUtteranceSourceText()` does. Spread copies (`{ ...utterance }`) still resolve.
- A `"word"` boundary in text a substitution inserts (e.g. `{ pattern: /^/, replace: "Note: " }`) resolves to `undefined`, as announcements do, instead of an empty word on the page text after it.

### Fixed

- `resolveUtteranceSourceText()` leaves out the note or entry text read in place with `noteref`, `biblioref` or `glossref` read `"inline"`: "See now.", not "See Note text. now.".
- `resolveUtteranceSourceText()` spaces inline elements as their block's text does: `Open<a href="#x">AI</a> tools.` gives "OpenAI tools.", not "Open AI tools.".
- In a table cell read with its header, an aria-labelled element (`<a aria-label="First">1</a>`) is read as in running text: `resolveUtteranceSourceText()` leaves its label out, a `"word"` boundary in the label resolves to the element's own `locate`, and with `segmentation: "sentence"` the cell's `offsets` locate the label on its element and quote the text around it, instead of one quote of the spoken text, which isn't on the page.
- A `"word"` boundary ending inside a replacement no longer includes the space after it: "2 x", not "2 x ", for "2 x 4" spoken "2×4".
- An `offsets` entry's `locate.text.before`/`after` holds only text on the page: it stops at an aria-labelled element, whose label is read in place of its text, and at a noteref or page break, whose marker the node's text leaves out. In `See <a aria-label="First">1</a> now.`, "now." has `before: " "`, not `"See First "`; in `Text (<a role="doc-noteref">1</a>) after.`, "after." has `before: " "`, not `"Text "`.

## [0.22.0] - 2026-11-20

### Added

- `resolveUtteranceSourceText(utterance)`: the text an extracted utterance reads as printed on the page, before substitutions and without alias expansions or announcements, to match page text such as a selection against. See [Matching page text](docs/Highlighting.md#matching-page-text).

### Changed

- A `"word"` boundary in an aria label read in place of its element (e.g. `<a aria-label="Source: Wikipedia">[source]</a>`) resolves to the element's own `locate`, as an alias's words resolve to its abbreviation, instead of `undefined`.

### Fixed

- A `"word"` boundary in substituted text resolves to the whole text it replaces: with `{ CO2: "carbon dioxide" }`, "carbon" and "dioxide" both resolve to "CO2", instead of an empty word then "CO2". A replacement ending an utterance (a "1/2" table cell) resolves to all of its source, not part of it.
- In SSML, a substitution leaving two spaces in a row (e.g. `{ "[sic]": "" }`) no longer shifts every later `"word"` boundary by one character.
- With `abbreviation: "after"`, punctuation set against an abbreviation stays against its expansion: `(WHO)` reads "(WHO (World Health Organization))", not "(WHO (World Health Organization)", and `"WHO"` reads `"WHO (World Health Organization)"`, without a space before the closing quote.
- An em dash right after or before an abbreviation no longer attaches the next word to it: `WHO—and more` reads "WHO (World Health Organization)—and more", not "WHO—and (World Health Organization) more". Hyphens and en dashes still join words to it.

## [0.21.1] - 2026-11-19

### Fixed

- A `"word"` boundary's `locate.text` and `word` keep the page text's whitespace: a no-break space (U+00A0) stays U+00A0 instead of becoming a space (U+0020). `before + highlight + after` equals its piece's `text.highlight` again, and `word` equals `locate.text.highlight`.

## [0.21.0] - 2026-11-19

### Added

- `substitutions` on `ReadiumSpeechNavigatorConfiguration`, forwarded to extraction's [`substitutions`](docs/UtteranceExtraction.md#substitutions) for content loaded via `loadGndContent()`, so merged over `builtInSubstitutions` like it.
- A `null` rule in `substitutions` removes the rule of its key, e.g. a built-in one: `{ "(c)": null }` leaves "(c)" as it is. `SubstitutionTable`'s values are `SubstitutionRule | null`.

## [0.20.0] - 2026-11-18

### Added

- `interruptionValues`: the values each role in `interruptions` takes, `"never"`, `"inline"` and `"after"`.
- `builtInSuppressions`, for a custom `segmentation.segmenter` to apply, and `builtInSubstitutions`, which `substitutions` merges over, with its `SubstitutionTable` and `SubstitutionRule` types.
- `isAvailable()` on `ReadiumSpeechEngineProvider`: whether the provider can speak again, which `onFailure: "fallbackAndRecover"` checks before swapping back to the primary. `SpeechServerEngineProvider` is available when its server answers, `WebSpeechEngineProvider` when it has a voice it can reach (one available offline, or any once `navigator.onLine` is `true`), and `FallbackEngineProvider` when the provider it would use is.

### Changed

- **Breaking:** `ReadiumSpeechPlaybackEvent`'s `detail` is typed per event type, from `ReadiumSpeechPlaybackEventDetails`, instead of `any`: `ReadiumSpeechPlaybackEvent<"start">` has `detail: { voice }`. `on()` on engines and `ReadiumSpeechNavigator` is generic, so a listener gets the event of the type it listens to. The navigator's events, `"contentchange"` included, are `ReadiumSpeechNavigatorEvent`, from `ReadiumSpeechNavigatorEventDetails`. A `"boundary"` detail is a `ReadiumSpeechBoundaryDetail`.
- **Breaking:** With `onFailure: "fallbackAndRecover"`, `FallbackSpeechEngine` swaps back only to a primary whose provider implements `isAvailable()`, once it returns `true`, instead of once the provider's `getVoices(true)` succeeds.
- **Breaking:** A `<figcaption>` or table `<caption>` is no longer its figure's or table's `{{ description }}`: it's read as content, in its own utterances, after the announcement. `<figure><img alt=""><figcaption>A cat</figcaption></figure>` with `contextualize: ["figure"]` reads "Figure." then "A cat", not "Figure: A cat". The `{{ description }}` comes only from `aria-label`, `aria-labelledby` or `aria-describedby`. A table's caption with the same text as its description, e.g. the one its `aria-labelledby` points to, is read once, as that description; if it holds more than its text, e.g. a noteref, emphasis or a language change, it's read as content and the description is ignored.
- A missing `offsets` doesn't identify an announcement, contrary to what 0.10.0 stated: content without a textref has none either, and an announcement quoting a description, e.g. "Figure: A cat face", has some.
- `ReadiumSpeechNavigator` speaks an utterance in a language without a region, e.g. `en`, announcements included, with the voice of the content in that language's region, e.g. `en-GB`, instead of picking one for `en`. The utterance keeps its `language`. A `voice` for `en` itself, preferred or picked for the main language, still wins. A preferred `voice` for `en` of a region, e.g. an `en-US` voice, speaks `en-US` content too, instead of the voice picked for `en-US`.
- A contextualized figure is announced even without a label: "Figure.". The `figure` entry of the contextualization catalog has a `labelled` and an `unlabelled` variant, like `table`.
- A caption read as content is announced before it when `caption` is contextualized, from `verbosity: "few"`: "Figure." then "Caption." then "A cat". A table's caption read as its description isn't.
- `FallbackSpeechEngine.getAvailableVoices()` lists only the voices it can reach on the primary too, not only once fallen back: offline, those with `offlineAvailability`.
- `@readium/guided-navigation` is `^1.4.0`, `@readium/shared` `^2.9.0`, `@readium/helpers` `^1.3.0` and `@readium/decorator` `^1.4.3`. A link's content is read like any other text: an image's alt, language switches, emphasis in SSML, and a page break inside it, which follows its `interruptions` setting like one outside a link, e.g. read after the sentence holding the link.

### Removed

- **Breaking:** SpeechServer internals are no longer exported: `chunkPlainText`, `chunkSsmlText`, `TextChunk`, `selectFormat`, `selectBitrate`, `mimeTypeForFormat`, `CanPlayType`, `CanPlayTypeResult`, `NetworkInfo`, `mapServerVoice`, `toSpeechServerError`, `SpeechServerProblemDetails`, `SpeechServerVoice`, `SpeechServerServiceInfo`, `SpeechServerSynthesizeRequest`, `SpeechServerSynthesizeBoundaryResponse` and `SpeechServerTimingMark`.
- **Breaking:** `WebSpeechVoiceManager.getBrowserVoices()` is private: `initialize()` loads the browser's voices.

### Fixed

- Objects without an `id`, e.g. in Guided Navigation documents generated on a server, get a `locate` from their `#id` textref: `chapter.xhtml#p1` locates `{ href: "chapter.xhtml", cssSelector: "#p1" }`.
- A footnote reference read after its sentence or not at all no longer leaves the brackets or quotes around it, empty, in the text: `前（<a role="doc-noteref">1</a>）後` reads "前後", in plain text and SSML. Right after a closing quote, it no longer glues the quote to the next word: `„Wort“<a role="doc-noteref">1</a> dann` reads "„Wort“ dann", or "„Wort“ Note. dann" with `interruptions: { noteref: "inline" }`. Read inline between quotes, the note keeps the source's spacing: `”<a role="doc-noteref">1</a>”` reads "”Note.”", not "” Note.”".
- With `format: "ssml"`, an utterance's `locate` and `offsets` quote its text without SSML markup, so they match the page: `東京<em>大学</em>` is quoted as "東京大学", not `東京<emphasis>大学</emphasis>`, and its offset spans 4 characters.
- A table cell read with its header has its `offsets` in its own text, like every other offset: "Name: Ada" has `start: 0, end: 3`, not `start: 6, end: 9`.
- Text split around a footnote reference, page break, abbreviation or language change has its `offsets` in its node's own text too: in `She joined<a role="doc-noteref">1</a> and then left.`, "and then left." has `start: 11, end: 25`, not `start: 0, end: 14`, and in `Hello <span lang="fr">Bonjour</span> world.`, "Bonjour" has `start: 6, end: 13`, not `start: 5, end: 12`, also once split into sentences. An abbreviation's expansion has the abbreviation's: "W.H.O." in "She joined the W.H.O. and then left." has `start: 15, end: 21`.
- A footnote reference read with `interruptions: { noteref: "inline" }` between brackets or quotes, which its node's own text doesn't have, no longer puts the text around it at the start of that text: in `Text (<a role="doc-noteref">1</a>) after. Next.`, "after." has `start: 5, end: 11` and quotes "after.", not `start: 0, end: 8` quoting ") after.", and with `segmentation: { mode: "sentence" }` "Next." has `start: 12, end: 17`, not `start: 9, end: 14`.
- With `segmentation: { mode: "sentence" }`, the sentences of a cell read with its header have their `offsets` in the cell's own text: in "Name: Ada one. Ada two.", "Ada one." has `start: 0, end: 8` and quotes "Ada one.", not `start: 0, end: 14` quoting "Name: Ada one.", and "Ada two." has `start: 9, end: 17`, not `start: 15, end: 23`. A link's words in such a sentence have their own entry, in the link's text, as without sentence segmentation.
- With `format: "ssml"`, `offsets` are the same as with `format: "plain"`: in `Say <span lang="fr">oui</span> <a role="doc-noteref">1</a> then.`, "then." has `start: 8, end: 13`, not `start: 9, end: 14`.
- An `offsets` entry covering part of its node's text quotes it with the text around it as `text.before`/`text.after`, so a word the node repeats is located where it's read: the second "oui" of `oui <span lang="fr">oui</span> oui.` with `language: "always"`.
- With `interruptions: { abbreviation: "inline" }` or `"after"`, each word of an abbreviation's expansion resolves to the abbreviation in `resolveBoundaryLocate()` and the navigator's `"boundary"` events, instead of to nothing: "Health" in "World Health Organization" highlights "W.H.O.".
- Text whose SSML holds nothing but text and footnote references or page breaks is no longer lost when the GND gives no `plain` variant alongside it: a table header `Head (<a role="doc-noteref">1</a>)` reads "Head", and contextualizes its cells as "Head: cell".
- SSML elements nested in another one are kept as markup, instead of being escaped into text read aloud: `<lang xml:lang="fr"><emphasis>Un.</emphasis></lang>` no longer becomes `<lang xml:lang="fr">&lt;emphasis&gt;Un.&lt;/emphasis&gt;</lang>`. Split into sentences, each one closes and reopens every element open at its boundary.
- A root `<speak>` is unwrapped, its `xml:lang` giving the text its language when it declares none: `<speak xml:lang="fr"><emphasis>Bonjour</emphasis></speak>` reads `<emphasis>Bonjour</emphasis>` in `fr`.
- `<p>` and `<s>` are read as their content, one declaring `xml:lang` becoming a `<lang>`: `<p>One. <s xml:lang="fr">Deux.</s></p>` reads `One. <lang xml:lang="fr">Deux.</lang>`, and is no longer repeated around each sentence.
- With `segmentation: { mode: "sentence" }`, an `<audio>` element is never split, so its clip plays once: `<audio src="clip.wav">One. Two.</audio>` is one utterance, not two each playing the clip.
- `languageOverrides` and `language: "block-level"` or `"none"` apply to a `<lang>` in any attribute shape, single-quoted, with other attributes or nested in another element: with `languageOverrides: { fr: "fr-CA" }`, `<lang xml:lang='fr' id='x'>` becomes `<lang xml:lang="fr-CA" id="x">`.
- With `language: "always"`, an inline page label inside text in another language is spoken in the catalog's language: `Hello <lang xml:lang="fr">avant <readium:pagebreak id="pb"/> après</lang>` wraps "Page 5" in `<lang xml:lang="en">`.
- `SpeechServerEngine` no longer cuts long SSML inside an element with the same element nested in it: `<emphasis>aa <emphasis>bb</emphasis> cc</emphasis>` is sent whole.
- `WebSpeechEngine`'s `"error"` events carry `recoverable`, like every `ErrorEventDetail`: `true` for a `"network"` error, `false` otherwise.
- `WebSpeechEngine` pauses and resumes in Firefox on Linux, whose speech-dispatcher ignores `pause()`: like on Android, `pause()` cancels the utterance and `resume()` speaks it again from its start.
- `FallbackSpeechEngine` matches the fallback voice to the voice of the utterance that failed, its own `voice` when the primary has it, instead of to the engine's current voice.
- `FallbackSpeechEngine` drops an utterance's own `voice` that the active engine can't reach, so the engine speaks it with its own voice instead of failing again: offline, a network voice on the fallback, or on the primary it swapped back to.
- With `segmentation: { mode: "sentence" }`, an abbreviation ending in a period, e.g. "W.H.O.", no longer ends a sentence before its alias: "The W.H.O. (World Health Organization) said." is one sentence. When its period does end the sentence, the alias stays in it instead of opening the next one, and with `interruptions: { abbreviation: "inline" }` the sentence still ends there.
- With `interruptions: { abbreviation: "inline" }`, an expansion keeps its abbreviation's final period or other sentence terminator where it ends a sentence, whatever `segmentation`: "She joined the World Health Organization. Then she left." A custom `segmentation.segmenter` is called to tell, outside `"sentence"` mode too.
- With `interruptions: { abbreviation: "inline" }` or `"after"`, an abbreviation in text written without spaces between words, e.g. Japanese, Chinese or Thai, no longer takes the text around it into its alias: only what's in the same word attaches to it, like the "s" of "APIs", or what a hyphen joins to it, like "non-" in "non-EU".
- With `interruptions: { abbreviation: "after" }`, text attached to an abbreviation is no longer cut at a combining mark, which put the expansion inside the word: `<abbr>API</abbr>ओं` reads "APIओं (…)", not "APIओ (…)ं".
- No space is added where inline formatting starts or ends within a word: `<em>two</em>fold` reads "twofold", not "two fold", and `彼女は<em>東京</em>へ` reads "彼女は東京へ"; nor between an abbreviation and text touching it in the source. Only a line break separates the words around it. In SSML, such a word or a line break no longer stops word highlighting in its part of a sentence reconstructed across elements, and with `segmentation: { mode: "sentence" }` a line break between two sentences splits them, as in plain text.
- A description list's term, like `<dt>`, starts a block: with `segmentation: { mode: "sentence" }` it no longer runs into its definition ("Fresnel lens A compact lens…"), and `autoPause: "block"` pauses before each entry. An inline `<dfn>`, which GND gives the same `term` role, doesn't.
- `SpeechPreferencesEditor`'s `skip.isEffective` and `contextualize.isEffective` are `false` unless `verbosity` is `"custom"`, the only preset they apply under.
- Of two duplicate voices whose names the JSON lists in `name` and `altNames`, `WebSpeechVoiceManager` keeps the higher quality one: of "Lana" and "Lana (poboljšani)", the enhanced one.

## [0.19.0] - 2026-11-04

### Added

- `pickDefaultVoice()`, and `pickLanguageVoice()`: the voice content in a language gets, in its region, else the JSON's default region, else another, preferring the boundary support asked for.
- `languages` in `ReadiumSpeechNavigatorConfiguration`: the content's languages, main first, each getting a voice picked as soon as the engine is initialized.
- `getAvailableVoices(languages, voiceIds)` on `ReadiumSpeechPlaybackEngine`, `WebSpeechEngine` and `FallbackSpeechEngine`: `WebSpeechEngine` loads the voices of `languages`, and the languages of the browser voices in `voiceIds`, too when initialized with others.

### Changed

- `ReadiumSpeechNavigator` gives every utterance without a voice of its own the voice for its language in `settings.voice`, instead of leaving it to the engine: the `voice` preference's voices the engine has, merged over a voice picked for each language with `pickLanguageVoice()`, under the language's tag when the voice is of its region, else under its primary subtag. The main language's voice prefers boundary events, the other languages' match its boundary support. It fires `"languagefallback"` itself, once for a language without any voice, and picks again when the engine's voices change or `FallbackSpeechEngine` swaps engines.
- `ReadiumSpeechNavigator.settings.voice` has the voice of each of `languages` and the loaded content's, the preference merged over the picks, instead of the preference with the engine's voice for its language. `"voiceschanged"` fires when they change.
- A `voice` preference record keeps the defaults' voice for each tag it has none for, instead of replacing them.
- **Breaking:** `loadContent()` with content in a language without a picked voice loads it once picked: until then the navigator is `"loading"`. A `play()` while `"loading"` now plays once the engine is ready instead of being ignored.
- **Breaking:** `WebSpeechEngine` and `SpeechServerEngine` speak an utterance with its own voice, else their current voice, whatever its language, and no longer fire `"languagefallback"`, nor `FallbackSpeechEngine` forward it: `ReadiumSpeechNavigator` gives each utterance a voice for its language. Before, they switched to a voice of the utterance's language.
- `WebSpeechEngine.setVoice()` matches a voice id by `voiceURI`, then `name`, as for an utterance's own voice, instead of by `name` or `language`.
- Web Speech voices missing from the JSON (`source: "browser"`) have `controls.boundary: false`, as they can't be known to return boundary events, like every voice on Android.
- Without a voice set with `setVoice()`, `WebSpeechEngine` and `SpeechServerEngine` speak with a default voice that prefers boundary events: on `WebSpeechEngine`, the best voice of the first of `initialize()`'s `languages` with voices; without them, and on `SpeechServerEngine`, by the user's preferred languages (`navigator.languages`).
- Concurrent `WebSpeechEngine.initialize()` calls share the first one's, e.g. an app's with `languages` and `ReadiumSpeechNavigator`'s without, instead of each loading voices.

### Fixed

- Filtering voices by language (`filterByLanguages()`, `getVoices({ languages })`) no longer keeps other Chinese variants' voices, e.g. Mandarin ones for `zh-HK`.

## [0.18.0] - 2026-10-23

### Added

- `segmentation.reconstruct` extraction option, and the matching `reconstruct` preference in `SpeechPreferences`, `SpeechDefaults` and `SpeechPreferencesEditor` (a `BooleanPreference`): with sentence segmentation, reconstructs a sentence split across blocks. Default `false`.

### Changed

- **Breaking:** `segmentation: { mode: "sentence" }` no longer reconstructs a sentence split across blocks, e.g. two `<p>`, unless `segmentation.reconstruct` is `true` (the `reconstruct` preference in `ReadiumSpeechNavigator`, default `false`), meant for fixed-layout text fragments. A sentence still joins across inline elements of its own block, and across unroled `<div>`s.

## [0.17.0] - 2026-10-22

### Added

- Abbreviations: a `<sub alias="…">` (from `<abbr title="…">`/`<acronym title="…">` in `@readium/guided-navigation`) is read as its abbreviation followed by its alias in parentheses, e.g. "The WHO (World Health Organization) said."; with `interruptions: { abbreviation: "inline" }`, the alias is spoken in its place; with `"never"`, only the abbreviation is read. The alias is located on its abbreviation.
- `biblioref` and `glossref` are read like a note reference: the bibliography entry or definition `@readium/guided-navigation` embeds for a target in the same document follows their `interruptions` setting. Their own text is always read in place. With `"after"`, a definition is read with its term, e.g. "Fresnel lens: A compact lens for focusing light."; with them in `contextualize`, it's preceded by "Glossary definition.", and a bibliography entry by "Bibliographic reference."
- `Interruption` type: `"never"`, `"inline"` or `"after"`.

### Changed

- **Breaking:** `interruptions` replaces `inlineContextualization`, in `ExtractUtterancesOptions`, `SpeechPreferences` and `SpeechPreferencesEditor`, where it's a `Preference` of that record instead of a `StringArrayPreference`: `{ noteref: "inline", pagebreak: "never" }`, each role `"never"`, `"inline"` or `"after"` (the default), and `interruptionRoles` replaces `inlineContextualizationRoles`. It applies under every `verbosity`: reading notes or page breaks never no longer takes `verbosity: "custom"` and `skip`. `skip` ignores `noteref`, `pagebreak` and `biblioref`, which leave `skippableRoles`.
- `verbosity` presets no longer skip footnotes, note references, page breaks and bibliography references: `skippedAtVerbosity` no longer has `footnote`, `noteref`, `pagebreak` or `biblioref`.
- `@readium/guided-navigation` is `^1.2.2`.

### Fixed

- Text spoken in place of a note reference, page break or other placeholder right after an opening bracket or quote no longer gets a space after it, e.g. "(Smith, 1988)" instead of "( Smith, 1988)".
- An utterance that is only an element's `aria-label` (e.g. `<p><a aria-label="Note 1">[1]</a></p>`) is located on that element, or its nearest located ancestor, instead of searching the page for its label's text.
- A table cell or row header holding a note reference is read once, as "Header: value", instead of its text being read again after it.
- `ReadiumSpeechNavigator`'s word boundaries after an element's `aria-label` in the same utterance (e.g. `See <a aria-label="chapter one">1</a> and more words.`) locate their words again, instead of none past the label.

## [0.16.1] - 2026-10-19

### Fixed

- In Safari, changing the rate, pitch or volume while speaking or paused, including repeatedly while dragging a slider, no longer speaks the restarted utterance twice, first without word boundaries: the late end of the utterance `cancel()` replaced ended the restarted one, which Safari still spoke. `WebSpeechEngine` now waits until 250 ms after it last interrupted speech before speaking there, so speaking another utterance while one is speaking, e.g. going to the next one, starts up to 250 ms later.

## [0.16.0] - 2026-10-16

### Added

- `ReadiumSpeechNavigator`'s `loadContent()` and `loadGndContent()` take the content's language as a whole, as `{ language }` (`ReadiumSpeechContentOptions`). Utterances without a `language` of their own get it, and `languageOverrides` applies to it on content loaded via `loadGndContent()`.
- `contentLanguage` extraction option: the language of content without `lang`/`xml:lang`, and of all content with `language: "none"`. Sentences are segmented in it, and `languageOverrides` applies to it. `loadGndContent()`'s `{ language }` is passed as this option.

### Fixed

- With `language: "none"`, utterances keep the content's language when `loadGndContent()` is given one, instead of having none, so a `voice` record (e.g. `{ en: "…" }`) still applies instead of the engine's own voice.
- With `segmentation: "sentence"`, a sentence of content without `lang`/`xml:lang` is in the content's language when `loadGndContent()` is given one, instead of English, and with `language: "none"`, sentences are segmented in it, with its abbreviations.
- With `segmentation: "sentence"`, a malformed language tag (e.g. `en_US`) no longer makes extraction throw: it is segmented as its hyphenated form, else in English.
- With `segmentation: "sentence"`, a closing guillemet spaced after the sentence's last mark, as in French (`« Il n’y a rien ! »`), stays with its sentence instead of being an utterance of its own or starting the next one.
- In Safari, changing the rate, pitch, volume or voice while speaking no longer emits `"end"` for the restarted utterance without speaking it: Safari ends an utterance spoken right after `cancel()` at once, so `WebSpeechEngine` speaks it on the next task there, and once more if Safari still ends it without starting it.
- `WebSpeechEngine` no longer takes Chrome, Edge or Opera for Safari, whose name their user agents contain: with a Google voice, they get the workaround for long utterances being cut off, and none of Safari's. It only runs for voices that fire no pause events, as it pauses and resumes speech every 5 seconds.
- In Safari, moving to another utterance while speaking no longer emits `"stop"` for the one it replaces, which left `ReadiumSpeechNavigator` idle until the next one started: Safari reports the cancelled utterance's error within `cancel()`.
- `ReadiumSpeechNavigator`'s word boundaries in substituted text (e.g. `100deg` spoken as `100°`) locate the source text again when a `voice` or the content's language applies to the utterance.

## [0.15.0] - 2026-10-15

### Added

- `ReadiumSpeechUtterance.voice`: the voice an engine speaks an utterance with, when it has it — matched by `voiceURI` (then `name`) on `WebSpeechEngine`, by `identifier` or `name` on `SpeechServerEngine`. Without one, engines use their own choice as before.
- Engines' and `ReadiumSpeechNavigator`'s `"start"` event reports the voice an utterance is spoken with, as `detail.voice`.
- `voice` preference: the voice of every utterance without its own, a single voice id or one per language. `ReadiumSpeechNavigator` applies it to content loaded via `loadContent()` and `loadGndContent()`, and reloads the queue when it changes.
- `languageOverrides` extraction option and preference: the language content declared in a given language is spoken in, e.g. `{ en: "fr" }` for French content wrongly declared as English. Keys match by primary subtag, an exact tag winning over it.
- `WebSpeechVoiceManager.getBrowserLanguages()`: the languages of every voice the browser has, with voice counts, without loading the voice data of those `initialize()` wasn't called with.
- `valueForLanguage()`, matching a language-keyed record the way the `voice` and `languageOverrides` preferences are, `extractLangRegionFromBCP47()` and `getLanguageDisplayName()` are exported, as is `getVoiceId()`, the id `voice` takes for a voice.

### Changed

- **Breaking:** `ReadiumSpeechNavigator`'s `setVoice()`/`getCurrentVoice()` are removed: set voices with the `voice` preference, and read them from `settings.voice`, which falls back to the engine's voice for its language. The voice an utterance is actually spoken with is in the `"start"` event's `detail.voice`. Engines keep theirs, as their own default voice.
- **Breaking:** `setSpeakInContentLanguage()`/`getSpeakInContentLanguage()` are removed from engines and `ReadiumSpeechNavigator`. An utterance is always spoken in its `language`: with the selected voice when it speaks that language, whatever the region, else with that language's best voice. Extraction's `language: "none"` keeps one voice throughout.
- **Breaking:** `inlineContextualization` takes a list of roles instead of a boolean, so `noteref` and `pagebreak` can be chosen separately. `inlineContextualizationRoles` lists the accepted roles. `true` becomes `["noteref", "pagebreak"]`; a boolean is now dropped as invalid.
- A pagebreak label that is only a page number (`5`, `iv`, `五`, `ה׳`, `εʹ`…) is spoken as “Page 5”, with or without `contextualize: ["pagebreak"]`. The wording is the catalog's `pagebreak.number` entry.
- Announcements carry the language of the contextualization catalog they come from (English when `contextualizationLocale` isn't shipped), so a voice can be chosen for them like for content. One merged with content in the same primary language (e.g. `en` with `en-US`) takes the content's. In another language, it's wrapped in a `<lang>` tag in SSML, and its own utterance in plain text, an inline footnote or pagebreak splitting the sentence holding it around it.
- `skip` ignores a role that a more specific one on the same node drops: skipping `aside` no longer skips `<aside epub:type="footnote">`, so notes can be kept while sidebars are skipped. Presets are unaffected.
- `@readium/guided-navigation` is now `^1.1.3`, which gives descriptions and the text of page breaks, note references and links their language.

### Fixed

- `SpeechServerEngine` speaks each utterance in its `language`, like `WebSpeechEngine`: with the selected voice when it speaks that language, else the best server voice for it, firing `"languagefallback"` when there is none. Its new `initialize()` picks a default voice by the browser's languages, used until a voice is set, instead of sending requests without one.
- `getCurrentVoice()` returns the engine's default voice until one is set, on `WebSpeechEngine` and `SpeechServerEngine`, instead of `null`.
- `WebSpeechEngine` has the voices of languages `WebSpeechVoiceManager.initialize()` is later called with, in `getAvailableVoices()` and for an utterance's `voice`, instead of only those it was initialized with.
- `WebSpeechVoiceManager.convertToSpeechSynthesisVoice()` matches a voice's `voiceURI` first, then its `originalName`, then its normalized name: a voice sharing its normalized name with another quality or language (e.g. Apple's Eddy) no longer resolves to whichever came first.
- With `segmentation: "sentence"`, a paragraph holding an inline footnote or pagebreak is split into sentences, the footnote or pagebreak staying inside its own. It was spoken as one utterance once announced, and split inside the footnote otherwise.
- With `segmentation: "sentence"`, a footnote or pagebreak not in `inlineContextualization` is spoken right after the sentence holding it, instead of after the whole paragraph.
- Descriptions (alt text, labels, captions) are spoken in the language GND gives them, following `languageOverrides`. An announcement holding one in another language than its catalog's wraps it in a `<lang>` tag in SSML, and is split around it in plain text, e.g. “Image with a label:” and “Un chat”; in the same language, it stays one utterance in the description's language.
- An extraction-affecting preference changed while paused between utterances (by `autoPause`, or `pause()` during `pauseDuration`) resumes at the next utterance, instead of replaying the one that just ended.
- An extraction-affecting preference changed again before the engine is ready with the previous change still resumes where playback was, instead of starting over from the first utterance.
- With `segmentation: "sentence"` and `language: "none"`, a sentence joined across several pieces no longer gets `language: "en"`.
- Content declared in languages differing only in case (`fr`/`FR`) is spoken as one language, instead of being kept in separate utterances.
- Preferences keep their own copy of arrays and records (`skip`, `contextualize`, `inlineContextualization`, `languageOverrides`, `voice`): changing one in place in a `preferencesEditor`, or in the object passed in, no longer changes the navigator's preferences without `submitPreferences()`.
- `WebSpeechVoiceManager` reports `controls.boundary: false` for every voice on Android, which never emits boundary events. Voices Chrome names after their language (e.g. “English United States”) aren’t in the JSON, and previously defaulted to supporting boundaries.

## [0.14.1] - 2026-10-08

### Fixed

- `WebSpeechEngine` also emits `pause` and `resume` for Google (Natural) and Chrome OS voices, which never fire the native `onpause`/`onresume` either.

## [0.14.0] - 2026-10-08

### Added

- Voice filtering helpers: `filterByLanguages`, `filterOutNoveltyVoices`, `filterOutVeryLowQualityVoices`, `isNoveltyVoice`, `isVeryLowQualityVoice`, `filterByBoundarySupport`.
- Voice sorting helpers: `sortByQuality`, `sortByPreferredRegion`, `sortAlphabetically`, `sortVoicesByRegions`, `groupVoicesByLanguage`, `pickBestVoiceByRegion`, `compareByPreferredRegion`, `compareAlphabetically`, `getQualityValue`, `createJsonOrderMap`.

### Fixed

- `segmentation: "sentence"` no longer reconstructs a sentence across a roled container boundary. A `<p>` inside a `<header>` no longer glues onto the paragraph after it, and nav-list entries (toc, pagelist, index, landmarks, loa/loi/lot/lov) no longer glue onto each other. Unroled and `presentation` wrappers still allow joining, so fixed-layout fragments and layout-table cells reconstruct as before.
- `segmentation: "sentence"` applies abbreviation suppressions to region-tagged languages. `en-US` text now gets the built-in `en` list (no more break after "Mr."), and `segmentation.suppressions` entries for `en` and `en-US` both apply to it. Language keys match case-insensitively.
- Changing rate, pitch, volume, voice or content language while paused now applies on resume. Previously the paused utterance resumed with its old settings, and the change only took effect from the next utterance.
- Changing voice or content language while speaking now restarts the current utterance with the new setting, like rate and pitch already did.
- `WebSpeechEngine`: a restarted utterance is no longer cut off by late events (e.g. `interrupted`) from the utterance it replaced.
- `WebSpeechEngine` emits `pause` and `resume` for Google online voices in desktop Chrome, which never fire the native `onpause`/`onresume`.
- `WebSpeechEngine.setCurrentUtteranceIndex()` calls `onComplete(true)` when the index is unchanged, like `SpeechServerEngine`. Previously it never called it.
- `SpeechServerEngine`: changing voice or content language while paused on a long, split utterance no longer emits an `error` that stopped playback, and setting the current voice again no longer interrupts it.
- `play()` after an extraction-affecting `submitPreferences()` made while paused now resumes playback, instead of staying silent.
- Pausing during `pauseDuration` between utterances no longer stalls playback on resume; it continues with the next utterance.
- `submitPreferences()` no longer warns that extraction-affecting preferences have no effect when no content has been loaded yet. The warning now only fires for content loaded via `loadContent()`.

### Changed

- `WebSpeechEngine.setVoice()` no longer jumps back to the first utterance when the voice changes; the current position is kept.

## [0.13.0] - 2026-10-02

### Added

- `LocatorOptions.href`: the resource a `locate` points into, taken from href-qualified textrefs (`chapter.xhtml#css(...)`). It's kept on every `locate`, `offsets` entry and word boundary, so a sentence reconstructed across resources (e.g. fixed-layout pages stitched in reading order) maps each piece back to its own resource.
- `createLocator()` uses `href` from its options when present, instead of the current document's.

### Changed

- `@readium/guided-navigation` is now `^1.1.0`.

## [0.12.0] - 2026-10-02

### Added

- `AutoPauseScope` and `ExtractionFormat` types.
- The supported values and ranges behind preference validation: `verbosityPresets`, `languageModes`, `extractionFormats`, `autoPauseScopes`, `segmentationModes`, `rateRangeConfig`, `pitchRangeConfig`, `volumeRangeConfig`, `pauseDurationRangeConfig` (`RangeConfig`), plus `extractionPreferenceKeys`. All are frozen.

### Changed

- **Breaking:** requires Node.js 24 or later.
- **Breaking:** Guided Navigation generation moved to [`@readium/guided-navigation`](https://github.com/readium/ts-toolkit/tree/develop/guided-navigation). `makeGnd`, `parseMarkup`, `decodeTextref`, the `#css(...)`/`#domrange(...)` encoders and decoders, and the `GndRole`, `GndMediaType`, `GndGenerationOptions`, `TextrefOptions` and `DomRangeJSON` types are no longer exported from `@readium/speech`; import them from `@readium/guided-navigation`.
- **Breaking:** `extractUtterances()`, `loadGndContent()` and `contextualization.params` take `@readium/shared`'s `GuidedNavigationObject` instead of `GndObject`. `GndObject`, `GndText` and `GndDocument` are removed.
- Dependencies are no longer bundled into `build/`; they're imported from `dependencies`, with `@readium/shared`, `@readium/decorator` and `@readium/helpers` now as caret ranges (`^2.7.0`, `^1.2.5`, `^1.2.0`) instead of exact versions, and `@readium/guided-navigation` as `^1.0.1`, so an app depending on them too shares one copy with this package.
- `extractUtterances()`'s `options` argument is now optional; omitting it uses the defaults.
- `IEnumPreference.supportedValues` is now `readonly T[]` and `IRangePreference.supportedRange` is now `readonly [T, T]`; they return the same frozen values the library validates against.

### Removed

- The CommonJS build (`build/index.cjs`). The package is ESM-only; `require("@readium/speech")` still works on Node versions that support `require()` of ES modules.
- The `css-selector-generator` dependency.

## [0.11.0] - 2026-09-24

### Added

- `TServerVoiceControls.boundary` — voices now report boundary-event support (`controls.boundary` in JSON voice data, matching `voices.schema.json`), alongside the existing `pitch`/`speed`/`ssml`.
- `TVoiceControls` — the `pitch`/`boundary` subset of `TServerVoiceControls` applicable to json/browser voices.
- `FallbackEngineProvider`'s mid-playback voice matching, and `WebSpeechEngine`'s per-content-language voice switching (`setSpeakInContentLanguage`), now also prefer a voice with the same boundary-event support as the one being replaced, falling back to the wider match when none exists.

### Changed

- `ReadiumSpeechJSONVoice.pitchControl` (`boolean`) replaced by `controls.pitch`, matching `voices.schema.json`; all bundled JSON voice data converted accordingly.

### Removed

- `ReadiumSpeechVoice.pitchControl` — use `controls.pitch` instead.

## [0.10.1] - 2026-09-23

### Fixed

- Removing a decoration near certain inline elements no longer leaves stale highlight pixels on-screen in WebKit, via `@readium/decorator@1.2.3`.

## [0.10.0] - 2026-09-22

### Added

- `ExtractUtterancesOptions.segmentation` — split utterances at real sentence boundaries instead of one per structural unit, reconstructing a sentence across sibling nodes when it genuinely spans them. `mode: "sentence"` (default `"structure"`), plus `suppressions` (per-language abbreviations to not treat as sentence endings) and `segmenter` (swap in a custom sentence segmenter for the built-in `Intl.Segmenter`-based one). See [UtteranceExtraction.md](docs/UtteranceExtraction.md#segmentation).
- `ReadiumSpeechUtterance.offsets`/`UtteranceOffset` — the ranges of `plain`/`ssml` backed by real source text, each with its own `locate`; an utterance with none is what `synthetic` used to flag.
- `ReadiumSpeechNavigator`'s `"boundary"` event, previously only `"word"`, now also fires `"sentence"`/`"structure"` (matching the active `segmentation` mode) whenever the current utterance changes, with `detail.locate` resolved to a `LocatorOptions[]`. `resolveUtteranceLocate()` (sentence/structure) and `resolveBoundaryLocate()` (word) are the two helpers behind this — the same ones to call yourself when driving playback without `ReadiumSpeechNavigator`. See [Playback.md](docs/Playback.md#boundary-events) and [Highlighting.md](docs/Highlighting.md#highlighting-from-locateoffsets).
- `ReadiumSpeechNavigatorConfiguration.segmentationOverrides` and `ISpeechPreferences.segmentation`/`ISpeechDefaults.segmentation` — the live `segmentation.mode` preference, plus construction-time `suppressions`/`segmenter`.
- `ExtractUtterancesOptions.substitutions` — rewrite ASCII imitations of Unicode symbols (e.g. `"1/2"`, `"(c)"`) so the engine speaks the symbol, merged on top of a built-in table.
- `makeGnd()`/`parseMarkup()`'s `textrefs.roles` accepts `"leaf-text"`, matching a roleless block that owns its own text directly (e.g. a `<div>` standing in for `<p>`). See [GuidedNavigation.md](docs/GuidedNavigation.md#text-references-textrefs).

### Fixed

- `WebSpeechEngine` no longer resolves a stray/delayed `boundary` event from an already-cancelled utterance against whatever utterance is current by the time it arrives.
- `WebSpeechEngine` no longer emits a duplicate `start`/`pause`/`resume` event for the same playback action — previously fired once eagerly and again from the native `SpeechSynthesisUtterance` event, which also doubled `ReadiumSpeechNavigator`'s synthesized `boundary` event on `start`.
- Text sent to `WebSpeechEngine`/`SpeechServerEngine` now has angle brackets neutralized so plain text containing `<`/`>` can't be misread as markup.
- Generated CSS selectors (`makeGnd()`/`parseMarkup()`) no longer use attribute selectors, which could latch onto a JS-mutated attribute (e.g. an inline `style` set by a layout script) and silently stop matching once it changed.

### Removed

- `ReadiumSpeechUtterance.synthetic` — an empty/absent `offsets` is now what marks an utterance as synthesized rather than sourced.

## [0.9.2] - 2026-09-16

### Fixed

- A noteref's target nested inside an `endnotes` section no longer skips its own location — previously it was suppressed there unconditionally (since a noteref already speaks it inline), leaving the section's list silent.
- A footnote reached via a `noteref` no longer merges its `Start of the footnote.`/`End of the footnote.` contextualization into the same utterance as its content — the note's real content is now its own separate utterance, consistent with every other block role, instead of being incorrectly flagged `synthetic`. With `inlineContextualization: true`, the note is still spoken inline as one merged utterance.

## [0.9.1] - 2026-09-14

### Changed

- `biblioref` and `glossary` added to `skippableRoles` and to `skippedAtVerbosity`'s `none`/`few`/`some` presets — both are now skippable and, under a preset, extracted only at `most`.

## [0.9.0] - 2026-09-11

### Added

- Contextualization catalog: translatable, i18next-based JSON replacing the code-defined announcement catalog. See [UtteranceExtraction.md](docs/UtteranceExtraction.md#contextualization-catalog).
- `ExtractUtterancesOptions.contextualizationLocale` — pick which shipped catalog locale to use.
- `ExtractUtterancesOptions.contextualization` — for a custom or overridden catalog: override wording, shape, and params per call.
- `ReadiumSpeechNavigatorConfiguration.contextualizationOverrides` — the same overrides, set once for a navigator.
- `ReadiumSpeechUtterance.locate` — options for `createLocator()` to build a locator for the utterance's source.
- `ReadiumSpeechUtterance.synthetic` — true when the utterance's text isn't copied from the source, so word-level highlighting can be skipped (element-level highlighting via `locate` still works).
- `makeGnd()`/`parseMarkup()` can generate `textref`s from a live document. See [GuidedNavigation.md](docs/GuidedNavigation.md#text-references-textrefs).
- Table `cell`/`rowheader`/`row` contextualizations carry positional context (column header, row number).

### Changed

- `extractUtterances()`, `extractUtterancesWithSources()`, `loadGndContent()`, and `submitPreferences()` are now `async`.
- `LocatorOptions` restructured around `text`/`cssSelector`/`domRange`/`fragment`.
- `skippableAtVerbosity` renamed to `skippedAtVerbosity`.
- `setRate()`/`setPitch()`/`setVolume()` now restart the current utterance so changes apply immediately, not on the next one.
- An unscoped `<th>` resolves to `columnheader`/`rowheader` instead of always `cell`.
- A table/figure with no explicit ARIA name now speaks its caption as its own description instead of as a separate utterance.
- A link with an accessible name speaks that name instead of its visible text.

### Fixed

- `setRate()`/`setPitch()`/`setVolume()` and playback-rate clamping no longer propagate `NaN`/`±Infinity`.

### Removed

- `defaultAnnouncements`, `Announcement`, `AnnouncementKey`, `AnnouncementPair`, `Announcements`, `RoleAnnouncement`, `isAnnouncementPair` — superseded by the JSON contextualization catalog (`defaultContextualizations`, `Contextualizations`, `ContextualizationEntry`).
- `ExtractUtterancesOptions.announcements` — superseded by `contextualization.contextualizations`.

## [0.8.1] - 2026-09-01

### Fixed

- `FallbackSpeechEngine` no longer picks a fallback voice that requires network access unless `navigator.onLine` is confirmed `true`, defaulting to offline-only when connectivity is unknown — previously it could pick an online voice while swapping away from a recoverable failure, risking the same failure again.

## [0.8.0] - 2026-08-27

### Added

- `FallbackEngineProvider` / `FallbackSpeechEngine`, wrapping a primary and a fallback `ReadiumSpeechEngineProvider` as one. `onFailure` (default `"fallback"`) controls the behavior: `"fallback"` swaps to the fallback on a recoverable playback failure (mid-playback included) and stays there; `"fallbackAndRecover"` additionally polls the primary and swaps back once it's reachable again; `"error"` never swaps, surfacing failures as-is. No registry involved. See [FallbackEngine.md](docs/FallbackEngine.md).
- `"enginefallback"` / `"enginerecovered"` events on `ReadiumSpeechPlaybackEvent`, emitted by `FallbackSpeechEngine` when it swaps engines in either direction.
- `ReadiumSpeechPlaybackEngine.loadUtterances()` takes an optional `startIndex` hint, so an engine that pre-buffers ahead of playback (e.g. `SpeechServerEngine`) warms the utterances playback will actually resume at instead of always index 0.
- `ReadiumSpeechEngineProvider.getVoices()` takes an optional `forceRefresh` parameter to bypass a provider's own voice cache — used by `FallbackSpeechEngine`'s health check so a stale cache can't report the primary reachable when it isn't.
- `SpeechServerEngineOptions.timeoutMs`, a grace period tolerated after the playback buffer is projected to run dry before a still-pending `/synthesize` chunk is declared stalled (`SpeechServerStallError`, 408) and aborted. Default `undefined`: a stalled request waits forever, same as before this option existed. See [Stall detection](docs/SpeechServerEngine.md#stall-detection).
- `SpeechServerNetworkError`, thrown when a request to the server never reaches the network at all — distinguishes an actual connectivity failure from an unrelated `TypeError` thrown later while reading a response that did arrive.
- `ErrorEventDetail`, the `{ message, recoverable, ... }` shape an engine's `"error"` event `detail` is expected to follow.
- `SpeechServerAudioDecodeError`, thrown when a `/synthesize` response arrives and parses fine but its audio payload fails to decode.
- `recoverable` on every `SpeechServerEngine` error event's `detail`: `true` when the server never responded at all (network failure or a stall), `false` when it responded but rejected the request or the audio payload failed to decode. Used by `FallbackSpeechEngine` to decide whether swapping engines could help.

### Changed

- `SpeechServerEngine`'s `"error"` event `detail` always has at least `{ message, recoverable }` now; `{ status, type, title, instance }` is only present for a Problem Details response from the server.
- `SpeechServerEngine` catches exceptions thrown by its own event listeners instead of letting one throw out of `emitEvent()` and abort the others.

### Fixed

- `WebSpeechEngine.loadUtterances()` called back-to-back while already `"ready"` now emits `"ready"` each time — it previously went through the same diff-based state setter as everything else, which swallowed a same-state transition.

## [0.7.1] - 2026-08-26

### Fixed

- `SpeechServerEngine`/`SpeechServerEngineProvider` no longer double-apply speed on voices whose provider already applies it server-side (e.g. ElevenLabs). [speech-server](https://github.com/readium/speech-server) stopped sending `controls` per voice on `GET /voices`, moving it to `GET /service`'s `providers[]` only — voice mapping now merges each voice's `controls` from there instead of a field the server no longer sends.

## [0.7.0] - 2026-08-04

### Added

- `autoPause` preference (`"none" | "utterance" | "block"`, default `"none"`) — fully pauses playback between utterances or blocks (fires `pause`, `navigator.getState()` becomes `"paused"`) instead of continuing on its own; playback resumes only when `play()` is called. See [Preferences.md](docs/Preferences.md#prosody).

### Changed

- `SpeechDefaults.language` default is now `"block-level"`, was `"always"`.
- `ReadiumSpeechUtterance` drops `startsNewBlock`. Block-boundary info is now internal to extraction — `autoPause: "block"` only has effect on content loaded via `loadGndContent()`; content loaded via `loadContent()` never triggers it.
- `pauseDuration` always delays the next automatic continuation now that `pauseScope` is gone — it's no longer scoped to a subset of transitions.

### Removed

- `SpeechPreferences.pauseScope` / `SpeechDefaults.pauseScope`, added in 0.6.0. It was meant to implement automatic pausing between utterances/paragraphs but only ever delayed an automatic continuation rather than actually pausing — replaced by `autoPause`.

## [0.6.0] - 2026-08-04

### Added

- Preferences API on `ReadiumSpeechNavigator` (`submitPreferences()`, `settings`, `preferencesEditor`), covering verbosity presets and prosody (`pauseDuration`, `pauseScope`, `rate`, `pitch`, `volume`). See [Preferences.md](docs/Preferences.md).
- `ReadiumSpeechNavigator.loadGndContent()`, retaining a Guided Navigation tree so preferences can re-run extraction on it.
- `ReadiumSpeechUtterance.startsNewBlock`, marking utterances that begin a new block-level element — used by `pauseScope: "block"`.
- Default announcements for several previously-uncataloged roles.

### Changed

- `ExtractUtterancesOptions.contextualize` is now `GndRole[]` (which roles announce), replacing the previous on/off `boolean`; default is now nothing contextualized.
- `ExtractUtterancesOptions.interruptSentence` renamed to `inlineContextualization`.
- `ReadiumSpeechNavigatorContract` drops `setRate`/`getRate`/`setPitch`/`getPitch`/`setVolume`/`getVolume` — use the Preferences API instead.
- Each fixture's `utterances.json` now pairs one result with every option-set that produces it (`options` is an array), instead of repeating identical results per option-set — see [fixtures/README.md](fixtures/README.md).

## [0.5.0] - 2026-07-31

### Added

- `SpeechServerEngine` / `SpeechServerEngineProvider`, a second `ReadiumSpeechPlaybackEngine` implementation backed by a [Readium Speech Server](https://github.com/readium/speech-server) HTTP service — with utterance prefetching, chunk-streaming for long/over-limit utterances, gapless Web Audio API scheduling, format/bitrate selection, and RFC 9457 error handling. See [SpeechServerEngine.md](docs/SpeechServerEngine.md).
- `ReadiumSpeechProviderRegistry`, for registering multiple `ReadiumSpeechEngineProvider`s (e.g. WebSpeech and speech-server) side by side and querying voices/creating engines across all of them. See [ProviderRegistry.md](docs/ProviderRegistry.md).
- `ReadiumSpeechVoice.identifier` and `ReadiumSpeechVoice.controls` (which playback controls a server-sourced voice actually honors), and `"server"` added to `TSource`.

### Changed

- `ReadiumSpeechNavigator` (renamed from `WebSpeechReadAloudNavigator`) is now engine-agnostic: its constructor requires an explicit `ReadiumSpeechPlaybackEngine` (e.g. `new ReadiumSpeechNavigator(new WebSpeechEngine())`), instead of defaulting to WebSpeech.
- `WebSpeechEngineProvider.getVoices()` no longer requires an engine to have been created first.

## [0.4.0] - 2026-07-28

### Added

- `setSpeakInContentLanguage(enabled)` / `getSpeakInContentLanguage()` on `ReadiumSpeechNavigator` and `ReadiumSpeechPlaybackEngine`: when enabled, each utterance is spoken in the best available voice for its own `language`, falling back to the selected/default voice when none matches (never racing ahead of voice loading and picking the wrong-language voice).
- `"languagefallback"` playback event, fired when no voice matches an utterance's content language (`detail: { language, reason: "no-matching-voice" }`).
- `WebSpeechVoiceManager.initialize({ languages })` can now be called again on an already-initialized singleton to broaden it to additional languages, instead of being silently ignored.

## [0.3.0] - 2026-07-22

### Added

- `makeGnd`, extracting a Guided Navigation (GND) JSON tree from HTML/XHTML.
- `extractUtterances`, walking a GND tree into a flat, ordered list of `ReadiumSpeechUtterance`s.
- Playground demo, published to GitHub Pages, with SSML-safe previews and word/sentence highlighting during playback.

## [0.2.0] - 2026-07-21

### Added

- Integration with `@readium/decorator` for highlighting, via a new wrapper API that simplifies common usage (including `Locator` handling).

### Changed

- `ReadiumSpeechVoice` is now fully typed, dropping the `any` fallback (#48).

### Fixed

- `textContent` coercion in demos; README quickstart example.

## [0.1.1] - 2026-06-22

### Added

- Veena voice data.

### Fixed

- Francisca voice data/naming.

## [0.1.0] - 2026-01-20

Initial release.
