import "../domSetup.js";
import test from "ava";
import { GuidedNavigationObject } from "@readium/shared";
import { parseMarkup } from "@readium/guided-navigation";
import { extractUtterances } from "../../src/utterances/extractUtterances.js";
import type { GndRole } from "@readium/guided-navigation";
import type { ExtractUtterancesOptions } from "../../src/utterances/types.js";

test("a name is read after its node's announcement, before its content", async (t) => {
  const nodes = parseMarkup('<aside epub:type="sidebar" aria-label="Lighthouse facts"><p>The tallest stands 106 m.</p></aside>');
  const utterances = await extractUtterances(nodes, { contextualize: ["aside"] });
  t.deepEqual(utterances.map((u) => u.plain), ["Start of the aside.", "Lighthouse facts", "The tallest stands 106 m.", "End of the aside."]);
});

test("a labelled table row reads its name after its announcement, then its cells", async (t) => {
  const nodes = parseMarkup('<table><tr><th>Item</th><th>Qty</th></tr><tr aria-label="Totals"><td>10</td><td>20</td></tr></table>');
  const unannounced = await extractUtterances(nodes, {});
  t.deepEqual(unannounced.map((u) => u.plain), ["Item", "Qty", "Item: 10", "Qty: 20"]);
  const announced = await extractUtterances(nodes, { contextualize: ["row"] });
  t.deepEqual(announced.map((u) => u.plain), ["Row: 1", "Header:", "Item", "Qty", "Row: 2", "Totals", "Item: 10", "Qty: 20"]);
});

test("a header row is announced by custom row wording with labelled and unlabelled variants", async (t) => {
  const nodes = parseMarkup("<table><tr><th>Item</th><th>Qty</th></tr><tr><td>10</td><td>20</td></tr></table>");
  const contextualization = { contextualizations: { row: { inline: { labelled: "Row {{ count }}: {{ name }}", unlabelled: "Row {{ count }}" } } } };
  const utterances = await extractUtterances(nodes, { contextualize: ["row"], contextualization });
  t.deepEqual(utterances.map((u) => u.plain), ["Row 1", "Header:", "Item", "Qty", "Row 2", "Item: 10", "Qty: 20"]);
});

test("a rowheader spanning rows reads its description only in its first row", async (t) => {
  const nodes = parseMarkup(
    '<table><tr><th>Dept</th><th>Item</th></tr>' +
      '<tr><th scope="row" rowspan="2" aria-describedby="d">Bakery</th><td>Bread</td></tr>' +
      '<tr><td>Cake</td></tr></table>' +
      '<p id="d">Baked in store.</p>',
  );
  const utterances = await extractUtterances(nodes, { contextualize: ["rowheader"] });
  t.deepEqual(utterances.map((u) => u.plain), [
    "Dept", "Item",
    "Dept: Bakery", "Description: Baked in store.", "Item: Bread",
    "Dept: Bakery", "Item: Cake",
    "Baked in store.",
  ]);
});

test("a table head's second row names the columns under it", async (t) => {
  const nodes = parseMarkup(
    '<table><thead><tr><th rowspan="2">Region</th><th colspan="2">2024</th></tr><tr><th>Q1</th><th>Q2</th></tr></thead>' +
      '<tbody><tr><th scope="row">North</th><td>12</td><td>15</td></tr></tbody></table>',
  );
  const utterances = await extractUtterances(nodes, { contextualize: ["row", "cell", "rowheader"] });
  t.deepEqual(utterances.map((u) => u.plain), [
    "Row: 1", "Header:", "Region", "2024",
    "Row: 2", "Header:", "Q1", "Q2",
    "Row: 3", "Region: North", "Q1: 12", "Q2: 15",
  ]);
});

test("a table head header spanning into the next head row is read once", async (t) => {
  const nodes = parseMarkup(
    '<table><thead><tr><th colspan="3">Sales</th></tr><tr><th rowspan="2">Region</th><th colspan="2">2024</th></tr><tr><th>Q1</th><th>Q2</th></tr></thead>' +
      '<tbody><tr><th scope="row">North</th><td>12</td><td>15</td></tr></tbody></table>',
  );
  const utterances = await extractUtterances(nodes, { contextualize: ["row"] });
  t.deepEqual(utterances.map((u) => u.plain), [
    "Row: 1", "Header:", "Sales",
    "Row: 2", "Header:", "Region", "2024",
    "Row: 3", "Header:", "Q1", "Q2",
    "Row: 4", "Region: North", "Q1: 12", "Q2: 15",
  ]);
});

test("a panel group labelled as an image reads its label after its announcement, which drops the image's", async (t) => {
  const nodes = parseMarkup('<div epub:type="panel-group" role="img" aria-label="The lamp flickers, then goes dark."><p epub:type="balloon">Oh no!</p></div>');
  const utterances = await extractUtterances(nodes, { contextualize: ["panelGroup", "image"] });
  t.deepEqual(utterances.map((u) => u.plain), ["Panel group.", "The lamp flickers, then goes dark.", "Oh no!"]);
});

const imageNamed = (name: string) =>
  GuidedNavigationObject.deserializeArray([
    { role: ["paragraph"], text: { plain: "Un texte.", language: "fr" } },
    { role: ["image"], imgref: "a.png", name },
  ])!;

const asideNamed = (name: string) =>
  GuidedNavigationObject.deserializeArray([
    { role: ["aside"], name, children: [{ role: ["paragraph"], text: { plain: "Un texte.", language: "fr" } }] },
  ])!;

const spoken = (utterances: { plain?: string; ssml?: string; language?: string }[]) => utterances.map((u) => [u.plain ?? u.ssml, u.language]);

test("a name is spoken in the content's language", async (t) => {
  t.deepEqual(spoken(await extractUtterances(asideNamed("Un chat"), { contentLanguage: "fr", contextualize: ["aside"] }))[1], ["Un chat", "fr"]);
});

test("a name is spoken in its node's text language", async (t) => {
  const nodes = parseMarkup('<blockquote lang="fr" aria-label="Citation">Le texte.</blockquote>');
  t.deepEqual(spoken(await extractUtterances(nodes, { contentLanguage: "en", contextualize: ["blockquote"] })).slice(1), [["Citation", "fr"], ["Le texte.", "fr"]]);
});

test("with language: always, a description in an announcement is in its node's text language, in a <lang> in SSML", async (t) => {
  const nodes = parseMarkup('<blockquote lang="fr" aria-description="Une remarque">Le texte.</blockquote>');
  const options: ExtractUtterancesOptions = { format: "ssml", contentLanguage: "en", language: "always", contextualize: ["blockquote"] };
  t.deepEqual(spoken(await extractUtterances(nodes, options))[1], ['Description: <lang xml:lang="fr">Une remarque</lang>', "en"]);
});

test("a name printed by a caption is in the caption's language", async (t) => {
  const nodes = parseMarkup('<figure><img src="a.png"><figcaption lang="fr">Un chat</figcaption></figure>');
  const options: ExtractUtterancesOptions = { format: "ssml", contentLanguage: "en", language: "always", contextualize: ["image"] };
  t.deepEqual(spoken(await extractUtterances(nodes, options)), [['Image with a label: <lang xml:lang="fr">Un chat</lang>', "en"]]);
});

test("a name's language follows languageOverrides", async (t) => {
  t.deepEqual(spoken(await extractUtterances(asideNamed("Un chat"), { contentLanguage: "fr", languageOverrides: { fr: "de" }, contextualize: ["aside"] }))[1], ["Un chat", "de"]);
});

test("an announcement holding a name is one utterance in the catalog's language", async (t) => {
  t.deepEqual(spoken(await extractUtterances(imageNamed("Un chat"), { contentLanguage: "fr", contextualize: ["image"] }))[1], ["Image with a label: Un chat", "en"]);
});

test("with language: always, a name in an announcement is in the content's language, in a <lang> in SSML", async (t) => {
  const options: ExtractUtterancesOptions = { contentLanguage: "fr", language: "always", contextualize: ["image"] };
  t.deepEqual(spoken(await extractUtterances(imageNamed("Un chat"), { ...options, format: "ssml" }))[1], ['Image with a label: <lang xml:lang="fr">Un chat</lang>', "en"]);
});

test("with language: always, a name in an announcement is its own utterance in the content's language in plain text", async (t) => {
  const options: ExtractUtterancesOptions = { contentLanguage: "fr", language: "always", contextualize: ["image"] };
  t.deepEqual(spoken(await extractUtterances(imageNamed("Un chat"), options)).slice(1), [["Image with a label:", "en"], ["Un chat", "fr"]]);
});

test("a name in an announcement is escaped in SSML", async (t) => {
  const [, utterance] = await extractUtterances(imageNamed("Chat & chien"), { format: "ssml", contextualize: ["image"] });
  t.is(utterance.ssml, "Image with a label: Chat &amp; chien");
});

test("a table's name printed by its caption highlights the caption's text in the table's announcement", async (t) => {
  const nodes = parseMarkup("<table><caption>Ventes</caption><tr><td>Mars</td></tr></table>", undefined, { textrefs: true });
  const [utterance] = await extractUtterances(nodes, { contextualize: ["table"] });
  t.is(utterance.plain, "Table: Ventes. 1 line. 1 column.");
  t.deepEqual(utterance.offsets, [{ start: 0, end: 6, locate: { cssSelector: "caption", text: { highlight: "Ventes" } } }]);
});

test("a table's name from aria-label, not on the page, highlights nothing in the table's announcement", async (t) => {
  const nodes = parseMarkup('<table aria-label="Ventes"><tr><td>Mars</td></tr></table>', undefined, { textrefs: true });
  const [utterance] = await extractUtterances(nodes, { contextualize: ["table"] });
  t.is(utterance.plain, "Table: Ventes. 1 line. 1 column.");
  t.is(utterance.offsets, undefined);
});

test("an image named by a figcaption holding a note is announced without its name, which the caption reads", async (t) => {
  const nodes = parseMarkup('<figure><img src="a.png"><figcaption>A cat face<a href="#n1" role="doc-noteref">1</a></figcaption></figure><aside id="n1" role="doc-footnote">A note.</aside>');
  const utterances = await extractUtterances(nodes, { contextualize: ["image"] });
  t.deepEqual(utterances.slice(0, 2).map((u) => u.plain), ["Image.", "A cat face"]);
});

test("an image's alt text is read after an announcement worded without its name", async (t) => {
  const nodes = parseMarkup('<p><img src="a.png" alt="A cat face"></p>');
  const contextualization = { contextualizations: { image: { inline: "Picture." } } };
  const utterances = await extractUtterances(nodes, { contextualize: ["image"], contextualization });
  t.deepEqual(utterances.map((u) => u.plain), ["Picture.", "A cat face"]);
});

test("an unnamed aside is not announced by custom wording that only has a labelled variant", async (t) => {
  const nodes = parseMarkup("<aside><p>Body.</p></aside>");
  const contextualization = { shapes: { aside: "inline" as const }, contextualizations: { aside: { inline: { labelled: "Note: {{ name }}" } } } };
  const utterances = await extractUtterances(nodes, { contextualize: ["aside"], contextualization });
  t.deepEqual(utterances.map((u) => u.plain), ["Body."]);
});

test("an aside's name in custom wording is read once, in its announcement", async (t) => {
  const nodes = parseMarkup('<aside aria-label="Tip"><p>Body.</p></aside>');
  const contextualization = { contextualizations: { aside: { block: { start: { labelled: "Aside: {{ name }}.", unlabelled: "Aside." } } } } };
  const utterances = await extractUtterances(nodes, { contextualize: ["aside"], contextualization });
  t.deepEqual(utterances.map((u) => u.plain), ["Aside: Tip.", "Body.", "End of the aside."]);
});

test("an aside's name in custom kind wording is read once, in its announcement", async (t) => {
  const nodes = parseMarkup('<aside aria-label="Tip"><p>Body.</p></aside>');
  const contextualization = { contextualizations: { aside: { kind: { labelled: "{{ name }}." } } } };
  const utterances = await extractUtterances(nodes, { contextualize: ["aside"], contextualization });
  t.deepEqual(utterances.map((u) => u.plain), ["Start of the aside.", "Tip.", "Body.", "End of the aside."]);
});

test("a named footnote read at its noteref reads its name, not its custom kind wording", async (t) => {
  const nodes = parseMarkup(
    '<p>Built in 1698<a epub:type="noteref" href="#n1">1</a>.</p><aside epub:type="footnote" id="n1" aria-label="Sources"><p>Town records.</p></aside>',
  );
  const contextualization = { contextualizations: { footnote: { kind: { labelled: "{{ name }}." } } } };
  const utterances = await extractUtterances(nodes, { format: "plain", contextualize: ["footnote"], contextualization });
  t.deepEqual(utterances.map((u) => u.plain), ["Built in 1698.", "Start of the footnote. Sources Town records. End of the footnote."]);
});

test("custom wording for an entry replaces it whole in any locale", async (t) => {
  const nodes = parseMarkup('<p><img src="a.png" alt="A cat face"></p>');
  const contextualization = { contextualizations: { image: { inline: "Picture: {{ name }}" } } };
  for (const contextualizationLocale of ["en", "fr"]) {
    const utterances = await extractUtterances(nodes, { contextualize: ["image"], contextualizationLocale, contextualization });
    t.deepEqual(utterances.map((u) => u.plain), ["Picture: A cat face"], contextualizationLocale);
  }
});

test("a figcaption naming an image is read after an announcement worded without its name", async (t) => {
  const nodes = parseMarkup('<figure><img src="a.png"><figcaption>A cat face</figcaption></figure>');
  const contextualization = { contextualizations: { image: { inline: "Picture." } } };
  const utterances = await extractUtterances(nodes, { contextualize: ["image"], contextualization });
  t.deepEqual(utterances.map((u) => u.plain), ["Picture.", "A cat face"]);
});

test("a cover labelled by a figcaption with emphasis is announced without its name, which the caption reads", async (t) => {
  const nodes = parseMarkup('<figure role="doc-cover" aria-labelledby="c"><img src="c.png" alt=""><figcaption id="c">Cover <em>art</em></figcaption></figure>');
  const utterances = await extractUtterances(nodes, { contextualize: ["cover"] });
  t.deepEqual(utterances.map((u) => u.plain), ["Cover.", "Cover art"]);
});

test("content declared in languages differing only in case is one language", async (t) => {
  const gnd = GuidedNavigationObject.deserializeArray([
    {
      role: ["paragraph"],
      text: { plain: "Avant cinq après.", ssml: 'Avant <readium:link id="l" /> après.', language: "fr" },
      children: [{ id: "l", role: ["link"], text: { plain: "cinq", language: "FR" } }],
    },
  ])!;
  t.deepEqual(spoken(await extractUtterances(gnd)), [["Avant cinq après.", "fr"]]);
});

function tableNamedByNotedCaption(): GuidedNavigationObject[] {
  return GuidedNavigationObject.deserializeArray([
    {
      role: ["table"],
      name: "Results1",
      children: [
        {
          id: "c",
          role: ["caption"],
          text: { plain: "Results", ssml: 'Results<readium:noteref id="n1" />', language: "en" },
          children: [
            {
              id: "n1",
              role: ["noteref"],
              text: { plain: "1", language: "en" },
              children: [{ role: ["aside", "footnote"], children: [{ role: ["paragraph"], text: { plain: "Source note.", language: "en" } }] }],
            },
          ],
        },
        { role: ["row"], children: [{ role: ["cell"], text: { plain: "A", language: "en" } }] },
      ],
    },
  ])!;
}

for (const contextualize of [[], ["table"]] as GndRole[][]) {
  test(`a table name reading as its caption is ignored, the caption read with its note (contextualize: [${contextualize}])`, async (t) => {
    const texts = (await extractUtterances(tableNamedByNotedCaption(), { contextualize })).map((u) => u.plain);
    t.is(texts.filter((text) => text === "Results").length, 1);
    t.true(texts.includes("Source note."));
  });
}

test("a table name reading as its caption but for whitespace is read once", async (t) => {
  const gnd = GuidedNavigationObject.deserializeArray([
    {
      role: ["table"],
      name: "Team roster",
      children: [
        { role: ["caption"], text: { plain: "\n  Team   roster\n", language: "en" } },
        { role: ["row"], children: [{ role: ["cell"], text: { plain: "Ann", language: "en" } }] },
      ],
    },
  ])!;
  const texts = (await extractUtterances(gnd)).map((u) => u.plain?.replace(/\s+/g, " ").trim());
  t.is(texts.filter((text) => text === "Team roster").length, 1);
});

test("a table name reading as a caption with a language change is ignored, the caption read with it", async (t) => {
  const gnd = GuidedNavigationObject.deserializeArray([
    {
      role: ["table"],
      name: "Results finaux",
      children: [
        { role: ["caption"], text: { ssml: 'Results <lang xml:lang="fr">finaux</lang>', language: "en" } },
        { role: ["row"], children: [{ role: ["cell"], text: { plain: "A", language: "en" } }] },
      ],
    },
  ])!;
  const utterances = await extractUtterances(gnd, { format: "ssml", language: "always" });
  t.true(utterances.some((u) => u.ssml?.includes('<lang xml:lang="fr">finaux</lang>')));
  t.is(utterances.filter((u) => u.ssml?.includes("Results")).length, 1);
});

test("a table caption holding an icon font character and a link is read once", async (t) => {
  const nodes = parseMarkup(
    '<table><caption><span class="icon"></span> Team roster, see <a href="#notes">notes</a></caption>' +
      "<tr><th>Name</th></tr><tr><td>Ann</td></tr></table>",
  );
  const texts = (await extractUtterances(nodes, { contextualize: ["table"] })).map((u) => u.plain ?? "");
  t.is(texts.filter((text) => text.includes("Team roster")).length, 1);
});
