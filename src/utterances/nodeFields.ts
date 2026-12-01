import { GuidedNavigationText, type GuidedNavigationObject } from "@readium/shared";
import { isAriaSubstituted, type GndRole } from "@readium/guided-navigation";
import { ssmlAttrEscape } from "@readium/helpers";
import { bindNamespacesInward, parseSsml, ssmlElements, type SsmlElement } from "./ssml.js";
import { breakSpaced, layoutSsml, textReader } from "./plainText.js";
import { nameReplacingRoles } from "./roles.js";

export function nodeRoles(node: GuidedNavigationObject): GndRole[] {
  return node.role ? [...node.role] : [];
}

const unwrappedTexts = new WeakMap<GuidedNavigationText, GuidedNavigationText>();

// `speak`'s content, its `xmlns:*` declarations and `xml:base` moved onto the elements inside.
function speakContent(ssml: string, speak: SsmlElement): string {
  if (speak.selfClosing) return "";
  const bound = bindNamespacesInward(ssml, (element) => element.start === speak.start);
  return bound.slice(speak.start + speak.openTag.length, speak.closeStart + bound.length - ssml.length);
}

interface Edit {
  start: number;
  end: number;
  text: string;
  opens: boolean;
}

// `source` with every `<p>`/`<s>` unwrapped, one declaring `xml:lang` kept as a `<lang>`, and a space where one separated words.
function withoutParagraphsAndSentences(source: string): string {
  const ssml = bindNamespacesInward(source, (element) => element.name === "p" || element.name === "s");
  const edits: Edit[] = [];
  for (const element of ssmlElements(parseSsml(ssml))) {
    if (element.name !== "p" && element.name !== "s") continue;
    const language = element.attrs.get("xml:lang");
    const lang = language === undefined ? undefined : `<lang xml:lang="${ssmlAttrEscape(language)}">`;
    if (element.selfClosing) {
      edits.push({ start: element.start, end: element.end, text: "", opens: false });
      continue;
    }
    edits.push({ start: element.start, end: element.start + element.openTag.length, text: lang ?? "", opens: true });
    edits.push({ start: element.closeStart, end: element.end, text: lang ? "</lang>" : "", opens: false });
  }
  if (!edits.length) return ssml;
  edits.sort((a, b) => a.start - b.start);
  const textIn = textReader(layoutSsml(ssml).pieces);
  let out = "";
  let cursor = 0;
  for (let i = 0; i < edits.length; ) {
    let j = i + 1;
    while (j < edits.length && edits[j].start === edits[j - 1].end) j++;
    const group = edits.slice(i, j);
    out += ssml.slice(cursor, group[0].start);
    const firstOpen = group.findIndex((edit) => edit.opens);
    const [closing, opening] = firstOpen === -1 ? [group, []] : [group.slice(0, firstOpen), group.slice(firstOpen)];
    cursor = group[group.length - 1].end;
    out += closing.map((edit) => edit.text).join("");
    if (breakSpaced(textIn(0, group[0].start), textIn(cursor, ssml.length))) out += " ";
    out += opening.map((edit) => edit.text).join("");
    i = j;
  }
  return out + ssml.slice(cursor);
}

// `text` as spliced into utterances: a root `<speak>` unwrapped, as a `<speak>` can't nest, its `xml:lang` standing for
// the text's language when it declares none; `<p>`/`<s>` unwrapped, as paragraphs are roles and sentences are segmented.
export function nodeText(text: GuidedNavigationText | undefined): GuidedNavigationText | undefined {
  if (!text?.ssml) return text;
  let unwrapped = unwrappedTexts.get(text);
  if (!unwrapped) {
    const flattened = withoutParagraphsAndSentences(text.ssml);
    const roots = parseSsml(flattened).filter((node) => node.kind === "element" || node.text.trim() !== "");
    const speak = roots.length === 1 && roots[0].kind === "element" && roots[0].name === "speak" ? roots[0] : undefined;
    const ssml = speak ? speakContent(flattened, speak) : flattened;
    unwrapped =
      ssml !== text.ssml
        ? new GuidedNavigationText({ plain: text.plain, ssml, language: text.language ?? speak?.attrs.get("xml:lang") })
        : text;
    unwrappedTexts.set(text, unwrapped);
  }
  return unwrapped;
}

const nameReplacingRoleSet: ReadonlySet<GndRole> = new Set(nameReplacingRoles);

// A named link (the only named node without a role) or a node of `nameReplacingRoles`: its name is read in place of its text.
export function nameReplacesText(node: GuidedNavigationObject): boolean {
  if (node.name === undefined) return false;
  const roles = nodeRoles(node);
  return roles.length === 0 || roles.some((role) => nameReplacingRoleSet.has(role));
}

// Text read in place of a node's own: a name replacing its text, or a pagebreak's label, which GND substitutes itself.
export function readsLabel(node: GuidedNavigationObject): boolean {
  return isAriaSubstituted(node) || nameReplacesText(node);
}

// Math markup (MathML or not) can't be voiced reliably, so math is only spoken through its name.
export function spokenText(node: GuidedNavigationObject): GuidedNavigationText | undefined {
  if (nameReplacesText(node)) return new GuidedNavigationText({ plain: node.name, language: node.text?.language });
  return node.role?.has("math") ? undefined : nodeText(node.text);
}

export function nameOf(node: GuidedNavigationObject): string | undefined {
  return node.name;
}

export function descriptionOf(node: GuidedNavigationObject): string | undefined {
  return node.description;
}
