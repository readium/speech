import "../domSetup.js";
import test from "ava";
import { GuidedNavigationObject, TABLE_ROWSPAN } from "@readium/shared";
import { parseMarkup } from "@readium/guided-navigation";
import { extractUtterances } from "../../src/utterances/extractUtterances.js";

const html =
  '<p>Text with a note<a epub:type="noteref" href="#n1">1</a>.</p>' +
  '<aside epub:type="footnote" id="n1"><p>The note.</p></aside>' +
  "<aside><p>A sidebar.</p></aside>";

async function plain(skip: ("aside" | "footnote" | "noteref")[]): Promise<(string | undefined)[]> {
  const utterances = await extractUtterances(parseMarkup(html), { format: "plain", skip });
  return utterances.map((u) => u.plain);
}

test("skipping aside still speaks a footnote aside, which drops its aside role", async (t) => {
  t.deepEqual(await plain(["aside"]), ["Text with a note.", "The note."]);
});

test("skipping footnote and noteref skips the note, not the sidebar", async (t) => {
  t.deepEqual(await plain(["footnote", "noteref"]), ["Text with a note.", "A sidebar."]);
});

// Highly unlikely from HTML, which hardly puts a second role on a `<tr>`: this takes a GND written that way.
test("a rowheader spanning down from a skipped row is still read in the rows below", async (t) => {
  const text = (plain: string) => ({ language: "en", plain });
  const nodes = GuidedNavigationObject.deserializeArray([
    {
      role: ["table"],
      children: [
        {
          role: ["row", "aside"],
          children: [
            { role: ["rowheader"], text: text("Bakery"), [TABLE_ROWSPAN]: 2 },
            { role: ["cell"], text: text("Bread") },
          ],
        },
        { role: ["row"], children: [{ role: ["cell"], text: text("Cake") }] },
      ],
    },
  ])!;
  const read = await extractUtterances(nodes, { format: "plain" });
  t.deepEqual(read.map((u) => u.plain), ["Bakery", "Bread", "Bakery", "Cake"]);
  const skipped = await extractUtterances(nodes, { format: "plain", skip: ["aside"] });
  t.deepEqual(skipped.map((u) => u.plain), ["Bakery", "Cake"]);
});

test("skipping rowheader drops a spanning rowheader from every row it spans", async (t) => {
  const utterances = await extractUtterances(
    parseMarkup('<table><tr><th scope="row" rowspan="2">Bakery</th><td>Bread</td></tr><tr><td>Cake</td></tr></table>'),
    { format: "plain", skip: ["rowheader"] },
  );
  t.deepEqual(utterances.map((u) => u.plain), ["Bread", "Cake"]);
});
