import "../domSetup.js";
import test from "ava";
import { GuidedNavigationObject } from "@readium/shared";
import { parseMarkup } from "@readium/guided-navigation";
import { extractUtterances } from "../../src/utterances/extractUtterances.js";
import { segmentSentences, type SentenceSegmenter } from "../../src/utterances/sentenceSegmenter.js";
import type { Contextualizations, ExtractUtterancesOptions, Interruption } from "../../src/utterances/types.js";

const html =
  '<p>Before the break <span epub:type="pagebreak" title="5"></span> and before the note' +
  '<a epub:type="noteref" href="#n1">1</a> end of sentence.</p>' +
  '<aside epub:type="footnote" id="n1"><p>The note.</p></aside>';

async function plain(interruptions?: { noteref?: Interruption; pagebreak?: Interruption }): Promise<(string | undefined)[]> {
  const utterances = await extractUtterances(parseMarkup(html), { format: "plain", interruptions });
  return utterances.map((u) => u.plain);
}

test("interruptions default to deferring both pagebreak and noteref past the sentence", async (t) => {
  t.deepEqual(await plain(), ["Before the break and before the note end of sentence.", "Page 5", "The note."]);
});

test("an inline pagebreak is its own utterance where it stands, cutting the sentence, the note still after it", async (t) => {
  t.deepEqual(await plain({ pagebreak: "inline" }), ["Before the break", "Page 5", "and before the note end of sentence.", "The note."]);
});

test("an inline noteref reads the note where it stands, cutting the sentence, the pagebreak still after it", async (t) => {
  t.deepEqual(await plain({ noteref: "inline" }), ["Before the break and before the note", "The note.", "end of sentence.", "Page 5"]);
});

test("an inline pagebreak and noteref both cut the sentence where they stand", async (t) => {
  t.deepEqual(await plain({ noteref: "inline", pagebreak: "inline" }), ["Before the break", "Page 5", "and before the note", "The note.", "end of sentence."]);
});

test("an inline note is located on the note as when read after, and each part of the sentence it cuts on that part's text", async (t) => {
  const extract = (noteref: Interruption) =>
    extractUtterances(parseMarkup(html, undefined, { textrefs: true }), { format: "plain", interruptions: { noteref, pagebreak: noteref } });
  const after = await extract("after");
  const [before, , middle, note, end] = await extract("inline");
  t.deepEqual(note.locate, after.find((u) => u.plain === "The note.")!.locate);
  t.deepEqual(
    [before, middle, end].map((u) => u.offsets?.map((offset) => offset.locate.text?.highlight)),
    [["Before the break"], ["and before the note"], ["end of sentence."]],
  );
});

const sentencesHtml =
  '<p>First with a note<a epub:type="noteref" href="#n1">1</a> here. Second <span epub:type="pagebreak" title="5"></span> breaks.</p>' +
  '<aside epub:type="footnote" id="n1"><p>The note.</p></aside>';

const betweenHtml =
  '<p>Ends with a note.<a epub:type="noteref" href="#n1">1</a> Then another. Last one.<span epub:type="pagebreak" title="5"></span> Final.</p>' +
  '<aside epub:type="footnote" id="n1"><p>The note.</p></aside>';

async function sentences(markup: string, format: "plain" | "ssml") {
  return extractUtterances(parseMarkup(markup, undefined, { textrefs: true }), {
    format,
    interruptions: { noteref: "inline", pagebreak: "inline" },
    contextualize: ["footnote", "pagebreak"],
    segmentation: { mode: "sentence" },
  });
}

test("sentence segmentation cuts a sentence where an inline note or pagebreak stands", async (t) => {
  for (const format of ["plain", "ssml"] as const) {
    t.deepEqual(
      (await sentences(sentencesHtml, format)).map((u) => u[format]),
      ["First with a note", "Start of the footnote. The note. End of the footnote.", "here.", "Second", "Pagebreak. Page 5.", "breaks."],
      format,
    );
  }
});

test("sentence segmentation reads an inline note or pagebreak between two sentences between them", async (t) => {
  t.deepEqual((await sentences(betweenHtml, "plain")).map((u) => u.plain), [
    "Ends with a note.",
    "Start of the footnote. The note. End of the footnote.",
    "Then another.",
    "Last one.",
    "Pagebreak. Page 5.",
    "Final.",
  ]);
});

test("each part of a sentence cut by an inline note quotes only its own text", async (t) => {
  const [first, , third] = await sentences(sentencesHtml, "plain");
  t.deepEqual(first.offsets?.map((offset) => offset.locate.text?.highlight), ["First with a note"]);
  t.deepEqual(third.offsets?.map((offset) => offset.locate.text?.highlight), ["here."]);
});

async function deferredSentences(markup: string, format: "plain" | "ssml") {
  const utterances = await extractUtterances(parseMarkup(markup), {
    format,
    contextualize: ["footnote", "pagebreak"],
    segmentation: { mode: "sentence" },
  });
  return utterances.map((u) => u[format]);
}

test("sentence segmentation speaks a deferred note or pagebreak right after the sentence holding it", async (t) => {
  t.deepEqual(await deferredSentences(sentencesHtml, "plain"), [
    "First with a note here.",
    "Start of the footnote. The note. End of the footnote.",
    "Second breaks.",
    "Pagebreak. Page 5.",
  ]);
  t.deepEqual(await deferredSentences(betweenHtml, "plain"), [
    "Ends with a note.",
    "Start of the footnote. The note. End of the footnote.",
    "Then another.",
    "Last one.",
    "Pagebreak. Page 5.",
    "Final.",
  ]);
});

test("sentence segmentation speaks a deferred pagebreak opening a paragraph before it", async (t) => {
  t.deepEqual(await deferredSentences('<p><span epub:type="pagebreak" title="5"></span>Starts a page. Then more.</p>', "plain"), [
    "Pagebreak. Page 5.",
    "Starts a page.",
    "Then more.",
  ]);
});

test("sentence segmentation places deferred notes and pagebreaks the same way in SSML", async (t) => {
  t.deepEqual(await deferredSentences(sentencesHtml, "ssml"), [
    "First with a note here.",
    "Start of the footnote. The note. End of the footnote.",
    "Second breaks.",
    "Pagebreak. Page 5.",
  ]);
});

const inLanguage = (language: string, markup: string) => `<div lang="${language}">${markup}</div>`;

async function spoken(markup: string, format: "plain" | "ssml", options: Parameters<typeof extractUtterances>[1]) {
  const utterances = await extractUtterances(parseMarkup(markup, undefined, { textrefs: true }), { format, ...options });
  return utterances.map((u) => [u[format], u.language]);
}

const sentenceOptions: ExtractUtterancesOptions = { contextualize: ["footnote", "pagebreak"], segmentation: { mode: "sentence" } };

test("sentence segmentation speaks deferred announcements after their sentence in another language than the catalog's", async (t) => {
  t.deepEqual(await spoken(inLanguage("fr", sentencesHtml), "plain", { ...sentenceOptions, language: "always" }), [
    ["First with a note here.", "fr"],
    ["Start of the footnote.", "en"],
    ["The note.", "fr"],
    ["End of the footnote.", "en"],
    ["Second breaks.", "fr"],
    ["Pagebreak. Page 5.", "en"],
  ]);
});

test("sentence segmentation splits a sentence around an inline announcement in another language than the catalog's in plain text", async (t) => {
  t.deepEqual(await spoken(inLanguage("fr", sentencesHtml), "plain", { ...sentenceOptions, language: "always", interruptions: { noteref: "inline", pagebreak: "inline" } }), [
    ["First with a note", "fr"],
    ["Start of the footnote.", "en"],
    ["The note.", "fr"],
    ["End of the footnote.", "en"],
    ["here.", "fr"],
    ["Second", "fr"],
    ["Pagebreak. Page 5.", "en"],
    ["breaks.", "fr"],
  ]);
});

test("an inline pagebreak in another language than the catalog's is its own utterance in the catalog's language", async (t) => {
  for (const format of ["plain", "ssml"] as const) {
    t.deepEqual(
      await spoken(inLanguage("fr", html), format, { language: "always", interruptions: { pagebreak: "inline" } }),
      [
        ["Before the break", "fr"],
        ["Page 5", "en"],
        ["and before the note end of sentence.", "fr"],
        ["The note.", "fr"],
      ],
      format,
    );
  }
});

const emphasisHtml = '<p>One sentence. Second <em>bold <span epub:type="pagebreak" title="5"></span> word</em> breaks.</p>';

test("sentence segmentation splits SSML whose piece ends in a tag at its plain text's boundaries", async (t) => {
  t.deepEqual(await spoken(emphasisHtml, "ssml", sentenceOptions), [
    ["One sentence.", "en"],
    ["Second <emphasis>bold </emphasis><emphasis> word</emphasis> breaks.", "en"],
    ["Pagebreak. Page 5.", "en"],
  ]);
});

test("text cut by an inline interruption closes and reopens the emphasis it's in, without its paragraph", async (t) => {
  const gnd = () => [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      text: { ssml: '<p>Before <emphasis>the <readium:pagebreak id="pb"/> break</emphasis>, the <sub alias="World Health Organization">WHO</sub> said.</p>' },
      children: [{ id: "pb", role: ["pagebreak"], text: { plain: "5" } }],
    })!,
  ];
  for (const mode of ["structure", "sentence"] as const) {
    const options = { format: "ssml" as const, segmentation: { mode }, interruptions: { pagebreak: "inline" as const, abbreviation: "after" as const } };
    t.deepEqual(
      (await extractUtterances(gnd(), options)).map((u) => u.ssml),
      ["Before <emphasis>the</emphasis>", "Page 5", "<emphasis>break</emphasis>, the WHO (World Health Organization) said."],
      mode,
    );
  }
});

test("text split around a link in another language closes and reopens the emphasis it's in", async (t) => {
  const gnd = () => [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      text: { ssml: '<p>Avant <emphasis>x <readium:link id="l"/> y</emphasis> après.</p>', language: "fr" },
      children: [{ id: "l", role: ["link"], text: { plain: "the link", language: "en" } }],
    })!,
  ];
  for (const mode of ["structure", "sentence"] as const) {
    t.deepEqual(
      (await extractUtterances(gnd(), { format: "ssml", language: "always", segmentation: { mode } })).map((u) => u.ssml),
      ["Avant <emphasis>x</emphasis>", "the link", "<emphasis>y</emphasis> après."],
      mode,
    );
  }
});

test("a link's own formatted text stays inside the emphasis around the link", async (t) => {
  const gnd = () => [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      text: { ssml: '<emphasis>A <readium:link id="l"/> B.</emphasis>' },
      children: [{ id: "l", role: ["link"], text: { ssml: '<prosody rate="slow">C <sub alias="Organization">WHO</sub> D</prosody>' } }],
    })!,
  ];
  for (const mode of ["structure", "sentence"] as const) {
    t.deepEqual(
      (await extractUtterances(gnd(), { format: "ssml", segmentation: { mode }, interruptions: { abbreviation: "inline" } })).map((u) => u.ssml),
      ['<emphasis>A <prosody rate="slow">C Organization D</prosody> B.</emphasis>'],
      mode,
    );
  }
});

// parseMarkup() never repeats a placeholder ID, but GND from another producer may, hence hand-written GND.
test("a placeholder repeated in one text is read at each occurrence, the text between keeping its elements", async (t) => {
  const gnd = () => [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      text: { ssml: 'A <emphasis>x <emphasis level="strong">y <readium:link id="n"/></emphasis> z <readium:link id="n"/> w</emphasis> C.' },
      children: [
        {
          id: "n",
          role: ["noteref"],
          children: [
            {
              role: ["footnote"],
              text: { ssml: '<prosody rate="slow">The <readium:pagebreak id="pb"/> note</prosody>' },
              children: [{ id: "pb", role: ["pagebreak"], text: { plain: "5" } }],
            },
          ],
        },
      ],
    })!,
  ];
  for (const mode of ["structure", "sentence"] as const) {
    const options = { format: "ssml" as const, segmentation: { mode }, interruptions: { noteref: "inline" as const, pagebreak: "inline" as const } };
    t.deepEqual(
      (await extractUtterances(gnd(), options)).map((u) => u.ssml),
      [
        'A <emphasis>x <emphasis level="strong">y</emphasis></emphasis>',
        '<prosody rate="slow">The</prosody>',
        "Page 5",
        '<prosody rate="slow">note</prosody>',
        "<emphasis>z</emphasis>",
        '<prosody rate="slow">The</prosody>',
        "Page 5",
        '<prosody rate="slow">note</prosody>',
        "<emphasis>w</emphasis> C.",
      ],
      mode,
    );
  }
});

test("text cut by an inline page label inside a span in another language keeps the span on each side", async (t) => {
  const gnd = () => [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      text: { ssml: 'Hello <lang xml:lang="fr">avant <readium:pagebreak id="pb"/> après</lang> bye.', language: "en" },
      children: [{ id: "pb", role: ["pagebreak"], text: { plain: "5" } }],
    })!,
  ];
  for (const mode of ["structure", "sentence"] as const) {
    const options = { format: "ssml" as const, language: "always" as const, segmentation: { mode }, interruptions: { pagebreak: "inline" as const } };
    t.deepEqual(
      (await extractUtterances(gnd(), options)).map((u) => u.ssml),
      ['Hello <lang xml:lang="fr">avant</lang>', "Page 5", '<lang xml:lang="fr">après</lang> bye.'],
      mode,
    );
  }
});

test("an inline page announcement after a sentence in another language is read after the span that sentence closes", async (t) => {
  const gnd = [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      text: { ssml: '<p xml:lang="fr"><s>Un deux. <readium:pagebreak id="pb"/></s><s>Trois quatre.</s></p>' },
      children: [{ id: "pb", role: ["pagebreak"], text: { plain: "5" } }],
    })!,
  ];
  const options = {
    format: "ssml" as const,
    language: "always" as const,
    segmentation: { mode: "sentence" as const },
    interruptions: { pagebreak: "inline" as const },
    contextualize: ["pagebreak" as const],
  };
  t.deepEqual(
    (await extractUtterances(gnd, options)).map((u) => u.ssml),
    ['<lang xml:lang="fr">Un deux.</lang>', "Pagebreak. Page 5.", '<lang xml:lang="fr">Trois quatre.</lang>'],
  );
});

test("sentence segmentation keeps an audio element whole, also in a sentence joined across paragraphs", async (t) => {
  const gnd = () => [
    GuidedNavigationObject.deserialize({ role: ["paragraph"], text: { ssml: 'Start <audio src="clip.wav">one. Two</audio>' } })!,
    GuidedNavigationObject.deserialize({ role: ["paragraph"], text: { ssml: "continues here. Next." } })!,
  ];
  t.deepEqual(
    (await extractUtterances(gnd(), { format: "ssml", segmentation: { mode: "sentence", reconstruct: true } })).map((u) => u.ssml),
    ['Start <audio src="clip.wav">one. Two</audio> continues here.', "Next."],
  );
});

test("punctuation repeating a link's own keeps the formatting it closes", async (t) => {
  for (const [ssml, expected] of [
    ['<emphasis>Hello <readium:link id="l"/>.</emphasis>', "<emphasis>Hello world.</emphasis>"],
    ['<emphasis>Hello <readium:link id="l"/></emphasis>.', "<emphasis>Hello world.</emphasis>"],
  ]) {
    const gnd = () => [
      GuidedNavigationObject.deserialize({ role: ["paragraph"], text: { ssml }, children: [{ id: "l", role: ["link"], text: { plain: "world." } }] })!,
    ];
    for (const mode of ["structure", "sentence"] as const) {
      t.deepEqual((await extractUtterances(gnd(), { format: "ssml", segmentation: { mode } })).map((u) => u.ssml), [expected], `${ssml} (${mode})`);
    }
  }
});

test("an abbreviation inside an audio element keeps the audio around it and its expansion once", async (t) => {
  const gnd = () => [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      text: { ssml: 'The <audio src="clip.wav"><sub alias="World Health Organization">WHO</sub></audio> said.' },
    })!,
  ];
  for (const mode of ["structure", "sentence"] as const) {
    t.deepEqual(
      (await extractUtterances(gnd(), { format: "ssml", segmentation: { mode } })).map((u) => u.ssml),
      ['The <audio src="clip.wav">WHO (World Health Organization)</audio> said.'],
      mode,
    );
  }
});

const enLang = (ssml: string) => `<lang xml:lang="en">${ssml}</lang>`;

test("sentence segmentation wraps a deferred note's announcements in another language than the catalog's in lang tags in SSML", async (t) => {
  t.deepEqual(await spoken(inLanguage("fr", sentencesHtml), "ssml", { ...sentenceOptions, language: "always" }), [
    ["First with a note here.", "fr"],
    [`${enLang("Start of the footnote.")} The note. ${enLang("End of the footnote.")}`, "fr"],
    ["Second breaks.", "fr"],
    ["Pagebreak. Page 5.", "en"],
  ]);
});

test("with language: \"block-level\", an inline note's announcements are read in the note's language, as when read after", async (t) => {
  for (const format of ["plain", "ssml"] as const) {
    t.deepEqual(
      await spoken(inLanguage("fr", sentencesHtml), format, { ...sentenceOptions, interruptions: { noteref: "inline", pagebreak: "inline" } }),
      [
        ["First with a note", "fr"],
        ["Start of the footnote. The note. End of the footnote.", "fr"],
        ["here.", "fr"],
        ["Second", "fr"],
        ["Pagebreak. Page 5.", "en"],
        ["breaks.", "fr"],
      ],
      format,
    );
  }
});

test("a deferred note's announcements in another language than the catalog's are read in the note's language with language: \"block-level\"", async (t) => {
  for (const format of ["plain", "ssml"] as const) {
    t.deepEqual(
      await spoken(inLanguage("fr", sentencesHtml), format, sentenceOptions),
      [
        ["First with a note here.", "fr"],
        ["Start of the footnote. The note. End of the footnote.", "fr"],
        ["Second breaks.", "fr"],
        ["Pagebreak. Page 5.", "en"],
      ],
      format,
    );
  }
});
test("sentence segmentation wraps an inline note's announcements in another language in lang tags in the note's own utterance", async (t) => {
  t.deepEqual(await spoken(inLanguage("fr", sentencesHtml), "ssml", { ...sentenceOptions, language: "always", interruptions: { noteref: "inline", pagebreak: "inline" } }), [
    ["First with a note", "fr"],
    [`${enLang("Start of the footnote.")} The note. ${enLang("End of the footnote.")}`, "fr"],
    ["here.", "fr"],
    ["Second", "fr"],
    ["Pagebreak. Page 5.", "en"],
    ["breaks.", "fr"],
  ]);
});

test("text cut by an inline announcement keeps no empty element or space at the cut", async (t) => {
  t.deepEqual(await spoken(inLanguage("fr", emphasisHtml), "ssml", { ...sentenceOptions, language: "always", interruptions: { pagebreak: "inline" } }), [
    ["One sentence.", "fr"],
    ["Second <emphasis>bold</emphasis>", "fr"],
    ["Pagebreak. Page 5.", "en"],
    ["<emphasis>word</emphasis> breaks.", "fr"],
  ]);
});

test("a contextualized text reference with no targets reads only its own text", async (t) => {
  const gnd = [
    GuidedNavigationObject.deserialize({
      role: ["paragraph"],
      children: [{ text: "See " }, { role: ["glossref"], text: "term" }, { text: " here." }],
    })!,
  ];
  (gnd[0].children![1] as { children?: GuidedNavigationObject[] }).children = [];
  for (const glossref of ["inline", "after", "never"] as const) {
    const utterances = await extractUtterances(gnd, { format: "plain", contextualize: ["glossref"], interruptions: { glossref } });
    t.deepEqual(utterances.map((u) => u.plain), ["See ", "term", " here."], glossref);
  }
});

test("a template's punctuation around content in another language takes the content's language", async (t) => {
  const glossary =
    '<html lang="fr"><body><p>Voir <a role="doc-glossref" href="#g">OMS</a> ici.</p>' +
    '<dl role="doc-glossary"><dt id="g">OMS</dt><dd>La définition.</dd></dl></body></html>';
  for (const template of ["{{ term }}: {{ value }}", "{{ term }} : {{ value }}", "{{ term }} — {{ value }}", "{{ term }}，{{ value }}"]) {
    for (const contextualize of [[], ["glossref" as const]]) {
      for (const format of ["plain", "ssml"] as const) {
        const utterances = await extractUtterances(parseMarkup(glossary), {
          format,
          contextualize,
          interruptions: { glossref: "after" },
          contextualization: { contextualizations: { glossref: { term: template } } as Contextualizations },
        });
        const label = `${format} ${template} ${JSON.stringify(contextualize)}`;
        t.true(utterances.filter((u) => u[format]?.includes("OMS")).every((u) => u.language === "fr"), label);
        t.false(utterances.some((u) => !/[\p{L}\p{N}]/u.test(u[format] ?? "")), label);
      }
    }
  }
});

test("an abbreviation reads as its page text, or with its content replaced by its title inline, whatever text is attached to it", async (t) => {
  const inputs = [
    '<p>Some <abbr title="application programming interface">API</abbr>s are useful.</p>',
    '<p>A non-<abbr title="European Union">EU</abbr> state.</p>',
    '<p>An <abbr title="application programming interface">API</abbr>-based tool.</p>',
    '<p>The <abbr title="World Health Organization">WHO</abbr>’s role.</p>',
    '<p>(<abbr title="World Health Organization">WHO</abbr>) said.</p>',
    '<p lang="en">Les <abbr lang="fr" title="organisation non gouvernementale">ONG</abbr>s locales.</p>',
  ];
  const pageText = (html: string, inline: boolean) => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    if (inline) doc.querySelectorAll("abbr").forEach((abbr) => (abbr.textContent = abbr.getAttribute("title")));
    return doc.body.textContent!.trim();
  };
  for (const html of inputs) {
    for (const abbreviation of ["inline", "never"] as const) {
      for (const format of ["plain", "ssml"] as const) {
        for (const mode of ["structure", "sentence"] as const) {
          const utterances = await extractUtterances(parseMarkup(html), { format, segmentation: { mode }, interruptions: { abbreviation } });
          const spoken = utterances.map((u) => (format === "ssml" ? u.ssml!.replace(/<[^>]+>/g, "") : u.plain)).join(" ");
          t.is(spoken, pageText(html, abbreviation === "inline"), `${format} ${mode} ${abbreviation}: ${html}`);
        }
      }
    }
  }
});

test("an abbreviation in a script written without spaces doesn't take the text around it into its alias", async (t) => {
  const html = '<p lang="ja">彼女は<abbr title="世界保健機関">WHO。</abbr>その後去った。</p>';
  const expected = { inline: ["彼女は世界保健機関。", "その後去った。"], never: ["彼女はWHO。", "その後去った。"] };
  for (const abbreviation of ["inline", "never"] as const) {
    for (const format of ["plain", "ssml"] as const) {
      const utterances = await extractUtterances(parseMarkup(html), { format, segmentation: { mode: "sentence" }, interruptions: { abbreviation } });
      t.deepEqual(utterances.map((u) => u[format]), expected[abbreviation], `${format} ${abbreviation}`);
    }
  }
});

test("text attached to an abbreviation is never cut at a combining mark, and never attaches in a script written without spaces", async (t) => {
  const cases = [
    {
      html: '<p lang="hi">कई <abbr title="एप्लिकेशन प्रोग्रामिंग इंटरफ़ेस">API</abbr>ओं का उपयोग।</p>',
      expected: ["कई APIओं (एप्लिकेशन प्रोग्रामिंग इंटरफ़ेस) का उपयोग।"],
    },
    { html: '<p>Le <abbr title="Organisation mondiale">OMS</abbr>e\u0301 dit.</p>', expected: ["Le OMSe\u0301 (Organisation mondiale) dit."] },
    {
      html: '<p lang="th">บริษัท<abbr title="Asian Broadcasting Company">ABC</abbr>จำกัด ประกาศแล้ว</p>',
      expected: ["บริษัทABC (Asian Broadcasting Company) จำกัด ประกาศแล้ว"],
    },
  ];
  for (const { html, expected } of cases) {
    for (const format of ["plain", "ssml"] as const) {
      const utterances = await extractUtterances(parseMarkup(html), { format, interruptions: { abbreviation: "after" } });
      t.deepEqual(utterances.map((u) => u[format]), expected, `${format}: ${html}`);
    }
  }
});

test("punctuation set against an abbreviation stays against its expansion, and an em dash never attaches to it", async (t) => {
  const abbr = '<abbr title="World Health Organization">WHO</abbr>';
  const cases = [
    { html: `<p>(${abbr})</p>`, after: "(WHO (World Health Organization))", inline: "(World Health Organization)", never: "(WHO)" },
    { html: `<p>"${abbr}"</p>`, after: '"WHO (World Health Organization)"', inline: '"World Health Organization"', never: '"WHO"' },
    { html: `<p>See "the ${abbr}" now.</p>`, after: 'See "the WHO (World Health Organization)" now.', inline: 'See "the World Health Organization" now.', never: 'See "the WHO" now.' },
    { html: `<p>See the ${abbr}'s plan.</p>`, after: "See the WHO (World Health Organization)'s plan.", inline: "See the World Health Organization's plan.", never: "See the WHO's plan." },
    { html: `<p>See the ${abbr}/UN plan.</p>`, after: "See the WHO (World Health Organization)/UN plan.", inline: "See the World Health Organization/UN plan.", never: "See the WHO/UN plan." },
    { html: `<p>See the ${abbr}—and more.</p>`, after: "See the WHO (World Health Organization)—and more.", inline: "See the World Health Organization—and more.", never: "See the WHO—and more." },
    { html: `<p>Rich and—${abbr} now.</p>`, after: "Rich and—WHO (World Health Organization) now.", inline: "Rich and—World Health Organization now.", never: "Rich and—WHO now." },
    { html: `<p>See the ${abbr}﹘and more.</p>`, after: "See the WHO (World Health Organization)﹘and more.", inline: "See the World Health Organization﹘and more.", never: "See the WHO﹘and more." },
    { html: `<p>See the ${abbr}︱and more.</p>`, after: "See the WHO (World Health Organization)︱and more.", inline: "See the World Health Organization︱and more.", never: "See the WHO︱and more." },
    { html: `<p>The ${abbr}–UN talks.</p>`, after: "The WHO–UN (World Health Organization) talks.", inline: "The World Health Organization–UN talks.", never: "The WHO–UN talks." },
    { html: `<p lang="ja">${abbr}（1948年）の計画。</p>`, after: "WHO (World Health Organization) （1948年）の計画。", inline: "World Health Organization（1948年）の計画。", never: "WHO（1948年）の計画。" },
    { html: `<p>See ((the ${abbr})) now.</p>`, after: "See ((the WHO (World Health Organization))) now.", inline: "See ((the World Health Organization)) now.", never: "See ((the WHO)) now." },
  ];
  for (const { html, ...expected } of cases) {
    for (const abbreviation of ["after", "inline", "never"] as const) {
      for (const mode of ["structure", "sentence"] as const) {
        for (const format of ["plain", "ssml"] as const) {
          const utterances = await extractUtterances(parseMarkup(html), { format, segmentation: { mode }, interruptions: { abbreviation } });
          t.deepEqual(utterances.map((u) => u.plain ?? u.ssml), [expected[abbreviation]], `${abbreviation}, ${mode}, ${format}: ${html}`);
        }
      }
    }
  }
});

test("a note reference leaves no brackets or quotes around nothing, wherever it's read", async (t) => {
  const note = '<aside id="n" role="doc-footnote">Note.</aside>';
  const cases = [
    { html: `<p lang="ja">前（<a role="doc-noteref" href="#n">1</a>）<em>後</em></p>${note}`, plain: "前後", ssml: "前<emphasis>後</emphasis>", inline: "前 Note. 後" },
    { html: `<p lang="zh">前“<a role="doc-noteref" href="#n">1</a>”后</p>${note}`, plain: "前后", ssml: "前后", inline: "前 Note. 后" },
    { html: `<p>Text (<a role="doc-noteref" href="#n">1</a> <em>)</em> after.</p>${note}`, plain: "Text after.", ssml: "Text after.", inline: "Text Note. after." },
    { html: `<p>Text (<a role="doc-noteref" href="#n">1</a>, <a role="doc-noteref" href="#n">2</a>) after.</p>${note}`, plain: "Text after.", ssml: "Text after.", inline: "Text Note. Note. after." },
    { html: `<p lang="sv">Han sa ”<a role="doc-noteref" href="#n">1</a>” sedan.</p>${note}`, plain: "Han sa sedan.", ssml: "Han sa sedan.", inline: "Han sa Note. sedan." },
    { html: `<p lang="de">Er sagt „Wort“<a role="doc-noteref" href="#n">1</a> dann.</p>${note}`, plain: "Er sagt „Wort“ dann.", ssml: "Er sagt „Wort“ dann.", inline: "Er sagt „Wort“ Note. dann." },
  ];
  for (const { html, ...expected } of cases) {
    for (const noteref of ["after", "never"] as const) {
      for (const format of ["plain", "ssml"] as const) {
        const [first] = await extractUtterances(parseMarkup(html), { format, interruptions: { noteref } });
        t.is(first[format], expected[format], `${format} ${noteref}: ${html}`);
      }
    }
    const inline = await extractUtterances(parseMarkup(html), { format: "plain", interruptions: { noteref: "inline" } });
    t.is(inline.map((u) => u.plain).join(" "), expected.inline, `inline: ${html}`);
  }
});

test("punctuation set against an inline note, or after it across a no-break space, is read with the text before the note", async (t) => {
  const note = '<aside id="n" role="doc-footnote">Note.</aside>';
  const cases = [
    { html: `<p>Built in 1698<a role="doc-noteref" href="#n">1</a>. Then more.</p>${note}`, format: "plain", expected: ["Built in 1698.", "Note.", "Then more."] },
    { html: `<p lang="fr">Il dit « bonjour<a role="doc-noteref" href="#n">1</a> » et part.</p>${note}`, format: "plain", expected: ["Il dit « bonjour »", "Note.", "et part."] },
    { html: `<p><em>Bold<a role="doc-noteref" href="#n">1</a>.</em> Next.</p>${note}`, format: "ssml", expected: ["<emphasis>Bold</emphasis><emphasis>.</emphasis>", "Note.", "Next."] },
  ] as const;
  for (const { html, format, expected } of cases) {
    const utterances = await extractUtterances(parseMarkup(html, undefined, { textrefs: true }), { format, interruptions: { noteref: "inline" } });
    t.deepEqual(utterances.map((u) => u[format]), expected, html);
  }
});

test("punctuation after an inline note and a page break read after it is read with the text before the note", async (t) => {
  const html = '<p>Built in 1698<a role="doc-noteref" href="#n">1</a><span role="doc-pagebreak" aria-label="5"></span>. Then more.</p><aside id="n" role="doc-footnote">Note.</aside>';
  const utterances = await extractUtterances(parseMarkup(html), { format: "plain", interruptions: { noteref: "inline", pagebreak: "after" } });
  t.deepEqual(utterances.map((u) => u.plain), ["Built in 1698.", "Note.", "Then more.", "Page 5"]);
});

test("punctuation after an inline note is read with the text before the note when a language change follows, with language: always", async (t) => {
  const html = '<p>Built in 1698<a role="doc-noteref" href="#n">1</a>. The <i lang="fr">château</i> still stands.</p><aside id="n" role="doc-footnote">Note.</aside>';
  const utterances = await extractUtterances(parseMarkup(html), { format: "plain", language: "always", interruptions: { noteref: "inline" } });
  t.deepEqual(utterances.map((u) => u.plain), ["Built in 1698.", "Note.", "The", "château", "still stands."]);
});

test("text cut by an inline note is located on the stretch of its element it reads, up to the note", async (t) => {
  const html = '<p>Built in 1698<a role="doc-noteref" href="#n">1</a>. Then more.</p><aside id="n" role="doc-footnote">Note.</aside>';
  const [first] = await extractUtterances(parseMarkup(html, undefined, { textrefs: true }), { format: "plain", interruptions: { noteref: "inline" } });
  t.is(first.plain, "Built in 1698.");
  t.deepEqual(first.locate?.text, { highlight: "Built in 1698" });
});

test("a dropped note's emptied brackets are left out of the text quotes locating its sentence", async (t) => {
  const html = '<p>Text (<a role="doc-noteref" href="#n">1</a>) after. Next one.</p><aside id="n" role="doc-footnote">Note.</aside>';
  const [first] = await extractUtterances(parseMarkup(html, "text/html", { textrefs: true }), { format: "plain", interruptions: { noteref: "never" } });
  t.deepEqual(first.offsets?.map((offset) => offset.locate.text?.highlight), ["Text", "after. Next one."]);
});

// GND whose SSML carries placeholders without a plain variant, as a producer may emit it.
function withoutPlain(nodes: GuidedNavigationObject[]): GuidedNavigationObject[] {
  for (const node of nodes) {
    if (node.text?.ssml && node.text.plain !== undefined) Object.assign(node, { text: { ...node.text, plain: undefined } });
    if (node.children) withoutPlain(node.children);
  }
  return nodes;
}

test("text whose SSML holds only a placeholder is read from it when the source gives no plain text", async (t) => {
  const note = '<aside id="n" role="doc-footnote">Note.</aside>';
  const header = `<table><tr><th>Head (<a role="doc-noteref" href="#n">1</a>)</th></tr><tr><td>cell</td></tr></table>${note}`;
  const glossref = '<p>See <a role="doc-glossref" href="#g">term (<span role="doc-pagebreak" id="p5" aria-label="5"></span>)</a> here.</p><dl><dt id="g">term</dt><dd>Def.</dd></dl>';
  for (const format of ["plain", "ssml"] as const) {
    const table = await extractUtterances(withoutPlain(parseMarkup(header)), { format, contextualize: ["table"], interruptions: { noteref: "never" } });
    t.true(table.some((u) => u[format] === "Head: cell"), `${format}: ${JSON.stringify(table)}`);
    const [sentence] = await extractUtterances(withoutPlain(parseMarkup(glossref)), { format, interruptions: { pagebreak: "never" } });
    t.is(sentence[format], "See term here.", format);
  }
});

test("a source's own plain text is kept over its placeholder-holding SSML", async (t) => {
  const gnd = parseMarkup('<table><tr><th>Head (<a role="doc-noteref" href="#n">1</a>)</th></tr><tr><td>cell</td></tr></table><aside id="n" role="doc-footnote">Note.</aside>');
  const setPlain = (nodes: GuidedNavigationObject[]) =>
    nodes.forEach((node) => {
      if (node.text?.ssml?.includes("Head")) Object.assign(node, { text: { ...node.text, plain: "Heading" } });
      if (node.children) setPlain(node.children);
    });
  setPlain(gnd);
  const utterances = await extractUtterances(gnd, { format: "plain", contextualize: ["table"], interruptions: { noteref: "never" } });
  t.true(utterances.some((u) => u.plain === "Heading: cell"), JSON.stringify(utterances));
});

test("an inline abbreviation's expansion keeps its final terminator where it ends a sentence, without sentence segmentation", async (t) => {
  const cases = [
    {
      html: '<p>She joined the <abbr title="World Health Organization">W.H.O.</abbr> Then she left.</p>',
      expected: ["She joined the World Health Organization. Then she left."],
    },
    {
      html: '<p>She said “I joined the <abbr title="World Health Organization">W.H.O.</abbr>” Then she left.</p>',
      expected: ["She said “I joined the World Health Organization.” Then she left."],
    },
    {
      html: '<p>She joined the “<abbr title="World Health Organization">W.H.O.</abbr>” group.</p>',
      expected: ["She joined the “World Health Organization” group."],
    },
    { html: '<p lang="ja">彼女は<abbr title="世界保健機関">WHO。</abbr>その後去った。</p>', expected: ["彼女は世界保健機関。その後去った。"] },
    { html: '<p>The <abbr title="United States">U.S.</abbr> Army left.</p>', expected: ["The United States Army left."] },
    { html: '<p><abbr title="World Health Organization">W.H.O.</abbr></p>', expected: ["World Health Organization."] },
    { html: '<p>Ask <dfn>the <abbr title="Doctor">Dr.</abbr></dfn> Watson.</p>', expected: ["Ask", "the Doctor", "Watson."] },
    {
      html: '<p>She joined <dfn>the <abbr title="World Health Organization">W.H.O.</abbr></dfn> Then she left.</p>',
      expected: ["She joined", "the World Health Organization.", "Then she left."],
    },
  ];
  for (const { html, expected } of cases) {
    for (const textrefs of [false, true]) {
      for (const format of ["plain", "ssml"] as const) {
        const utterances = await extractUtterances(parseMarkup(html, undefined, { textrefs }), { format, interruptions: { abbreviation: "inline" } });
        t.deepEqual(utterances.map((u) => u[format]), expected, `${format} textrefs=${textrefs}: ${html}`);
      }
    }
  }
});

test("an inline abbreviation's expansion keeps its final terminator at the end of roleless GND, without sentence segmentation", async (t) => {
  const gnd = [GuidedNavigationObject.deserialize({ text: { ssml: 'She joined the <sub alias="World Health Organization">W.H.O.</sub>' } })!];
  for (const format of ["plain", "ssml"] as const) {
    const utterances = await extractUtterances(gnd, { format, interruptions: { abbreviation: "inline" } });
    t.deepEqual(utterances.map((u) => u[format]), ["She joined the World Health Organization."], format);
  }
});

test("without sentence segmentation, a custom segmenter tells whether an inline abbreviation's terminator ends a sentence", async (t) => {
  const segmented: string[] = [];
  const segmenter: SentenceSegmenter = async (language, text, suppressions) => {
    segmented.push(text);
    return segmentSentences(language, text, suppressions);
  };
  const html = '<p>She joined the <abbr title="World Health Organization">W.H.O.</abbr> Then she left.</p>';
  const utterances = await extractUtterances(parseMarkup(html), { format: "plain", interruptions: { abbreviation: "inline" }, segmentation: { mode: "structure", segmenter } });
  t.deepEqual(segmented, ["She joined the W.H.O. Then she left."]);
  t.deepEqual(utterances.map((u) => u.plain), ["She joined the World Health Organization. Then she left."]);
});

test("a table cell's page break and note keep their labels out of its value", async (t) => {
  const html =
    '<table><tr><th>Year</th><th>Price</th></tr>' +
    '<tr><td><span role="doc-pagebreak" aria-label="5"></span>1698</td>' +
    '<td>42<a role="doc-noteref" href="#n" aria-label="Note 1">1</a></td></tr></table>' +
    '<aside id="n" role="doc-footnote">Estimated.</aside>';
  const utterances = await extractUtterances(parseMarkup(html), { format: "plain" });
  t.deepEqual(utterances.map((u) => u.plain), ["Year", "Price", "Year: 1698", "Page 5", "Price: 42", "Estimated."]);
});

test("a rowheader spanning rows reads its note only in its first row", async (t) => {
  const html =
    '<table><tr><th>Dept</th><th>Item</th></tr>' +
    '<tr><th scope="row" rowspan="2">Bakery<sup><a epub:type="noteref" href="#n1">1</a></sup></th><td>Bread</td></tr>' +
    '<tr><td>Cake</td></tr></table>' +
    '<aside epub:type="footnote" id="n1"><p>Baked in store.</p></aside>';
  for (const noteref of ["after", "inline"] as const) {
    const utterances = await extractUtterances(parseMarkup(html), { format: "plain", interruptions: { noteref } });
    t.deepEqual(utterances.map((u) => u.plain), ["Dept", "Item", "Dept: Bakery", "Baked in store.", "Item: Bread", "Dept: Bakery", "Item: Cake"], noteref);
  }
});

test("a table cell reads its links' and glossrefs' words once, in its value, then what they embed", async (t) => {
  const html =
    '<table><tr><th>Keeper</th><th>Year</th></tr>' +
    '<tr><td>Henry <a href="c.html">Winstanley<span role="doc-pagebreak" id="p3">3</span></a> himself</td>' +
    '<td>1698 <a href="#ad" role="doc-glossref">AD</a></td></tr></table>' +
    '<dl role="doc-glossary"><dt id="ad"><dfn>AD</dfn></dt><dd>Anno Domini.</dd></dl>';
  const utterances = await extractUtterances(parseMarkup(html), { format: "plain" });
  t.deepEqual(utterances.map((u) => u.plain), [
    "Keeper",
    "Year",
    "Keeper: Henry Winstanley himself",
    "Page 3",
    "Year: 1698 AD",
    "AD: Anno Domini.",
    "AD",
    "Anno Domini.",
  ]);
});

test("a page break at the start of a paragraph is read before it", async (t) => {
  const html = '<p><span role="doc-pagebreak" aria-label="5"></span>First sentence. Second.</p>';
  t.deepEqual((await extractUtterances(parseMarkup(html), { format: "plain" })).map((u) => u.plain), ["Page 5", "First sentence. Second."]);
  const sentences = await extractUtterances(parseMarkup(html), { format: "plain", segmentation: { mode: "sentence" } });
  t.deepEqual(sentences.map((u) => u.plain), ["Page 5", "First sentence.", "Second."]);
});

test("a page break at the start of an announced heading is read before its announcement", async (t) => {
  const html = '<h1><span role="doc-pagebreak" aria-label="5"></span>Title here</h1>';
  for (const mode of ["structure", "sentence"] as const) {
    const utterances = await extractUtterances(parseMarkup(html), { format: "plain", contextualize: ["heading1"], segmentation: { mode } });
    t.deepEqual(utterances.map((u) => u.plain), ["Page 5", "Heading level 1.", "Title here"], mode);
  }
});
