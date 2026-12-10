import { DecorationController as za, DirectCommsChannel as ja, Decorator as Ba } from "@readium/decorator";
export * from "@readium/decorator";
import { LocatorText as Da, LocatorLocations as Fa, Locator as _a, GuidedNavigationText as $a, getColspan as Ga, getRowspan as Ha } from "@readium/shared";
import { Locator as ru, LocatorLocations as ou, LocatorText as lu } from "@readium/shared";
import { ssmlTextEscape as ue, ssmlAttrEscape as Qe, startsWithBindingPunct as It, BINDING_PUNCT_CLASS as Ie } from "@readium/helpers";
import { DROPPED as Hs, droppedMask as qa, decodeTextref as rs, combineDomRangeTextrefs as Ka } from "@readium/guided-navigation";
import Wa from "i18next";
import { DomRange as Qa, DomRangePoint as os } from "@readium/shared/html";
const O = (n) => {
  if (!n) return ["", void 0];
  const e = n.replace(/_/g, "-");
  try {
    const t = new Intl.Locale(e);
    return [
      t.language.toLowerCase(),
      t.region?.toUpperCase()
    ];
  } catch {
    const t = e.split("-");
    return [
      t[0].toLowerCase(),
      t[1]?.toUpperCase()
    ];
  }
}, Ja = (n, e) => {
  const t = e.toLowerCase().replace(/_/g, "-"), [s] = O(e), i = Object.entries(n);
  for (const a of [t, s]) {
    const r = i.find(([o]) => o.toLowerCase().replace(/_/g, "-") === a);
    if (r) return r[1];
  }
}, qs = (n, e) => {
  const t = e.toLowerCase().replace(/_/g, "-"), [s] = O(e);
  let i;
  for (const a of [s, t])
    for (const [r, o] of Object.entries(n))
      r.toLowerCase().replace(/_/g, "-") === a && (i ??= /* @__PURE__ */ new Set(), o.forEach((l) => i.add(l)));
  return i && [...i];
}, Ae = {
  cmn: "cmn",
  "cmn-CN": "cmn-CN",
  "cmn-TW": "cmn-TW",
  zh: "cmn",
  "zh-CN": "cmn-CN",
  "zh-TW": "cmn-TW",
  yue: "yue",
  "yue-HK": "yue-HK",
  "zh-HK": "yue-HK",
  wuu: "wuu",
  "wuu-CN": "wuu-CN"
}, x = (n) => {
  if (!n) return "";
  const e = (a) => {
    if (!/\w{2,3}-\w{2,3}/.test(a)) return a;
    const [r, o] = a.split("-");
    return `${r}-${o.toUpperCase()}`;
  }, t = n.toLowerCase().replace(/_/g, "-"), s = e(t), i = e(t.split("-").filter((a, r) => r === 0 || !/^[a-z]{4}$/.test(a)).join("-"));
  return Ae[s] || Ae[i] || s;
}, Y = (n) => x(n).split("-")[0], X = {
  ar: {
    defaultRegion: "SA",
    availableRegions: [
      "001",
      "AE",
      "AS",
      "BH",
      "DZ",
      "EG",
      "IQ",
      "JO",
      "KW",
      "LB",
      "LY",
      "MA",
      "OM",
      "QA",
      "SA",
      "SY",
      "TN",
      "YE"
    ],
    testUtterance: "مرحبًا، اسمي {name} وأنا صوت عربي."
  },
  bg: {
    defaultRegion: "BG",
    availableRegions: [
      "BG"
    ],
    testUtterance: "Здравейте, казвам се {name} и съм български глас."
  },
  bho: {
    defaultRegion: "IN",
    availableRegions: [
      "IN"
    ],
    testUtterance: "नमस्कार, हमार नाम {name} ह आ हम भोजपुरी आवाज हईं"
  },
  bn: {
    defaultRegion: "IN",
    availableRegions: [
      "BD",
      "IN"
    ],
    testUtterance: "হ্যালো, আমার নাম {name} এবং আমি একজন বাংলা ভয়েস।"
  },
  ca: {
    defaultRegion: "ES",
    availableRegions: [
      "ES"
    ],
    testUtterance: "Hola, em dic {name} i sóc una veu catalana"
  },
  cmn: {
    defaultRegion: "CN",
    availableRegions: [
      "CN",
      "CTW",
      "TW"
    ],
    testUtterance: "你好，我的名字是 {name}，我是普通话配音。"
  },
  cs: {
    defaultRegion: "CZ",
    availableRegions: [
      "CZ"
    ],
    testUtterance: "Dobrý den, jmenuji se {name} a jsem český hlas."
  },
  da: {
    defaultRegion: "DK",
    availableRegions: [
      "DK"
    ],
    testUtterance: "Hej, mit navn er {name} og jeg er en dansk stemme."
  },
  de: {
    defaultRegion: "DE",
    availableRegions: [
      "AT",
      "CH",
      "DE"
    ],
    testUtterance: "Hallo, mein Name ist {name} und ich bin eine deutsche Stimme."
  },
  el: {
    defaultRegion: "GR",
    availableRegions: [
      "GR"
    ],
    testUtterance: "Γεια σας, με λένε {name} και είμαι ελληνική φωνή."
  },
  en: {
    defaultRegion: "US",
    availableRegions: [
      "AU",
      "CA",
      "GB",
      "HK",
      "IE",
      "IN",
      "KE",
      "NG",
      "NZ",
      "PH",
      "SG",
      "TZ",
      "US",
      "ZA"
    ],
    testUtterance: "Hello, my name is {name} and I am an English voice."
  },
  es: {
    defaultRegion: "ES",
    availableRegions: [
      "AR",
      "BO",
      "CL",
      "CO",
      "CR",
      "CU",
      "DO",
      "EC",
      "ES",
      "GQ",
      "GT",
      "HN",
      "MX",
      "NI",
      "PA",
      "PE",
      "PR",
      "PY",
      "SV",
      "US",
      "UY",
      "VE"
    ],
    testUtterance: "Hola, mi nombre es {name} y soy una voz española."
  },
  eu: {
    defaultRegion: "ES",
    availableRegions: [
      "ES"
    ],
    testUtterance: "Kaixo, nire izena {name} da eta euskal ahotsa naiz."
  },
  fa: {
    defaultRegion: "IR",
    availableRegions: [
      "IR"
    ],
    testUtterance: "سلام اسم من {name} و صدای فارسی هستم"
  },
  fi: {
    defaultRegion: "FI",
    availableRegions: [
      "FI"
    ],
    testUtterance: "Hei, nimeni on {name} ja olen suomalainen ääni."
  },
  fr: {
    defaultRegion: "FR",
    availableRegions: [
      "BE",
      "CA",
      "CH",
      "FR"
    ],
    testUtterance: "Bonjour, mon nom est {name} et je suis une voix française."
  },
  gl: {
    defaultRegion: "ES",
    availableRegions: [
      "ES"
    ],
    testUtterance: "Ola, chámome {name} e son unha voz galega."
  },
  he: {
    defaultRegion: "IL",
    availableRegions: [
      "IL"
    ],
    testUtterance: "שלום, שמי {name} ואני קול עברי."
  },
  hi: {
    defaultRegion: "IN",
    availableRegions: [
      "IN"
    ],
    testUtterance: "नमस्कार, मेरा नाम {name} है और मैं एक हिंदी आवाज़ हूँ।"
  },
  hr: {
    defaultRegion: "HR",
    availableRegions: [
      "HR"
    ],
    testUtterance: "Pozdrav, ja sam {name} i hrvatski sam glas."
  },
  hu: {
    defaultRegion: "HU",
    availableRegions: [
      "HU"
    ],
    testUtterance: "Helló, a nevem {name} és magyar hangú vagyok."
  },
  id: {
    defaultRegion: "ID",
    availableRegions: [
      "ID"
    ],
    testUtterance: "Halo, nama saya {name} dan saya suara Indonesia."
  },
  it: {
    defaultRegion: "IT",
    availableRegions: [
      "IT"
    ],
    testUtterance: "Ciao, mi chiamo {name} e sono una voce italiana."
  },
  ja: {
    defaultRegion: "JP",
    availableRegions: [
      "JP"
    ],
    testUtterance: "こんにちは。私の名前は{name}で、日本語の声を担当しています。"
  },
  kk: {
    defaultRegion: "KZ",
    availableRegions: [
      "KZ"
    ],
    testUtterance: "Сәлеметсіз бе, менің атым {name} және мен қазақ дауыстымын."
  },
  kn: {
    defaultRegion: "IN",
    availableRegions: [
      "IN"
    ],
    testUtterance: "ಹಲೋ, ನನ್ನ ಹೆಸರು {name} ಮತ್ತು ನಾನು ಕನ್ನಡ ಧ್ವನಿ."
  },
  ko: {
    defaultRegion: "KR",
    availableRegions: [
      "KR"
    ],
    testUtterance: "안녕하세요, 저는 {name}이고 한국어 음성입니다."
  },
  mr: {
    defaultRegion: "IN",
    availableRegions: [
      "IN"
    ],
    testUtterance: "नमस्कार, माझे नाव {name} आहे आणि मी एक मराठी आवाज आहे."
  },
  ms: {
    defaultRegion: "MY",
    availableRegions: [
      "MY"
    ],
    testUtterance: "Hello, nama saya {name} dan saya suara Melayu."
  },
  nb: {
    defaultRegion: "NO",
    availableRegions: [
      "NO"
    ],
    testUtterance: "Hei, jeg heter {name} og er en norsk stemme."
  },
  nl: {
    defaultRegion: "NL",
    availableRegions: [
      "BE",
      "NL"
    ],
    testUtterance: "Hallo, mijn naam is {name} en ik ben een Nederlandse stem."
  },
  pl: {
    defaultRegion: "PL",
    availableRegions: [
      "PL"
    ],
    testUtterance: "Cześć, nazywam się {name} i mam polski głos."
  },
  pt: {
    defaultRegion: "BR",
    availableRegions: [
      "BR",
      "PT"
    ],
    testUtterance: "Olá, o meu nome é {name} e sou uma voz portuguesa."
  },
  ro: {
    defaultRegion: "RO",
    availableRegions: [
      "RO"
    ],
    testUtterance: "Buna ziua, ma numesc {name} si sunt o voce romaneasca."
  },
  ru: {
    defaultRegion: "RU",
    availableRegions: [
      "RU"
    ],
    testUtterance: "Здравствуйте, меня зовут {name} и я русский голос."
  },
  sk: {
    defaultRegion: "SK",
    availableRegions: [
      "SK"
    ],
    testUtterance: "Dobrý deň, volám sa {name} a som slovenský hlas."
  },
  sl: {
    defaultRegion: "SI",
    availableRegions: [
      "SI"
    ],
    testUtterance: "Pozdravljeni, moje ime je {name} in sem slovenski glas."
  },
  sv: {
    defaultRegion: "SE",
    availableRegions: [
      "SE"
    ],
    testUtterance: "Hej, jag heter {name} och jag är en svensk röst."
  },
  ta: {
    defaultRegion: "IN",
    availableRegions: [
      "IN",
      "LK",
      "MY",
      "SG"
    ],
    testUtterance: "வணக்கம், என் பெயர் {name} மற்றும் நான் ஒரு தமிழ் குரல்"
  },
  te: {
    defaultRegion: "IN",
    availableRegions: [
      "IN"
    ],
    testUtterance: "హలో, నా పేరు {name} మరియు నేను తెలుగు వాణిని."
  },
  th: {
    defaultRegion: "TH",
    availableRegions: [
      "TH"
    ],
    testUtterance: "สวัสดีค่ะ ฉันชื่อ {name} และฉันเป็นคนมีเสียงภาษาไทย"
  },
  tr: {
    defaultRegion: "TR",
    availableRegions: [
      "TR"
    ],
    testUtterance: "Merhaba, adım {name} ve Türk sesiyim."
  },
  uk: {
    defaultRegion: "UA",
    availableRegions: [
      "UA"
    ],
    testUtterance: "Здравствуйте, меня зовут {name} и я украинский голос."
  },
  vi: {
    defaultRegion: "VN",
    availableRegions: [
      "VN"
    ],
    testUtterance: "Xin chào, tôi tên là {name} và tôi là giọng nói tiếng Việt."
  },
  wuu: {
    defaultRegion: "CN",
    availableRegions: [
      "CN"
    ],
    testUtterance: "你好，我的名字是 {name}，我是吴语配音。"
  },
  yue: {
    defaultRegion: "HK",
    availableRegions: [
      "HK"
    ],
    testUtterance: "你好，我叫 {name}，係越中文聲。"
  }
}, qt = /* @__PURE__ */ new Map(), Za = /* @__PURE__ */ Object.assign({ "../../json/ar.json": () => import("./ar-BGKtJRyt.js"), "../../json/bg.json": () => import("./bg-D9Q1JriY.js"), "../../json/bho.json": () => import("./bho-CpuLBMN3.js"), "../../json/bn.json": () => import("./bn-Bpn_lzoe.js"), "../../json/ca.json": () => import("./ca-5hzouNcE.js"), "../../json/cmn.json": () => import("./cmn-DlnYMCd8.js"), "../../json/cs.json": () => import("./cs-CDpMkMNO.js"), "../../json/da.json": () => import("./da-XWCfWAwB.js"), "../../json/de.json": () => import("./de-DU0USiOh.js"), "../../json/el.json": () => import("./el-ClBwbIAW.js"), "../../json/en.json": () => import("./en-l3wcpTw3.js"), "../../json/es.json": () => import("./es-DwOFJY07.js"), "../../json/eu.json": () => import("./eu-DxWirHU-.js"), "../../json/fa.json": () => import("./fa-Ml9KtIw1.js"), "../../json/fi.json": () => import("./fi-Dk-5Fhhl.js"), "../../json/fr.json": () => import("./fr-MfhjukJ4.js"), "../../json/gl.json": () => import("./gl-DwtzWds9.js"), "../../json/he.json": () => import("./he-CfajFNE_.js"), "../../json/hi.json": () => import("./hi-pv2ttBoh.js"), "../../json/hr.json": () => import("./hr-MRApcEKR.js"), "../../json/hu.json": () => import("./hu-DGRDZdHH.js"), "../../json/id.json": () => import("./id-DZUuUiTG.js"), "../../json/it.json": () => import("./it-DJUYnjyj.js"), "../../json/ja.json": () => import("./ja-BpFcZRMu.js"), "../../json/kk.json": () => import("./kk-C480t1iH.js"), "../../json/kn.json": () => import("./kn-BVqs26qv.js"), "../../json/ko.json": () => import("./ko-TNoPZd6N.js"), "../../json/mr.json": () => import("./mr-DstAHTvT.js"), "../../json/ms.json": () => import("./ms-BceBSD-j.js"), "../../json/nb.json": () => import("./nb-CwPbwG-i.js"), "../../json/nl.json": () => import("./nl-BmW-Dmw5.js"), "../../json/pl.json": () => import("./pl-CH8qoDu8.js"), "../../json/pt.json": () => import("./pt-CjCENn24.js"), "../../json/ro.json": () => import("./ro-BlJN7qkA.js"), "../../json/ru.json": () => import("./ru-udzq1D5e.js"), "../../json/sk.json": () => import("./sk-VAEHsTWJ.js"), "../../json/sl.json": () => import("./sl-DaZQ1gp0.js"), "../../json/sv.json": () => import("./sv-CicHwXe4.js"), "../../json/ta.json": () => import("./ta-CvpRY89g.js"), "../../json/te.json": () => import("./te-D5TcdW9V.js"), "../../json/th.json": () => import("./th-CYakoFVa.js"), "../../json/tr.json": () => import("./tr-BfYrcAz7.js"), "../../json/uk.json": () => import("./uk-BVs6lQbX.js"), "../../json/vi.json": () => import("./vi-DP1xN9KL.js"), "../../json/wuu.json": () => import("./wuu-C6uQvT6g.js"), "../../json/yue.json": () => import("./yue-C8kEWdfv.js") });
async function Ya(n) {
  try {
    const e = n.split("-")[0], t = Za[`../../json/${e}.json`];
    if (!t)
      throw new Error(`No voice data found for language: ${n}`);
    const i = (await t()).default;
    return {
      ...i,
      voices: i.voices.map(tr)
    };
  } catch (e) {
    return console.warn(`Failed to load voice data for ${n}:`, e), {
      language: n,
      defaultRegion: "",
      testUtterance: "",
      voices: []
    };
  }
}
function ls(n) {
  return qt.has(n) || qt.set(n, Ya(n)), qt.get(n);
}
const Xa = ["veryLow", "low", "normal", "high", "veryHigh"], er = ["android", "apple"], tr = (n) => ({
  ...n,
  quality: n.quality?.filter((e) => Xa.includes(e)),
  localizedName: n.localizedName && er.includes(n.localizedName) ? n.localizedName : void 0
}), en = async (n) => {
  if (!n) return [];
  try {
    const e = x(n);
    try {
      const s = await ls(e);
      if (s?.voices?.length)
        return s.voices;
    } catch (s) {
      console.warn(`Failed to load voices for ${e}:`, s);
    }
    const [t] = O(e);
    if (t !== e)
      try {
        const s = await ls(t);
        if (s?.voices?.length)
          return s.voices;
      } catch (s) {
        console.warn(`Failed to load voices for base language ${t}:`, s);
      }
    return [];
  } catch (e) {
    return console.error(`Error in getVoices for ${n}:`, e), [];
  }
}, tn = (n, e) => {
  try {
    return new Intl.DisplayNames(
      e ? [e] : [],
      { type: "language", languageDisplay: "standard" }
    ).of(n) || n.toUpperCase();
  } catch {
    return n.toUpperCase();
  }
}, cs = (n) => {
  if (!n) return "";
  try {
    const e = x(n), t = X[e];
    if (t?.testUtterance)
      return t.testUtterance;
    if (e in Ae) {
      const i = Ae[e];
      if (i && X[i]?.testUtterance)
        return X[i].testUtterance;
    }
    const [s] = O(e);
    return s !== e && X[s]?.testUtterance ? X[s].testUtterance : "";
  } catch (e) {
    return console.error(`Error in getTestUtterance for ${n}:`, e), "";
  }
}, Pt = (n) => {
  if (!n) return "";
  try {
    const e = x(n), t = X[e];
    if (t?.defaultRegion)
      return `${e}-${t.defaultRegion}`;
    if (e in Ae) {
      const i = Ae[e];
      if (i) {
        const a = X[i];
        if (a?.defaultRegion)
          return `${i}-${a.defaultRegion}`;
      }
    }
    const [s] = O(e);
    if (s !== e) {
      const i = X[s];
      if (i?.defaultRegion)
        return `${s}-${i.defaultRegion}`;
    }
    return "";
  } catch (e) {
    return console.error(`Failed to get default region for ${n}:`, e), "";
  }
}, At = (n) => {
  if (!n?.length) return [];
  const e = /* @__PURE__ */ new Set(), t = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
  for (const [i, a] of n.entries()) {
    if (!a) continue;
    const r = x(a), [o, l] = O(r);
    l && (e.add(l), s.has(l) || s.set(l, i)), t.has(o) || t.set(o, /* @__PURE__ */ new Set()), l && t.get(o).add(l);
  }
  return Array.from(t.entries()).map(([i, a]) => {
    const r = new Set(
      X[i]?.availableRegions || []
    ), o = Array.from(a), l = Array.from(e).filter(
      (u) => r.has(u) && !o.includes(u)
    ), c = Array.from(/* @__PURE__ */ new Set([...o, ...l])).sort((u, h) => {
      const d = s.get(u) ?? Number.MAX_SAFE_INTEGER, f = s.get(h) ?? Number.MAX_SAFE_INTEGER;
      return d - f;
    });
    if (c.length === 0) {
      const u = Pt(i), [, h] = O(u);
      h && c.push(h);
    }
    return {
      baseLang: i,
      regions: c
    };
  });
}, De = (n) => n.controls?.boundary !== !1, En = (n, e) => {
  const t = n.filter(e);
  return t.length > 0 ? t : n;
}, xe = async (n) => {
  const e = /* @__PURE__ */ new Map();
  for (const s of n) {
    if (s.source !== "json") continue;
    const [i] = O(s.language);
    e.has(i) || e.set(i, []), e.get(i).push(s);
  }
  const t = /* @__PURE__ */ new Map();
  for (const [s, i] of e.entries()) {
    const a = /* @__PURE__ */ new Map(), r = await en(s), o = /* @__PURE__ */ new Map();
    r.forEach((l, c) => {
      o.set(l.name.toLowerCase(), c), l.altNames?.forEach((u) => {
        o.set(u.toLowerCase(), c);
      });
    });
    for (const l of i) {
      const c = l.name.toLowerCase(), u = o.get(c);
      u !== void 0 && a.set(l.name, u);
    }
    a.size > 0 && t.set(s, a);
  }
  return t;
}, nr = {
  veryLow: 1,
  low: 2,
  normal: 3,
  high: 4,
  veryHigh: 5
}, lt = (n) => n ? nr[n] ?? 0 : 0, fe = (n, e, t, s) => {
  const i = lt(n.quality), a = lt(e.quality);
  if (t && s && n.source === "json" && e.source === "json") {
    const r = t.get(s);
    if (r) {
      const o = r.get(n.name), l = r.get(e.name);
      if (o !== void 0 && l !== void 0)
        return o - l;
    }
  }
  return a !== i ? a - i : n.name.localeCompare(e.name);
}, xt = (n, e) => {
  const t = new Map(e.map((a) => [a.baseLang, a])), s = /* @__PURE__ */ new Map(), i = [];
  for (const a of n) {
    const [r] = O(a.language);
    t.get(r) ? (s.has(r) || s.set(r, []), s.get(r).push(a)) : i.push(a);
  }
  return { voicesByLang: s, otherLangVoices: i };
}, Ks = (n, e, t, s) => {
  const [, i] = O(n.language), [, a] = O(e.language), r = i && t.regions.includes(i), o = a && t.regions.includes(a);
  if (r && o) {
    const d = t.regions.indexOf(i), f = t.regions.indexOf(a);
    return d === f ? fe(n, e, s, t.baseLang) : d - f;
  }
  if (r) return -1;
  if (o) return 1;
  const l = Pt(t.baseLang), [, c] = O(l), u = !!c && i === c, h = !!c && a === c;
  if (u && !h) return -1;
  if (!u && h) return 1;
  if (i && a) {
    const d = i.localeCompare(a);
    return d !== 0 ? d : fe(n, e, s, t.baseLang);
  }
  return i ? -1 : a ? 1 : fe(n, e, s, t.baseLang);
}, sr = async (n, e, t) => {
  const s = t ?? await xe(n);
  n.sort((i, a) => Ks(i, a, e, s));
}, Ws = (n, e, t) => {
  const [s] = O(n.language), [i] = O(e.language), a = tn(s).toLowerCase(), r = tn(i).toLowerCase(), o = a.localeCompare(r);
  if (o !== 0)
    return o;
  if (s === i) {
    const l = Pt(s), [, c] = O(n.language), [, u] = O(e.language), h = l && c === l.split("-")[1], d = l && u === l.split("-")[1];
    if (h && !d) return -1;
    if (!h && d) return 1;
    if (c && u) {
      const f = c.localeCompare(u);
      if (f !== 0)
        return f;
    }
    return c && !u ? -1 : !c && u ? 1 : fe(n, e, t, s);
  }
  return fe(n, e, t, s);
}, nn = async (n, e) => {
  const t = e ?? await xe(n);
  n.sort((s, i) => Ws(s, i, t));
}, Qs = async (n, e) => {
  if (!e?.length) return [];
  const t = At(n || []), { voicesByLang: s, otherLangVoices: i } = xt(e, t), a = await xe(e), r = [];
  for (const o of t) {
    const l = s.get(o.baseLang);
    l && (await sr(l, o, a), r.push(...l));
  }
  return await nn(i, a), r.push(...i), r;
}, Js = async (n, e) => {
  if (!e.length) return null;
  const [t] = At([n]), { voicesByLang: s, otherLangVoices: i } = xt(e, [t]), a = s.get(t.baseLang), r = a?.length ? a : i, o = await xe(e), l = a?.length ? (c, u) => Ks(c, u, t, o) : (c, u) => Ws(c, u, o);
  return r.reduce((c, u) => l(u, c) < 0 ? u : c);
}, sn = (n) => n === "json" ? "browser" : n, ir = (n, e) => En(n, (t) => sn(t.source) === sn(e)), Zs = (n, e) => En(n, (t) => De(t) === e), ar = [{ name: "Albert", nativeID: ["com.apple.speech.synthesis.voice.Albert"], note: "This novelty voice is part of a pack preloaded by Apple.", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Bad News", nativeID: ["com.apple.speech.synthesis.voice.BadNews"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Mauvaises nouvelles", "Malas noticias", "Brutte notizie"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Bahh", nativeID: ["com.apple.speech.synthesis.voice.Bahh"], note: "This novelty voice is part of a pack preloaded by Apple.", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Bells", nativeID: ["com.apple.speech.synthesis.voice.Bells"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Cloches", "Campanas", "Campane"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Boing", nativeID: ["com.apple.speech.synthesis.voice.Boing"], note: "This novelty voice is part of a pack preloaded by Apple.", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Bubbles", nativeID: ["com.apple.speech.synthesis.voice.Bubbles"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Bulles", "Burbujas", "Bollicine"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Cellos", nativeID: ["com.apple.speech.synthesis.voice.Cellos"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Violoncelles", "Violonchelos", "Violoncelli"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Good News", nativeID: ["com.apple.speech.synthesis.voice.GoodNews"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Bonnes nouvelles", "Buenas noticias", "Buone notizie"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Jester", nativeID: ["com.apple.speech.synthesis.voice.Hysterical"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Bouffon", "Bufón", "Giullare"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Organ", nativeID: ["com.apple.speech.synthesis.voice.Organ"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Orgue", "Órgano", "Organo"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Superstar", nativeID: ["com.apple.speech.synthesis.voice.Princess"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Superestrella"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Trinoids", nativeID: ["com.apple.speech.synthesis.voice.Trinoids"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Trinoïdes"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Whisper", nativeID: ["com.apple.speech.synthesis.voice.Whisper"], note: "This novelty voice is part of a pack preloaded by Apple.", altNames: ["Murmure", "Susurro", "Sussurro"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Wobble", nativeID: ["com.apple.speech.synthesis.voice.Deranged"], note: "This novelty voice is part of a pack preloaded by Apple.", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Zarvox", nativeID: ["com.apple.speech.synthesis.voice.Zarvox"], note: "This novelty voice is part of a pack preloaded by Apple.", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }], rr = {
  voices: ar
}, or = [{ name: "Eddy", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Flo", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Grandma", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Grandpa", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Jacques", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Reed", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Rocko", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Sandy", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Shelley", localizedName: "apple", note: "Eloquence voices are preloaded by default on Apple devices.", language: "en-US", otherLanguages: ["en-GB", "de-DE", "fr-FR", "fr-CA", "es-ES", "es-MX", "fi-FI", "it-IT", "ja-JP", "ko-KR", "pt-BR", "zh-CN", "zh-HK"], os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Fred", language: "en-US", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Junior", language: "en-US", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Kathy", language: "en-US", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "Ralph", language: "en-US", os: ["macOS", "iOS", "iPadOS"], preloaded: !0 }, { name: "eSpeak Arabic", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ar", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Bulgarian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "bg", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Bengali", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "bn", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Catalan", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ca", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Chinese (Mandarin, latin as English)", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "cmn", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Czech", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "cs", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Danish", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "da", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak German", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "de", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Greek", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "el", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Spanish (Spain)", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "es", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Estonian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "et", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Finnish", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "fi", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Gujarati", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "gu", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Croatian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "hr", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Hungarian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "hu", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Indonesian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "id", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Italian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "it", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Kannada", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "kn", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Korean", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ko", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Lithuanian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "lt", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Latvian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "lv", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Malayalm", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ml", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Marathi", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "mr", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Malay", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ms", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Norwegian Bokmål", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "nb", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Polish", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "pl", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Portuguese (Brazil)", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "pt-br", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Romanian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ro", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Russian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ru", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Slovak", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "sk", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Slovenian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "sl", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Serbian", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "sv", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Swedish", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "sv", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Swahili", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "sw", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Tamil", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "ta", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Telugu", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "te", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Turkish", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "tr", os: ["ChromeOS"], preloaded: !0 }, { name: "eSpeak Vietnamese (Northern)", note: "eSpeak voices are preloaded by default on Chrome OS.", language: "vi", os: ["ChromeOS"], preloaded: !0 }], lr = {
  voices: or
}, cr = rr, ur = lr, an = (n, e) => cr.voices.some(
  (t) => n.includes(t.name) || e && t.nativeID?.some((s) => e.includes(s)) || t.altNames?.some((s) => n.includes(s))
), rn = (n, e) => ur.voices.some(
  (t) => n.includes(t.name)
) || e === "veryLow", on = (n) => n?.length ? n.filter((e) => !(e.isNovelty || an(e.name, e.voiceURI))) : [], ln = (n) => n?.length ? n.filter((e) => !rn(e.name, e.quality)) : [], hr = (n, e) => {
  const t = (Array.isArray(e) ? e : [e]).map(Y);
  return n.filter((s) => [s.language, s.altLanguage].some((i) => !!i && t.includes(Y(i))));
}, dr = { ar: { normal: "محسن", high: "استثنائي" }, ca: { normal: "millorada", high: "prèmium" }, "cmn-CN": { normal: "优化音质", high: "高音质" }, "cmn-TW": { normal: "增強音質", high: "高音質" }, cs: { normal: "vylepšená verze", high: "prémiový" }, da: { normal: "forbedret", high: "høj kvalitet" }, de: { normal: "erweitert", high: "premium" }, el: { normal: "βελτιωμένη", high: "υψηλής ποιότητας" }, en: { normal: "Enhanced", high: "Premium" }, es: { normal: "mejorada", high: "premium" }, fi: { normal: "parannettu", high: "korkealaatuinen" }, fr: { normal: "premium", high: "de qualité" }, he: { normal: "משופר", high: "פרימיום" }, hi: { normal: "बेहतर", high: "प्रीमियम" }, hr: { normal: "poboljšani", high: "vrhunski" }, hu: { normal: "továbbfejlesztett", high: "prémium" }, id: { normal: "Ditingkatkan", high: "Premium" }, it: { normal: "ottimizzata", high: "premium" }, ja: { normal: "拡張", high: "プレミアム" }, ko: { normal: "고품질", high: "프리미엄" }, ms: { normal: "Dipertingkat", high: "Premium" }, nb: { normal: "forbedret", high: "premium" }, nl: { normal: "verbeterd", high: "premium" }, pl: { normal: "rozszerzony", high: "premium" }, pt: { normal: "melhorada", high: "premium" }, ro: { normal: "îmbunătățită", high: "premium" }, ru: { normal: "улучшенный", high: "высшее качество" }, sk: { normal: "vylepšený", high: "prémiový" }, sl: { normal: "izboljšano", high: "prvovrsten" }, sv: { normal: "förbättrad", high: "premium" }, th: { normal: "คุณภาพสูง", high: "คุณภาพสูง" }, tr: { normal: "Geliştirilmiş", high: "Yüksek Kaliteli" }, uk: { normal: "вдосконалений", high: "високої якості" }, vi: { normal: "Nâng cao", high: "Cao cấp" } }, fr = {
  quality: dr
}, cn = {
  apple: fr.quality
  // android: androidQualities.quality
}, gr = (n, e, t) => {
  if (!n) return;
  const s = Array.isArray(t) ? t : t ? [t] : [];
  for (const i of s)
    if (i && cn[i]) {
      const a = cn[i], r = O(e)[0], o = a[e] || a[r];
      if (o) {
        const l = n.toLowerCase(), { normal: c, high: u } = o;
        if (u && l.includes(u.toLowerCase()))
          return "high";
        if (c && l.includes(c.toLowerCase()))
          return "normal";
      }
    }
}, pr = (n, e) => {
  const t = cn[e];
  if (t)
    for (const [s, { high: i, normal: a }] of Object.entries(t)) {
      const r = i && n.some((l) => l.includes(i)), o = a && n.some((l) => l.includes(a));
      if (r && o)
        return s;
    }
}, mr = {
  low: {
    values: ["super-compact", "compact"],
    quality: "low"
  },
  normal: {
    values: ["enhanced"],
    quality: "normal"
  },
  high: {
    values: ["premium"],
    quality: "high"
  }
}, us = (n) => {
  if (!n) return;
  const t = n.toLowerCase().split(/[._-]/);
  for (const s of Object.values(mr))
    if (s.values.some((i) => t.includes(i)))
      return s.quality;
};
function vr(n, e) {
  if (n.name === n.originalName) return n;
  if (e.name === e.originalName) return e;
  const t = [n.originalName, ...n.altNames || []], s = [e.originalName, ...e.altNames || []], i = t.findIndex((r) => s.includes(r)), a = s.findIndex((r) => t.includes(r));
  return i === -1 && a === -1 || i !== -1 && (a === -1 || i <= a) ? n : e;
}
function yr(n, e) {
  if (!n.altNames && !e.altNames)
    return !1;
  const t = n.originalName, s = e.originalName, i = n.altNames || [], a = e.altNames || [];
  return a.includes(t) || i.includes(s) ? !0 : i.filter((o) => a.includes(o)).length > 0;
}
const Ys = () => {
  const e = typeof window < "u" && (window.navigator || {}).userAgent || "", t = () => /android/i.test(e), s = () => /kaios/i.test(e), i = () => /linux/i.test(e) && !t(), a = () => typeof window.InstallTrigger < "u" ? !0 : /firefox/i.test(e), r = () => /AppleWebKit/i.test(e) && !/Chrome|Chromium|Edg\/|OPR|Android/i.test(e);
  return {
    isAndroid: t(),
    isFirefox: a() || s(),
    isSafari: r(),
    isKaiOS: s(),
    isLinux: i()
  };
};
class P {
  static instance;
  static initializationPromise = null;
  systemLocale;
  isAndroid;
  voices = [];
  browserVoices = [];
  isInitialized = !1;
  // Base language codes already parsed into `voices`; null means unscoped (everything loaded)
  scopedLanguages = null;
  broadenPromises = /* @__PURE__ */ new Map();
  constructor() {
    if (typeof window > "u" || !window.speechSynthesis)
      throw new Error("Web Speech API is not available in this environment");
    this.systemLocale = navigator.languages?.[0]?.split("-")[0] || "en", this.isAndroid = Ys().isAndroid;
  }
  /**
   * Initialize voice manager, or broaden an already-initialized singleton to
   * also cover new languages. `languages` scope voice parsing to reduce
   * per-language JSON loading; omitting it on the first call loads everything,
   * but omitting it on a later call to an already-scoped instance is a no-op,
   * not a retroactive broaden-to-everything.
   * @param options Configuration options for voice loading
   * @param options.languages Optional array of preferred language codes to filter (or broaden to) voices
   * @param options.maxTimeout Maximum time in milliseconds to wait for voices to load (passed to getBrowserVoices, first call only)
   * @param options.interval Interval in milliseconds between voice loading checks (passed to getBrowserVoices, first call only)
   * @returns Promise that resolves with the WebSpeechVoiceManager instance
   */
  static async initialize(e) {
    if (P.instance?.isInitialized) {
      const t = P.instance;
      return e?.languages && e.languages.length > 0 && await t.broadenLanguages(e.languages), t;
    }
    return P.initializationPromise || (P.initializationPromise = (async () => {
      try {
        const t = new P();
        P.instance = t, t.browserVoices = await t.getBrowserVoices(e?.maxTimeout, e?.interval), t.updateSystemLocale(t.browserVoices);
        let s = t.browserVoices;
        return e?.languages && e.languages.length > 0 ? (s = t.filterBrowserVoicesByLanguages(t.browserVoices, e.languages), t.scopedLanguages = P.toBaseLangSet(e.languages)) : t.scopedLanguages = null, t.voices = await t.parseToReadiumSpeechVoices(s), t.isInitialized = !0, t;
      } catch (t) {
        throw P.initializationPromise = null, console.error("Failed to initialize WebSpeechVoiceManager:", t), t;
      }
    })()), P.initializationPromise;
  }
  /**
   * Filter browser voices based on preferred languages
   * @private
   */
  filterBrowserVoicesByLanguages(e, t) {
    if (!t?.length) return e;
    const s = P.toBaseLangSet(t);
    return e.filter((i) => {
      if (!i?.lang) return !1;
      const a = x(i.lang), [r] = P.extractLangRegionFromBCP47(a);
      return s.has(r);
    });
  }
  /**
   * Extract base language codes (e.g. "en", "fr") from a list of BCP47 tags
   * @private
   */
  static toBaseLangSet(e) {
    return new Set(
      e.map((t) => {
        const s = x(t), [i] = P.extractLangRegionFromBCP47(s);
        return i;
      })
    );
  }
  /**
   * Broaden an already-initialized instance to also cover the given languages,
   * reusing the already-fetched `browserVoices` (no new speechSynthesis fetch).
   * No-op if the instance is already unscoped or already covers these languages.
   * @private
   */
  async broadenLanguages(e) {
    if (this.scopedLanguages === null) return;
    const s = [...P.toBaseLangSet(e)].filter((o) => !this.scopedLanguages.has(o));
    if (s.length === 0) return;
    const i = s.filter((o) => this.broadenPromises.has(o)), a = s.filter((o) => !this.broadenPromises.has(o));
    let r;
    a.length > 0 && (r = (async () => {
      const o = this.filterBrowserVoicesByLanguages(this.browserVoices, a), l = await this.parseToReadiumSpeechVoices(o);
      this.voices = [...this.voices, ...l], a.forEach((c) => this.scopedLanguages.add(c)), a.forEach((c) => this.broadenPromises.delete(c));
    })(), a.forEach((o) => this.broadenPromises.set(o, r))), await Promise.all([
      ...r ? [r] : [],
      ...i.map((o) => this.broadenPromises.get(o))
    ]);
  }
  /**
   * Extract language and region from BCP47 language tag
   * @param lang - The BCP47 language tag (e.g., "en-US", "zh-CN")
   * @returns A tuple of [language, region] where language is lowercase and region is UPPERCASE
   */
  static extractLangRegionFromBCP47(e) {
    return O(e);
  }
  /**
   * Clean voice name by removing specific formatting
   * @private
   */
  cleanVoiceName(e) {
    return e ? e.replace(/\s*\([^)]*\)/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, " ").trim() : "";
  }
  /**
   * Normalize voice name for comparison by removing common variations
   * @private
   */
  normalizeVoiceName(e) {
    return this.cleanVoiceName(e.toLowerCase());
  }
  /**
   * Count occurrences of each voice based on language and normalized name
   * @private
   */
  countVoiceDuplicates(e) {
    const t = /* @__PURE__ */ new Map();
    for (const s of e) {
      if (!s?.name || !s?.lang) continue;
      const i = `${s.lang.toLowerCase()}_${this.normalizeVoiceName(s.name)}`;
      t.set(i, (t.get(i) || 0) + 1);
    }
    return t;
  }
  /**
   * Updates the system locale based on available voices by detecting quality indicators.
   * The method extracts voice names and attempts to find a matching locale with both
   * high and normal quality indicators. If found, updates the systemLocale property.
   * 
   * @param voices - Array of SpeechSynthesisVoice objects to analyze for locale detection
   * @returns void - Updates the systemLocale property if a matching locale is found
   */
  updateSystemLocale(e) {
    if (!e?.length) return;
    const t = e.map((i) => i.name), s = pr(t, "apple");
    s && (this.systemLocale = s);
  }
  /**
   * Infer voice quality based on package, platform, JSON, or duplicate count
   * Returns null if quality cannot be determined
   * @private
   */
  inferVoiceQuality(e, t, s) {
    const i = e.voiceURI ? us(e.voiceURI) : void 0;
    if (i) return i;
    if (t?.nativeID && Array.isArray(t.nativeID))
      for (const a of t.nativeID) {
        const r = us(a);
        if (r) return r;
      }
    if (t?.localizedName && e.voiceURI && e.lang) {
      const a = gr(
        e.voiceURI,
        this.systemLocale,
        t.localizedName
      );
      if (a) return a;
    }
    if (t?.quality && t.quality.length > 0) {
      const a = Math.min(s - 1, t.quality.length - 1), r = t.quality[a];
      if (r)
        return r;
    }
    return null;
  }
  /**
   * Find matching JSON voice by name or alternative names
   * @private
   */
  findMatchingJsonVoice(e, t) {
    return e.find(
      (s) => this.normalizeVoiceName(s.name) === t || s.altNames?.some((i) => this.normalizeVoiceName(i) === t)
    );
  }
  /**
   * Remove duplicate voices, keeping the highest quality version of each voice
   * @param voices Array of voices to remove duplicates from
   * @returns Filtered array with duplicates removed, keeping only the highest quality versions
   */
  removeDuplicates(e) {
    const t = /* @__PURE__ */ new Map();
    for (const s of e) {
      const i = `${s.language.toLowerCase()}_${this.normalizeVoiceName(s.name)}`, a = t.get(i);
      if (!a)
        t.set(i, s);
      else {
        const r = lt(a.quality), o = lt(s.quality);
        if (o === r && yr(s, a)) {
          const l = vr(s, a);
          t.set(i, l);
        } else
          o >= r && t.set(i, s);
      }
    }
    return Array.from(t.values());
  }
  /**
   * Get test utterance for a given language
   * @param language - Language code (e.g., "en", "fr", "es")
   * @returns Promise that resolves to the test utterance text
   */
  getTestUtterance(e) {
    if (!e) return "";
    const t = cs(e);
    if (t) return t;
    const [s] = P.extractLangRegionFromBCP47(e);
    if (s && s !== e) {
      const i = cs(s);
      if (i) return i;
    }
    return "";
  }
  /**
   * Get all voices matching the filter criteria
   * @returns Promise that resolves to an array of filtered voices
   */
  getVoices(e = {}) {
    if (!this.isInitialized)
      throw new Error("WebSpeechVoiceManager not initialized. Call initialize() first.");
    return this.filterVoices(e, [...this.voices]);
  }
  /**
   * Get available languages with voice counts
   * @param localization Optional BCP 47 language tag to use for language names
   * @param filterOptions Optional filters to apply to voices before counting languages
   * @param voices Optional array of voices to count (defaults to this.voices)
   */
  getLanguages(e, t, s) {
    if (!s && !this.isInitialized)
      throw new Error("WebSpeechVoiceManager not initialized. Call initialize() first.");
    const i = s ?? this.voices, a = t ? this.filterVoices(t, i) : i, r = this.countLanguages(a.map((o) => o.language), e);
    return s ? r : r.sort((o, l) => o.label.localeCompare(l.label));
  }
  /**
   * Get the languages of every voice the browser has, with voice counts, sorted by name
   * Unlike getLanguages(), it covers languages initialize() wasn't called with, without loading their voice data
   * @param localization Optional BCP 47 language tag to use for language names
   */
  getBrowserLanguages(e) {
    if (!this.isInitialized)
      throw new Error("WebSpeechVoiceManager not initialized. Call initialize() first.");
    const t = this.browserVoices.filter((s) => s?.lang).map((s) => s.lang);
    return this.countLanguages(t, e).sort((s, i) => s.label.localeCompare(i.label));
  }
  // By base language, in order of first occurrence
  countLanguages(e, t) {
    const s = /* @__PURE__ */ new Map();
    for (const i of e) {
      const a = x(i).split("-")[0];
      s.set(a, (s.get(a) ?? 0) + 1);
    }
    return [...s].map(([i, a]) => ({ code: i, label: tn(i, t), count: a }));
  }
  /**
   * Get available regions with voice counts
   * @param localization Optional BCP 47 language tag to use for region names
   * @param filterOptions Optional filters to apply to voices before counting regions
   * @param voices Optional array of voices to count (defaults to this.voices)
   */
  getRegions(e, t, s) {
    if (!s && !this.isInitialized)
      throw new Error("WebSpeechVoiceManager not initialized. Call initialize() first.");
    const i = s ?? this.voices, a = t ? this.filterVoices(t, i) : i, r = [], o = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Map();
    for (const c of a) {
      const [, u] = P.extractLangRegionFromBCP47(c.language);
      u && l.set(u, (l.get(u) || 0) + 1);
    }
    for (const c of a) {
      const [, u] = P.extractLangRegionFromBCP47(c.language);
      if (u && !o.has(u)) {
        let h = c.language;
        try {
          const d = e || navigator.language;
          h = new Intl.DisplayNames([d], { type: "region" }).of(u) || c.language;
        } catch (d) {
          console.warn(`Failed to get display name for region ${u}`, d);
        }
        r.push({
          code: u,
          label: h,
          count: l.get(u) || 0
        }), o.add(u);
      }
    }
    return s ? r : r.sort((c, u) => c.label.localeCompare(u.label));
  }
  /**
   * Get the default voice for language preferences
   * @param languages Array of preferred languages in order of preference, or a single language string
   * @param voices Optional pre-filtered voices array to use instead of fetching voices
   * @returns The default voice for the language, or null if no voices are available
   */
  async getDefaultVoice(e, t) {
    if (!e) return null;
    const s = Array.isArray(e) ? e : [e];
    let i = t || this.getVoices({ languages: s });
    return i.length ? (i = await this.sortVoicesByRegions(s, i), i[0]) : null;
  }
  getBrowserVoices(e = 1e4, t = 10) {
    const s = () => window.speechSynthesis?.getVoices() || [];
    if (!window.speechSynthesis)
      return Promise.resolve([]);
    const i = s();
    return Array.isArray(i) && i.length ? Promise.resolve(i) : new Promise((a) => {
      let r = Math.floor(e / t), o = !1;
      const l = () => {
        if (o) return;
        o = !0;
        const c = () => {
          if (r < 1) return a([]);
          --r;
          const u = s();
          if (Array.isArray(u) && u.length) return a(u);
          setTimeout(c, t);
        };
        setTimeout(c, t);
      };
      window.speechSynthesis.onvoiceschanged !== void 0 ? window.speechSynthesis.onvoiceschanged = () => {
        const c = s();
        Array.isArray(c) && c.length ? a(c) : l();
      } : l(), setTimeout(() => a([]), e);
    });
  }
  /**
   * Convert SpeechSynthesisVoice array to ReadiumSpeechVoice array
   * @private
   */
  async parseToReadiumSpeechVoices(e) {
    const t = this.countVoiceDuplicates(e);
    return await Promise.all(
      e.filter((i) => i?.name && i?.lang).map(async (i) => {
        const a = x(i.lang), [r] = P.extractLangRegionFromBCP47(a), o = this.normalizeVoiceName(i.name), l = `${i.lang.toLowerCase()}_${o}`, c = t.get(l) || 1;
        let u = await en(a);
        (!u || u.length === 0) && (u = await en(r));
        const h = this.findMatchingJsonVoice(u, o), d = this.inferVoiceQuality(i, h, c), f = this.isAndroid || !h ? { ...h?.controls, boundary: !1 } : h?.controls;
        return h ? {
          ...h,
          label: h.label ?? this.cleanVoiceName(i.name),
          source: "json",
          originalName: i.name,
          ...f && { controls: f },
          language: h.language ?? a,
          voiceURI: i.voiceURI,
          quality: d,
          isDefault: i.default || !1,
          offlineAvailability: i.localService || !1,
          isNovelty: an(i.name, i.voiceURI),
          isLowQuality: rn(i.name, d)
        } : {
          source: "browser",
          label: this.cleanVoiceName(i.name),
          name: i.name,
          originalName: i.name,
          ...f && { controls: f },
          language: a,
          voiceURI: i.voiceURI,
          quality: d,
          isDefault: i.default || !1,
          offlineAvailability: i.localService || !1,
          isNovelty: an(i.name, i.voiceURI),
          isLowQuality: rn(i.name, d)
        };
      })
    );
  }
  /**
   * Convert an ReadiumSpeechVoice to a native SpeechSynthesisVoice
   */
  convertToSpeechSynthesisVoice(e) {
    if (e)
      return this.browserVoices.find((t) => e.voiceURI !== void 0 && t.voiceURI === e.voiceURI) ?? this.browserVoices.find((t) => t.name === e.originalName) ?? this.browserVoices.find((t) => this.normalizeVoiceName(t.name) === this.normalizeVoiceName(e.name));
  }
  /**
   * Filter voices based on the provided options
   */
  filterVoices(e, t) {
    let s = t ? [...t] : [...this.voices];
    const i = {
      excludeNovelty: !0,
      // Default to true to filter out novelty voices
      excludeVeryLowQuality: !0,
      // Default to true to filter out very low quality voices
      removeDuplicates: !0,
      // Default to true - remove duplicates by default
      ...e
      // Let explicit options override the defaults
    };
    if (i.languages && (s = hr(s, i.languages)), i.source && (s = s.filter((a) => a.source === i.source)), i.gender && (s = s.filter((a) => a.gender === i.gender)), i.quality) {
      const a = Array.isArray(i.quality) ? i.quality : [i.quality];
      s = s.filter((r) => r.quality && a.includes(r.quality));
    }
    return i.offlineOnly && (s = s.filter((a) => a.offlineAvailability === !0)), i.provider && (s = s.filter(
      (a) => a.provider?.toLowerCase() === i.provider?.toLowerCase()
    )), i.excludeNovelty && (s = on(s)), i.excludeVeryLowQuality && (s = ln(s)), i.removeDuplicates && (s = this.removeDuplicates(s)), s;
  }
  /**
   * Filter out novelty voices
   * @param voices Array of voices to filter
   * @returns Filtered array with novelty voices removed
   */
  filterOutNoveltyVoices(e) {
    const t = e ?? this.voices;
    return on(t);
  }
  /**
   * Filter out very low quality voices
   * @param voices Array of voices to filter
   * @returns Filtered array with very low quality voices removed
   */
  filterOutVeryLowQualityVoices(e) {
    const t = e ?? this.voices;
    return ln(t);
  }
  /**
   * Sort voices by quality, respecting JSON name order, then alphabetically for undefined/null quality
   * @param voices Array of voices to sort
   * @returns Sorted array of voices
   */
  async sortVoicesByQuality(e) {
    const t = e || this.voices;
    if (!t?.length) return [];
    const s = await xe(t);
    return [...t].sort((i, a) => fe(i, a, s));
  }
  /**
   * Sort regions by default then alphabetically, sort voices by quality
   */
  static async sortByDefaultRegion(e, t) {
    const s = await xe(e), i = Pt(t);
    e.sort((a, r) => {
      const [, o] = P.extractLangRegionFromBCP47(a.language), [, l] = P.extractLangRegionFromBCP47(r.language), c = i && o === i.split("-")[1], u = i && l === i.split("-")[1];
      return c && !u ? -1 : !c && u ? 1 : fe(a, r, s, t);
    });
  }
  /**
   * Sort voices by language preference, then alphabetically
   * @param voices Array of voices to sort
   * @param preferredLanguages Array of preferred language codes in order of preference
   * @returns Sorted array of voices
   */
  async sortVoicesByLanguages(e, t) {
    const s = t || this.voices;
    if (!s?.length) return [];
    if (!e?.length) {
      const l = [...s];
      return await nn(l), l;
    }
    const i = At(e), { voicesByLang: a, otherLangVoices: r } = xt(s, i), o = [];
    for (const l of i) {
      const c = a.get(l.baseLang);
      c && (await P.sortByDefaultRegion(c, l.baseLang), o.push(...c));
    }
    return await nn(r), o.push(...r), o;
  }
  /**
   * Sort voices by region preference, then alphabetically
   * @param voices Array of voices to sort
   * @param preferredLanguages Array of preferred language codes in order of preference
   * @returns Sorted array of voices
   */
  async sortVoicesByRegions(e, t) {
    return Qs(e, t || this.voices);
  }
  /**
   * Group voices by the specified criteria
   * @param voices Array of voices to group
   * @param options Grouping options
   * @returns Object with voice groups keyed by the grouping criteria
   */
  groupVoices(e, t) {
    const s = {}, i = t || this.voices;
    for (const a of i) {
      let r = "Unknown";
      switch (e) {
        case "languages":
          r = P.extractLangRegionFromBCP47(a.language)[0];
          break;
        case "gender":
          r = a.gender || "unknown";
          break;
        case "quality":
          r = a.quality || "unknown";
          break;
        case "region":
          const [, o] = P.extractLangRegionFromBCP47(a.language);
          r = o || "unknown";
          break;
      }
      s[r] || (s[r] = []), s[r].push(a);
    }
    return s;
  }
}
const Xs = async (n, e, t = !0, s) => {
  const i = (l) => O(x(l))[0], a = i(n), r = ln(on(e)).filter((l) => i(l.language) === a);
  if (r.length === 0) return null;
  const o = s ? ir(r, s) : r;
  return Js(n, Zs(o, t));
}, ei = async (n, e) => {
  n?.length || (n = typeof navigator < "u" && navigator.languages?.length ? [...navigator.languages] : ["en"]);
  for (const t of n) {
    const s = await Xs(t, e);
    if (s) return s;
  }
  return (await Qs(n, e))[0] ?? null;
}, L = (n) => n.voiceURI ?? n.identifier ?? n.name, Sr = ["webKit", "moz", "ms", "o"], br = [
  "boundary",
  "end",
  "error",
  "mark",
  "pause",
  "resume",
  "start"
], wr = (n) => `${n.charAt(0).toUpperCase()}${n.slice(1)}`, Me = (n = {}, e) => Object.hasOwnProperty.call(n, e) || e in n || !!n[e], kr = (n) => typeof window < "u" && n in window, Er = (n) => {
  const e = wr(n), t = Sr.map((i) => `${i}${e}`), s = [n, e].concat(t).find(kr);
  return s && typeof window < "u" ? window[s] : void 0;
}, Cr = () => {
  const n = {};
  [
    "speechSynthesis",
    "speechSynthesisUtterance",
    "speechSynthesisVoice",
    "speechSynthesisEvent",
    "speechSynthesisErrorEvent"
  ].forEach((t) => {
    n[t] = Er(t);
  }), n.onvoiceschanged = Me(n.speechSynthesis, "onvoiceschanged"), n.speechSynthesisSpeaking = Me(n.speechSynthesis, "speaking"), n.speechSynthesisPaused = Me(n.speechSynthesis, "paused");
  const e = n.speechSynthesisUtterance ? Me(n.speechSynthesisUtterance, "prototype") : !1;
  return br.forEach((t) => {
    const s = `on${t}`;
    n[s] = e && n.speechSynthesisUtterance ? Me(n.speechSynthesisUtterance.prototype, s) : !1;
  }), n;
};
class Je {
  listeners = /* @__PURE__ */ new Map();
  on(e, t) {
    return this.listeners.has(e) || this.listeners.set(e, []), this.listeners.get(e).push(t), () => {
      const s = this.listeners.get(e);
      if (s) {
        const i = s.indexOf(t);
        i > -1 && s.splice(i, 1);
      }
    };
  }
  emit(e, t) {
    const s = this.listeners.get(e);
    s && [...s].forEach((i) => {
      try {
        i(t);
      } catch (a) {
        console.error(`Error in "${String(e)}" listener:`, a);
      }
    });
  }
  clear() {
    this.listeners.clear();
  }
}
const Pe = (n, e) => Math.min(Math.max(n, 0), Math.max(e - 1, 0)), ne = (n, e) => n >= 0 && n < e;
function ge(n, e, t, s) {
  return Number.isFinite(n) ? Math.max(e, Math.min(t, n)) : s;
}
const ct = "\\p{Ps}\\p{Pi}¿¡", Rr = new RegExp(`^[${ct}]`, "u"), Ir = new RegExp(`[${ct}]$`, "u"), Pr = new RegExp("^\\p{P}$", "u");
function Ar(n) {
  return Rr.test(n);
}
function xr(n) {
  return Ir.test(n);
}
const ti = "\\p{scx=Han}\\p{scx=Hiragana}\\p{scx=Katakana}\\p{scx=Thai}\\p{scx=Lao}\\p{scx=Khmer}\\p{scx=Myanmar}\\u3000-\\u303F\\uFF00-\\uFFEF", ni = new RegExp(`[${ti}]$`, "u"), si = new RegExp(`^[${ti}]`, "u");
function ii(n, e) {
  return ni.test(n) && si.test(e);
}
function ai(n, e) {
  return ni.test(n) || si.test(e);
}
function Vr(n) {
  return Pr.test(n);
}
function ri(n) {
  return n.replace(/[<>]/g, "​");
}
const ut = "[A-Za-z_][\\w.:-]*", Or = new RegExp(`(${ut})\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "g"), Tr = new RegExp(`^<(${ut})((?:\\s+${ut}\\s*=\\s*(?:"[^"]*"|'[^']*'))*)\\s*(/?)>`), Lr = new RegExp(`^</(${ut})\\s*>`), Ur = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'", nbsp: " " }, oi = /&(?:#x([0-9a-fA-F]+)|#([0-9]+)|(lt|gt|amp|quot|apos|nbsp));/g;
function li(n, e, t, s) {
  if (s) return Ur[s];
  const i = e ? parseInt(e, 16) : parseInt(t, 10);
  return i <= 1114111 ? String.fromCodePoint(i) : n;
}
function Cn(n) {
  return n.replace(oi, li);
}
function Nr(n, e) {
  const t = new RegExp(oi.source, "y");
  t.lastIndex = e;
  const s = t.exec(n);
  return s ? { length: s[0].length, decoded: li(s[0], s[1], s[2], s[3]) } : void 0;
}
function Mr(n) {
  const e = /* @__PURE__ */ new Map();
  for (const t of n.matchAll(Or)) e.set(t[1], Cn(t[2] ?? t[3]));
  return e;
}
function* ci(n) {
  let e = 0;
  for (; e < n.length; ) {
    const t = n.indexOf("<", e), s = t === -1 ? n.length : t;
    if (s > e && (yield { kind: "text", text: Cn(n.slice(e, s)), start: e, end: s }), t === -1) return;
    const i = n.slice(t);
    if (i.startsWith("<!--")) {
      const a = n.indexOf("-->", t + 4);
      if (a === -1) throw new Error("unclosed comment");
      e = a + 3;
    } else if (i.startsWith("<![CDATA[")) {
      const a = n.indexOf("]]>", t + 9);
      if (a === -1) throw new Error("unclosed CDATA");
      a > t + 9 && (yield { kind: "text", text: n.slice(t + 9, a), start: t + 9, end: a, cdata: !0 }), e = a + 3;
    } else if (i.startsWith("<?")) {
      const a = n.indexOf("?>", t + 2);
      if (a === -1) throw new Error("unclosed processing instruction");
      e = a + 2;
    } else if (i.startsWith("<!")) {
      const a = n.indexOf(">", t);
      if (a === -1) throw new Error("unclosed declaration");
      e = a + 1;
    } else if (i.startsWith("</")) {
      const a = Lr.exec(i);
      if (!a) throw new Error("malformed closing tag");
      e = t + a[0].length, yield { kind: "close", name: a[1], markup: a[0], start: t, end: e };
    } else {
      const a = Tr.exec(i);
      if (!a) throw new Error("malformed tag");
      e = t + a[0].length, yield { kind: "open", name: a[1], attrs: a[2], selfClosing: a[3] === "/", markup: a[0], start: t, end: e };
    }
  }
}
function zr(n, e) {
  const t = [];
  for (let s = e.start; s < e.end; ) {
    const i = !e.cdata && n[s] === "&" ? Nr(n, s) : void 0;
    for (let a = 0; a < (i?.decoded.length ?? 1); a++) t.push(s);
    s += i?.length ?? 1;
  }
  return t;
}
function jr(n) {
  const e = [], t = [], s = () => t.length ? t[t.length - 1].children : e, i = (a, r) => {
    const o = s(), l = o[o.length - 1];
    l?.kind === "text" ? (l.text += a, l.positions.push(...r)) : o.push({ kind: "text", text: a, positions: r });
  };
  for (const a of ci(n))
    if (a.kind === "text")
      i(a.text, zr(n, a));
    else if (a.kind === "close") {
      const r = t.pop();
      if (r?.name !== a.name) throw new Error("mismatched closing tag");
      r.closeStart = a.start, r.end = a.end;
    } else {
      const r = {
        kind: "element",
        name: a.name,
        attrs: Mr(a.attrs),
        children: [],
        selfClosing: a.selfClosing,
        openTag: a.markup,
        start: a.start,
        closeStart: a.end,
        end: a.end
      };
      s().push(r), r.selfClosing || t.push(r);
    }
  if (t.length) throw new Error("unclosed element");
  return e;
}
function Br(n) {
  try {
    let e = "";
    for (const t of ci(n)) t.kind !== "text" && (e += t.markup);
    return e;
  } catch {
    return;
  }
}
function D(n) {
  try {
    return jr(n);
  } catch {
    return n ? [{ kind: "text", text: n, positions: Array.from({ length: n.length }, (e, t) => t) }] : [];
  }
}
function Vt(n) {
  return n.selfClosing ? "" : `</${n.name}>`;
}
function Rn(n) {
  return n.map((e) => e.openTag).join("");
}
function ht(n) {
  return n.map(Vt).reverse().join("");
}
function Te(n) {
  let e = "";
  for (const t of n)
    t.kind === "text" ? e += ue(t.text) : e += t.openTag + (t.selfClosing ? "" : Te(t.children) + Vt(t));
  return e;
}
function Ot(n, e) {
  let t = 0;
  for (; t < n.length && t < e.length && n[t] === e[t]; ) t++;
  return n.slice(0, t);
}
class In {
  out = "";
  open = [];
  moveTo(e) {
    const t = Ot(this.open, e).length;
    for (; this.open.length > t; ) this.out += Vt(this.open.pop());
    for (const s of e.slice(t))
      this.out += s.openTag, this.open.push(s);
  }
  text(e, t) {
    t && (this.moveTo(e), this.out += ue(t));
  }
  node(e, t) {
    this.moveTo(e), this.out += Te([t]);
  }
  // The SSML written so far, with every open element closed; the writer starts over empty.
  flush() {
    this.moveTo([]);
    const e = this.out;
    return this.out = "", e;
  }
}
const Dr = /* @__PURE__ */ new Set(["speak", "audio"]);
function ui(n) {
  return Dr.has(n.name);
}
const Fr = /* @__PURE__ */ new Set(["lang", "p", "s", "voice", "token", "w"]);
function ce(n) {
  return Fr.has(n.name) ? n.attrs.get("xml:lang") : void 0;
}
function* de(n) {
  for (const e of n)
    e.kind === "element" && (yield e, yield* de(e.children));
}
function hi(n, e, t) {
  t === void 0 ? n.attrs.delete(e) : n.attrs.set(e, t);
  const s = [...n.attrs].map(([i, a]) => ` ${i}="${Qe(a)}"`).join("");
  n.openTag = `<${n.name}${s}${n.selfClosing ? "/" : ""}>`;
}
function Pn(n, e) {
  const t = [], s = (r, o) => {
    for (const l of r) {
      if (l.kind !== "element") continue;
      if (e(l)) {
        const u = [...l.attrs].filter(([h]) => h.startsWith("xmlns:") || h === "xml:base");
        s(l.children, new Map([...o, ...u]));
        continue;
      }
      const c = [...o].filter(([u]) => !l.attrs.has(u));
      if (c.length) {
        const u = l.start + l.openTag.search(/\s*\/?>$/);
        t.push({ at: u, text: c.map(([h, d]) => ` ${h}="${Qe(d)}"`).join("") });
      }
      s(l.children, /* @__PURE__ */ new Map());
    }
  };
  s(D(n), /* @__PURE__ */ new Map());
  let i = "", a = 0;
  for (const r of t)
    i += n.slice(a, r.at) + r.text, a = r.at;
  return i + n.slice(a);
}
function di(n, e) {
  return n.flatMap((t) => {
    if (t.kind === "text") return [t];
    const s = di(t.children, e);
    return e(t) ? s : [{ ...t, children: s }];
  });
}
function Le(n, e, t = []) {
  const s = [];
  for (const i of n)
    i.kind === "element" && i.children.length > 0 && !e?.(i) ? s.push(...Le(i.children, e, [...t, i])) : s.push({ node: i, ancestors: t });
  return s;
}
function fi(n, e) {
  return n.length > 0 && e.length > 0 && !/\s$/.test(n) && !/^\s/.test(e) && !It(e) && !ii(n, e);
}
const _r = /* @__PURE__ */ new Set(["speak", "p", "s", "voice", "audio", "desc", "token", "w"]);
function hs(n) {
  return /^<[^>]*\/>/.test(n) || _r.has(/^<\/?([^\s/>]+)/.exec(n)?.[1] ?? "");
}
function ye(n) {
  let e = "", t = !1, s = [];
  const i = [];
  for (const { node: a, ancestors: r } of Le(D(n))) {
    const o = Ot(s, r).length;
    if ([...s.slice(o), ...r.slice(o)].some((l) => hs(l.openTag)) && (t = !0), s = r, a.kind === "element") {
      i.push({ kind: "element", node: a, chain: r }), hs(a.openTag) && (t = !0);
      continue;
    }
    t && fi(e, a.text) && (i.push({ kind: "separator", start: e.length, position: a.positions[0], chain: r.slice(0, o) }), e += " "), i.push({ kind: "text", text: a.text, start: e.length, positions: a.positions, chain: r }), e += a.text, t = !1;
  }
  return { plain: e, pieces: i };
}
function gi(n) {
  let e = "";
  const t = [];
  for (const s of n)
    if (s.kind === "text") {
      e += s.text;
      for (const i of s.positions) t.push(i);
    }
  return (s, i) => e.slice(Fe(t, s), Fe(t, i));
}
function pi(n) {
  return ye(n).plain;
}
function dt(n) {
  let e = "";
  const t = [];
  for (let r = 0; r < n.length; r++)
    n[r] === " " && e.endsWith(" ") || (e += n[r], t.push(r));
  let s = 0;
  for (; s < e.length && /\s/.test(e[s]); ) s++;
  let i = e.length;
  for (; i > s && /\s/.test(e[i - 1]); ) i--;
  const a = t.slice(s, i);
  return { text: e.slice(s, i), kept: a, at: (r) => Fe(a, r) };
}
function mi(n) {
  const e = ye(n), t = [];
  for (const a of e.pieces)
    if (a.kind === "separator") t.push(a.position);
    else if (a.kind === "text") for (let r = 0; r < a.text.length; r++) t.push(a.positions[r]);
  const { text: s, kept: i } = dt(e.plain);
  return { plain: s, map: i.map((a) => t[a]) };
}
function $(n) {
  return mi(n).plain;
}
function Fe(n, e) {
  let t = 0, s = n.length;
  for (; t < s; ) {
    const i = t + s >> 1;
    n[i] < e ? t = i + 1 : s = i;
  }
  return t;
}
const $r = 250;
class ds {
  speechSynthesis;
  speechSynthesisUtterance;
  currentVoice = null;
  // The voice of the utterance being spoken, reported in its "start" event.
  speakingVoice = null;
  currentUtterances = [];
  currentUtteranceIndex = 0;
  playbackState = "idle";
  events = new Je();
  voiceManager = null;
  defaultVoice = null;
  // Shared by concurrent initialize() calls, e.g. an app's with languages and its navigator's without
  initializing = null;
  // Languages of utterances' own voices loaded into the manager, even if it still lacks the voice
  loadedOwnVoiceLanguages = /* @__PURE__ */ new Set();
  speakGeneration = 0;
  // Enhanced properties for cross-browser compatibility
  resumeInfinityTimer;
  isSpeakingInternal = !1;
  restartPending = !1;
  isPausedInternal = !1;
  lacksNativePause;
  // Android and Firefox on Linux (speech-dispatcher) ignore pause()
  restartOnResume = !1;
  pausedAtUtteranceIndex = null;
  // Tracks which utterance was playing when paused
  initialized = !1;
  maxLengthExceeded = "warn";
  utterancesBeingCancelled = !1;
  // Flag to track if utterances are being cancelled
  lastCancelAt = -1 / 0;
  // Safari: when cancel() last stopped speech
  lacksNativePauseEvents = !1;
  // Google and Chrome OS voices never fire onpause/onresume
  // Playback parameters
  rate = 1;
  pitch = 1;
  volume = 1;
  features;
  patches;
  constructor() {
    if (this.features = Cr(), this.patches = Ys(), this.lacksNativePause = this.patches.isAndroid || this.patches.isFirefox && this.patches.isLinux, !this.features.speechSynthesis || !this.features.speechSynthesisUtterance)
      throw new Error("Web Speech API is not available in this environment");
    this.speechSynthesis = this.features.speechSynthesis, this.speechSynthesisUtterance = this.features.speechSynthesisUtterance;
  }
  // From Easy Speech,
  // Check infinity pattern for long texts (except on problematic platforms)
  // Skip resume infinity for Microsoft Natural voices as they have different behavior 
  // Only for voices without pause events (Chrome's Google voices, which cut off long texts): others would report each pause/resume
  shouldUseResumeInfinity() {
    const e = this.speakingVoice ?? this.currentVoice, t = !!(e?.name && typeof e.name == "string" && e.name.toLocaleLowerCase().includes("(natural)"));
    return this.patches.isAndroid !== !0 && !this.patches.isFirefox && !this.patches.isSafari && !t && this.lacksNativePauseEvents;
  }
  // Creates a new SpeechSynthesisUtterance using detected constructor
  createUtterance(e) {
    return new this.speechSynthesisUtterance(e);
  }
  async initialize(e = {}) {
    return this.initialized ? !1 : (this.initializing ??= this.load(e).finally(() => {
      this.initializing = null;
    }), this.initializing);
  }
  async load(e) {
    const { languages: t, maxTimeout: s, interval: i, maxLengthExceeded: a = "warn" } = e;
    this.maxLengthExceeded = a;
    try {
      return this.voiceManager = await P.initialize({
        languages: t,
        maxTimeout: s,
        interval: i
      }), this.defaultVoice = await ei(t, this.voices), this.initialized = !0, !0;
    } catch (r) {
      return console.error("Failed to initialize WebSpeechEngine:", r), this.initialized = !1, !1;
    }
  }
  // Text length validation matching EasySpeech
  validateText(e) {
    if (new TextEncoder().encode(e).length > 4096) {
      const s = "Text exceeds max length of 4096 bytes, which may not work with some voices.";
      switch (this.maxLengthExceeded) {
        case "none":
          break;
        case "error":
          throw new Error(`WebSpeechEngine: ${s}`);
        default:
          console.warn(`WebSpeechEngine: ${s}`);
      }
    }
  }
  // By `voiceURI`, as voices of one `name` can differ in quality or language.
  findVoice(e) {
    const t = this.voices;
    return t.find((s) => s.voiceURI === e) ?? t.find((s) => s.name === e);
  }
  ownVoice(e) {
    return e.voice ? this.findVoice(e.voice) : void 0;
  }
  // The language of a voice the browser has, whether or not the manager has loaded it.
  browserVoiceLanguage(e) {
    const t = this.speechSynthesis.getVoices();
    return (t.find((s) => s.voiceURI === e) ?? t.find((s) => s.name === e))?.lang;
  }
  // The language of the utterance's voice when the browser has it but the manager hasn't loaded that language.
  unloadedOwnVoiceLanguage(e) {
    if (!e.voice || this.ownVoice(e)) return;
    const t = this.browserVoiceLanguage(e.voice);
    return t && !this.loadedOwnVoiceLanguages.has(t) ? t : void 0;
  }
  // The utterance's own voice, loading its language first when needed, else the current voice.
  async voiceForUtterance(e) {
    const t = this.unloadedOwnVoiceLanguage(e);
    return t && (await P.initialize({ languages: [t] }), this.loadedOwnVoiceLanguages.add(t)), this.ownVoice(e) ?? this.getCurrentVoice();
  }
  // The default voice until one is set
  getCurrentVoice() {
    return this.currentVoice ?? this.defaultVoice;
  }
  // Web Speech API has no SSML support: use the authored plain text, falling
  // back to a tag-stripped rendering of the SSML only when no plain
  // alternative was provided by the source.
  toPlainText(e) {
    return e.map((t) => ({
      ...t,
      plain: t.plain ?? (t.ssml ? $(t.ssml) : "")
    }));
  }
  // Queue Management
  loadUtterances(e, t, s) {
    this.currentUtterances = this.toPlainText(e), this.currentUtteranceIndex = Pe(t ?? 0, e.length), this.playbackState = "ready", this.emitEvent({ type: "ready" });
  }
  // Voice Configuration
  async setVoice(e) {
    const t = this.currentVoice;
    if (typeof e == "string") {
      const s = this.findVoice(e);
      s ? this.currentVoice = s : console.warn(`Voice "${e}" not found`);
    } else
      this.currentVoice = e;
    (this.currentVoice && L(this.currentVoice)) !== (t && L(t)) && this.scheduleRestartIfSpeaking();
  }
  // Read from the manager each time, as initializing it with other languages adds theirs
  get voices() {
    return this.voiceManager?.getVoices() ?? [];
  }
  async getAvailableVoices(e, t) {
    try {
      this.voiceManager || await this.initialize();
      const s = [...e ?? [], ...(t ?? []).flatMap((i) => this.browserVoiceLanguage(i) ?? [])];
      return s.length && await P.initialize({ languages: s }), this.voices;
    } catch {
      return [];
    }
  }
  // Playback Control
  speak(e) {
    if (e !== void 0) {
      if (!ne(e, this.currentUtterances.length))
        throw new Error("Invalid utterance index");
      this.currentUtteranceIndex = e;
    }
    if (this.restartPending = !1, this.currentUtterances.length === 0) {
      console.warn("No utterances loaded");
      return;
    }
    this.patches.isSafari && this.speakGeneration++, this.cancelCurrentSpeech();
    const t = ++this.speakGeneration;
    this.isSpeakingInternal = !0, this.isPausedInternal = !1, this.setState("playing"), this.stopResumeInfinity(), this.currentUtteranceIndex >= this.currentUtterances.length && (this.currentUtteranceIndex = 0);
    const s = this.lastCancelAt + $r - Date.now();
    if (this.patches.isSafari && s > 0) {
      this.speakNextTask(t, 1, s);
      return;
    }
    this.speakCurrentUtterance(t);
  }
  cancelCurrentSpeech() {
    this.patches.isFirefox && this.speechSynthesis.speaking && (this.utterancesBeingCancelled = !0, setTimeout(() => {
      this.utterancesBeingCancelled = !1;
    }, 100)), this.patches.isSafari && this.speechSynthesis.speaking && (this.lastCancelAt = Date.now()), this.speechSynthesis.cancel();
  }
  // Safari: `unstartedRetries` is how many more times to speak it if Safari ends it without starting it, as it can right after cancel()
  speakNextTask(e, t, s = 0) {
    setTimeout(() => {
      if (e === this.speakGeneration) {
        if (this.playbackState === "paused") {
          this.pausedAtUtteranceIndex = null;
          return;
        }
        this.playbackState === "playing" && this.speakCurrentUtterance(e, t);
      }
    }, s);
  }
  async speakCurrentUtterance(e, t) {
    if (this.currentUtteranceIndex >= this.currentUtterances.length) {
      this.setState("idle"), this.emitEvent({ type: "end" });
      return;
    }
    const s = this.currentUtterances[this.currentUtteranceIndex], i = s.plain ?? "";
    this.validateText(i);
    const a = this.createUtterance(ri(i)), r = await this.voiceForUtterance(s);
    if (e !== this.speakGeneration)
      return;
    if (this.lacksNativePauseEvents = !1, this.speakingVoice = r, r && this.voiceManager) {
      const l = this.voiceManager.convertToSpeechSynthesisVoice(r);
      l && (a.voice = l, a.lang = l.lang, this.lacksNativePauseEvents = l.name.startsWith("Google") || l.name.startsWith("Chrome OS"));
    }
    s.language && (a.lang = s.language), a.rate = this.rate, a.pitch = this.pitch, a.volume = this.volume;
    let o = !1;
    a.onstart = () => {
      if (o = !0, e !== this.speakGeneration) return;
      this.restartOnResume = !1, this.isSpeakingInternal = !0, this.isPausedInternal = !1, this.setState("playing"), this.emitEvent({ type: "start", detail: { voice: r } }), this.shouldUseResumeInfinity() && this.startResumeInfinity(a);
    }, a.onend = () => {
      if (this.utterancesBeingCancelled) {
        this.utterancesBeingCancelled = !1;
        return;
      }
      if (e === this.speakGeneration && this.playbackState !== "idle") {
        if (t !== void 0 && !o) {
          if (this.playbackState === "paused") {
            this.pausedAtUtteranceIndex = null;
            return;
          }
          if (this.playbackState === "playing" && t > 0) {
            this.speakNextTask(e, t - 1);
            return;
          }
        }
        this.isSpeakingInternal = !1, this.isPausedInternal = !1, this.stopResumeInfinity(), this.currentUtteranceIndex >= this.currentUtterances.length - 1 && this.setState("idle"), this.emitEvent({ type: "end" });
      }
    }, a.onerror = (l) => {
      if (e !== this.speakGeneration) return;
      this.isSpeakingInternal = !1, this.isPausedInternal = !1, this.stopResumeInfinity(), this.setState("idle"), ["synthesis-unavailable", "audio-hardware", "voice-unavailable"].includes(l.error) && (console.log("[ENGINE] fatal error detected, resetting index to 0"), this.currentUtteranceIndex = 0), l.error === "interrupted" || l.error === "canceled" ? this.emitEvent({ type: "stop" }) : this.emitEvent({
        type: "error",
        detail: {
          error: l.error,
          // Preserve original error type
          message: `Speech synthesis error: ${l.error}`,
          recoverable: l.error === "network"
        }
      });
    }, a.onpause = () => {
      e === this.speakGeneration && (this.isPausedInternal = !0, this.isSpeakingInternal = !1, this.emitEvent({ type: "pause" }));
    }, a.onresume = () => {
      e === this.speakGeneration && (this.isPausedInternal = !1, this.isSpeakingInternal = !0, this.emitEvent({ type: "resume" }));
    }, a.onboundary = (l) => {
      e === this.speakGeneration && this.emitEvent({
        type: "boundary",
        detail: {
          charIndex: l.charIndex,
          charLength: l.charLength,
          elapsedTime: l.elapsedTime,
          name: l.name
        }
      });
    }, a.onmark = (l) => {
      e === this.speakGeneration && this.emitEvent({
        type: "mark",
        detail: {
          name: l.name
        }
      });
    }, this.speechSynthesis.speak(a);
  }
  startResumeInfinity(e) {
    this.shouldUseResumeInfinity() && (this.resumeInfinityTimer = window.setTimeout(() => {
      if (e) {
        const { paused: s, speaking: i } = this.speechSynthesis, a = i || this.isSpeakingInternal, r = s || this.isPausedInternal;
        a && !r && (this.speechSynthesis.pause(), this.speechSynthesis.resume());
      }
      this.startResumeInfinity(e);
    }, 5e3));
  }
  stopResumeInfinity() {
    this.resumeInfinityTimer && (clearTimeout(this.resumeInfinityTimer), this.resumeInfinityTimer = void 0);
  }
  pause() {
    this.playbackState === "playing" && (this.pausedAtUtteranceIndex = this.currentUtteranceIndex, this.isPausedInternal = !0, this.isSpeakingInternal = !1, this.setState("paused"), this.lacksNativePause ? (this.restartOnResume = !0, this.speakGeneration++, this.speechSynthesis.cancel(), this.emitEvent({ type: "pause" })) : (this.speechSynthesis.pause(), this.lacksNativePauseEvents && this.emitEvent({ type: "pause" })));
  }
  resume() {
    this.playbackState === "paused" && this.currentUtteranceIndex < this.currentUtterances.length && (this.isPausedInternal = !1, this.isSpeakingInternal = !0, this.setState("playing"), this.restartOnResume || this.pausedAtUtteranceIndex !== this.currentUtteranceIndex ? (this.emitEvent({ type: "resume" }), this.speak(this.currentUtteranceIndex)) : (this.speechSynthesis.resume(), this.lacksNativePauseEvents && this.emitEvent({ type: "resume" })), this.pausedAtUtteranceIndex = null);
  }
  stop() {
    this.cancelCurrentSpeech(), this.speakGeneration++, this.currentUtteranceIndex = 0, this.isSpeakingInternal = !1, this.isPausedInternal = !1, this.stopResumeInfinity(), this.restartOnResume && (this.restartOnResume = !1), this.setState("idle"), this.emitEvent({ type: "stop" });
  }
  // Playback Parameters
  setRate(e) {
    const t = ge(e, 0.1, 10, this.rate);
    t !== this.rate && (this.rate = t, this.scheduleRestartIfSpeaking());
  }
  getRate() {
    return this.rate;
  }
  setPitch(e) {
    const t = ge(e, 0, 2, this.pitch);
    t !== this.pitch && (this.pitch = t, this.scheduleRestartIfSpeaking());
  }
  getPitch() {
    return this.pitch;
  }
  setVolume(e) {
    const t = ge(e, 0, 1, this.volume);
    t !== this.volume && (this.volume = t, this.scheduleRestartIfSpeaking());
  }
  getVolume() {
    return this.volume;
  }
  // Voice, language, rate, pitch and volume are baked into the SpeechSynthesisUtterance at speak()-time:
  // restart it so a change applies now (or on resume when paused). Same-tick changes coalesce.
  scheduleRestartIfSpeaking() {
    if (this.playbackState === "paused") {
      this.pausedAtUtteranceIndex = null;
      return;
    }
    !this.isSpeakingInternal || this.restartPending || (this.restartPending = !0, queueMicrotask(() => {
      this.restartPending && (this.restartPending = !1, this.playbackState === "paused" ? this.pausedAtUtteranceIndex = null : this.isSpeakingInternal && this.speak(this.currentUtteranceIndex));
    }));
  }
  // State
  getState() {
    return this.playbackState;
  }
  getCurrentUtteranceIndex() {
    return this.currentUtteranceIndex;
  }
  setCurrentUtteranceIndex(e, t) {
    if (!ne(e, this.currentUtterances.length)) {
      t?.(!1);
      return;
    }
    if (e === this.currentUtteranceIndex) {
      t?.(!0);
      return;
    }
    const s = !this.isPausedInternal && this.isSpeakingInternal;
    s && (this.speakGeneration++, this.cancelCurrentSpeech()), this.currentUtteranceIndex = e, s && (this.isSpeakingInternal = !1, this.stopResumeInfinity(), this.setState("idle"), this.emitEvent({ type: "stop" })), t?.(!0);
  }
  getUtteranceCount() {
    return this.currentUtterances.length;
  }
  // Events
  on(e, t) {
    return this.events.on(e, t);
  }
  emitEvent(e) {
    this.events.emit(e.type, e);
  }
  setState(e) {
    const t = this.playbackState;
    if (this.playbackState = e, t !== e)
      switch (e) {
        case "idle":
          this.emitEvent({ type: "idle" });
          break;
        case "loading":
          this.emitEvent({ type: "loading" });
          break;
        case "ready":
          this.emitEvent({ type: "ready" });
          break;
      }
  }
  // Cleanup with comprehensive error handling
  async destroy() {
    this.stop(), this.stopResumeInfinity(), this.events.clear(), this.currentUtterances = [], this.currentVoice = null, this.speakingVoice = null, this.voiceManager = null, this.defaultVoice = null, this.initialized = !1;
  }
}
function ft(n) {
  return n.offlineAvailability === !0 || typeof navigator < "u" && navigator.onLine === !0;
}
class qc {
  id = "webspeech";
  name = "Web Speech API";
  voiceEngine = null;
  // No cache to bypass here — local API, no network cost to re-checking.
  async getVoices() {
    return this.voiceEngine || (this.voiceEngine = new ds(), await this.voiceEngine.initialize()), this.voiceEngine.getAvailableVoices();
  }
  // Offline voices keep it available without a connection.
  async isAvailable() {
    return (await this.getVoices()).some(ft);
  }
  async createEngine(e) {
    const t = new ds();
    return await t.initialize(), e && await t.setVoice(e), t;
  }
  async destroy() {
    this.voiceEngine && (await this.voiceEngine.destroy(), this.voiceEngine = null);
  }
}
function Gr(n, e) {
  return {
    source: "server",
    label: n.name,
    name: n.name,
    originalName: n.originalName,
    language: n.language,
    otherLanguages: n.otherLanguages,
    gender: n.gender ?? void 0,
    quality: n.quality,
    provider: n.provider,
    identifier: n.identifier,
    controls: e
  };
}
function vi(n, e, t) {
  const s = new Map(e.providers.map((i) => [i.id, i.controls]));
  return yi(n.map((i) => Gr(i, s.get(i.provider))), t);
}
function yi(n, e) {
  return e ? n.filter((t) => un(t, e)) : n;
}
function un(n, e) {
  return !e || n.provider !== void 0 && e.includes(n.provider);
}
class _e extends Error {
  status;
  type;
  title;
  instance;
  constructor(e, t) {
    super(e), this.name = "SpeechServerError", this.status = t.status, this.type = t.type, this.title = t.title, this.instance = t.instance;
  }
}
class Si extends _e {
  constructor(e) {
    super(e, { status: 408, type: "https://readium.org/speech-server/error#stall", title: "Synthesis Stalled" }), this.name = "SpeechServerStallError";
  }
}
class bi extends Error {
  constructor(e) {
    super(e), this.name = "SpeechServerAudioDecodeError";
  }
}
class wi extends Error {
  constructor(e) {
    super(e), this.name = "SpeechServerNetworkError";
  }
}
async function Be(n) {
  if ((n.headers.get("content-type") ?? "").includes("application/problem+json"))
    try {
      const t = await n.json();
      return new _e(t.detail || t.title || `Request failed with status ${n.status}`, {
        status: t.status ?? n.status,
        type: t.type,
        title: t.title,
        instance: t.instance
      });
    } catch {
    }
  return new _e(`Request failed with status ${n.status}`, { status: n.status });
}
function ki(n, e) {
  const t = [];
  let s = -1, i = -1;
  const a = () => {
    s !== -1 && (t.push({ text: Hr(n, s, i), offset: n[s].offset }), s = -1, i = -1);
  };
  for (let r = 0; r < n.length; r++) {
    const o = n[r];
    if (o.text.length > e) {
      a(), t.push({ text: o.text, offset: o.offset });
      continue;
    }
    const l = o.offset + o.text.length, c = s === -1 ? o.text.length : l - n[s].offset;
    s !== -1 && c > e && a(), s === -1 && (s = r), i = r;
  }
  return a(), t;
}
function Hr(n, e, t) {
  const s = n[e], i = n[t];
  return s === i ? s.text : n.slice(e, t + 1).map((a) => a.text).join("");
}
const hn = new RegExp(
  `[^${Ie}]*[${Ie}]+\\s*|[^${Ie}]+$`,
  "gu"
), qr = /\S+\s*|\s+/g;
function gt(n, e, t) {
  const s = [];
  for (const i of n.matchAll(t))
    i[0].length !== 0 && s.push({ text: i[0], offset: e + i.index, atomic: !1 });
  return s;
}
function An(n, e) {
  if (n.text.length <= e || n.atomic)
    return [n];
  const t = gt(n.text, n.offset, qr);
  if (t.length > 1)
    return t.flatMap((r) => An(r, e));
  const s = [];
  let i = n.offset, a = "";
  for (const r of n.text)
    a.length > 0 && a.length + r.length > e && (s.push({ text: a, offset: i, atomic: !1 }), i += a.length, a = ""), a += r;
  return a.length > 0 && s.push({ text: a, offset: i, atomic: !1 }), s;
}
function Kr(n, e) {
  if (n.length <= e)
    return [{ text: n, offset: 0 }];
  const s = gt(n, 0, hn).flatMap((i) => An(i, e));
  return ki(s, e);
}
function Wr(n, e) {
  if (n.length <= e)
    return [{ text: n, offset: 0 }];
  const t = [];
  let s = 0;
  for (const a of D(n))
    a.kind === "element" && (t.push(...gt(n.slice(s, a.start), s, hn)), t.push({ text: n.slice(a.start, a.end), offset: a.start, atomic: !0 }), s = a.end);
  t.push(...gt(n.slice(s), s, hn));
  const i = t.flatMap((a) => An(a, e));
  return ki(i, e);
}
const Qr = {
  wav: "audio/wav",
  mp3: "audio/mpeg",
  opus: "audio/ogg",
  ogg: "audio/ogg",
  aac: "audio/aac",
  flac: "audio/flac",
  webm: "audio/webm",
  m4a: "audio/mp4"
};
function Jr(n) {
  return Qr[n] ?? `audio/${n}`;
}
const Zr = ["flac", "wav", "opus", "aac", "ogg", "webm", "mp3"], Yr = ["opus", "aac", "webm", "ogg", "mp3", "wav", "flac"];
function Xr(n, e, t) {
  const s = (o) => t(Jr(o)) !== "", i = n.formats.filter(s);
  if (e.preferredFormat && i.includes(e.preferredFormat))
    return e.preferredFormat;
  const a = e.strategy === "bandwidth" ? Yr : Zr, r = [...a, ...i.filter((o) => !a.includes(o))];
  for (const o of r)
    if (i.includes(o))
      return o;
  return n.default;
}
const eo = /* @__PURE__ */ new Set(["wav", "flac"]), to = {
  mp3: 48,
  opus: 24,
  aac: 48,
  ogg: 48,
  webm: 32
};
function no(n, e, t) {
  return eo.has(n) || !e || !t ? void 0 : t.saveData === !0 || /2g/.test(t.effectiveType ?? "") ? to[n] : void 0;
}
const so = 3, io = 400;
function ao(n) {
  const e = atob(n), t = new Uint8Array(e.length);
  for (let s = 0; s < e.length; s++)
    t[s] = e.charCodeAt(s);
  return t.buffer;
}
function ro(n) {
  return ge(n, 0.25, 4, 1);
}
function st(n) {
  return n?.plain ?? n?.ssml ?? void 0;
}
function fs(n) {
  return n instanceof Si ? { message: n.message, status: n.status, type: n.type, title: n.title, instance: n.instance, recoverable: !0 } : n instanceof _e ? { message: n.message, status: n.status, type: n.type, title: n.title, instance: n.instance, recoverable: !1 } : n instanceof bi ? { message: n.message, recoverable: !1 } : n instanceof wi ? { message: n.message, recoverable: !0 } : n instanceof Error ? { message: n.message, recoverable: !1 } : { message: String(n), recoverable: !1 };
}
class oo {
  endpoints;
  fetchImpl;
  currentVoice = null;
  defaultVoice = null;
  voices = [];
  voicesRequest = null;
  initializing = null;
  serviceInfo = null;
  serviceInfoPromise = null;
  currentUtterances = [];
  isContextual;
  currentUtteranceIndex = 0;
  playbackState = "idle";
  events = new Je();
  speakGeneration = 0;
  loadGeneration = 0;
  // Rolling buffer of upcoming utterances' audio, fetched one at a time via prefetchChainTail.
  prefetchWindow;
  readyBufferChars;
  overLengthText;
  timeoutMs;
  formatOptions;
  voiceProviders;
  canPlayType;
  prefetchCache = /* @__PURE__ */ new Map();
  prefetchChainTail = Promise.resolve();
  // Bumped by clearPrefetchCache(), so a prefetch still queued in the chain isn't requested once cleared.
  prefetchGeneration = 0;
  // Every AbortController for a *prefetch* chunk request still in flight, so clearPrefetchCache
  // can abort them immediately instead of waiting on their wrapping promises to settle first.
  activeControllers = /* @__PURE__ */ new Set();
  // Every AbortController for the current *live* utterance's own chunk request(s) — kept separate
  // from activeControllers so invalidating stale prefetches never cancels live playback in flight.
  liveControllers = /* @__PURE__ */ new Set();
  isSpeakingInternal = !1;
  restartPending = !1;
  restartOnResume = !1;
  // The "start" of an utterance whose audio arrived while paused: told by resume(), as it starts then.
  heldStart = null;
  // Time spent paused, which a stall deadline doesn't count; see unpausedTime().
  pausedFor = 0;
  pausedSince = 0;
  audioContext = null;
  masterGain = null;
  scheduledChunks = [];
  boundaryRafHandle = null;
  rate = 1;
  pitch = 1;
  volume = 1;
  constructor(e) {
    this.endpoints = e.endpoints, this.fetchImpl = e.fetch ?? fetch.bind(globalThis), this.prefetchWindow = e.prefetchWindow ?? so, this.readyBufferChars = e.readyBufferChars ?? io, this.overLengthText = e.overLengthText ?? "split", this.timeoutMs = e.timeoutMs, this.formatOptions = e.format ?? {}, this.voiceProviders = e.voiceProviders, this.canPlayType = typeof Audio < "u" ? (t) => new Audio().canPlayType(t) : () => "";
  }
  // Lets a provider that already fetched /voices seed this engine without a second request.
  setAvailableVoices(e) {
    this.voices = yi(e, this.voiceProviders), this.voicesRequest = Promise.resolve(this.voices);
  }
  // Fetches the voices, and picks the default one by navigator.languages, as WebSpeechEngine does without languages
  async initialize() {
    this.initializing = (async () => {
      const e = await this.getAvailableVoices();
      return this.defaultVoice = await ei(void 0, e), !0;
    })();
    try {
      return await this.initializing;
    } finally {
      this.initializing = null;
    }
  }
  // Tags a fetch() TypeError (request never reached the network) as SpeechServerNetworkError,
  // so it can't be confused with a TypeError thrown later while reading the response.
  async fetchNetwork(e, t) {
    try {
      return await this.fetchImpl(e, t);
    } catch (s) {
      throw s instanceof TypeError ? new wi(s.message) : s;
    }
  }
  loadUtterances(e, t, s) {
    this.abortLiveControllers(), this.clearPrefetchCache(), this.currentUtterances = e, this.isContextual = s, this.currentUtteranceIndex = Pe(t ?? 0, e.length), this.setState("loading"), this.bufferUntilReady(++this.loadGeneration);
  }
  // Buffers enough utterances ahead of currentUtteranceIndex to cover readyBufferChars before
  // declaring "ready", so playback doesn't catch up to an empty prefetch cache right away —
  // starting from wherever playback will actually resume, not always utterance 0.
  async bufferUntilReady(e) {
    const t = Pe(this.currentUtteranceIndex, this.currentUtterances.length), s = Math.min(this.indexCoveringChars(this.readyBufferChars, t), this.ownIndexAfter(t, this.prefetchWindow)), i = [];
    for (let a = t; a <= s; a++) {
      if (this.isContextual?.(a)) continue;
      this.queuePrefetch(a);
      const r = this.prefetchCache.get(a);
      r && i.push(r.stream.then((o) => o[0].promise));
    }
    try {
      await Promise.all(i);
    } catch {
    }
    e !== this.loadGeneration || this.playbackState !== "loading" || this.setState("ready");
  }
  indexCoveringChars(e, t) {
    if (this.currentUtterances.length === 0)
      return -1;
    const s = Pe(t, this.currentUtterances.length);
    let i = 0;
    for (let a = s; a < this.currentUtterances.length; a++)
      if (!this.isContextual?.(a) && (i += (st(this.currentUtterances[a]) ?? "").length, i >= e))
        return a;
    return this.currentUtterances.length - 1;
  }
  // The `count`-th utterance it speaks after `index`, else the last index.
  ownIndexAfter(e, t) {
    if (t <= 0) return e;
    let s = t;
    for (let i = e + 1; i < this.currentUtterances.length; i++)
      if (!this.isContextual?.(i) && --s === 0) return i;
    return this.currentUtterances.length - 1;
  }
  // The utterance's own voice when this server has it, else the current voice.
  async voiceFor(e) {
    let t;
    this.voices.length === 0 && await (this.initializing ?? this.getAvailableVoices()).catch((r) => {
      t = r;
    });
    const s = this.currentVoice?.provider === void 0 ? this.currentVoice?.identifier : void 0;
    s && (this.currentVoice = this.voices.find((r) => r.identifier === s || r.name === s) ?? this.currentVoice);
    const a = (e?.voice ? this.voices.find((r) => r.identifier === e.voice || r.name === e.voice) : void 0) ?? this.currentVoice ?? this.defaultVoice;
    if (t !== void 0 && a && !un(a, this.voiceProviders)) throw t;
    return a;
  }
  setVoice(e) {
    const t = this.currentVoice?.identifier ?? this.currentVoice?.name;
    if (typeof e == "string") {
      const s = this.voices.find((i) => i.identifier === e || i.name === e);
      s ? this.currentVoice = s : (this.currentVoice = {
        source: "server",
        label: e,
        name: e,
        originalName: e,
        language: "",
        identifier: e
      }, this.getAvailableVoices().then((i) => {
        if (this.currentVoice?.identifier !== e)
          return;
        const a = i.find((r) => r.identifier === e || r.name === e);
        a && (this.currentVoice = a, (a.identifier !== e || a.controls?.speed === !0) && (this.clearPrefetchCache(), this.scheduleRestartIfSpeaking()));
      }).catch(() => {
      }));
    } else
      this.currentVoice = e;
    (this.currentVoice?.identifier ?? this.currentVoice?.name) !== t && (this.clearPrefetchCache(), this.scheduleRestartIfSpeaking());
  }
  // The default voice until one is set
  getCurrentVoice() {
    return this.currentVoice ?? this.defaultVoice;
  }
  async getAvailableVoices() {
    return this.voices.length > 0 ? this.voices : (this.voicesRequest ??= this.fetchVoices().catch((e) => {
      throw this.voicesRequest = null, e;
    }), this.voicesRequest);
  }
  async fetchVoices() {
    const [e, t] = await Promise.all([this.fetchNetwork(this.endpoints.voices), this.getServiceInfo()]);
    if (!e.ok)
      throw await Be(e);
    const s = await e.json();
    return this.voices = vi(s, t, this.voiceProviders), this.voices;
  }
  // Cached after the first successful fetch; a failed fetch isn't cached, so the next
  // synthesize() call retries rather than being stuck on a transient network error.
  async getServiceInfo() {
    return this.serviceInfo ? this.serviceInfo : (this.serviceInfoPromise || (this.serviceInfoPromise = this.fetchServiceInfo().catch((e) => {
      throw this.serviceInfoPromise = null, e;
    })), this.serviceInfo = await this.serviceInfoPromise, this.serviceInfo);
  }
  async fetchServiceInfo() {
    const e = await this.fetchNetwork(this.endpoints.service);
    if (!e.ok)
      throw await Be(e);
    return e.json();
  }
  speak(e) {
    if (e !== void 0) {
      if (!ne(e, this.currentUtterances.length))
        throw new Error("Invalid utterance index");
      this.moveTo(e);
    }
    if (this.restartPending = !1, this.restartOnResume = !1, this.currentUtterances.length === 0) {
      console.warn("No utterances loaded");
      return;
    }
    this.stopAudio(), this.abortLiveControllers();
    const t = ++this.speakGeneration;
    this.isSpeakingInternal = !0, this.setState(this.prefetchCache.get(this.currentUtteranceIndex)?.arrived ? "playing" : "loading"), this.synthesizeAndPlay(t);
  }
  async synthesizeAndPlay(e) {
    const t = this.currentUtteranceIndex;
    try {
      const s = await this.resolveSynthesisStream(t);
      if (e !== this.speakGeneration)
        return;
      const i = await this.voiceFor(this.currentUtterances[t]);
      if (e !== this.speakGeneration)
        return;
      await this.scheduleChunksStreaming(s, e, i), this.fillPrefetchWindow(t);
    } catch (s) {
      if (e !== this.speakGeneration)
        return;
      this.isSpeakingInternal = !1, this.setState("idle"), this.emitEvent({
        type: "error",
        detail: fs(s)
      });
    }
  }
  // Reuses a cached prefetch if one exists; a fresh fetch bypasses the prefetch chain
  // (shouldn't wait behind buffered-ahead requests), and a failed prefetch retries fresh.
  async resolveSynthesisStream(e) {
    const t = this.prefetchCache.get(e);
    if (t) {
      this.prefetchCache.delete(e);
      try {
        const s = await t.stream;
        for (const { controller: i } of s)
          this.activeControllers.delete(i), this.liveControllers.add(i);
        return s;
      } catch {
      }
    }
    return this.synthesizeStream(e, !1);
  }
  // Chains up to `prefetchWindow` upcoming indices onto prefetchChainTail, one at a time.
  fillPrefetchWindow(e) {
    const t = this.ownIndexAfter(e, this.prefetchWindow);
    for (let s = e + 1; s <= t; s++)
      this.isContextual?.(s) || this.queuePrefetch(s);
  }
  queuePrefetch(e) {
    if (this.prefetchCache.has(e))
      return;
    const t = this.prefetchGeneration, s = this.prefetchChainTail.then(() => {
      if (t !== this.prefetchGeneration) throw new Error("Prefetch cleared before it was requested");
      return this.synthesizeStream(e, !0);
    }), i = { stream: s, arrived: !1 };
    this.prefetchCache.set(e, i), s.then((a) => a[0].promise).then(() => i.arrived = !0, () => {
    }), this.prefetchChainTail = s.then((a) => Promise.all(a.map((r) => r.promise))).then(
      () => {
      },
      () => {
      }
    ), s.catch(() => {
    }), s.then((a) => a.forEach((r) => r.promise.catch(() => {
    }))).catch(() => {
    });
  }
  clearPrefetchCache() {
    this.prefetchGeneration++, this.prefetchCache.clear(), this.activeControllers.forEach((e) => e.abort()), this.activeControllers.clear();
  }
  abortLiveControllers() {
    this.liveControllers.forEach((e) => e.abort()), this.liveControllers.clear();
  }
  async synthesizeStream(e, t) {
    const s = this.currentUtterances[e], i = !s.plain && !!s.ssml, a = s.language, r = st(s) ?? "", o = i ? mi(r).map : void 0, l = st(this.currentUtterances[e - 1]), c = st(this.currentUtterances[e + 1]), u = await this.getServiceInfo(), h = Xr(u.output, this.formatOptions, this.canPlayType), d = navigator.connection, f = no(h, this.formatOptions.adaptBitrateToNetwork ?? !1, d);
    if (r.length <= u.limits.maxTextLength) {
      const m = new AbortController();
      return (t ? this.activeControllers : this.liveControllers).add(m), [{
        promise: this.synthesizeChunk({ content: s, text: r, textOffset: 0, useSSML: i, ssmlMap: o, language: a, prevText: l, nextText: c, format: h, bitrate: f, controller: m }),
        controller: m
      }];
    }
    if (this.overLengthText === "error")
      throw new _e(
        `Text exceeds this server's maximum length of ${u.limits.maxTextLength} characters`,
        {
          status: 413,
          type: "https://readium.org/speech-server/error#payload_too_large",
          title: "Payload Too Large"
        }
      );
    const g = Math.min(u.limits.maxTextLength, this.readyBufferChars), v = i ? Wr(r, g) : Kr(r, g), p = [];
    let k = Promise.resolve();
    for (let m = 0; m < v.length; m++) {
      const b = m === 0 ? l : v[m - 1].text, E = m === v.length - 1 ? c : v[m + 1].text, C = v[m], y = new AbortController();
      (t ? this.activeControllers : this.liveControllers).add(y);
      const w = k.then(
        () => this.synthesizeChunk({ content: s, text: C.text, textOffset: C.offset, useSSML: i, ssmlMap: o, language: a, prevText: b, nextText: E, format: h, bitrate: f, controller: y })
      );
      p.push({ promise: w, controller: y }), k = w;
    }
    return p;
  }
  async synthesizeChunk(e) {
    const { content: t, text: s, textOffset: i, useSSML: a, ssmlMap: r, language: o, prevText: l, nextText: c, format: u, bitrate: h, controller: d } = e;
    try {
      const f = await this.voiceFor(t);
      if (f && !un(f, this.voiceProviders)) throw new Error(`${f.identifier ?? f.name} isn't a voice of ${this.voiceProviders.join(", ")}`);
      const g = await this.fetchNetwork(this.endpoints.synthesize, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: t.id,
          text: a ? s : ri(s),
          ssml: a,
          language: o,
          voice: f?.identifier ?? f?.name,
          prev_utterance: l,
          next_utterance: c,
          boundary: !0,
          output: { format: u, bitrate: h, speed: this.rate, pitch: this.pitch }
        }),
        signal: d.signal
      });
      if (!g.ok)
        throw await Be(g);
      const v = await g.json(), p = ao(v.audio);
      let k;
      try {
        k = await this.ensureAudioContext().decodeAudioData(p);
      } catch {
        throw new bi("Audio playback failed");
      }
      return { audioBuffer: k, format: v.format, boundaries: v.boundaries, textOffset: i, ssmlMap: r };
    } finally {
      this.activeControllers.delete(d), this.liveControllers.delete(d);
    }
  }
  // May run ahead of a user gesture (called from synthesizeChunk during prefetch), but only
  // constructs the context here — actual playback still only ever starts from speak().
  ensureAudioContext() {
    return this.audioContext || (this.audioContext = new AudioContext(), this.masterGain = this.audioContext.createGain(), this.masterGain.gain.value = this.volume, this.masterGain.connect(this.audioContext.destination)), this.audioContext;
  }
  // Races a chunk against bufferedAheadMs + timeoutMs rather than a flat per-request timeout,
  // since a slow chunk is harmless as long as buffered audio still covers it.
  awaitWithStallDeadline(e, t, s) {
    if (this.timeoutMs === void 0)
      return e;
    const i = s + this.timeoutMs, a = this.unpausedTime() + i;
    return new Promise((r, o) => {
      const l = () => {
        const u = a - this.unpausedTime();
        if (u > 0) {
          c = setTimeout(l, u);
          return;
        }
        t.abort(), o(new Si(`No audio chunk arrived within ${i.toFixed(0)}ms of the playback buffer running dry`));
      };
      let c = setTimeout(l, i);
      e.then(
        (u) => {
          clearTimeout(c), r(u);
        },
        (u) => {
          clearTimeout(c), o(u);
        }
      );
    });
  }
  // Milliseconds not spent paused: stands still while paused.
  unpausedTime() {
    const e = performance.now();
    return e - this.pausedFor - (this.playbackState === "paused" ? e - this.pausedSince : 0);
  }
  // Schedules chunks onto one continuous AudioContext timeline as they resolve.
  async scheduleChunksStreaming(e, t, s) {
    const i = await this.awaitWithStallDeadline(e[0].promise, e[0].controller, 0);
    if (t !== this.speakGeneration)
      return;
    const a = this.ensureAudioContext(), r = this.playbackState === "paused";
    !r && a.state === "suspended" && a.resume().catch(() => {
    });
    const o = this.masterGain, c = s?.controls?.speed === !0 ? 1 : ro(this.rate);
    this.scheduledChunks = [];
    const u = { type: "start", detail: { voice: s } };
    r ? this.heldStart = u : (this.setState("playing"), this.emitEvent(u));
    let h = a.currentTime, d = null;
    const f = (g) => {
      const v = a.createBufferSource();
      v.buffer = g.audioBuffer, v.playbackRate.value = c, v.connect(o), v.start(h), d && (d.onended = null), v.onended = () => this.handleUtteranceEnded(t), d = v, this.scheduledChunks.push({ chunk: g, startTime: h, node: v, nextBoundaryIndex: 0, rate: c }), h += g.audioBuffer.duration / c;
    };
    f(i), r || this.startBoundaryPolling(t);
    for (let g = 1; g < e.length; g++) {
      let v;
      try {
        const p = Math.max(0, (h - a.currentTime) * 1e3);
        v = await this.awaitWithStallDeadline(e[g].promise, e[g].controller, p);
      } catch (p) {
        t === this.speakGeneration && this.emitEvent({ type: "error", detail: fs(p) });
        return;
      }
      if (t !== this.speakGeneration)
        return;
      f(v);
    }
  }
  handleUtteranceEnded(e) {
    e === this.speakGeneration && (this.checkBoundaries(), this.stopBoundaryPolling(), this.isSpeakingInternal = !1, this.currentUtteranceIndex >= this.currentUtterances.length - 1 && this.setState("idle"), this.emitEvent({ type: "end" }));
  }
  startBoundaryPolling(e) {
    const t = () => {
      e === this.speakGeneration && (this.checkBoundaries(), this.boundaryRafHandle = requestAnimationFrame(t));
    };
    this.boundaryRafHandle = requestAnimationFrame(t);
  }
  stopBoundaryPolling() {
    this.boundaryRafHandle !== null && (cancelAnimationFrame(this.boundaryRafHandle), this.boundaryRafHandle = null);
  }
  checkBoundaries() {
    if (!this.audioContext)
      return;
    const e = this.audioContext.currentTime;
    for (const t of this.scheduledChunks) {
      const s = t.chunk.boundaries ?? [];
      for (; t.nextBoundaryIndex < s.length && e >= t.startTime + s[t.nextBoundaryIndex].elapsedTime / t.rate; ) {
        const i = s[t.nextBoundaryIndex], a = i.charIndex + t.chunk.textOffset;
        let r = a, o = i.charLength;
        if (t.chunk.ssmlMap) {
          const l = t.chunk.ssmlMap;
          r = Fe(l, a), o = Math.max(0, Fe(l, a + i.charLength) - r);
        }
        this.emitEvent({
          type: "boundary",
          detail: {
            name: i.name,
            charIndex: r,
            charLength: o,
            elapsedTime: i.elapsedTime
          }
        }), t.nextBoundaryIndex++;
      }
    }
  }
  stopAudio() {
    this.stopBoundaryPolling();
    for (const e of this.scheduledChunks) {
      e.node.onended = null;
      try {
        e.node.stop();
      } catch {
      }
      e.node.disconnect();
    }
    this.scheduledChunks = [], this.heldStart = null;
  }
  pause() {
    const e = this.playbackState === "loading" && this.isSpeakingInternal;
    (this.playbackState === "playing" || e) && (this.ensureAudioContext().suspend().catch(() => {
    }), this.stopBoundaryPolling(), this.isSpeakingInternal = !1, this.setState("paused"), this.emitEvent({ type: "pause" }));
  }
  resume() {
    if (this.playbackState === "paused" && this.audioContext) {
      if (this.restartOnResume) {
        this.emitEvent({ type: "resume" }), this.speak(this.currentUtteranceIndex);
        return;
      }
      if (this.scheduledChunks.length === 0) {
        this.isSpeakingInternal = !0, this.setState("loading"), this.emitEvent({ type: "resume" });
        return;
      }
      this.audioContext.resume().catch(() => {
      }), this.startBoundaryPolling(this.speakGeneration), this.isSpeakingInternal = !0, this.setState("playing"), this.emitEvent({ type: "resume" });
      const e = this.heldStart;
      this.heldStart = null, e && this.emitEvent(e);
    }
  }
  stop() {
    this.speakGeneration++, this.loadGeneration++, this.stopAudio(), this.abortLiveControllers(), this.clearPrefetchCache(), this.isSpeakingInternal = !1, this.restartOnResume = !1, this.currentUtteranceIndex = 0, this.setState("idle"), this.emitEvent({ type: "stop" });
  }
  setRate(e) {
    const t = ge(e, 0.1, 10, this.rate);
    t !== this.rate && (this.rate = t, this.clearPrefetchCache(), this.scheduleRestartIfSpeaking());
  }
  getRate() {
    return this.rate;
  }
  setPitch(e) {
    const t = ge(e, 0, 2, this.pitch);
    t !== this.pitch && (this.pitch = t, this.clearPrefetchCache(), this.scheduleRestartIfSpeaking());
  }
  getPitch() {
    return this.pitch;
  }
  setVolume(e) {
    const t = ge(e, 0, 1, this.volume);
    t !== this.volume && (this.volume = t, this.masterGain && (this.masterGain.gain.value = this.volume));
  }
  getVolume() {
    return this.volume;
  }
  // Voice, language, rate and pitch are baked into each chunk's synthesis request at fetch-time:
  // restart the utterance so a change applies now (or on resume when paused). Same-tick changes coalesce.
  scheduleRestartIfSpeaking() {
    if (this.playbackState === "paused") {
      this.restartOnResume = !0;
      return;
    }
    !this.isSpeakingInternal || this.restartPending || (this.restartPending = !0, queueMicrotask(() => {
      this.restartPending && (this.restartPending = !1, this.playbackState === "paused" ? this.restartOnResume = !0 : this.isSpeakingInternal && this.speak(this.currentUtteranceIndex));
    }));
  }
  getState() {
    return this.playbackState;
  }
  getCurrentUtteranceIndex() {
    return this.currentUtteranceIndex;
  }
  setCurrentUtteranceIndex(e, t) {
    if (!ne(e, this.currentUtterances.length)) {
      t?.(!1);
      return;
    }
    if (e === this.currentUtteranceIndex) {
      t?.(!0);
      return;
    }
    this.stopAudio(), this.speakGeneration++, this.abortLiveControllers(), this.moveTo(e), this.playbackState === "paused" ? this.restartOnResume = !0 : this.isSpeakingInternal && (this.isSpeakingInternal = !1, this.setState("idle"), this.emitEvent({ type: "stop" })), this.isContextual?.(e) && this.fillPrefetchWindow(e), t?.(!0);
  }
  // Prefetched audio is kept while all of it is still ahead, within the window.
  moveTo(e) {
    const t = this.ownIndexAfter(e, this.prefetchWindow);
    [...this.prefetchCache.keys()].some((s) => s < e || s > t) && this.clearPrefetchCache(), this.currentUtteranceIndex = e;
  }
  getUtteranceCount() {
    return this.currentUtterances.length;
  }
  on(e, t) {
    return this.events.on(e, t);
  }
  emitEvent(e) {
    this.events.emit(e.type, e);
  }
  setState(e) {
    const t = this.playbackState;
    if (this.playbackState = e, e === "paused" && t !== "paused" && (this.pausedSince = performance.now()), t === "paused" && e !== "paused" && (this.pausedFor += performance.now() - this.pausedSince), t !== e)
      switch (e) {
        case "idle":
          this.emitEvent({ type: "idle" });
          break;
        case "loading":
          this.emitEvent({ type: "loading" });
          break;
        case "ready":
          this.emitEvent({ type: "ready" });
          break;
      }
  }
  async destroy() {
    this.stop(), await this.audioContext?.close(), this.audioContext = null, this.masterGain = null, this.events.clear(), this.currentUtterances = [], this.currentVoice = null, this.defaultVoice = null, this.voices = [], this.voicesRequest = null;
  }
}
class Kc {
  id = "speech-server";
  name = "Readium Speech Server";
  options;
  fetchImpl;
  voices = null;
  constructor(e) {
    this.options = e, this.fetchImpl = e.fetch ?? fetch.bind(globalThis);
  }
  async getVoices(e) {
    if (this.voices && !e)
      return this.voices;
    const [t, s] = await Promise.all([
      this.fetchImpl(this.options.endpoints.voices),
      this.fetchImpl(this.options.endpoints.service)
    ]);
    if (!t.ok)
      throw await Be(t);
    if (!s.ok)
      throw await Be(s);
    const i = await t.json(), a = await s.json();
    return this.voices = vi(i, a, this.options.voiceProviders), this.voices;
  }
  async isAvailable() {
    try {
      return await this.getVoices(!0), !0;
    } catch {
      return !1;
    }
  }
  async createEngine(e) {
    const t = new oo(this.options);
    return this.voices && t.setAvailableVoices(this.voices), e && t.setVoice(e), t;
  }
  async destroy() {
    this.voices = null;
  }
}
function lo(n) {
  return n.detail?.recoverable === !0;
}
const Tt = (n, e) => {
  const t = [...n];
  return t.find((s) => L(s) === e) ?? t.find((s) => s.name === e);
}, xn = (n) => {
  const e = /* @__PURE__ */ new Map();
  return n.flat().forEach((t) => {
    const s = L(t);
    e.has(s) || e.set(s, t);
  }), [...e.values()];
};
async function ot(n, e, t, s) {
  const i = (await n.getVoices()).filter(ft);
  if (i.length === 0) return null;
  const a = e || (typeof navigator < "u" ? navigator.language : "en"), [r] = At([a]), { voicesByLang: o } = xt(i, [r]), l = o.get(r.baseLang) ?? [], c = l.length > 0 ? l : i, u = t ? En(c, (d) => d.gender === t) : c, h = Zs(u, s);
  return Js(a, h);
}
const co = {
  start: !0,
  pause: !0,
  resume: !0,
  end: !0,
  stop: !0,
  skip: !0,
  error: !0,
  boundary: !0,
  mark: !0,
  idle: !0,
  loading: !0,
  ready: !0,
  voiceschanged: !0,
  languagefallback: !0,
  enginefallback: !0,
  enginerecovered: !0
}, Ei = (...n) => Object.keys(co).filter((e) => !n.includes(e)), uo = 3e4, ho = Ei("error", "languagefallback", "enginefallback", "enginerecovered");
class fo {
  activeEngine;
  primaryProvider;
  fallbackProvider;
  onFailure;
  healthCheckIntervalMs;
  // Once true, "error" events are always forwarded as-is — either because we already swapped
  // (nothing left to fall back to), or because falling back itself failed once already.
  // Reset to false after recovering to the primary, so a later failure can fall back again.
  hasFallenBack = !1;
  healthCheckTimer = null;
  // Set once a health-check probe confirms the primary is reachable again; the actual swap still
  // waits for the active engine to stop playing, see maybeRecoverNow().
  primaryReachable = !1;
  // State the ReadiumSpeechPlaybackEngine interface doesn't expose getters for, kept here so it
  // can be replayed into a freshly created fallback (or recovered primary) engine.
  currentUtterances = [];
  currentIsContextual;
  lastVoiceRequest;
  // While on the fallback: each voice id it met and doesn't have, and the id of the fallback voice speaking it, if any.
  replacedVoices = [];
  // While on the fallback: the primary engine it replaces.
  replacedEngine = null;
  // Live, not a snapshot — a swap in progress reads these at "ready" time, not when it started.
  desiredIndex = 0;
  desiredPlaying = !1;
  // False the instant a new engine becomes active, true once it's actually been told to speak().
  // While false, playback state/index live here instead of on the (unspoken) active engine.
  engineStarted = !0;
  // True while activeEngine is untrustworthy, so control methods must only update desired state: during
  // swapToFallback()/recoverToPrimary() until the arriving engine is loaded, and while the fallback picks voices for a queue.
  swapInFlight = !1;
  // Bumped only by destroy(), to abort an in-flight swap and destroy the arriving engine instead
  // of adopting it. stop()/loadUtterances()/speak() let an in-flight swap land instead.
  teardownEpoch = 0;
  // Bumped by every loadUtterances() call, so startEngineWhenReady() can tell its queue is stale.
  loadToken = 0;
  // Every voice each engine has listed, by id, kept across listings as each lists only what it was asked for.
  listedVoices = /* @__PURE__ */ new WeakMap();
  events = new Je();
  unbindActiveEngine = null;
  constructor(e) {
    this.activeEngine = e.primaryEngine, this.primaryProvider = e.primaryProvider, this.fallbackProvider = e.fallbackProvider, this.onFailure = e.onFailure ?? "fallback", this.healthCheckIntervalMs = e.healthCheckIntervalMs ?? uo, this.lastVoiceRequest = e.primaryEngine.getCurrentVoice() ?? void 0, this.bindActiveEngine();
  }
  async initialize() {
    return this.activeEngine.initialize?.();
  }
  // Mid-swap, only records the new queue live — activeEngine is dying/about to be replaced.
  loadUtterances(e, t, s) {
    if (this.loadToken++, this.currentUtterances = e, this.currentIsContextual = s, this.desiredIndex = t ?? 0, this.desiredPlaying = !1, !this.swapInFlight) {
      if (this.unmetVoices(this.activeEngine, e, s).length > 0) {
        this.loadReplacingVoices(this.activeEngine);
        return;
      }
      this.engineStarted = !0, this.activeEngine.loadUtterances(this.withEngineVoices(e, this.activeEngine), t, s);
    }
  }
  setVoice(e) {
    if (this.lastVoiceRequest = e, this.replacedEngine) {
      this.setFallbackVoice(e);
      return;
    }
    this.activeEngine.setVoice(e);
  }
  getCurrentVoice() {
    return this.activeEngine.getCurrentVoice();
  }
  // Reachable voices only, on either engine, so content isn't given a voice that fails for lack of network.
  // On the fallback, also the primary voices it picked a voice for, and those of voiceIds.
  async getAvailableVoices(e, t) {
    const s = this.activeEngine, i = this.replacedEngine, a = [...this.replacedVoices.filter((l) => l.replacement).map((l) => l.voice), ...t ?? []], r = i ? a.flatMap((l) => this.listedVoice(i, l) ?? []) : [], o = await s.getAvailableVoices(e, t);
    return this.recordListedVoices(s, o), xn([this.reachableVoices(o), r]);
  }
  // The navigator advances to the next utterance via speak(nextIndex) — the one gap where we can
  // recover without an audible glitch, so intercept it if the primary is already reachable.
  speak(e) {
    if (e !== void 0 && !ne(e, this.currentUtterances.length))
      throw new Error("Invalid utterance index");
    if (this.desiredIndex = e ?? this.desiredIndex, this.desiredPlaying = !0, !this.swapInFlight) {
      if (this.hasFallenBack && this.primaryReachable && this.activeEngine.getState() !== "playing") {
        this.recoverToPrimary();
        return;
      }
      this.engineStarted = !0, this.activeEngine.speak(this.desiredIndex);
    }
  }
  pause() {
    this.desiredPlaying = !1, this.isEngineTrusted() && this.activeEngine.pause();
  }
  resume() {
    if (this.desiredPlaying = !0, !this.swapInFlight) {
      if (!this.engineStarted) {
        this.engineStarted = !0, this.activeEngine.speak(this.desiredIndex);
        return;
      }
      this.activeEngine.resume();
    }
  }
  // Lets an in-flight swap land rather than aborting it — aborting would strand the wrapper on
  // the already-failed primary in the swapToFallback direction.
  stop() {
    this.desiredPlaying = !1, this.desiredIndex = 0, !this.swapInFlight && (this.engineStarted = !0, this.activeEngine.stop());
  }
  setRate(e) {
    this.activeEngine.setRate(e);
  }
  getRate() {
    return this.activeEngine.getRate();
  }
  setPitch(e) {
    this.activeEngine.setPitch(e);
  }
  getPitch() {
    return this.activeEngine.getPitch();
  }
  setVolume(e) {
    this.activeEngine.setVolume(e);
  }
  getVolume() {
    return this.activeEngine.getVolume();
  }
  // True only when this.activeEngine is safe to read from directly: no swap in flight, and it's
  // actually been told to speak() (otherwise its own state/index don't reflect desired* yet).
  isEngineTrusted() {
    return !this.swapInFlight && this.engineStarted;
  }
  getState() {
    return this.isEngineTrusted() ? this.activeEngine.getState() : this.desiredPlaying ? "loading" : "paused";
  }
  getCurrentUtteranceIndex() {
    return this.isEngineTrusted() ? this.activeEngine.getCurrentUtteranceIndex() : this.desiredIndex;
  }
  // Keeps desiredIndex authoritative even while trusted, like speak() does — otherwise a seek
  // followed by a failure with no intervening speak() would resume at the stale pre-seek index.
  setCurrentUtteranceIndex(e, t) {
    if (!ne(e, this.currentUtterances.length)) {
      t?.(!1);
      return;
    }
    if (this.desiredIndex = e, !this.isEngineTrusted()) {
      t?.(!0);
      return;
    }
    this.activeEngine.setCurrentUtteranceIndex(e, t);
  }
  getUtteranceCount() {
    return this.isEngineTrusted() ? this.activeEngine.getUtteranceCount() : this.currentUtterances.length;
  }
  on(e, t) {
    return this.events.on(e, t);
  }
  emitEvent(e) {
    this.events.emit(e.type, e);
  }
  bindActiveEngine() {
    const e = this.activeEngine, t = ho.map((s) => e.on(s, (i) => {
      this.emitEvent(i), this.maybeRecoverNow();
    }));
    t.push(e.on("error", (s) => this.handleError(s))), this.unbindActiveEngine = () => t.forEach((s) => s());
  }
  handleError(e) {
    if (this.hasFallenBack || this.swapInFlight || this.onFailure === "error" || !lo(e)) {
      this.emitEvent(e);
      return;
    }
    this.swapToFallback(e);
  }
  // Copies playback parameters onto a freshly created engine — shared by both swap directions so
  // this can't drift between them the way two separately maintained copies did.
  copyPlaybackParameters(e, t) {
    t.setRate(e.getRate()), t.setPitch(e.getPitch()), t.setVolume(e.getVolume());
  }
  // Starts or defers a freshly loaded engine based on live intent, not a snapshot from before the
  // swap — shared by both swap directions so a racing pause()/speak() is respected either way.
  startEngineWhenReady(e) {
    const t = this.loadToken, s = e.on("ready", () => {
      s(), t === this.loadToken && (this.engineStarted || (this.desiredPlaying ? (this.engineStarted = !0, e.speak(this.desiredIndex)) : this.engineStarted = !1));
    });
  }
  // Polls the primary provider until it's available again, then hands off to maybeRecoverNow()
  // to swap back at the next safe moment. Chained setTimeout rather than setInterval so a slow
  // probe can't overlap with the next one. A provider without isAvailable() is never recovered.
  startHealthCheck() {
    const e = this.primaryProvider.isAvailable?.bind(this.primaryProvider);
    this.healthCheckTimer !== null || !e || (this.healthCheckTimer = setTimeout(async () => {
      this.healthCheckTimer = null, await e().catch(() => !1) ? (this.primaryReachable = !0, this.maybeRecoverNow()) : this.startHealthCheck();
    }, this.healthCheckIntervalMs));
  }
  // Swaps back to the primary the moment nothing is audibly playing, so a caller never hears a
  // voice change mid-utterance.
  maybeRecoverNow() {
    !this.hasFallenBack || !this.primaryReachable || this.swapInFlight || this.activeEngine.getState() !== "playing" && this.recoverToPrimary();
  }
  async swapToFallback(e) {
    let t = null, s = [];
    const i = this.activeEngine;
    await this.performSwap(
      async () => {
        await this.listUtteranceVoices(i, this.currentUtterances);
        const a = this.currentUtterances[this.desiredIndex]?.voice, r = (a ? this.listedVoice(i, a) : void 0) ?? i.getCurrentVoice() ?? (typeof this.lastVoiceRequest == "object" ? this.lastVoiceRequest : null), o = this.currentUtterances[this.desiredIndex]?.language || r?.language;
        if (t = await ot(this.fallbackProvider, o, r?.gender, r ? De(r) : !0), !t) throw new Error("no offline-available fallback voice found");
        return a && !this.currentIsContextual?.(this.desiredIndex) && (s = [{ voice: a, replacement: L(t) }]), this.fallbackProvider.createEngine(t);
      },
      () => (this.hasFallenBack = !0, this.replacedVoices = s, this.replacedEngine = i, this.onFailure === "fallbackAndRecover" && this.startHealthCheck(), { type: "enginefallback", detail: { reason: e.detail, voice: t } }),
      () => {
        this.hasFallenBack = !0, this.emitEvent(e);
      }
    );
  }
  // Picks a fallback voice for each voice of the utterances that the fallback neither has nor has met yet.
  // A voice the primary listed gets the fallback's closest voice to it. Another gets the fallback's closest voice
  // in the utterance's language. Without a language or a fallback voice in it, the engine speaks it with its current voice.
  async fallbackVoicesFor(e, t) {
    const s = this.replacedEngine;
    if (!s) return;
    await this.listUtteranceVoices(e, t);
    const i = /* @__PURE__ */ new Map();
    this.unmetVoices(e, t).forEach(({ voice: r, language: o }) => {
      i.get(r) || i.set(r, o);
    });
    const a = await Promise.all([...i].map(async ([r, o]) => {
      const l = this.listedVoice(s, r);
      if (l) {
        const h = await ot(this.fallbackProvider, l.language, l.gender, De(l)).catch(() => null);
        return { voice: r, replacement: h ? L(h) : void 0 };
      }
      const c = o ? await ot(this.fallbackProvider, o, void 0, !0).catch(() => null) : null, u = c && Y(c.language) === Y(o);
      return { voice: r, replacement: u ? L(c) : void 0 };
    }));
    e === this.activeEngine && this.replacedVoices.push(...a.filter((r) => !this.replacementFor(r.voice)));
  }
  // The utterances whose voice the fallback neither has nor has met yet, leaving out those another engine speaks.
  unmetVoices(e, t, s) {
    return this.replacedEngine ? t.filter((i, a) => i.voice && !s?.(a) && !this.replacementFor(i.voice) && !this.listedVoice(e, i.voice)) : [];
  }
  replacementFor(e) {
    return this.replacedVoices.find((t) => t.voice === e);
  }
  // Loads the live queue into the engine. On the fallback, first picks how to speak the voices it meets for the first time.
  async loadReplacingVoices(e) {
    const t = this.teardownEpoch;
    let s = this.unmetVoices(e, this.currentUtterances, this.currentIsContextual);
    const i = s.length > 0;
    for (i && (this.swapInFlight = !0, this.unbindActiveEngine?.(), ["playing", "paused", "loading"].includes(e.getState()) && e.stop()); s.length > 0; ) {
      if (await this.fallbackVoicesFor(e, s), t !== this.teardownEpoch) return;
      s = this.unmetVoices(e, this.currentUtterances, this.currentIsContextual);
    }
    i && this.bindActiveEngine(), this.swapInFlight = !1, this.engineStarted = !1, this.startEngineWhenReady(e), e.loadUtterances(this.withEngineVoices(this.currentUtterances, e), this.desiredIndex, this.currentIsContextual);
  }
  // Sets the voice on the fallback by the same rule as an utterance's voice.
  async setFallbackVoice(e) {
    const t = this.activeEngine, s = typeof e == "string" ? { voice: e } : { voice: L(e), language: e.language };
    if (this.unmetVoices(t, [s]).length > 0 && await this.fallbackVoicesFor(t, [s]), e !== this.lastVoiceRequest || t !== this.activeEngine) return;
    const [i] = this.withEngineVoices([s], t);
    i.voice && t.setVoice(i.voice === s.voice ? e : i.voice);
  }
  async recoverToPrimary() {
    await this.performSwap(
      () => this.primaryProvider.createEngine(this.lastVoiceRequest),
      (e) => (this.hasFallenBack = !1, this.primaryReachable = !1, this.replacedVoices = [], this.replacedEngine = null, { type: "enginerecovered", detail: { voice: e.getCurrentVoice() } }),
      () => {
        this.primaryReachable = !1, this.startHealthCheck();
      }
    );
  }
  // Shared by both swap directions so the epoch/teardown races and event-forwarding rebind
  // can't drift between them. createEngine builds the replacement (and may fail, invoking
  // onCreateFailed instead of swapping); onSwapped runs once the new engine is live and
  // returns the event to emit for that direction.
  async performSwap(e, t, s) {
    this.swapInFlight = !0;
    const i = this.teardownEpoch, a = this.activeEngine, r = this.lastVoiceRequest;
    let o;
    try {
      o = await e();
    } catch {
      this.swapInFlight = !1, s();
      return;
    }
    if (await this.listUtteranceVoices(o, this.currentUtterances), i !== this.teardownEpoch) {
      this.swapInFlight = !1, await o.destroy();
      return;
    }
    this.copyPlaybackParameters(a, o), this.unbindActiveEngine?.(), this.activeEngine = o, this.engineStarted = !1, this.bindActiveEngine(), this.emitEvent(t(o)), this.lastVoiceRequest !== void 0 && this.lastVoiceRequest !== r && this.setVoice(this.lastVoiceRequest), await this.loadReplacingVoices(o), await a.destroy();
  }
  reachableVoices(e) {
    return e.filter(ft);
  }
  recordListedVoices(e, t) {
    const s = this.listedVoices.get(e) ?? /* @__PURE__ */ new Map();
    t.forEach((i) => s.set(L(i), i)), this.listedVoices.set(e, s);
  }
  listedVoice(e, t) {
    return Tt(this.listedVoices.get(e)?.values() ?? [], t);
  }
  // Lists the utterances' own voices on the engine, so withEngineVoices() can tell which it can't reach.
  async listUtteranceVoices(e, t) {
    const s = [...new Set(t.flatMap((i) => i.voice ?? []))];
    s.length !== 0 && this.recordListedVoices(e, await e.getAvailableVoices(void 0, s).catch(() => []));
  }
  // An utterance's own voice as the engine speaks it: the fallback voice replacing it.
  // It is dropped, so the engine speaks it with its own voice, when the fallback has none for it or the engine lists it as unreachable.
  withEngineVoices(e, t) {
    return e.map((s) => {
      if (!s.voice) return s;
      const i = this.replacementFor(s.voice);
      if (i?.replacement) return { ...s, voice: i.replacement };
      const a = this.listedVoice(t, s.voice);
      if (!i && (!a || ft(a))) return s;
      const { voice: r, ...o } = s;
      return o;
    });
  }
  async destroy() {
    this.teardownEpoch++, this.healthCheckTimer !== null && (clearTimeout(this.healthCheckTimer), this.healthCheckTimer = null), this.unbindActiveEngine?.(), this.events.clear(), await this.activeEngine.destroy();
  }
}
class Wc {
  id = "fallback";
  name = "Fallback";
  primary;
  fallback;
  onFailure;
  healthCheckIntervalMs;
  constructor(e) {
    this.primary = e.primary, this.fallback = e.fallback, this.onFailure = e.onFailure ?? "fallback", this.healthCheckIntervalMs = e.healthCheckIntervalMs;
  }
  async getVoices(e) {
    try {
      return await this.primary.getVoices(e);
    } catch (t) {
      if (this.onFailure === "error")
        throw t;
      return this.fallback.getVoices(e);
    }
  }
  // Available when the provider createEngine() would end up using is.
  async isAvailable() {
    return await this.primary.isAvailable?.().catch(() => !1) ? !0 : this.onFailure !== "error" && await this.fallback.isAvailable?.() === !0;
  }
  async createEngine(e) {
    let t;
    try {
      t = await this.primary.createEngine(e);
    } catch (s) {
      if (this.onFailure === "error")
        throw s;
      if (typeof e != "object") return this.fallback.createEngine(e);
      const i = await ot(this.fallback, e.language, e.gender, De(e)).catch(() => null);
      return this.fallback.createEngine(i ?? void 0);
    }
    return new fo({
      primaryEngine: t,
      primaryProvider: this.primary,
      fallbackProvider: this.fallback,
      onFailure: this.onFailure,
      healthCheckIntervalMs: this.healthCheckIntervalMs
    });
  }
  async destroy() {
    await Promise.all([this.primary.destroy(), this.fallback.destroy()]);
  }
}
async function pt(n) {
  const e = await Promise.allSettled(n), t = e.filter((s) => s.status === "rejected");
  if (t.length > 0 && t.length === e.length) throw t[0].reason;
  return e.map((s) => s.status === "fulfilled" ? s.value : void 0);
}
const Ci = ["enginefallback", "enginerecovered"], go = Ei("ready", "voiceschanged", "languagefallback", ...Ci);
class po {
  engines;
  currentEngine;
  // Every voice each engine has listed, by id, kept across listings as each lists only what it was asked for.
  listedVoices;
  utterances = [];
  isContextual;
  // The engine speaking each utterance; null while the utterances' voices are being listed.
  owners = [];
  activeEngine;
  currentIndex = 0;
  // Whether the active engine has been told to speak since it became active.
  started = !0;
  // Whether the active engine is mid-utterance: engines stay "playing" between utterances.
  speaking = !1;
  // Playback's state when it moved to another engine's utterance, until that engine is spoken: its own state says nothing of playback.
  stateOnSwitch = null;
  // Playback asked for before the queue was split: speak(), then pause() or resume().
  pendingPlayback = null;
  readyEmitted = !1;
  // Bumped by every loadUtterances() and by destroy(), so a listing can tell its queue is stale.
  loadToken = 0;
  // Bumped by every setVoice() and by destroy(), so a listing can tell its voice is stale.
  voiceToken = 0;
  // Set while a setVoice() voice is being listed: routing waits for it.
  voiceListing = null;
  events = new Je();
  unsubscribers = [];
  constructor(e) {
    if (e.engines.length === 0) throw new Error("RoutingSpeechEngine needs at least one engine");
    this.engines = e.engines, this.currentEngine = Pe(e.currentEngine ?? 0, this.engines.length), this.activeEngine = this.currentEngine, this.listedVoices = this.engines.map(() => /* @__PURE__ */ new Map()), this.engines.forEach((t, s) => this.bindEngine(t, s));
  }
  async initialize() {
    return await pt(this.engines.map(async (e) => e.initialize?.())), !0;
  }
  loadUtterances(e, t, s) {
    const i = ++this.loadToken;
    this.utterances = e, this.isContextual = s, this.currentIndex = Pe(t ?? 0, e.length), this.owners = null, this.pendingPlayback = null, this.readyEmitted = !1, this.started && this.speaking && this.engines[this.activeEngine].stop(), this.resetPlayback();
    const a = [...new Set(e.flatMap((o) => o.voice ?? []))].filter((o) => this.ownerOf(o) === void 0);
    if (a.length === 0 && !this.voiceListing) {
      this.route(i);
      return;
    }
    this.emitEvent({ type: "loading" });
    const r = a.length > 0 ? this.listVoices(void 0, a).catch(() => {
    }) : void 0;
    Promise.resolve(r).then(() => {
      i === this.loadToken && this.route(i);
    });
  }
  // Loads every engine with the whole queue, the utterances of other engines as context; the engine of the start utterance
  // is loaded last, as its "ready" is the queue's. Waits for a setVoice() still listing its voice, as it picks the current engine.
  route(e) {
    if (this.voiceListing) {
      this.voiceListing.then(() => {
        e === this.loadToken && this.route(e);
      });
      return;
    }
    const t = new Set(this.utterances.flatMap((l) => l.voice ?? [])), s = new Map([...t].map((l) => [l, this.ownerOf(l)])), i = this.utterances.map((l) => (l.voice ? s.get(l.voice) : void 0) ?? this.currentEngine);
    this.owners = i, this.activeEngine = i[this.currentIndex] ?? this.currentEngine;
    const a = this.isContextual, r = [...this.engines.keys()].filter((l) => l !== this.activeEngine).concat(this.activeEngine);
    for (const l of r)
      this.engines[l].loadUtterances(this.utterances, this.currentIndex, (c) => a?.(c) || i[c] !== l);
    const o = this.pendingPlayback;
    this.pendingPlayback = null, o === "playing" ? this.speak(this.currentIndex) : o === "paused" && (this.started = !1, this.stateOnSwitch = "paused");
  }
  // A voice not listed yet is listed first, as an utterance's is.
  setVoice(e) {
    const t = ++this.voiceToken, s = typeof e == "string" ? e : L(e);
    if (this.ownerOf(s) !== void 0) {
      this.voiceListing = null, this.applyVoice(e, s);
      return;
    }
    this.voiceListing = this.listVoices(void 0, [s]).catch(() => {
    }).then(() => {
      t === this.voiceToken && (this.voiceListing = null, this.applyVoice(e, s));
    });
  }
  applyVoice(e, t) {
    this.currentEngine = this.ownerOf(t) ?? this.currentEngine, this.engines[this.currentEngine].setVoice(e);
  }
  getCurrentVoice() {
    return this.engines[this.currentEngine].getCurrentVoice();
  }
  async getAvailableVoices(e, t) {
    return xn(await this.listVoices(e, t));
  }
  // Each engine's voices, empty for one that failed.
  async listVoices(e, t) {
    return (await pt(this.engines.map((i) => i.getAvailableVoices(e, t)))).map((i = [], a) => (i.forEach((r) => this.listedVoices[a].set(L(r), r)), i));
  }
  // The first engine listing the voice.
  ownerOf(e) {
    const t = Tt(this.listedVoices.flatMap((s) => [...s.values()]), e);
    return t && this.listedVoices.findIndex((s) => s.has(L(t)));
  }
  speak(e) {
    if (e !== void 0 && !ne(e, this.utterances.length))
      throw new Error("Invalid utterance index");
    const t = e ?? this.currentIndex;
    if (!this.owners) {
      this.currentIndex = t, this.pendingPlayback = "playing";
      return;
    }
    if (this.utterances.length === 0) {
      this.engines[this.activeEngine].speak();
      return;
    }
    this.activate(this.owners[t]), this.currentIndex = t, this.moveOthers(t), this.started = !0, this.speaking = !0, this.stateOnSwitch = null, this.engines[this.activeEngine].speak(t);
  }
  // Stops the previous engine only mid-utterance, unheard: two Web Speech engines share one speechSynthesis.
  activate(e) {
    if (e === this.activeEngine) return;
    const t = this.engines[this.activeEngine], s = this.started && this.speaking;
    this.activeEngine = e, this.speaking = !1, s && t.stop();
  }
  // So each engine buffers its own upcoming utterances from here.
  moveOthers(e) {
    this.engines.forEach((t, s) => {
      s !== this.owners[e] && t.setCurrentUtteranceIndex(e);
    });
  }
  pause() {
    if (!this.owners) {
      this.pendingPlayback === "playing" && (this.pendingPlayback = "paused", this.emitEvent({ type: "pause" }));
      return;
    }
    this.started ? this.engines[this.activeEngine].pause() : this.stateOnSwitch === "playing" && (this.stateOnSwitch = "paused", this.emitEvent({ type: "pause" }));
  }
  resume() {
    if (!this.owners) {
      this.pendingPlayback === "paused" && (this.pendingPlayback = "playing", this.emitEvent({ type: "resume" }));
      return;
    }
    if (!this.started) {
      if (this.getState() !== "paused") return;
      this.emitEvent({ type: "resume" }), this.speak(this.currentIndex);
      return;
    }
    this.engines[this.activeEngine].resume();
  }
  stop() {
    this.pendingPlayback = null, this.currentIndex = 0, this.resetPlayback(), this.owners && (this.stopInactive(), this.engines[this.activeEngine].stop());
  }
  // Engines left between utterances stay "playing", e.g. a Fallback waiting for that to end to recover.
  // Only once nothing plays: two Web Speech engines share one speechSynthesis.
  stopInactive() {
    this.engines.forEach((e, t) => {
      const s = e.getState();
      t !== this.activeEngine && (s === "playing" || s === "paused") && e.stop();
    });
  }
  resetPlayback() {
    this.started = !0, this.speaking = !1, this.stateOnSwitch = null;
  }
  setRate(e) {
    this.engines.forEach((t) => t.setRate(e));
  }
  getRate() {
    return this.engines[this.activeEngine].getRate();
  }
  setPitch(e) {
    this.engines.forEach((t) => t.setPitch(e));
  }
  getPitch() {
    return this.engines[this.activeEngine].getPitch();
  }
  setVolume(e) {
    this.engines.forEach((t) => t.setVolume(e));
  }
  getVolume() {
    return this.engines[this.activeEngine].getVolume();
  }
  getState() {
    return this.owners ? !this.started && this.stateOnSwitch ? this.stateOnSwitch : this.engines[this.activeEngine].getState() : this.pendingPlayback === "paused" ? "paused" : "loading";
  }
  getCurrentUtteranceIndex() {
    return this.currentIndex;
  }
  setCurrentUtteranceIndex(e, t) {
    if (!ne(e, this.utterances.length)) {
      t?.(!1);
      return;
    }
    if (!this.owners) {
      this.currentIndex = e, t?.(!0);
      return;
    }
    const s = this.owners[e];
    let i = !1;
    if (s !== this.activeEngine) {
      const r = this.engines[this.activeEngine], o = this.started && this.speaking && r.getState() === "paused";
      if (i = this.started && this.speaking && !o, this.activate(s), this.started) {
        const l = o ? "paused" : r.getState();
        this.stateOnSwitch = l === "loading" || l === "ready" ? null : l;
      }
      this.started = !1;
    }
    this.currentIndex = e, this.moveOthers(e);
    const a = () => {
      i && (i = !1, this.emitEvent({ type: "idle" }), this.emitEvent({ type: "stop" }));
    };
    this.engines[s].setCurrentUtteranceIndex(e, (r) => {
      a(), t?.(r);
    }), a();
  }
  getUtteranceCount() {
    return this.utterances.length;
  }
  on(e, t) {
    return this.events.on(e, t);
  }
  emitEvent(e) {
    this.events.emit(e.type, e);
  }
  bindEngine(e, t) {
    const s = () => this.owners !== null && t === this.activeEngine;
    for (const i of go)
      this.unsubscribers.push(e.on(i, (a) => {
        s() && ((a.type === "end" || a.type === "stop" || a.type === "error") && (this.speaking = !1), a.type === "end" && this.currentIndex === this.utterances.length - 1 && this.stopInactive(), this.emitEvent(a));
      }));
    this.unsubscribers.push(e.on("ready", (i) => {
      !s() || this.readyEmitted || (this.readyEmitted = !0, this.emitEvent(i));
    })), this.unsubscribers.push(e.on("voiceschanged", (i) => this.emitEvent(i)));
    for (const i of Ci)
      this.unsubscribers.push(e.on(i, (a) => {
        this.listedVoices[t].clear(), this.emitEvent(a);
      }));
  }
  async destroy() {
    this.loadToken++, this.voiceToken++, this.voiceListing = null, this.unsubscribers.forEach((e) => e()), this.events.clear(), await Promise.allSettled(this.engines.map((e) => e.destroy()));
  }
}
class Qc {
  id = "routing";
  name = "Routing";
  providers;
  constructor(e) {
    if (e.providers.length === 0) throw new Error("RoutingEngineProvider needs at least one provider");
    this.providers = e.providers;
  }
  async getVoices(e) {
    const t = await pt(this.providers.map((s) => s.getVoices(e)));
    return xn(t.map((s) => s ?? []));
  }
  async isAvailable() {
    return (await Promise.all(this.providers.map((t) => t.isAvailable?.().catch(() => !1)))).some(Boolean);
  }
  // One engine per provider, a provider whose engine fails left out; `voice` goes to the first provider listing it.
  async createEngine(e) {
    const t = e ? await this.ownerOf(e) : 0, i = (await pt(this.providers.map((a, r) => a.createEngine(r === t ? e : void 0)))).flatMap((a, r) => a ? [{ engine: a, index: r }] : []);
    return new po({
      engines: i.map(({ engine: a }) => a),
      currentEngine: Math.max(0, i.findIndex(({ index: a }) => a === t))
    });
  }
  async destroy() {
    await Promise.allSettled(this.providers.map((e) => e.destroy()));
  }
  // The first provider listing the voice, else the first provider.
  async ownerOf(e) {
    const t = await Promise.all(this.providers.map((i) => i.getVoices().catch(() => []))), s = Tt(t.flat(), typeof e == "string" ? e : L(e));
    return Math.max(0, t.findIndex((i) => s !== void 0 && i.includes(s)));
  }
}
function mo(n) {
  return new Qa({
    start: new os(n.start),
    end: n.end ? new os(n.end) : void 0
  });
}
function vo(n, e = window) {
  const { href: t, text: s, cssSelector: i, domRange: a, fragment: r } = n, o = s ? new Da(s) : void 0, l = i || a ? /* @__PURE__ */ new Map() : void 0;
  l && (i && l.set("cssSelector", i), a && l.set("domRange", mo(a).serialize()));
  const u = l !== void 0 || r !== void 0 ? new Fa({
    fragments: r ? [r] : void 0,
    otherLocations: l
  }) : void 0;
  return new _a({
    href: t ?? e.location.href,
    type: "text/html",
    text: o,
    locations: u
  });
}
class yo extends za {
  constructor(e, t, s, i = {}) {
    super(e.host, i), this.channel = e, this.wnd = t, this.decorator = s;
  }
  channel;
  wnd;
  decorator;
  // Convenience wrapper: builds Locators from shorthand text/cssSelector options
  // and delegates to applyDecorations, which replaces the entire decoration
  // set for a group on every call — batch everything for a group into one
  // call rather than clobbering the previous one.
  decorate(e, t) {
    this.applyDecorations(
      e.map(({ id: s, style: i, ...a }) => ({
        id: s,
        style: i,
        locator: vo(a, this.wnd)
      })),
      t
    );
  }
  destroy() {
    super.destroy(), this.decorator.unmount(this.wnd, this.channel.frame), this.channel.frame.destroy();
  }
}
function Jc(n = window, e = {}) {
  const t = new ja(), s = new Ba();
  return s.mount(n, t.frame), new yo(t, n, s, e);
}
class Zc {
  providers = /* @__PURE__ */ new Map();
  register(e) {
    if (this.providers.has(e.id))
      throw new Error(`A provider is already registered under id "${e.id}"`);
    this.providers.set(e.id, e);
  }
  unregister(e) {
    this.providers.delete(e);
  }
  get(e) {
    return this.providers.get(e);
  }
  list() {
    return [...this.providers.values()];
  }
  async getVoices(e) {
    return this.require(e).getVoices();
  }
  async getAllVoices() {
    return Promise.all(
      this.list().map(async (e) => ({
        providerId: e.id,
        voices: await e.getVoices()
      }))
    );
  }
  async createEngine(e, t) {
    return this.require(e).createEngine(t);
  }
  async destroy() {
    await Promise.all(this.list().map((e) => e.destroy())), this.providers.clear();
  }
  require(e) {
    const t = this.providers.get(e);
    if (!t)
      throw new Error(`No provider registered under id "${e}"`);
    return t;
  }
}
const Lt = (n, e, t) => Object.freeze({ range: Object.freeze([n, e]), step: t }), mt = Lt(0, 5e3, 100), vt = Lt(0.1, 10, 0.1), yt = Lt(0, 2, 0.1), St = Lt(0, 1, 0.05), Vn = Object.freeze(["none", "few", "some", "most", "custom"]), On = Object.freeze(["none", "block-level", "always"]), Tn = Object.freeze(["plain", "ssml"]), Ln = Object.freeze(["none", "utterance", "block"]), Un = Object.freeze(["structure", "sentence"]), Ri = Object.freeze(["never", "inline", "after"]), gs = Object.freeze([
  "format",
  "interruptions",
  "verbosity",
  "skip",
  "contextualize",
  "language",
  "languageOverrides",
  "segmentation",
  "reconstruct"
]);
function Nn(n) {
  return n == null || typeof n == "boolean" ? n : void 0;
}
function H(n, e) {
  return n == null || e.includes(n) ? n : void 0;
}
function ee(n, e) {
  if (n == null) return n;
  if (typeof n != "number" || Number.isNaN(n)) return;
  const t = Math.min(...e), s = Math.max(...e);
  return n >= t && n <= s ? n : void 0;
}
function Mn(n) {
  if (n == null) return n;
  if (!(typeof n != "object" || Array.isArray(n)))
    return Object.values(n).every((e) => typeof e == "string") ? { ...n } : void 0;
}
function Ii(n, e) {
  if (n == null) return n;
  if (!(typeof n != "object" || Array.isArray(n)))
    return Object.values(n).every((t) => t !== void 0 && e.includes(t)) ? { ...n } : void 0;
}
function Pi(n) {
  return typeof n == "string" ? n : Mn(n);
}
function $e(n) {
  return n == null ? n : Array.isArray(n) && n.every((e) => typeof e == "string") ? [...n] : void 0;
}
class ps {
  format;
  interruptions;
  verbosity;
  skip;
  contextualize;
  language;
  languageOverrides;
  segmentation;
  reconstruct;
  voice;
  pauseDuration;
  autoPause;
  rate;
  pitch;
  volume;
  constructor(e = {}) {
    this.format = H(e.format, Tn) ?? "plain", this.interruptions = Ii(e.interruptions, Ri) ?? {}, this.verbosity = H(e.verbosity, Vn) ?? "few", this.skip = $e(e.skip) ?? [], this.contextualize = $e(e.contextualize) ?? [], this.language = H(e.language, On) ?? "block-level", this.languageOverrides = Mn(e.languageOverrides) ?? {}, this.segmentation = H(e.segmentation, Un) ?? "structure", this.reconstruct = Nn(e.reconstruct) ?? !1, this.voice = Pi(e.voice) ?? null, this.pauseDuration = ee(e.pauseDuration, mt.range) ?? 300, this.autoPause = H(e.autoPause, Ln) ?? "none", this.rate = ee(e.rate, vt.range) ?? 1, this.pitch = ee(e.pitch, yt.range) ?? 1, this.volume = ee(e.volume, St.range) ?? 1;
  }
}
class Ve {
  format;
  interruptions;
  verbosity;
  skip;
  contextualize;
  language;
  languageOverrides;
  segmentation;
  reconstruct;
  voice;
  pauseDuration;
  autoPause;
  rate;
  pitch;
  volume;
  constructor(e = {}) {
    this.format = H(e.format, Tn), this.interruptions = Ii(e.interruptions, Ri), this.verbosity = H(e.verbosity, Vn), this.skip = $e(e.skip), this.contextualize = $e(e.contextualize), this.language = H(e.language, On), this.languageOverrides = Mn(e.languageOverrides), this.segmentation = H(e.segmentation, Un), this.reconstruct = Nn(e.reconstruct), this.voice = Pi(e.voice), this.pauseDuration = ee(e.pauseDuration, mt.range), this.autoPause = H(e.autoPause, Ln), this.rate = ee(e.rate, vt.range), this.pitch = ee(e.pitch, yt.range), this.volume = ee(e.volume, St.range);
  }
  merging(e) {
    const t = { ...this };
    for (const s of Object.keys(e))
      e[s] !== void 0 && (t[s] = e[s]);
    return new Ve(t);
  }
}
class pe {
  _value;
  _effectiveValue;
  _isEffective;
  _onChange;
  constructor({
    initialValue: e = null,
    effectiveValue: t,
    isEffective: s,
    onChange: i
  }) {
    this._value = e, this._effectiveValue = t, this._isEffective = s, this._onChange = i;
  }
  set value(e) {
    this._value = e, this._onChange(this._value);
  }
  get value() {
    return this._value;
  }
  get effectiveValue() {
    return this._effectiveValue;
  }
  get isEffective() {
    return this._isEffective;
  }
  clear() {
    this._value = null, this._onChange(this._value);
  }
}
class ze extends pe {
  _supportedValues;
  constructor({
    initialValue: e = null,
    effectiveValue: t,
    isEffective: s,
    onChange: i,
    supportedValues: a
  }) {
    super({ initialValue: e, effectiveValue: t, isEffective: s, onChange: i }), this._supportedValues = a;
  }
  set value(e) {
    if (e != null && H(e, this._supportedValues) === void 0)
      throw new Error(`Value '${String(e)}' is not in the supported values for this preference.`);
    this._value = e, this._onChange(this._value);
  }
  get value() {
    return this._value;
  }
  get supportedValues() {
    return this._supportedValues;
  }
}
class So extends pe {
  set value(e) {
    if (e != null && Nn(e) === void 0)
      throw new Error(`Value '${String(e)}' is not a boolean.`);
    this._value = e, this._onChange(this._value);
  }
  get value() {
    return this._value;
  }
}
class ms extends pe {
  set value(e) {
    if (e != null && $e(e) === void 0)
      throw new Error(`Value '${String(e)}' is not an array of strings.`);
    this._value = e, this._onChange(this._value);
  }
  get value() {
    return this._value;
  }
}
class it extends pe {
  _supportedRange;
  _step;
  _decimals;
  constructor({
    initialValue: e = null,
    effectiveValue: t,
    isEffective: s,
    onChange: i,
    supportedRange: a,
    step: r
  }) {
    super({ initialValue: e, effectiveValue: t, isEffective: s, onChange: i }), this._supportedRange = a, this._step = r, this._decimals = this._step.toString().includes(".") ? this._step.toString().split(".")[1].length : 0;
  }
  set value(e) {
    if (e != null && ee(e, this._supportedRange) === void 0)
      throw new Error(`Value '${String(e)}' is out of the supported range for this preference.`);
    this._value = e, this._onChange(this._value);
  }
  get value() {
    return this._value;
  }
  get supportedRange() {
    return this._supportedRange;
  }
  get step() {
    return this._step;
  }
  increment() {
    this._value != null && this._value < this._supportedRange[1] && (this._value = Math.min(
      Math.round((this._value + this._step) * 10 ** this._decimals) / 10 ** this._decimals,
      this._supportedRange[1]
    ), this._onChange(this._value));
  }
  decrement() {
    this._value != null && this._value > this._supportedRange[0] && (this._value = Math.max(
      Math.round((this._value - this._step) * 10 ** this._decimals) / 10 ** this._decimals,
      this._supportedRange[0]
    ), this._onChange(this._value));
  }
  format(e) {
    return e.toString();
  }
}
class vs {
  preferences;
  settings;
  // Cloned rather than aliased: edits made through this editor's setters
  // are staged on this copy and only reach the navigator's own preferences
  // once explicitly passed to submitPreferences() — discarding the editor
  // without submitting must leave the navigator untouched.
  constructor(e, t) {
    this.preferences = new Ve({ ...e }), this.settings = t;
  }
  // Explicit `null`s, not `undefined` — merging() skips `undefined` fields,
  // so only `null` actually clears them once submitted.
  clear() {
    this.preferences = new Ve({
      format: null,
      interruptions: null,
      verbosity: null,
      skip: null,
      contextualize: null,
      language: null,
      languageOverrides: null,
      segmentation: null,
      reconstruct: null,
      voice: null,
      pauseDuration: null,
      autoPause: null,
      rate: null,
      pitch: null,
      volume: null
    });
  }
  updatePreference(e, t) {
    this.preferences[e] = t;
  }
  get format() {
    return new ze({
      initialValue: this.preferences.format,
      effectiveValue: this.settings.format,
      isEffective: this.preferences.format != null,
      onChange: (e) => this.updatePreference("format", e ?? null),
      supportedValues: Tn
    });
  }
  get interruptions() {
    return new pe({
      initialValue: this.preferences.interruptions,
      effectiveValue: this.settings.interruptions,
      isEffective: this.preferences.interruptions != null,
      onChange: (e) => this.updatePreference("interruptions", e ?? null)
    });
  }
  get verbosity() {
    return new ze({
      initialValue: this.preferences.verbosity,
      effectiveValue: this.settings.verbosity,
      isEffective: this.preferences.verbosity != null,
      onChange: (e) => this.updatePreference("verbosity", e ?? null),
      supportedValues: Vn
    });
  }
  get skip() {
    return new ms({
      initialValue: this.preferences.skip,
      effectiveValue: this.settings.skip,
      isEffective: this.settings.verbosity === "custom" && this.preferences.skip != null,
      onChange: (e) => this.updatePreference("skip", e ?? null)
    });
  }
  get contextualize() {
    return new ms({
      initialValue: this.preferences.contextualize,
      effectiveValue: this.settings.contextualize,
      isEffective: this.settings.verbosity === "custom" && this.preferences.contextualize != null,
      onChange: (e) => this.updatePreference("contextualize", e ?? null)
    });
  }
  get language() {
    return new ze({
      initialValue: this.preferences.language,
      effectiveValue: this.settings.language,
      isEffective: this.preferences.language != null,
      onChange: (e) => this.updatePreference("language", e ?? null),
      supportedValues: On
    });
  }
  get languageOverrides() {
    return new pe({
      initialValue: this.preferences.languageOverrides,
      effectiveValue: this.settings.languageOverrides,
      isEffective: this.preferences.languageOverrides != null,
      onChange: (e) => this.updatePreference("languageOverrides", e ?? null)
    });
  }
  get segmentation() {
    return new ze({
      initialValue: this.preferences.segmentation,
      effectiveValue: this.settings.segmentation,
      isEffective: this.preferences.segmentation != null,
      onChange: (e) => this.updatePreference("segmentation", e ?? null),
      supportedValues: Un
    });
  }
  get reconstruct() {
    return new So({
      initialValue: this.preferences.reconstruct,
      effectiveValue: this.settings.reconstruct,
      isEffective: this.settings.segmentation === "sentence" && this.preferences.reconstruct != null,
      onChange: (e) => this.updatePreference("reconstruct", e ?? null)
    });
  }
  get voice() {
    return new pe({
      initialValue: this.preferences.voice,
      effectiveValue: this.settings.voice,
      isEffective: this.preferences.voice != null,
      onChange: (e) => this.updatePreference("voice", e ?? null)
    });
  }
  get pauseDuration() {
    return new it({
      initialValue: this.preferences.pauseDuration,
      effectiveValue: this.settings.pauseDuration,
      isEffective: this.preferences.pauseDuration != null,
      onChange: (e) => this.updatePreference("pauseDuration", e ?? null),
      supportedRange: mt.range,
      step: mt.step
    });
  }
  get autoPause() {
    return new ze({
      initialValue: this.preferences.autoPause,
      effectiveValue: this.settings.autoPause,
      isEffective: this.preferences.autoPause != null,
      onChange: (e) => this.updatePreference("autoPause", e ?? null),
      supportedValues: Ln
    });
  }
  get rate() {
    return new it({
      initialValue: this.preferences.rate,
      effectiveValue: this.settings.rate,
      isEffective: this.preferences.rate != null,
      onChange: (e) => this.updatePreference("rate", e ?? null),
      supportedRange: vt.range,
      step: vt.step
    });
  }
  get pitch() {
    return new it({
      initialValue: this.preferences.pitch,
      effectiveValue: this.settings.pitch,
      isEffective: this.preferences.pitch != null,
      onChange: (e) => this.updatePreference("pitch", e ?? null),
      supportedRange: yt.range,
      step: yt.step
    });
  }
  get volume() {
    return new it({
      initialValue: this.preferences.volume,
      effectiveValue: this.settings.volume,
      isEffective: this.preferences.volume != null,
      onChange: (e) => this.updatePreference("volume", e ?? null),
      supportedRange: St.range,
      step: St.step
    });
  }
}
const Ai = ["audio", "caption", "figure", "image", "math", "panel", "table", "video"], xi = [
  ...Ai,
  "blockquote",
  "chapter",
  "cover",
  "details",
  "notice",
  "part",
  "preformatted",
  "qna",
  "row",
  "rowheader",
  "subtitle",
  "tip"
], bo = [
  ...xi,
  "abstract",
  "acknowledgments",
  "afterword",
  "appendix",
  "aside",
  "backlink",
  "bibliography",
  "biblioref",
  "bubble",
  "colophon",
  "complementary",
  "conclusion",
  "credit",
  "credits",
  "dedication",
  "definition",
  "description",
  "endnotes",
  "epigraph",
  "epilogue",
  "errata",
  "example",
  "footnote",
  "foreword",
  "glossary",
  "glossref",
  "heading1",
  "heading2",
  "heading3",
  "heading4",
  "heading5",
  "heading6",
  "index",
  "introduction",
  "list",
  "listItem",
  "noteref",
  "pagebreak",
  "pagelist",
  "panelGroup",
  "preface",
  "prologue",
  "pullquote",
  "separator",
  "sound",
  "summary",
  "term"
], wo = {
  none: /* @__PURE__ */ new Set([
    "aside",
    "audio",
    "bibliography",
    "cell",
    "columnheader",
    "details",
    "endnotes",
    "figure",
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
  ]),
  few: /* @__PURE__ */ new Set([
    "aside",
    "bibliography",
    "cell",
    "columnheader",
    "details",
    "endnotes",
    "glossary",
    "landmarks",
    "loa",
    "loi",
    "lot",
    "lov",
    "pullquote",
    "row",
    "rowheader",
    "toc"
  ]),
  some: /* @__PURE__ */ new Set([
    "aside",
    "bibliography",
    "endnotes",
    "glossary",
    "landmarks",
    "loa",
    "loi",
    "lot",
    "lov",
    "pullquote",
    "toc"
  ]),
  most: /* @__PURE__ */ new Set(["landmarks", "loa", "loi", "lot", "lov", "toc"])
}, ko = {
  none: /* @__PURE__ */ new Set(),
  few: new Set(Ai),
  some: new Set(xi),
  most: new Set(bo)
}, dn = {
  table: { few: "inline", some: "block", most: "block" }
};
function at(n) {
  const e = {};
  for (const t of Object.keys(dn))
    e[t] = dn[t]?.[n] ?? "inline";
  return e;
}
const Eo = {
  none: at("none"),
  few: at("few"),
  some: at("some"),
  most: at("most")
}, Yc = Object.keys(dn);
function Co(n, e) {
  const t = n === "custom" ? {} : Eo[n];
  if (!e) return t;
  const s = { ...t };
  for (const i of Object.keys(e)) {
    const a = e[i]?.[n];
    a && (s[i] = a);
  }
  return s;
}
const Ro = (n, e) => {
  if (!n || typeof n == "object" && Object.keys(n).length === 0) return e;
  if (typeof n == "string" || !e || typeof e == "string") return n;
  const t = new Set(Object.keys(n).map(x)), s = { ...n };
  for (const [i, a] of Object.entries(e))
    t.has(x(i)) || (s[i] = a);
  return s;
};
class Kt {
  format;
  interruptions;
  verbosity;
  skip;
  contextualize;
  language;
  languageOverrides;
  segmentation;
  reconstruct;
  voice;
  pauseDuration;
  autoPause;
  rate;
  pitch;
  volume;
  constructor(e, t) {
    this.format = e.format ?? t.format, this.interruptions = e.interruptions ?? t.interruptions, this.verbosity = e.verbosity ?? t.verbosity, this.verbosity === "custom" ? (this.skip = e.skip ?? t.skip, this.contextualize = e.contextualize ?? t.contextualize) : (this.skip = [...wo[this.verbosity]], this.contextualize = [...ko[this.verbosity]]), this.language = e.language ?? t.language, this.languageOverrides = e.languageOverrides ?? t.languageOverrides, this.segmentation = e.segmentation ?? t.segmentation, this.reconstruct = e.reconstruct ?? t.reconstruct, this.voice = Ro(e.voice, t.voice), this.pauseDuration = e.pauseDuration ?? t.pauseDuration, this.autoPause = e.autoPause ?? t.autoPause, this.rate = e.rate ?? t.rate, this.pitch = e.pitch ?? t.pitch, this.volume = e.volume ?? t.volume;
  }
}
const Vi = /* @__PURE__ */ new WeakMap();
function Io(n, e) {
  Vi.set(n, e);
}
function bt(n) {
  return n.offsets && Vi.get(n.offsets);
}
const Po = (n) => /\s/.test(n);
function Ao(n) {
  if (n.pageText !== void 0) return n.pageText;
  const e = [], t = [];
  let s;
  for (const a of n.runs) {
    if ("offPage" in a) {
      s = a.spokenEnd, t.push(a);
      continue;
    }
    const r = e[e.length - 1];
    r?.block === a.block ? (r.start = Math.min(r.start, a.start), r.end = Math.max(r.end, a.end), r.spokenEnd = Math.max(r.spokenEnd, a.spokenEnd)) : e.push({ ...a, resumedAt: s }), s = void 0;
  }
  let i = "";
  return e.forEach((a, r) => {
    const o = e[r - 1], l = o ? n.measured.slice(Math.max(o.spokenEnd, a.resumedAt ?? 0), a.spokenStart) : "", c = t.filter((u) => u.block === a.block && u.start >= a.start && u.end <= a.end);
    i += ([...l].find(Po) ?? "") + xo(a, c);
  }), n.pageText = i, i;
}
function xo(n, e) {
  if (e.length === 0) return n.blockText.slice(n.start, n.end);
  const t = [];
  let s = n.start;
  for (const a of [...e].sort((r, o) => r.start - o.start))
    t.push(n.blockText.slice(s, a.start)), s = Math.max(s, a.end);
  t.push(n.blockText.slice(s, n.end));
  let i = "";
  for (const a of t) {
    const r = a.trim();
    if (!r) continue;
    const o = a.slice(0, a.length - a.trimStart().length);
    i += (i ? o.slice(-1) : "") + r;
  }
  return i;
}
function Se(n) {
  return n.name.startsWith("readium:") ? n.attrs.get("id") : void 0;
}
function Oi(n) {
  return n.name === "sub" ? n.attrs.get("alias") : void 0;
}
const Ge = (n) => Oi(n) !== void 0, Vo = ({ node: n }) => n.kind === "text" ? n.text : "";
function Oo(n) {
  const e = D(n), t = Le(e), s = /* @__PURE__ */ new Map();
  if (t.forEach(({ node: a }, r) => {
    if (a.kind !== "element" || Se(a) === void 0) return;
    const o = t.slice(r + 1).map(Vo).join("").trimStart();
    s.set(a, o.length === 0 || It(o) ? "" : " ");
  }), s.size === 0) return n.replace(/ {2,}/g, " ").trim();
  const i = (a) => {
    const r = [];
    let o = !1;
    for (const l of a) {
      const c = l.kind === "element" ? s.get(l) : void 0;
      if (c !== void 0) {
        const u = r[r.length - 1];
        u?.kind === "text" && (u.text = u.text.replace(/\s+$/, "")), r.push({ kind: "text", text: c }), o = !0;
      } else l.kind === "text" ? (r.push({ kind: "text", text: o ? l.text.replace(/^\s+/, "") : l.text }), o = !1) : (r.push(l.children.length > 0 ? { ...l, children: i(l.children) } : l), o = !1);
    }
    return r;
  };
  return Te(i(e)).replace(/ {2,}/g, " ").trim();
}
function To(n) {
  return n.includes("<");
}
function Ut(n) {
  if (n === void 0) return;
  const e = {};
  n.language !== void 0 && (e.language = n.language);
  const t = n.ssml ? Oo(Ni(n.ssml, () => !0, n.language).ssml) : "";
  return To(t) && (e.ssml = t), n.plain ? e.plain = n.plain : t && !e.ssml && (e.plain = $(t)), e.plain || e.ssml ? e : void 0;
}
const ys = /* @__PURE__ */ new WeakMap();
function Lo(n) {
  return n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function Uo(n) {
  const e = Lo(n), t = /\w/.test(n[0]) ? "(?<!\\w)" : "", s = /\w/.test(n[n.length - 1]) ? "(?!\\w)" : "";
  return `${t}${e}${s}`;
}
function No(n, e) {
  if (typeof e == "string")
    return { regex: new RegExp(Uo(n), "g"), replace: e };
  const t = e.pattern.flags.includes("g") ? e.pattern.flags : `${e.pattern.flags}g`;
  return { regex: new RegExp(e.pattern.source, t), replace: e.replace };
}
function Mo(n) {
  let e = ys.get(n);
  return e || (e = Object.entries(n).flatMap(([t, s]) => s === null ? [] : [No(t, s)]), ys.set(n, e)), e;
}
function Ti(n, e) {
  const t = [];
  for (const a of Mo(e))
    for (const r of n.matchAll(a.regex)) {
      const o = r.index, l = typeof a.replace == "string" ? a.replace : a.replace(...r);
      t.push({ start: o, end: o + r[0].length, replacement: l });
    }
  t.sort((a, r) => a.start - r.start);
  const s = [];
  let i = 0;
  for (const a of t)
    a.start < i || (s.push(a), i = a.end);
  return s;
}
function zo(n, e) {
  let t = "";
  const s = [];
  let i = 0;
  for (const a of Ti(n, e)) {
    t += n.slice(i, a.start);
    const r = t.length;
    t += a.replacement, s.push({ spoken: { start: r, end: t.length }, source: { start: a.start, end: a.end } }), i = a.end;
  }
  return { text: t + n.slice(i), replacements: s };
}
function jo(n, e, t) {
  const s = (l) => t === "start" ? l.spoken.start <= e : l.spoken.start < e;
  let i = 0, a = n.length;
  for (; i < a; ) {
    const l = i + a >> 1;
    s(n[l]) ? i = l + 1 : a = l;
  }
  if (i === 0) return e;
  const { spoken: r, source: o } = n[i - 1];
  return (t === "start" ? e < r.end : e <= r.end) ? t === "start" ? o.start : o.end : e + o.end - r.end;
}
function Bo(n, e) {
  const t = ye(n), s = t.plain, i = t.pieces.map(
    (m) => m.kind === "element" ? m : { start: m.start, end: m.start + (m.kind === "text" ? m.text.length : 1), chain: m.chain }
  ), a = Ti(s, e), r = i.filter((m) => "start" in m), o = (m) => r.find((b) => b.start <= m && m < b.end), l = new In();
  let c = "";
  const u = [];
  let h = 0;
  const d = (m, b) => {
    const E = c.length;
    c += m.replacement, u.push({ spoken: { start: E, end: c.length }, source: { start: m.start, end: m.end } }), l.text(b, m.replacement);
  };
  for (const m of i) {
    if ("node" in m) {
      l.node(m.chain, m.node);
      continue;
    }
    let b = m.start;
    for (; b < m.end; ) {
      const E = a[h];
      if (E && E.start <= b) {
        E.start === b && d(E, E.end > E.start ? Ot(m.chain, o(E.end - 1).chain) : m.chain), b = Math.min(E.end, m.end), E.end <= m.end && h++;
        continue;
      }
      const C = E ? Math.min(E.start, m.end) : m.end, y = s.slice(b, C);
      c += y, l.text(m.chain, y), b = C;
    }
  }
  for (const m of a.slice(h)) d(m, r[r.length - 1]?.chain ?? []);
  const f = l.flush(), g = dt(s), v = dt(c), p = (m, b) => m.at(b + 1) > m.at(b), k = u.map((m, b) => {
    let { end: E } = m.spoken, { end: C } = m.source;
    const y = E < c.length && u[b + 1]?.spoken.start !== E;
    if (y && p(g, C) && !p(v, E)) {
      for (; E > m.spoken.start && c[E - 1] === " "; ) E--;
      E === m.spoken.start && C++;
    } else y && p(v, E) && !p(g, C) && E++;
    return {
      spoken: { start: v.at(m.spoken.start), end: v.at(E) },
      source: { start: g.at(m.source.start), end: g.at(C) }
    };
  });
  return { ssml: f, plain: g.text, replacements: k };
}
function Li(n) {
  return [...de(D(n))].some((e) => ce(e) !== void 0);
}
const Do = new RegExp(
  `\\s+|[${ct}]+|[${Ie}]+|[^\\s${ct}${Ie}]+`,
  "gu"
);
function Fo(n) {
  const e = [];
  for (const [t] of n.matchAll(Do))
    /^\s/.test(t) ? e.push({ kind: "space" }) : Ar(t) ? e.push({ kind: "open", text: t }) : It(t) ? e.push({ kind: "close", text: t }) : e.push({ kind: "word", text: t });
  return e;
}
function _o(n) {
  let e = "", t = !1;
  for (const s of n) {
    if (s.kind === "space") {
      e && (t = !0);
      continue;
    }
    t && (e += " "), e += s.text, t = !1;
  }
  return e;
}
function $o(n) {
  let e = n.length;
  for (; e > 0 && (n[e - 1].kind === "space" || n[e - 1].kind === "open"); ) e--;
  return n.slice(e).some((t) => t.kind === "open") ? n.splice(e) : [];
}
function Go(n) {
  let e = 0;
  for (; e < n.length && (n[e].kind === "space" || n[e].kind === "close"); ) e++;
  return n.slice(0, e).some((t) => t.kind === "close") ? n.splice(0, e) : [];
}
function zn(n, e) {
  const t = [];
  for (const { node: r, ancestors: o } of Le(D(n))) {
    let l = o.length - 1;
    for (; l >= 0 && ce(o[l]) === void 0; ) l--;
    const c = l === -1 ? void 0 : o[l];
    if (t.length === 0 || t[t.length - 1].lang !== c) {
      const d = o.filter((f) => ce(f) !== void 0);
      t.push({ lang: c, langs: d, writer: new In() });
    }
    const { writer: u } = t[t.length - 1], h = o.slice(l + 1);
    r.kind === "text" ? u.text(h, r.text) : u.node(h, r);
  }
  const s = t.map(({ lang: r, langs: o, writer: l }) => ({
    tokens: Fo(pi(l.flush())),
    language: r ? ce(r) : e,
    langs: o
  })), i = (r, o) => r.langs.length > o.langs.length && o.langs.every((l, c) => r.langs[c] === l);
  for (let r = 0; r < s.length - 1; r++)
    i(s[r + 1], s[r]) ? s[r + 1].tokens.unshift(...$o(s[r].tokens)) : i(s[r], s[r + 1]) && s[r].tokens.push(...Go(s[r + 1].tokens));
  const a = [];
  for (const r of s) {
    const o = _o(r.tokens);
    o && a.push({ plain: o, language: r.language });
  }
  return a;
}
const Nt = "(?![\\u2014\\u2015\\u2E3A\\u2E3B\\uFE31\\uFE58])\\p{Pd}", Ho = new RegExp(`(?:[\\p{L}\\p{M}\\p{N}]|${Nt})+$`, "u"), qo = new RegExp(`^(?:[\\p{L}\\p{M}\\p{N}]|${Nt})+`, "u"), Ko = new RegExp(`^${Nt}`, "u"), Wo = new RegExp(`${Nt}$`, "u");
let Qo;
const Ui = (n) => (Qo ??= new Intl.Segmenter("und", { granularity: "word" })).segment(n);
function Jo(n, e) {
  if (!n || !e || Ko.test(e)) return e;
  if (ai(n, e)) return "";
  if (typeof Intl.Segmenter != "function") return e;
  const { index: t, segment: s } = Ui(n + e).containing(n.length - 1);
  return e.slice(0, Math.max(0, t + s.length - n.length));
}
function Zo(n, e) {
  if (!e || !n || Wo.test(n)) return n;
  if (ai(n, e)) return "";
  if (typeof Intl.Segmenter != "function") return n;
  const { index: t } = Ui(n + e).containing(n.length);
  return n.slice(Math.min(n.length, t));
}
function Ss(n) {
  return [...de(D(n))].some((e) => Se(e) !== void 0 || Ge(e));
}
function Ni(n, e, t) {
  const s = D(n), { chars: i, removed: a } = Yo(s, e, t), r = /* @__PURE__ */ new Set();
  i.forEach(({ char: l, id: c }, u) => {
    if (l === Hs)
      for (const h of [-1, 1])
        for (let d = u + h; i[d] && (a[d] || /\s/.test(i[d].char)); d += h)
          a[d] || r.add(c);
  });
  const o = /* @__PURE__ */ new Map();
  if (i.forEach(({ char: l, node: c, index: u }, h) => {
    !a[h] || !c || /\s/.test(l) || (o.has(c) || o.set(c, /* @__PURE__ */ new Set()), o.get(c).add(u));
  }), o.size === 0) return { ssml: n, spaced: r };
  for (const [l, c] of o) l.text = l.text.split("").filter((u, h) => !c.has(h)).join("");
  return { ssml: Te(Mi(s)), spaced: r };
}
function Mi(n) {
  return n.flatMap((e) => {
    if (e.kind === "text") return e.text ? [e] : [];
    if (e.children.length === 0) return [e];
    const t = Mi(e.children);
    return t.length > 0 ? [{ ...e, children: t }] : [];
  });
}
function Yo(n, e, t) {
  const s = [];
  for (const { node: a } of Le(n, Ge)) {
    if (a.kind === "text") {
      for (let o = 0; o < a.text.length; o++) s.push({ char: a.text[o], node: a, index: o });
      continue;
    }
    const r = Se(a);
    (r !== void 0 || Ge(a)) && s.push({ char: r !== void 0 && e(r) ? Hs : "￼", id: r });
  }
  const i = qa(s.map(({ char: a }) => a).join(""), t);
  return { chars: s, removed: i };
}
function Xo(n, e) {
  const t = [];
  for (const { node: s, ancestors: i } of Le(e, Ge)) {
    if (s.kind !== "element") continue;
    const a = Se(s);
    if (a !== void 0 && t.push({ start: s.start, end: s.end, placeholderId: a }), !Ge(s)) continue;
    let r = i.length;
    for (; r > 0 && i[r - 1].children.length === 1 && !ui(i[r - 1]); ) r--;
    const o = i.slice(r);
    t.push({
      start: o[0]?.start ?? s.start,
      end: o[0]?.end ?? s.end,
      alias: Oi(s),
      inner: n.slice(s.start + s.openTag.length, s.closeStart),
      wrapOpen: o.map((l) => l.openTag).join(""),
      wrapClose: o.map(Vt).reverse().join("")
    });
  }
  return t;
}
function zi(n) {
  const e = D(n), t = gi(ye(n).pieces), s = [...de(e)].filter((h) => !h.selfClosing), i = (h) => s.filter((d) => d.start < h && h <= d.closeStart), a = (h, d) => ({ open: i(h), close: i(d) }), r = [];
  let o = 0, l = !1;
  const c = (h, d) => {
    const f = n.slice(h, d), g = f.trim();
    if (!g) return;
    const v = h + f.length - f.trimStart().length, p = { ssml: g, ...a(v, v + g.length) };
    r.push(l && !/^\s/.test(t(h, d)) ? { ...p, touchesPrevious: !0 } : p);
  }, u = Xo(n, e);
  return u.forEach((h, d) => {
    const f = n.slice(h.end, u[d + 1]?.start ?? n.length);
    if (h.placeholderId !== void 0) {
      c(o, h.start);
      const w = i(h.start), R = w.map(ce).filter((U) => U !== void 0).pop();
      r.push({
        placeholderId: h.placeholderId,
        open: w,
        textBefore: t(o, h.start),
        textAfter: t(h.end, u[d + 1]?.start ?? n.length),
        ...R && { language: R }
      }), l = !1, o = h.end;
      return;
    }
    const g = $(h.inner), v = Zo(n.slice(o, h.start).match(Ho)?.[0] ?? "", g), p = Jo(g, f.match(qo)?.[0] ?? ""), k = t(o, h.start - v.length);
    c(o, h.start - v.length);
    const m = k.trim() !== "" && !/\s$/.test(k), b = (w) => `${h.wrapOpen}${w}${h.wrapClose}`, E = (w) => b(`${v}${w}${p}`), C = a(h.start, h.end), y = ue(h.alias);
    r.push({ ssml: E(h.inner), ...C, abbreviation: "text", ...m && { touchesPrevious: m } }), r.push({
      ssml: E(y),
      ...C,
      abbreviation: "alias",
      abbreviationText: E(h.inner),
      parenthesizedSsml: b(`(${y})`),
      ...m && { touchesPrevious: m }
    }), l = !0, o = h.end + p.length;
  }), c(o, n.length), r;
}
function el({ chars: n, replacements: e }, t, s) {
  const i = (l, c) => e ? jo(e, l, c) : l, a = i(t, "start"), r = s > 0 ? i(t + s, "end") : a, o = (l) => Math.min(Math.max(l, 0), n.length);
  return [o(a), o(r)];
}
function tl(n, e, t) {
  const s = bt(n);
  if (!s) return;
  const { spoken: i, chars: a, texts: r } = s, [o, l] = el(s, e, t), c = t > 0 ? l : Math.min(o + 1, a.length);
  let u = o;
  for (; u < c && a[u].offset === -1; ) u++;
  if (u === c) return;
  const { offset: h, at: d } = a[u];
  let f = u;
  for (let C = u; C < l && (a[C].offset === h || a[C].offset === -1); C++)
    a[C].offset === h && (f = C + 1);
  const g = n.offsets[h];
  if (d === -1) return { locate: g.locate, word: i.slice(u, f) };
  const v = d;
  let p = d;
  for (let C = u; C < f; C++)
    a[C].at >= 0 && (p = Math.max(p, a[C].at + 1));
  const k = r[h], m = k.slice(v, p), b = g.locate.text;
  return { locate: {
    ...g.locate,
    domRange: void 0,
    text: { highlight: m, before: (b?.before ?? "") + k.slice(0, v), after: k.slice(p) + (b?.after ?? "") }
  }, word: m };
}
function Xc(n) {
  const e = bt(n);
  return e && Ao(e) || void 0;
}
function nl(n, e) {
  return e === "sentence" && n.offsets?.length ? n.offsets.map((t) => t.locate) : n.locate ? [n.locate] : [];
}
function W(n) {
  return { pattern: new RegExp(`(\\d+)\\s?u${n}\\b`, "g"), replace: (e, t) => `${t}µ${n}` };
}
const sl = {
  "1/4": "¼",
  "1/2": "½",
  "3/4": "¾",
  "1/7": "⅐",
  "1/9": "⅑",
  "1/10": "⅒",
  "1/3": "⅓",
  "2/3": "⅔",
  "1/5": "⅕",
  "2/5": "⅖",
  "3/5": "⅗",
  "4/5": "⅘",
  "1/6": "⅙",
  "5/6": "⅚",
  "1/8": "⅛",
  "3/8": "⅜",
  "5/8": "⅝",
  "7/8": "⅞",
  "0/3": "↉"
}, il = {
  ...sl,
  // Rejects "(c)" directly preceded by "(a)"/"(b)" (a lettered list, not a copyright notice).
  "(c)": { pattern: new RegExp("(?<!\\([ab]\\)\\s{0,3})\\(c\\)", "g"), replace: "©" },
  "(C)": { pattern: new RegExp("(?<!\\([AB]\\)\\s{0,3})\\(C\\)", "g"), replace: "©" },
  "(r)": "®",
  "(R)": "®",
  "(tm)": "™",
  "(TM)": "™",
  deg: { pattern: /(\d+)\s?deg\b/g, replace: (n, e) => `${e}°` },
  x: { pattern: /(\d+)\s?[xX]\s?(?=\d)/g, replace: (n, e) => `${e}×` },
  ug: W("g"),
  um: W("m"),
  us: W("s"),
  uL: W("L"),
  uF: W("F"),
  uA: W("A"),
  uV: W("V"),
  uW: W("W"),
  uN: W("N"),
  umol: W("mol"),
  "->": "→",
  "<-": "←",
  // Reversed from every other entry: engines pattern-match the ASCII foot/inch
  // convention for pronunciation, but drop the real prime marks silently.
  "′": "'",
  "″": '"'
};
function A(n) {
  return n.role ? [...n.role] : [];
}
const bs = /* @__PURE__ */ new WeakMap();
function al(n, e) {
  if (e.selfClosing) return "";
  const t = Pn(n, (s) => s.start === e.start);
  return t.slice(e.start + e.openTag.length, e.closeStart + t.length - n.length);
}
function rl(n) {
  const e = Pn(n, (r) => r.name === "p" || r.name === "s"), t = [];
  for (const r of de(D(e))) {
    if (r.name !== "p" && r.name !== "s") continue;
    const o = r.attrs.get("xml:lang"), l = o === void 0 ? void 0 : `<lang xml:lang="${Qe(o)}">`;
    if (r.selfClosing) {
      t.push({ start: r.start, end: r.end, text: "", opens: !1 });
      continue;
    }
    t.push({ start: r.start, end: r.start + r.openTag.length, text: l ?? "", opens: !0 }), t.push({ start: r.closeStart, end: r.end, text: l ? "</lang>" : "", opens: !1 });
  }
  if (!t.length) return e;
  t.sort((r, o) => r.start - o.start);
  const s = gi(ye(e).pieces);
  let i = "", a = 0;
  for (let r = 0; r < t.length; ) {
    let o = r + 1;
    for (; o < t.length && t[o].start === t[o - 1].end; ) o++;
    const l = t.slice(r, o);
    i += e.slice(a, l[0].start);
    const c = l.findIndex((d) => d.opens), [u, h] = c === -1 ? [l, []] : [l.slice(0, c), l.slice(c)];
    a = l[l.length - 1].end, i += u.map((d) => d.text).join(""), fi(s(0, l[0].start), s(a, e.length)) && (i += " "), i += h.map((d) => d.text).join(""), r = o;
  }
  return i + e.slice(a);
}
function se(n) {
  if (!n?.ssml) return n;
  let e = bs.get(n);
  if (!e) {
    const t = rl(n.ssml), s = D(t).filter((r) => r.kind === "element" || r.text.trim() !== ""), i = s.length === 1 && s[0].kind === "element" && s[0].name === "speak" ? s[0] : void 0, a = i ? al(t, i) : t;
    e = a !== n.ssml ? new $a({ plain: n.plain, ssml: a, language: n.language ?? i?.attrs.get("xml:lang") }) : n, bs.set(n, e);
  }
  return e;
}
function He(n) {
  return n.role?.has("math") ? void 0 : se(n.text);
}
function ie(n) {
  return n.name;
}
function ji(n) {
  return n.description;
}
const ol = { contextualizations: { abstract: { block: { start: "Start of the abstract.", end: "End of the abstract." } }, accessibleDescription: "Description: {{ description }}", acknowledgments: { block: { start: "Start of the acknowledgments.", end: "End of the acknowledgments." } }, afterword: { block: { start: "Start of the afterword.", end: "End of the afterword." } }, appendix: { block: { start: "Start of the appendix.", end: "End of the appendix." } }, aside: { block: { start: "Start of the aside.", end: "End of the aside." } }, audio: { inline: { labelled: "Audio with a label: {{ name }}", unlabelled: "Audio with no label.", captioned: "Audio." } }, bibliography: { block: { start: "Start of the bibliography.", end: "End of the bibliography." } }, biblioref: { inline: "Bibliographic reference." }, blockquote: { inline: "Blockquote." }, bubble: { inline: "Speech bubble." }, caption: { inline: "Caption." }, cell: { inline: { withHeader: "{{ header }}: {{ value }}", withoutHeader: "{{ value }}" } }, chapter: { block: { start: "Start of the chapter.", end: "End of the chapter." } }, colophon: { inline: "Colophon." }, complementary: { block: { start: "Start of the complementary content.", end: "End of the complementary content." } }, conclusion: { block: { start: "Start of the conclusion.", end: "End of the conclusion." } }, cover: { inline: { labelled: "Cover with a label: {{ name }}", unlabelled: "Cover with no label.", captioned: "Cover." } }, credit: { inline: "Credit." }, credits: { block: { start: "Start of the credits.", end: "End of the credits." } }, dedication: { inline: "Dedication." }, definition: { inline: "Definition." }, description: { inline: "Description." }, details: { block: { start: "Start of the disclosure.", end: "End of the disclosure." } }, endnotes: { block: { start: "Start of the endnotes.", end: "End of the endnotes." } }, epigraph: { inline: "Epigraph." }, epilogue: { block: { start: "Start of the epilogue.", end: "End of the epilogue." } }, errata: { block: { start: "Start of the errata.", end: "End of the errata." } }, example: { block: { start: "Start of the example.", end: "End of the example." } }, figure: { inline: { labelled: "Figure: {{ name }}", unlabelled: "Figure.", captioned: "Figure." } }, footnote: { block: { start: "Start of the footnote.", end: "End of the footnote." } }, foreword: { block: { start: "Start of the foreword.", end: "End of the foreword." } }, glossary: { block: { start: "Start of the glossary.", end: "End of the glossary." } }, glossref: { inline: "Glossary definition.", term: "{{ term }}: {{ value }}" }, heading1: { inline: "Heading level 1." }, heading2: { inline: "Heading level 2." }, heading3: { inline: "Heading level 3." }, heading4: { inline: "Heading level 4." }, heading5: { inline: "Heading level 5." }, heading6: { inline: "Heading level 6." }, image: { inline: { labelled: "Image with a label: {{ name }}", unlabelled: "Image with no label.", captioned: "Image." } }, index: { block: { start: "Start of the index.", end: "End of the index." } }, introduction: { block: { start: "Start of the introduction.", end: "End of the introduction." } }, list: { block: { start: "Start of the list.", end: "End of the list." } }, listItem: { inline: "List item." }, math: { inline: { labelled: "{{ name }}", unlabelled: "Math formula with no label.", captioned: "Math formula." } }, notice: { inline: "Notice." }, pagebreak: { inline: "Pagebreak.", number: "Page {{ number }}" }, pagelist: { block: { start: "Start of the page list.", end: "End of the page list." } }, panel: { inline: { labelled: "{{ name }}", unlabelled: "Panel.", captioned: "Panel." } }, panelGroup: { inline: "Panel group." }, part: { inline: "Part." }, preface: { block: { start: "Start of the preface.", end: "End of the preface." } }, prologue: { block: { start: "Start of the prologue.", end: "End of the prologue." } }, pullquote: { inline: "Pullquote." }, qna: { block: { start: "Start of the questions and answers.", end: "End of the questions and answers." } }, row: { inline: "Row: {{ count }}", kind: { header: "Header:", footer: "Footer:" } }, rowheader: { inline: { withHeader: "{{ header }}: {{ value }}", withoutHeader: "{{ value }}" } }, separator: { inline: "Separator." }, sound: { inline: "Sound:" }, subtitle: { inline: "Subtitle." }, summary: { inline: "Summary." }, table: { block: { end: "End of the table.", start: { labelled: "Table: {{ name }}. {{ lines }}. {{ columns }}.", unlabelled: "Table. {{ lines }}. {{ columns }}.", captioned: "Table. {{ lines }}. {{ columns }}." } }, inline: { labelled: "Table: {{ name }}. {{ lines }}. {{ columns }}.", unlabelled: "Table. {{ lines }}. {{ columns }}.", captioned: "Table. {{ lines }}. {{ columns }}." }, parts: { columns_one: "1 column", columns_other: "{{ count }} columns", lines_one: "1 line", lines_other: "{{ count }} lines" } }, term: { inline: "Term." }, tip: { inline: "Tip." }, video: { inline: { labelled: "Video with a label: {{ name }}", unlabelled: "Video with no label.", captioned: "Video." } } } }, ll = {
  speech: ol
}, jn = ll.speech.contextualizations, ws = { en: jn }, cl = {};
async function ul(n) {
  const e = ws[n];
  if (e) return e;
  const t = cl[n];
  if (!t) return jn;
  const s = (await t()).speech.contextualizations;
  return ws[n] = s, s;
}
const hl = {
  de: ["A.", "A.M.", "Abs.", "Abt.", "Abw.", "Adj.", "Adr.", "Akt.", "Allg.", "Alt.", "App.", "Apr.", "Art.", "Aug.", "Ausg.", "Ausschl.", "B.", "Bed.", "Ben.", "Ber.", "Best.", "Bibl.", "C.", "Ca.", "Chin.", "Chr.", "Co.", "D.", "D. h.", "Dat.", "Dez.", "Di.", "Dim.", "Dipl.-Ing.", "Dipl.-Kfm.", "Dir.", "Do.", "Dr.", "Dtzd.", "Einh.", "Erf.", "Evtl.", "F.", "F.f.", "Fa.", "Fam.", "Feb.", "Fn.", "Folg.", "Forts. f.", "Fr.", "Frl.", "G.", "Gebr.", "Gem.", "Geograph.", "Ges.", "Gesch.", "Ggf.", "Hbf.", "Hptst.", "Hr.", "Hrn.", "Hrsg.", "I.", "Inc.", "Ing.", "Inh.", "Int.", "J.", "J.D.", "Jahrh.", "Jan.", "Jr.", "Kap.", "Kfm.", "Kl.", "Konv.", "Kop.", "L.", "Ltd.", "M.", "Max.", "Mi.", "Min.", "Mind.", "Mio.", "Mo.", "Mod.", "Mrd.", "Msp.", "N.", "Nov.", "Nr.", "O.", "Obj.", "Okt.", "Op.", "P.", "P.M.", "PIN.", "Pfd.", "Phys.", "Port.", "Prot.", "Proz.", "Qu.", "R.", "Rd.", "Reg.", "Reg.-Bez.", "Rel.", "Rep.", "S.A.", "Sa.", "Schr.", "Sek.", "Sep.", "Sept.", "So.", "Spezif.", "St.", "StR.", "Std.", "Str.", "T.", "Tel.", "Temp.", "Test.", "Trans.", "Tägl.", "U.", "U. U.", "U.S.", "U.S.A.", "U.U.", "Urspr.", "Ursprüngl.", "Verf.", "Vgl.", "W.", "Wg.", "Y.", "Z.", "Z. B.", "Z. Zt.", "Ztr.", "a.D.", "a.M.", "a.Rh.", "a.a.O.", "a.a.S.", "am.", "amtl.", "b.", "beil.", "d.J.", "d.Ä.", "e.V.", "e.Wz.", "e.h.", "ehem.", "eigtl.", "einschl.", "entspr.", "erw.", "ev.", "evtl.", "exkl.", "frz.", "geb.", "gedr.", "gek.", "gesch.", "gest.", "ggf.", "ggfs.", "hpts.", "i.A.", "i.B.", "i.H.", "i.J.", "i.R.", "i.V.", "inkl.", "jew.", "jhrl.", "k. u. k.", "k.u.k.", "kath.", "kfm.", "kgl.", "led.", "m.E.", "m.W.", "mtl.", "möbl.", "n. Chr.", "n.u.Z.", "näml.", "o.A.", "o.B.", "o.g.", "od.", "p.Adr.", "r.", "röm.", "röm.-kath.", "s.", "s.a.", "schles.", "schweiz.", "schwäb.", "sog.", "südd.", "tägl.", "u.", "u. Z.", "u.A.w.g.", "u.U.", "u.a.", "u.v.a.", "u.Ä.", "u.ä.", "v. Chr.", "v. H.", "v. u. Z.", "v.Chr.", "v.H.", "v.R.w.", "v.T.", "v.u.Z.", "verh.", "verw.", "vgl.", "z.", "z.B.", "z.Hd.", "z.Z.", "zzgl.", "österr."],
  en: ["A.D.", "A.I.", "A.M.", "A.S.", "AA.", "AB.", "Abs.", "Adj.", "Adv.", "Alt.", "Approx.", "Aug.", "B.V.", "C.F.", "C.O.D.", "Capt.", "Col.", "Comm.", "Conn.", "Cont.", "D.A.", "D.C.", "DC.", "DR.", "Dec.", "Def.", "Dept.", "Diff.", "Dr.", "E.G.", "E.g.", "Ed.", "Est.", "Etc.", "Ex.", "Exec.", "Feb.", "Fn.", "Fri.", "Hon.B.A.", "I.", "I.D.", "I.T.", "I.e.", "J.B.", "J.D.", "J.K.", "Jan.", "Jun.", "K.R.", "L.A.", "L.P.", "Lev.", "Lib.", "Lt.", "Lt.Cdr.", "M.", "M.I.T.", "M.R.", "M.T.", "MR.", "Maj.", "Mar.", "Mart.", "Mb.", "Md.", "Mgr.", "Min.", "Misc.", "Mr.", "Mrs.", "Ms.", "Mt.", "N.V.", "N.Y.", "Nov.", "Nr.", "Num.", "Op.", "Org.", "P.M.", "P.O.", "P.V.", "PP.", "Ph.D.", "Phys.", "Prof.", "Pvt.", "R.L.", "R.T.", "Rep.", "Rev.", "S.A.", "S.A.R.", "S.E.", "S.p.A.", "Sep.", "Sept.", "Sgt.", "Sq.", "St.", "U.S.", "U.S.A.", "U.S.C.", "VS.", "Yr.", "a.m.", "d.", "dr.", "exec.", "pp.", "vs."],
  es: ["A.C.", "AA.", "All.", "Ant.", "Av.", "Avda.", "Bien.", "C.", "C.P.", "C.S.", "C.V.", "CA.", "Col.", "Comm.", "Corp.", "Cía.", "D.", "DC.", "Da.", "Desc.", "Desv.", "Dr.", "Dra.", "Drs.", "Dto.", "Dª.", "Dña.", "Em.", "Emm.", "Exc.", "Excma.", "Excmas.", "Excmo.", "Excmos.", "Exma.", "Exmas.", "Exmo.", "Exmos.", "FF.CC.", "Fabric.", "Fr.", "H.P.", "Id.", "Ilma.", "Ilmas.", "Ilmo.", "Ilmos.", "Inc.", "JJ.OO.", "K.", "Kit.", "Korn.", "L.", "Lcda.", "Lcdo.", "Lda.", "Ldo.", "Lic.", "Ltd.", "Ltda.", "Ltdo.", "M.", "MM.", "Mons.", "Mr.", "Mrs.", "O.M.", "PP.", "R.D.", "R.U.", "RAM.", "RR.HH.", "Rdo.", "Rdos.", "Reg.", "Rev.", "Rol.", "Rvdmo.", "Rvdmos.", "Rvdo.", "Rvdos.", "SA.", "SS.AA.", "SS.MM.", "Sdad.", "Seg.", "Sol.", "Sr.", "Sra.", "Sras.", "Sres.", "Srta.", "Srtas.", "Sta.", "Sto.", "Trab.", "U.S.", "U.S.A.", "Var.", "Vda.", "a. C.", "a. e. c.", "abr.", "afma.", "afmas.", "afmo.", "afmos.", "ago.", "bco.", "bol.", "c/c.", "cap.", "cf.", "cfr.", "col.", "d. C.", "depto.", "deptos.", "dic.", "doc.", "dom.", "dpto.", "dptos.", "dtor.", "e. c.", "e.g.", "ed.", "ej.", "ene.", "feb.", "fig.", "figs.", "fund.", "hnos.", "jue.", "jul.", "jun.", "licda.", "licdo.", "lun.", "mar.", "may.", "mié.", "ms.", "mss.", "mtro.", "nov.", "ntra.", "ntro.", "oct.", "p.ej.", "prof.", "prov.", "sept.", "sras.", "sres.", "srs.", "ss.", "sáb.", "trad.", "v.gr.", "vid.", "vie.", "vs."],
  fr: ["All.", "C.", "Comm.", "D.", "DC.", "Desc.", "Inc.", "Jr.", "L.", "M.", "MM.", "Mart.", "Op.", "P.", "P.-D. G.", "P.O.", "Prof.", "S.A.", "S.M.A.R.T.", "U.", "U.S.", "U.S.A.", "Var.", "W.", "acoust.", "adr.", "anc.", "ann.", "anon.", "ap. J.-C.", "append.", "aux.", "av. J.-C.", "avr.", "broch.", "bull.", "cam.", "categ.", "coll.", "collab.", "config.", "dest.", "dict.", "dim.", "dir.", "doc.", "déc.", "encycl.", "exempl.", "fig.", "févr.", "gouv.", "graph.", "hôp.", "ill.", "illustr.", "imm.", "imprim.", "indus.", "janv.", "jeu.", "juil.", "lun.", "mar.", "mer.", "niv.", "nov.", "oct.", "quart.", "réf.", "sam.", "sept.", "symb.", "synth.", "syst.", "trav. publ.", "ven.", "voit.", "éd.", "édit.", "équiv.", "éval."],
  it: ["C.P.", "Cfr.", "D.", "DC.", "Geom.", "Ing.", "L.", "Liv.", "Ltd.", "Mod.", "N.B.", "N.d.A.", "N.d.E.", "N.d.T.", "O.d.G.", "S.A.R.", "S.M.A.R.T.", "S.p.A.", "Sig.", "U.S.", "U.S.A.", "a.C.", "ag.", "all.", "arch.", "avv.", "c.c.p.", "d.C.", "d.p.R.", "div.", "dott.", "dr.", "fig.", "int.", "mitt.", "on.", "p.", "p.i.", "pag.", "rag.", "sez.", "tab.", "tav.", "ver.", "vol."],
  pt: ["A.C.", "Alm.", "Av.", "Dir.", "Dr.", "Dra.", "Dras.", "Drs.", "E.", "Est.", "Exma.", "Exmo.", "Fr.", "Ilma.", "Ilmo.", "Jr.", "Ltd.", "Ltda.", "Mar.", "N.Sra.", "N.T.", "P.M.", "Pe.", "Ph.D.", "R.", "S.", "S.A.", "Sta.", "Sto.", "V.T.", "W.C.", "a.C.", "a.m.", "abr.", "abrev.", "adm.", "aer.", "ago.", "agric.", "anat.", "ap.", "apart.", "apt.", "arit.", "arqueol.", "arquit.", "astron.", "autom.", "aux.", "biogr.", "bras.", "cap.", "caps.", "cat.", "cel.", "cf.", "col.", "com.", "comp.", "compl.", "cont.", "contab.", "créd.", "cx.", "círc.", "cód.", "d.C.", "des.", "desc.", "dez.", "dipl.", "dir.", "div.", "doc.", "déb.", "ed.", "educ.", "elem.", "eletr.", "eletrôn.", "end.", "eng.", "esp.", "ex.", "f.", "fac.", "fasc.", "fem.", "fev.", "ff.", "fig.", "fil.", "filos.", "fisiol.", "fl.", "fot.", "fr.", "fís.", "geom.", "gram.", "gên.", "hist.", "ind.", "ingl.", "jan.", "jul.", "jun.", "jur.", "l.", "lat.", "lin.", "lit.", "liter.", "long.", "mai.", "mar.", "mat.", "matem.", "mov.", "máq.", "méd.", "mús.", "neol.", "nov.", "náut.", "obs.", "odont.", "odontol.", "org.", "organiz.", "out.", "p.", "p. ex.", "p.m.", "pal.", "pol.", "port.", "pp.", "pq.", "prod.", "prof.", "profa.", "pron.", "próx.", "psicol.", "pág.", "quím.", "r.s.v.p.", "ref.", "rel.", "relat.", "rep.", "res.", "rod.", "set.", "sociol.", "sup.", "séc.", "símb.", "tec.", "tecnol.", "tel.", "trad.", "transp.", "univ.", "vol.", "vs.", "álg.", "índ."],
  ru: ["авг.", "апр.", "дек.", "до н. э.", "кв.", "н. э.", "н.э.", "нояб.", "окт.", "отд.", "проф.", "руб.", "сент.", "тел.", "тыс.", "ул.", "февр.", "янв."],
  th: ["ค.ศ."]
};
function Wt(n, e, t) {
  let s = t;
  for (; s > e && /\s/.test(n[s - 1]); ) s--;
  return s;
}
const dl = /[\s([{"'“‘]/;
function fl(n, e) {
  for (const t of e) {
    if (n.length < t.length || !n.endsWith(t)) continue;
    const s = n.length - t.length - 1;
    if (s < 0 || dl.test(n[s])) return !0;
  }
  return !1;
}
function gl(n) {
  let e = 0;
  for (const t of n)
    if (new RegExp("\\p{L}", "u").test(t) && e++, e >= 2) return !0;
  return !1;
}
function pl(n) {
  return /\.{3,}$/.test(n);
}
function ml(n, e, t, s) {
  if (s === "“") return !0;
  if (s !== '"') return !1;
  let i = 0;
  for (let a = e; a < t; a++) n[a] === '"' && i++;
  return i % 2 === 1;
}
const vl = new RegExp(`[.!?][”"'’)\\]]*\\s+—\\s+(?=\\p{Lu})`, "gu");
function yl(n, e) {
  const t = [...n.matchAll(vl)].map((i) => i.index + i[0].length);
  if (t.length === 0) return e;
  const s = [];
  for (const i of e) {
    let a = i.start;
    for (const r of t)
      r > a && r < i.end && (s.push({ start: a, end: r }), a = r);
    s.push({ start: a, end: i.end });
  }
  return s;
}
const Sl = { "»": "«", "«": "»", "›": "‹", "‹": "›" };
function bl(n, e) {
  const t = [], s = /* @__PURE__ */ new Map();
  let i = 0;
  const a = (r, o) => {
    for (; i < r; i++) s.set(n[i], (s.get(n[i]) ?? 0) + 1);
    return s.get(o) ?? 0;
  };
  for (const r of e) {
    const o = { ...r }, l = t[t.length - 1];
    let c = o.start;
    for (; l && c < o.end; ) {
      for (; c < o.end && /\s/.test(n[c]); ) c++;
      const u = Sl[n[c]];
      if (u === void 0 || a(l.end, u) <= a(l.end, n[c])) break;
      for (c++; c < o.end && /\s/.test(n[c]); ) c++;
      l.end = o.start = c;
    }
    o.start < o.end ? t.push(o) : l && (l.end = o.end);
  }
  return t;
}
function wl(n, e, t) {
  const s = bl(n, yl(n, e));
  for (let a = 0; a < s.length - 1; a++) {
    const r = Wt(n, s[a].start, s[a].end);
    if (r !== s[a].end || r <= s[a].start) continue;
    const o = n[r - 1];
    ml(n, s[a].start, r, o) && (s[a].end -= 1, s[a + 1].start -= 1);
  }
  const i = [];
  for (const a of s) {
    let r = a;
    for (; i.length > 0; ) {
      const o = i[i.length - 1], l = Wt(n, o.start, o.end), c = n.slice(o.start, l);
      if (!fl(c, t) && gl(c) && !pl(c)) break;
      i.pop(), r = { start: o.start, end: r.end };
    }
    i.push(r);
  }
  return i.map((a) => {
    const r = Wt(n, a.start, a.end);
    return { text: n.slice(a.start, r), start: a.start, end: a.end, contentEnd: r };
  });
}
function kl(n, e, t) {
  const s = [];
  let i;
  return e.forEach((a, r) => {
    i ??= a;
    const o = e[r + 1];
    o && t(a, o) || (s.push({ text: n.slice(i.start, a.contentEnd), start: i.start, end: a.end, contentEnd: a.contentEnd }), i = void 0);
  }), s;
}
const ks = /* @__PURE__ */ new Map();
function Bi(n) {
  let e = ks.get(n);
  if (!e) {
    try {
      const [t, s] = O(n), i = s ? `${t}-${s}` : t;
      e = { segmenter: new Intl.Segmenter(i, { granularity: "sentence" }), language: n };
    } catch {
      e = { segmenter: new Intl.Segmenter("en", { granularity: "sentence" }), language: "en" };
    }
    ks.set(n, e);
  }
  return e;
}
function El(n) {
  return Bi(n).language;
}
function Mt(n, e) {
  const t = e.segmenter === Di ? El(n) : n;
  return qs(e.segmentationSuppressions, t);
}
async function Di(n, e, t) {
  if (e === "") return [];
  const { segmenter: s, language: i } = Bi(n), r = [...s.segment(e)].map((c) => ({ start: c.index, end: c.index + c.segment.length })), o = qs(hl, i) ?? [], l = t ? [...o, ...t] : o;
  return wl(e, r, l);
}
const eu = [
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
], Cl = [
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
  "tableHead",
  "tableBody",
  "tableFooter",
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
  "tip"
], Es = {
  footnote: { drops: ["aside"], unconditional: !0 },
  cover: { drops: ["image"] },
  pullquote: { drops: ["blockquote", "aside"] },
  epigraph: { drops: ["blockquote"] },
  panelGroup: { drops: "*" },
  panel: { drops: "*" },
  bubble: { drops: "*" },
  sound: { drops: "*" },
  description: { drops: "*" }
}, Rl = ["abbreviation", "biblioref", "glossref", "noteref", "pagebreak"], Il = ["biblioref", "glossref"], Pl = ["biblioref", "glossref", "noteref"], Al = ["heading1", "heading2", "heading3", "heading4", "heading5", "heading6", "cell", "columnheader", "rowheader", "noteref", "biblioref", "glossref", "backlink", "pagebreak"], xl = ["cell", "rowheader"], Vl = ["separator"], Bn = new Set(Rl), Fi = new Set(xl), Ol = new Set(Vl), te = new Set(Il), zt = new Set(Pl);
function Tl(n, e) {
  const t = Wa.createInstance();
  return t.init({
    lng: n,
    resources: { [n]: { translation: e } },
    interpolation: { escapeValue: !1 }
  }), t;
}
function Ll(n, e, t) {
  if (!e) return n;
  const s = { ...n };
  for (const i of Object.keys(e))
    s[i] = t(n[i], e[i]);
  return s;
}
function _i(n, e) {
  if (typeof e == "string" || typeof n != "object") return e;
  const t = { ...n };
  for (const s of Object.keys(e))
    t[s] = _i(n[s], e[s]);
  return t;
}
function Cs(n, e) {
  return Ll(n, e, _i);
}
function $i(n, e = [], t = /* @__PURE__ */ new Map()) {
  for (const s of n)
    t.set(s, e), s.children && $i(s.children, [s, ...e], t);
  return t;
}
function Gi(n, e = /* @__PURE__ */ new WeakSet()) {
  let t;
  for (let s = n.length - 1; s >= 0; s--) {
    const i = n[s];
    A(i).includes("term") ? t && A(t).includes("definition") && e.add(i) : t = i, i.children && Gi(i.children, e);
  }
  return e;
}
async function Ul(n, e) {
  const t = e.contextualizationLocale ?? "en", s = Cs(
    Cs(jn, await ul(t)),
    e.contextualization?.contextualizations
  );
  return {
    i18n: Tl(t, s),
    contextualizationLanguage: t,
    skip: new Set(e.skip ?? []),
    contextualize: new Set(e.contextualize ?? []),
    contextualizationShapes: e.contextualization?.shapes ?? {},
    contextualizationParams: e.contextualization?.params,
    format: e.format ?? "plain",
    interruptions: e.interruptions ?? {},
    language: e.language ?? "block-level",
    languageOverrides: e.languageOverrides ?? {},
    contentLanguage: e.contentLanguage,
    segmentation: e.segmentation?.mode ?? "structure",
    segmentationReconstruct: e.segmentation?.reconstruct ?? !1,
    // segmentSentences() already applies builtInSuppressions internally
    // (Intl.Segmenter has no built-in equivalent of its own) — this is only
    // the caller's own additive extras, per `SegmentationOptions.suppressions`.
    segmentationSuppressions: e.segmentation?.suppressions ?? {},
    segmenter: e.segmentation?.segmenter ?? Di,
    // Per-key override, not an additive union — each key holds one whole rule.
    substitutions: Object.fromEntries(
      Object.entries({ ...il, ...e.substitutions }).filter(([, i]) => i !== null)
    ),
    tableRowNumbers: /* @__PURE__ */ new Map(),
    tableCellHeaders: /* @__PURE__ */ new Map(),
    tableRowChildren: /* @__PURE__ */ new Map(),
    ancestorChains: $i(n),
    aliasLocates: /* @__PURE__ */ new WeakSet(),
    blockTerms: Gi(n)
  };
}
function Hi(n) {
  const e = D(Pn(n, (i) => i.name === "lang" && ce(i) !== void 0)), t = [...de(e)].filter((i) => ce(i) !== void 0);
  if (t.length === 0) return n;
  const s = (i) => t.includes(i) && i.name === "lang";
  for (const i of t) s(i) || hi(i, "xml:lang", void 0);
  return Te(di(e, s));
}
function Dn(n, e) {
  return n === void 0 ? void 0 : Ja(e, n) ?? n;
}
function Q(n, e) {
  return Dn(e.language === "none" ? e.contentLanguage : n ?? e.contentLanguage, e.languageOverrides);
}
function Ze(n, e) {
  if (n === void 0 || e === void 0) return n === e;
  const [t, s] = [n, e].map((i) => i.toLowerCase().split("-")).sort((i, a) => i.length - a.length);
  return t.every((i, a) => i === s[a]);
}
const Nl = (n, e) => e.split("-").length > n.split("-").length ? e : n;
function qi(n, e) {
  return e.language === "always" && !!n.enclosingLanguage && !!n.language && !Ze(n.language, n.enclosingLanguage);
}
function fn(n, e, t) {
  const { language: s } = e;
  return s === void 0 || t.format === "ssml" && qi(e, t) ? !0 : Ml(e) ? (n.wordless = s, !0) : n.content !== void 0 && !Ze(n.content, s) ? !1 : (n.content = n.content === void 0 ? s : Nl(n.content, s), !0);
}
function Ml(n) {
  return !/[\p{L}\p{N}]/u.test(n.plain ?? Cn(n.ssml ?? ""));
}
function Ye(n, e) {
  const t = {};
  for (const s of n)
    if (!fn(t, s, e)) return null;
  return t.content ?? t.wordless;
}
function Ki(n, e) {
  const t = n.ssml ?? "";
  return qi(n, e) ? `<lang xml:lang="${Qe(n.language)}">${t}</lang>` : t;
}
function zl(n, e, t) {
  if (e)
    for (const s of n)
      s.enclosingLanguage = e, s.synthetic && t.language !== "always" && (s.language = e);
}
function Wi(n, e) {
  const t = [];
  let s = 0, i = {};
  return n.forEach((a, r) => {
    fn(i, a, e) || (t.push([s, r]), s = r, i = {}, fn(i, a, e));
  }), n.length > 0 && t.push([s, n.length]), t;
}
function Qi(n, e) {
  const t = D(n);
  let s = !1;
  for (const i of de(t)) {
    const a = ce(i), r = Dn(a, e);
    r === void 0 || r === a || (hi(i, "xml:lang", r), s = !0);
  }
  return s ? Te(t) : n;
}
function jl(n) {
  const e = {};
  return n.plain !== void 0 && (e.plain = n.plain), n.ssml !== void 0 && (e.ssml = n.ssml), n.language !== void 0 && (e.language = n.language), n.locate !== void 0 && (e.locate = n.locate), e;
}
function Bl(n, e) {
  for (const t of n) t.tags && (t.tags.around = [...e, ...t.tags.around]);
}
function Ji(n) {
  const { tags: e } = n;
  return (e ? Rn(e.open) : "") + (n.ssml ?? "") + (e ? ht(e.close) : "");
}
function Zi(n) {
  !n.tags || n.ssml === void 0 || (n.ssml = Ji(n), delete n.tags);
}
function Dl(n, e) {
  return e.length === 1 && Vr(e) && n.endsWith(e);
}
function Fl(n, e, t) {
  const s = t === "spaced" || t === void 0 && !It(e) && !xr(n) && !ii(n, e);
  return !!n && s && !/\s$/.test(n) && !/^\s/.test(e);
}
function Xe(n, e = []) {
  let t = "";
  const s = [];
  return n.forEach((i, a) => {
    if (e[a] !== "touching" && Dl(t, i)) {
      s.push({ start: t.length, end: t.length });
      return;
    }
    Fl(t, i, e[a]) && (t += " ");
    const r = t.length;
    t += i, s.push({ start: r, end: t.length });
  }), { joined: t, ranges: s };
}
function _l(n, e, t) {
  const s = n.length ? e.around.indexOf(n[0]) : -1;
  let i = 0;
  if (s !== -1) for (; i < n.length && s + i < e.around.length && n[i] === e.around[s + i]; ) i++;
  return [...n.slice(0, i), ...t];
}
function gn(n, e, t, s) {
  let i = "", a = "", r = [];
  return n.forEach((o, l) => {
    const c = s[l];
    c.start > (s[l - 1]?.end ?? 0) && (a += " ");
    const u = (t[l] && c.start === c.end ? Br(e[l]) : void 0) ?? e[l], { tags: h } = o;
    if (!h) {
      a += u;
      return;
    }
    const d = _l(r, h, h.open), f = Ot(r, d).length;
    i += ht(r.slice(f)) + a + Rn(d.slice(f)) + u, a = "", r = [...d.slice(0, d.length - h.open.length), ...h.close];
  }), i + ht(r) + a;
}
function G(n) {
  const e = Ut(He(n));
  return e ? e.plain ?? (e.ssml ? $(e.ssml) : "") : "";
}
const $l = ["tableHead", "tableBody", "tableFooter"];
function Yi(n, e = n, t = !1) {
  return (n.children ?? []).flatMap((s) => {
    if (s.role?.has("row")) return [{ row: s, group: e, inFooter: t }];
    if (s.role?.has("table")) return [];
    const i = $l.some((a) => s.role?.has(a));
    return Yi(s, i ? s : e, t || !!s.role?.has("tableFooter"));
  });
}
function Xi(n, e) {
  return !!n.find((t) => t.role?.has(e) || t.role?.has("table"))?.role?.has(e);
}
function ea(n, e) {
  return Xi(e, "tableHead") || (n.children ?? []).some((t) => t.role?.has("columnheader"));
}
function Gl(n) {
  return Xi(n, "tableFooter");
}
function Rs(n, e) {
  for (let t = n.length - 1; t >= 0; t--) if (n[t].start <= e && e < n[t].end) return n[t];
}
function Hl(n, e) {
  const t = Yi(n), s = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
  let o, l = [], c = 0, u = 0;
  return t.forEach(({ row: h, group: d, inFooter: f }, g) => {
    if (g === u) for (; t[u]?.group === d; ) u++;
    const v = l.filter((y) => y.until > g), p = [...v].sort((y, w) => y.start - w.start), k = h.children ?? [];
    l = [...v];
    let m = 0, b = 0;
    for (const y of k) {
      for (; b < p.length && p[b].start <= m; b++) m = Math.max(m, p[b].end);
      r.set(y, m);
      const w = Math.min(Ga(y) ?? 1, 1e3), R = Math.min(Ha(y) ?? 1, u - g);
      l.push({ cell: y, start: m, end: m + w, until: g + R }), m += w;
    }
    for (const y of l) c = Math.max(c, y.end);
    s.set(h, g + 1);
    const E = !f && ea(h, e.get(h) ?? []), C = E ? [] : p.filter((y) => y.cell.role?.has("rowheader") && Rs(l, y.start) === y);
    if (C.length > 0) {
      const y = [...k];
      for (const { cell: w } of C) {
        const R = r.get(w), U = y.findIndex((z) => (r.get(z) ?? 1 / 0) > R);
        y.splice(U === -1 ? y.length : U, 0, w);
      }
      a.set(h, y);
    }
    if (!f) {
      if (E) {
        o = l;
        return;
      }
      o && k.forEach((y) => {
        if (!y.role?.has("cell") && !y.role?.has("rowheader")) return;
        const w = Rs(o, r.get(y)), R = w ? G(w.cell) : "";
        R && i.set(y, R);
      });
    }
  }), { lines: t.length, columns: c, rowNumbers: s, cellHeaders: i, rowChildren: a };
}
const Fn = -1, ta = -2, F = (n) => "map" in n, _n = (n) => n.end === n.start;
function jt(n, e) {
  return (n.spans ?? []).map((s) => F(s) || s.length !== void 0 ? s : { ...s, length: N(n, e).length });
}
function q(n, e) {
  e.length > 0 && (n.spans = e);
}
function na(n, e, t, s) {
  q(n, [{ node: e, at: 0, alias: s, ...t }]);
}
const Qt = (n, e) => Array.from({ length: e - n }, (t, s) => n + s);
function ql(n, e, t, s, i) {
  if (_(e)) {
    const f = ve(e, i);
    f && q(n, [{ node: e, at: s, start: 0, end: G(e).length, alias: f, length: t.length }]);
    return;
  }
  if (t !== $n(e)) {
    q(n, [{ node: e, ownText: t, at: s, map: Qt(0, t.length), quotedOnly: !0 }]);
    return;
  }
  const a = G(e), r = Bt(e), o = r.filter(({ child: f }) => be(f)).map(({ start: f, end: g }) => ({ start: f, end: g })), l = r.filter(({ child: f }) => sa(f));
  if (l.length === 0) {
    q(n, [{ node: e, ownText: t, at: s, map: Qt(0, t.length), offPage: o }]);
    return;
  }
  const c = (f, g) => Qt(f, g).map((v) => qe(a[v]) ? Fn : v), u = [];
  let h = 0, d = s;
  for (const { child: f, start: g, end: v } of l) {
    g > h && u.push({ node: e, ownText: a, at: d, map: c(h, g), offPage: o }), d += g - h;
    const p = ia(a, g, v, ie(f)), k = ve(f, i);
    k && u.push({ node: f, at: d, start: 0, end: v - g, alias: k, length: p.length, block: { node: e, at: g } }), d += p.length, h = v;
  }
  h < a.length && u.push({ node: e, ownText: a, at: d, map: c(h, a.length), offPage: o }), q(n, u);
}
const sa = (n) => _(n) && !be(n);
function ia(n, e, t, s) {
  if (t > e) return s;
  const i = e > 0 && !qe(n[e - 1]) ? " " : "", a = t < n.length && !qe(n[t]) ? " " : "";
  return i + s + a;
}
function $n(n) {
  if (_(n)) return ie(n);
  const e = G(n);
  let t = "", s = 0;
  for (const { child: i, start: a, end: r } of Bt(n))
    sa(i) && (t += e.slice(s, a) + ia(e, a, r, i.name), s = r);
  return t + e.slice(s);
}
function Bt(n) {
  const e = se(n.text)?.ssml;
  if (!e) return [];
  const t = new Map((n.children ?? []).map((a) => [a.id, a])), s = Gn(n), i = [];
  for (const a of zi(e)) {
    if (a.abbreviation === "alias") continue;
    const r = a.placeholderId === void 0 ? void 0 : t.get(a.placeholderId);
    if (r) {
      i.push(s.embed(r));
      continue;
    }
    const o = $(a.ssml ?? "");
    if (o && !s.place(o)) return [];
  }
  return s.finish(), i.flatMap(({ child: a, range: r }) => r ? [{ child: a, ...r }] : []);
}
function be(n) {
  return A(n).some((e) => Bn.has(e) && !te.has(e));
}
const aa = (n) => F(n) ? n.map.length : n.length;
function Dt(n, e, t) {
  const s = [];
  for (const i of n) {
    const a = i.at + aa(i);
    if (a <= e || i.at >= t) continue;
    if (!F(i)) {
      s.push({ ...i, at: i.at - e });
      continue;
    }
    const r = Math.max(i.at, e), o = i.map.slice(r - i.at, Math.min(a, t) - i.at);
    o.some((l) => l >= 0) && s.push({ ...i, at: r - e, map: o });
  }
  return s;
}
function ra(n, e, t) {
  return n.flatMap(
    (s, i) => Dt(jt(s, t), 0, e[i].end - e[i].start).map((a) => ({ ...a, at: a.at + e[i].start }))
  );
}
const qe = (n) => /\s/.test(n), Kl = (n) => /[\p{Ps}\p{Pe}\p{Pi}\p{Pf}"']/u.test(n);
function Gn(n) {
  const e = G(n);
  let t = 0, s = [];
  const i = (r, o) => {
    const l = new Array(r.length);
    let c = o, u = -1;
    for (let h = 0; h < r.length; h++) {
      if (qe(r[h])) {
        l[h] = Fn;
        continue;
      }
      for (; c < e.length && qe(e[c]); ) c++;
      if (e[c] === r[h])
        l[h] = c, u = ++c;
      else if (Kl(r[h])) l[h] = ta;
      else return;
    }
    return u === -1 ? r === "" ? void 0 : { map: l, end: o } : { map: l, end: u };
  }, a = () => {
    const r = [];
    for (const o of s) {
      const l = r.length ? r[r.length - 1].end : t, c = G(o.child);
      if (be(o.child) || !/\S/.test(c)) {
        r.push({ embedding: o, range: { start: l, end: l }, end: l });
        continue;
      }
      const u = i(c, l);
      if (!u) continue;
      const h = u.map.findIndex((g) => g >= 0), d = u.map[h] - h, f = e.slice(d, d + c.length) === c;
      r.push({ embedding: o, range: f ? { start: d, end: d + c.length } : void 0, end: u.end });
    }
    return s = [], r;
  };
  return {
    embed(r) {
      const o = { child: r };
      return s.push(o), o;
    },
    place(r) {
      const o = a(), l = [t, ...o.map(({ end: c }) => c)];
      for (let c = l.length - 1; c >= 0; c--) {
        const u = i(r, l[c]);
        if (u)
          return o.slice(0, c).forEach(({ embedding: h, range: d }) => h.range = d), t = u.end, { node: n, ownText: e, at: 0, map: u.map };
      }
    },
    finish() {
      for (const { embedding: r, range: o, end: l } of a())
        r.range = o, t = l;
    }
  };
}
function Wl(n, e, t, s) {
  n.spans = n.spans?.map((i) => {
    const a = i.block ?? { node: i.node, at: 0 };
    return a.node === e ? { ...i, block: { node: t, at: s + a.at } } : i;
  });
}
function Ql(n, e, t) {
  const s = t.flatMap(({ child: i, range: a }) => a && be(i) ? [a] : []);
  if (s.length !== 0)
    for (const i of n) i.spans = i.spans?.map((a) => a.node === e && F(a) ? { ...a, offPage: s } : a);
}
function Is(n) {
  let e = 1 / 0, t = -1;
  for (const s of n)
    if (!(!s || !F(s)))
      for (const i of s.map)
        i < 0 || (i < e && (e = i), i + 1 > t && (t = i + 1));
  return t === -1 ? void 0 : { start: e, end: t };
}
function Ps(n, e, t) {
  const s = Gn(e);
  for (const i of n) {
    const a = s.place(N(i, t));
    a && q(i, [a]);
  }
}
function Jl(n) {
  if (n.ownText === "") return [{ start: 0, end: 0 }];
  const e = [];
  let t = -1;
  return n.map.forEach((s, i) => {
    if (s < 0) return;
    const a = e[e.length - 1];
    a && n.ownText.slice(a.end, s).trim() === "" && n.map.slice(t + 1, i).every((o) => o === Fn) ? a.end = s + 1 : e.push({ start: s, end: s + 1 }), t = i;
  }), e;
}
function oa(n, e, t, s, i) {
  if (i && e === 0 && t === n.ownText.length && s.own && !n.quotedOnly) return s.ref;
  const a = et(s.ref, n.ownText.slice(e, t)), r = n.offPage ?? [], o = Math.max(0, ...r.filter((c) => c.end <= e).map((c) => c.end)), l = Math.min(n.ownText.length, ...r.filter((c) => c.start >= t).map((c) => c.start));
  return e > o && (a.text = { ...a.text, before: n.ownText.slice(o, e) }), t < l && (a.text = { ...a.text, after: n.ownText.slice(t, l) }), a;
}
function Zl(n) {
  const e = n[0] && (n[0].block?.node ?? n[0].node);
  if (!e) return;
  let t = 1 / 0, s = -1;
  for (const l of n) {
    const c = l.node === e ? 0 : l.block?.node === e ? l.block.at : void 0;
    if (c === void 0) return;
    const u = F(l) ? l.map.filter((h) => h >= 0) : _n(l) ? [] : [l.start, l.end - 1];
    for (const h of u)
      t = Math.min(t, c + h), s = Math.max(s, c + h + 1);
  }
  if (s === -1) return;
  const i = G(e), a = Bt(e).filter(({ child: l }) => be(l)), r = (l, c) => {
    for (let u = l; u < c; ) {
      const h = String.fromCodePoint(i.codePointAt(u));
      if (/[\p{L}\p{N}]/u.test(h) && !a.some((d) => u >= d.start && u < d.end)) return !0;
      u += h.length;
    }
    return !1;
  }, o = a.find((l) => l.start > t && l.start < s)?.start;
  return { node: e, start: t, end: s, partial: r(0, t) || r(s, i.length), markerAt: o };
}
function la(n, e) {
  const t = Zl(n);
  if (t)
    return t.partial ? Hn(t.node, t.start, t.markerAt ?? t.end, e) : Ke(j(t.node, e.ancestorChains), G(t.node));
}
function Hn(n, e, t, s) {
  const i = j(n, s.ancestorChains);
  if (!i) return;
  const a = Bt(n).filter(({ child: r }) => be(r)).map(({ start: r, end: o }) => ({ start: r, end: o }));
  return oa({ ownText: G(n), offPage: a }, e, t, i, !1);
}
function Yl(n, e) {
  if (!(!n.block || _n(n) || j(n.node, e.ancestorChains)?.own))
    return Hn(n.block.node, n.block.at + n.start, n.block.at + n.end, e);
}
function Xl(n, e) {
  const t = jt(n, e), s = t.map((u) => {
    const h = j(u.node, e.ancestorChains);
    return F(u) ? Jl(u).map((d) => ({ span: u, nodeRef: h, ...d })) : [{ span: u, nodeRef: h, start: u.start, end: u.end }];
  }), i = s.flat().filter((u) => !!u.nodeRef), a = N(n, e), r = i.length === 1 ? i[0].span : void 0, o = !!r && F(r) && r.at === 0 && r.map.length === a.length && !r.map.includes(ta), l = Array.from({ length: a.length }, () => ({ offset: -1, at: -1 })), c = i.map(({ span: u, nodeRef: h, start: d, end: f }, g) => {
    if (!F(u)) {
      for (let v = u.at; v < Math.min(u.at + u.length, a.length); v++) l[v] = { offset: g, at: -1 };
      return { start: d, end: f, locate: Yl(u, e) ?? u.alias };
    }
    return u.map.forEach((v, p) => {
      v >= d && v < f && u.at + p < a.length && (l[u.at + p] = { offset: g, at: v - d });
    }), { start: d, end: f, locate: oa(u, d, f, h, o) };
  });
  if (c.length > 0) {
    const u = i.map(({ span: g, start: v, end: p }) => F(g) ? g.ownText.slice(v, p) : ""), h = e.format === "ssml" ? dt(a) : void 0, d = h ? h.text : a, f = tc(t, s, e);
    Io(c, { spoken: d, measured: a, runs: f, texts: u, chars: h ? h.kept.map((g) => l[g]) : l });
  }
  return c;
}
function ec(n, e, t) {
  return (t.ancestorChains.get(n) ?? []).filter((i) => A(i).some((a) => zt.has(a))).every((i) => e.every((a) => a.node === i || t.ancestorChains.get(a.node)?.includes(i)));
}
function tc(n, e, t) {
  return n.map((i, a) => a).sort((i, a) => n[i].at - n[a].at).flatMap((i) => {
    const a = n[i], { node: r } = a, o = a.at + aa(a);
    if (!ec(r, n, t) || F(a) && a.quotedOnly) return [{ offPage: !0, spokenEnd: o }];
    const { node: l, at: c } = a.block ?? { node: r, at: 0 }, u = l === r && F(a) ? a.ownText : G(l);
    return F(a) ? e[i].flatMap(({ start: h, end: d }) => {
      const f = a.map.flatMap((g, v) => g >= h && g < d ? [a.at + v] : []);
      return f.length === 0 ? [] : [{ block: l, blockText: u, start: c + h, end: c + d, spokenStart: f[0], spokenEnd: f[f.length - 1] + 1 }];
    }) : _n(a) ? [] : [{ block: l, blockText: u, start: c + a.start, end: c + a.end, spokenStart: a.at, spokenEnd: o }];
  });
}
const nc = new Set(Al), ca = (n) => [...de(D(n))].filter((e) => Se(e) !== void 0);
function qn(n) {
  const e = se(n.text)?.ssml;
  if (!e) return [];
  const t = new Set(ca(e).map(Se));
  return (n.children ?? []).filter((s) => s.id !== void 0 && t.has(s.id));
}
function Ft(n) {
  return A(n).some((e) => zt.has(e)) ? qn(n) : n.children ?? [];
}
function ua(n) {
  return Ft(n).some(
    (e) => A(e).some((t) => zt.has(t) || t === "pagebreak") || ua(e)
  );
}
function ha(n) {
  if (n.name === void 0) return !1;
  const e = A(n);
  return e.length === 0 || e.some((t) => nc.has(t));
}
function _(n) {
  return ha(n) && !ua(n);
}
function ve(n, e) {
  const t = j(n, e.ancestorChains);
  if (!t) return;
  const s = G(n);
  return t.own || !s ? t.ref : et(t.ref, s);
}
function _t(n, e, t) {
  const s = se(e.text)?.language;
  if (s !== void 0) return s;
  const i = $t(n, e, t);
  return i ? se(i.text)?.language : void 0;
}
function Kn(n, e) {
  const t = ie(n), s = e.format === "ssml" ? { ssml: ue(t) } : { plain: t }, i = Q(_t(t, n, e), e);
  i && (s.language = i);
  const a = ve(n, e);
  return a ? (na(s, n, { start: 0, end: G(n).length }, a), s.locate = a, s.edgeLocates = { leading: a, trailing: a }, [s]) : [s];
}
const As = (n) => n.replace(/\s+/g, " ").trim();
function sc(n) {
  let e = 57344;
  for (; n.includes(String.fromCharCode(e)); ) e++;
  return String.fromCharCode(e);
}
function pn(n) {
  const e = se(n.text), t = n.children ?? [], s = new Set(qn(n));
  let i = e?.plain ?? "";
  if (e?.ssml) {
    const r = new Map(t.map((d) => [d.id, d])), o = ca(e.ssml), l = sc($(e.ssml));
    let c = e.ssml;
    for (const d of [...o].reverse()) c = c.slice(0, d.start) + l + c.slice(d.end);
    const [u, ...h] = $(c).split(l);
    i = u + h.map((d, f) => {
      const g = r.get(Se(o[f]));
      return (g ? pn(g) : "") + d;
    }).join("");
  }
  const a = Ft(n).filter((r) => !s.has(r)).map(pn);
  return [i, ...a].filter((r) => r !== "").join(" ");
}
function da(n, e) {
  const t = e.ancestorChains.get(n)?.[0];
  return t && A(t).includes("figure") ? [n, t] : [n];
}
const Wn = (n, e) => As(pn(n)) === As(e), fa = (n, e) => !A(n).includes("math") && Wn(n, e);
function ga(n, e) {
  return A(n).some((t) => zt.has(t)) ? !1 : (n.children ?? []).some((t) => fa(t, e) || ga(t, e));
}
function xs(n, e, t) {
  return da(e, t).some((s) => fa(s, n) || ga(s, n));
}
function pa(n) {
  return !!n.children?.length || He(n)?.ssml !== void 0;
}
const ma = (n, e) => da(n, e).flatMap((t) => (t.children ?? []).filter((s) => A(s).includes("caption")));
function $t(n, e, t) {
  return ma(e, t).find((s) => !pa(s) && Wn(s, n));
}
function ic(n, e, t) {
  return ma(e, t).some((s) => pa(s) && Wn(s, n));
}
function ac(n, e, t) {
  const s = [n, ...A(n).includes("figure") ? n.children ?? [] : []].filter(t);
  for (const i of s) {
    const a = ie(i), r = a === void 0 ? void 0 : $t(a, i, e);
    if (r && n.children?.includes(r)) return r;
  }
}
function Oe(n, e) {
  let t = 0;
  for (; t < n.length - 1 && n[t + 1].start <= e; ) t++;
  return t;
}
function Vs(n, e, t) {
  if (n.edgeLocates) return n.edgeLocates[e];
  const { source: s } = n;
  if (!(!s || Array.isArray(s) || !_(s)))
    return ve(s, t);
}
function rc(n, e) {
  const t = n.map((o) => {
    if (o.locate) return o.locate;
    if (o.synthetic) return;
    const { source: l } = o;
    if (!l || Array.isArray(l)) return;
    const c = N(o, e);
    if (c)
      return Ke(j(l, e.ancestorChains), c);
  }), s = t.findIndex((o) => o !== void 0);
  if (s === -1) return;
  let i = t.length - 1;
  for (; t[i] === void 0; ) i--;
  if (s === i) return t[s];
  const a = n[s].source, r = n[i].source;
  if (a && r && !Array.isArray(a) && !Array.isArray(r)) {
    const o = j(a, e.ancestorChains), l = j(r, e.ancestorChains);
    return Zn(o, l, t[s]);
  }
  return t[s];
}
function Qn(n, e) {
  if (n.some((d) => d.interruptions)) return;
  const t = n.filter((d) => e.format === "ssml" ? d.ssml : d.plain);
  if (t.length === 0) return;
  const s = Ye(t, e);
  if (s === null) return;
  const i = t.map((d) => N(d, e)), { joined: a, ranges: r } = Xe(i, t.map((d) => d.spacing)), o = e.format === "ssml" ? gn(t, t.map((d) => Ki(d, e)), i, r) : a, l = e.format === "ssml" ? { ssml: o } : { plain: o };
  s && (l.language = s), n.some((d) => d.synthetic) && (l.synthetic = !0), q(l, ra(t, r, e));
  const c = la(l.spans ?? [], e) ?? rc(t, e);
  c && (l.locate = c);
  const u = Vs(t[0], "leading", e), h = Vs(t[t.length - 1], "trailing", e);
  return (u || h) && (l.edgeLocates = { leading: u, trailing: h }), l;
}
function Jn(n, e, t, s, i) {
  if (t === "plain" && s !== "block-level" && s !== "none" && e.ssml && Li(e.ssml)) {
    const o = zn(e.ssml, e.language).map((l) => {
      const c = { plain: l.plain }, u = Q(l.language, i);
      return u && (c.language = u), c;
    });
    return Ps(o, n, i), o;
  }
  const a = {}, r = Q(e.language, i);
  return r && (a.language = r), t === "ssml" ? a.ssml = e.ssml ? Qi(e.ssml, i.languageOverrides) : ue(e.plain ?? "") : a.plain = e.plain ?? $(e.ssml ?? ""), (s === "block-level" || s === "none") && a.ssml && (a.ssml = Hi(a.ssml)), Ps([a], n, i), [a];
}
function Gt(n, e) {
  return e === "ssml" ? pi(n) : n;
}
function N(n, e) {
  return Gt(e.format === "ssml" ? Ji(n) : n.plain ?? "", e.format);
}
function et(n, e) {
  const t = n.cssSelector ?? n.domRange?.start.cssSelector;
  if (!t) return { ...n, text: { highlight: e } };
  const s = { cssSelector: t, text: { highlight: e } };
  return n.href !== void 0 && (s.href = n.href), s;
}
function j(n, e) {
  const t = rs(n);
  if (t) return { own: !0, ref: t };
  let s = n;
  for (const i of e.get(n) ?? []) {
    if (!Ft(i).includes(s)) return;
    const a = rs(i);
    if (a) return { own: !1, ref: a };
    s = i;
  }
}
function Ke(n, e) {
  if (n)
    return n.own ? n.ref : et(n.ref, e);
}
function Zn(n, e, t) {
  return (n && e ? Ka(n.ref, e.ref) : void 0) ?? t;
}
function oc(n, e) {
  const { ancestorChains: t } = e;
  return n.map((s) => {
    const i = Xl(s, e), a = jl(s);
    if (i.length > 0 && (a.offsets = i), s.locate) return a;
    const { source: r } = s, o = s.plain ?? Gt(s.ssml ?? "", "ssml");
    if (Array.isArray(r)) {
      const [c, u] = r, h = j(c, t), d = j(u, t), f = Zn(h, d, Ke(h, o));
      return f ? { ...a, locate: f } : a;
    }
    const l = r ? j(r, t) : void 0;
    return l ? s.synthetic ? { ...a, locate: l.ref } : i.length === 1 ? { ...a, locate: i[0].locate } : i.length === 0 ? { ...a, locate: Ke(l, o) } : { ...a, locate: la(jt(s, e), e) ?? et(l.ref, o) } : a;
  });
}
function va(n, e) {
  const t = e.format === "ssml" ? { ssml: ue(n) } : { plain: n };
  return t.synthetic = !0, t;
}
function J(n, e) {
  const t = va(n, e), s = e.language === "none" ? Q(void 0, e) : e.contextualizationLanguage;
  return s && (t.language = s), t;
}
function Yn(n, e, t) {
  const s = va(n, e), i = Q(t, e);
  return i && (s.language = i), s;
}
function M(n, e, t) {
  for (const s of t) s.source = e;
  n.push(...t);
}
function Xn(n, e, t, s) {
  s ? (t.some((i) => i.blockStart) && (s.blockStart = !0), M(n, t[0]?.source ?? e, [s])) : n.push(...t);
}
function es(n, e, t, s) {
  for (const [i, a] of Wi(s, e)) {
    const r = s.slice(i, a), o = r.length > 1 ? Qn(r, e) : void 0;
    o || r.forEach(Zi), Xn(n, t, r, o);
  }
}
function Z(n, e, t, s) {
  if (t && n.i18n.exists(`${e}.${t}`)) return n.i18n.t(`${e}.${t}`, s);
  if (typeof n.i18n.t(e, { returnObjects: !0 }) == "string" && n.i18n.exists(e)) return n.i18n.t(e, s);
}
function ts(n, e) {
  return Fi.has(n) ? !0 : e.contextualize.has(n);
}
function ns(n, e, t) {
  return e.some((s) => {
    const i = Es[s], a = i?.drops === "*" ? Es[n]?.drops !== "*" : i?.drops.includes(n);
    return !i || s === n || !a ? !1 : i.unconditional || ts(s, t);
  });
}
function mn(n, e, t, s, i) {
  if (e === void 0 || e < 0) return;
  const a = j(s, i.ancestorChains);
  a && (ql(n, s, t, e, i), n.locate = _(s) ? ve(s, i) : a.own ? a.ref : et(a.ref, t));
}
function ya(n, e, t, s, i) {
  const a = i?.value;
  if (a !== void 0 && a === $n(t)) {
    const l = Q(se(t.text)?.language, s);
    l && (n.language = l), delete n.synthetic, mn(n, vn(s, e, i, "value"), a, t, s);
    return;
  }
  const r = i?.name;
  if (r === void 0 || r !== ie(t)) return;
  const o = $t(r, t, s);
  o && mn(n, vn(s, e, i, "name"), r, o, s);
}
function Os(n, e, t, s, i, a, r, o) {
  if (ts(s, t)) {
    if (Sa(s, t)) {
      const l = i === "before" ? `${s}.block.start` : `${s}.block.end`;
      M(n, e, Jt(l, a, r, e, t));
    } else i === "before" && M(n, e, Jt(`${s}.inline`, a, r, e, t));
    i === "before" && M(n, e, Jt(`${s}.kind`, o ?? a, r, e, t));
  }
}
function Sa(n, e) {
  return (e.i18n.exists(`${n}.block.start`) || e.i18n.exists(`${n}.block.end`)) && e.contextualizationShapes[n] !== "inline";
}
const wt = "\0";
function vn(n, e, t, s) {
  const i = Z(n, e.base, e.variantKey, { ...t, [s]: wt })?.indexOf(wt);
  return i === void 0 || i === -1 ? void 0 : i;
}
function lc(n, e, t) {
  const { variantKey: s, kindVariantKey: i, params: a } = yn(n, e, t);
  return [
    { base: Sa(n, t) ? `${n}.block.start` : `${n}.inline`, variantKey: s },
    { base: `${n}.kind`, variantKey: i ?? s }
  ].some((o) => vn(t, o, a, "name") !== void 0);
}
function ba(n, e, t, s, i, a) {
  const r = t?.[s];
  if (a.language !== "always" || r === void 0 || r !== (s === "name" ? ie(i) : ji(i))) return;
  const o = _t(r, i, a), l = Q(o, a);
  if (!l || Ze(l, a.contextualizationLanguage)) return;
  const c = Z(a, e.base, e.variantKey, { ...t, [s]: wt })?.split(wt);
  if (!c || c.length < 2) return;
  const u = c.map((d) => ue(d)).join(`<lang xml:lang="${Qe(l)}">${ue(r)}</lang>`);
  if (a.format === "ssml") {
    const d = J(n, a);
    return d.ssml = u, ya(d, e, i, a, t), [d];
  }
  const h = $t(r, i, a);
  return zn(u, a.contextualizationLanguage).map((d) => {
    if (d.language !== l) return J(d.plain, a);
    const f = Yn(d.plain, a, o);
    return h && mn(f, d.plain.indexOf(r), r, h, a), f;
  });
}
function Jt(n, e, t, s, i) {
  const a = Z(i, n, e, t);
  if (!a) return [];
  const r = ba(a, { base: n, variantKey: e }, t, "name", s, i);
  if (r) return r;
  const o = J(a, i);
  return ya(o, { base: n, variantKey: e }, s, i, t), [o];
}
function cc(n, e, t, s) {
  const i = t ? Z(s, "accessibleDescription", void 0, { description: n }) : void 0;
  return i === void 0 ? [Yn(n, s, _t(n, e, s))] : ba(i, { base: "accessibleDescription" }, { description: n }, "description", e, s) ?? [J(i, s)];
}
function Ts(n, e, t, s) {
  const i = `${e}.parts.${t}`;
  return n.i18n.exists(i, { count: s }) ? n.i18n.t(i, { count: s }) : String(s);
}
function uc(n, e) {
  const t = ie(n);
  return t === void 0 ? { variantKey: "unlabelled" } : { variantKey: ic(t, n, e) ? "captioned" : "labelled", params: { name: t } };
}
function Ls(n, e) {
  const t = e.tableCellHeaders.get(n);
  return {
    variantKey: t !== void 0 ? "withHeader" : "withoutHeader",
    params: { header: t ?? "", value: $n(n) }
  };
}
const hc = {
  // Recomputed on each lookup for the table (a few per table); not cached, as one pass is cheap.
  table: (n, e) => {
    const t = Hl(n, e.ancestorChains);
    for (const [s, i] of t.rowNumbers) e.tableRowNumbers.set(s, i);
    for (const [s, i] of t.cellHeaders) e.tableCellHeaders.set(s, i);
    for (const [s, i] of t.rowChildren) e.tableRowChildren.set(s, i);
    return {
      params: {
        lines: Ts(e, "table", "lines", t.lines),
        columns: Ts(e, "table", "columns", t.columns)
      }
    };
  },
  row: (n, e) => ({
    kindVariantKey: Gl(e.ancestorChains.get(n) ?? []) ? "footer" : ea(n, e.ancestorChains.get(n) ?? []) ? "header" : void 0,
    params: { count: String(e.tableRowNumbers.get(n) ?? "") }
  }),
  cell: Ls,
  rowheader: Ls
};
function yn(n, e, t) {
  const s = uc(e, t);
  let i = s.variantKey, a = s.params;
  const r = hc[n]?.(e, t);
  r && (r.variantKey && (i = r.variantKey), a = { ...a, ...r.params });
  const o = t.contextualizationParams?.(n, e);
  return o && (a = { ...a, ...o }), { variantKey: i, kindVariantKey: r?.kindVariantKey, params: a };
}
const Us = "[\\u0391-\\u03A9\\u03B1-\\u03C9\\u03D8-\\u03E1]", dc = "[\\u0374\\u02B9\\u0384']", Zt = "[\\u05D0-\\u05EA]", Ns = "[\\u0400-\\u0481\\u048A-\\u04FF]", fc = [
  new RegExp("^\\p{Nd}+$", "u"),
  new RegExp("^\\p{Nl}+$", "u"),
  /^(?=[MDCLXVI])M{0,4}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/i,
  /^[〇零一二三四五六七八九十百千万]+$/u,
  /^[፩-፼]+$/u,
  new RegExp(`^${Zt}[\\u05F3']$`, "u"),
  new RegExp(`^${Zt}+[\\u05F4"]${Zt}$`, "u"),
  new RegExp(`^(?:\\u0375${Us})*${Us}+${dc}$`, "u"),
  /^(?:[Ա-Ֆա-և]̅)+$/u,
  new RegExp(`^\\u0482?${Ns}+\\u0483${Ns}*$`, "u")
];
function gc(n) {
  const e = n.trim();
  return e.length > 0 && fc.some((t) => t.test(e));
}
const pc = new Set(Cl);
function kt(n, e) {
  return e.blockTerms.has(n) || A(n).some((t) => pc.has(t));
}
function wa(n, e) {
  return Array.isArray(n) ? n[e === "leading" ? 0 : 1] : n;
}
function Et(n, e, t) {
  if (!n) return;
  const s = wa(n, e);
  return [s, ...t.ancestorChains.get(s) ?? []].find((i) => kt(i, t));
}
function Ct(n, e, t) {
  n.set(e, [...n.get(e) ?? [], ...t]);
}
function K(n, e, t) {
  t.push(...n.get(e) ?? []), n.delete(e);
}
function ka(n) {
  const e = [], t = [];
  for (const s of n) {
    const [i, ...a] = s.interruptions ?? [];
    if (!i) {
      e.push(s);
      continue;
    }
    const r = { ...s };
    a.length > 0 ? r.interruptions = a : delete r.interruptions;
    const o = t[t.length - 1];
    o?.tag === i && o.at === e.length ? o.pieces.push(r) : t.push({ tag: i, at: e.length, pieces: [r] });
  }
  return { host: e, runs: t };
}
function Ea(n, e) {
  if (n.tag.kind === "after")
    return e[n.at - 1]?.placement?.node === n.tag.node ? n.at - 1 : void 0;
}
function Ca(n, e) {
  let t = n.at;
  if (n.tag.kind === "after") for (; e[t - 1]?.source === n.tag.node && !e[t - 1].placement; ) t--;
  return t;
}
function he(n) {
  return n.placement?.kind === "alias";
}
async function Ra(n, e, t, s, i, a, r) {
  return Sn(await Ia(n, e, i, a, r), n, t, s);
}
async function Ia(n, e, t, s, i) {
  const a = [], r = [];
  e.forEach((c, u) => {
    const h = he(n[u]) ? n[u].placement.abbreviation : c;
    h && (a.push(u), r.push(h));
  });
  const { joined: o, ranges: l } = Xe(r, a.map((c) => n[c].spacing));
  return { boundaries: await i.segmenter(t, o, s), textRanges: l, included: a };
}
function Sn({ boundaries: n, textRanges: e, included: t }, s, i, a) {
  const r = (c, u) => {
    let h = Oe(e, c);
    u && h > 0 && c === e[h].start && h--;
    const d = t[h], f = c - e[h].start, g = e[h].end - e[h].start;
    if (f === 0 || f < g && !he(s[d])) return a[d].start + f;
    if (f > g && !u) return h + 1 < t.length ? a[t[h + 1]].start : i.length;
    let v = d;
    for (; v + 1 < s.length && !t.includes(v + 1); ) v++;
    return a[v].end;
  }, o = (c) => {
    const u = Oe(e, c), h = c - e[u].start;
    return he(s[t[u]]) && h > 0 && h < e[u].end - e[u].start;
  }, l = [];
  for (const c of n) {
    const u = r(c.start, !1), h = Math.max(u, r(c.contentEnd, !0)), d = Math.max(h, r(c.end, !1)), f = l[l.length - 1];
    f && o(c.start) ? (f.contentEnd = Math.max(f.contentEnd, h), f.end = Math.max(f.end, d), f.text = i.slice(f.start, f.contentEnd)) : l.push({ text: i.slice(u, h), start: u, end: d, contentEnd: h });
  }
  return l;
}
const bn = new RegExp("\\p{Sentence_Terminal}$", "u"), mc = /^[\s\p{Pe}\p{Pf}\p{Pi}"']*$/u;
function vc(n) {
  return bn.test(n);
}
function ss(n, e, t, s) {
  let i = !1;
  return n.forEach((a, r) => {
    if (!he(a)) return;
    const o = a.placement.abbreviation?.match(bn)?.[0];
    if (!o) return;
    const { start: l, end: c } = t[r];
    s.some((u) => u.start < c && u.contentEnd >= c && mc.test(e.slice(c, u.contentEnd))) && (bn.test(e.slice(l, c)) || (a.plain !== void 0 && (a.plain += o), a.ssml !== void 0 && (a.ssml += o), i = !0));
  }), i;
}
function yc(n, e) {
  const t = N(n, e), s = { start: 0, end: t.length };
  ss([n], t, [s], [{ text: t, ...s, contentEnd: t.length }]);
}
async function wn(n, e) {
  const { host: t, runs: s } = ka(n), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map();
  for (const l of s) {
    const c = l.tag.node;
    let u = Ea(l, t);
    if (u === void 0) {
      Ct(i, Ca(l, t), await wn(l.pieces, e));
      continue;
    }
    for (; u + 1 < t.length && t[u + 1].placement?.node === c; ) u++;
    Ct(a, u, await wn(l.pieces, e));
  }
  const r = [];
  let o = 0;
  for (; o < t.length; ) {
    K(i, o, r);
    const l = t[o].placement?.node;
    if (!l) {
      r.push(t[o]), K(a, o, r), o++;
      continue;
    }
    let c = o;
    for (; c + 1 < t.length && t[c + 1].placement?.node === l && !i.has(c + 1); ) c++;
    const u = t.slice(o, c + 1), h = Ye(u, e), d = (h === null ? u[0].language : h) ?? "en", f = Et(l, "trailing", e), g = c + 1 < t.length && f && Et(t[c + 1].source, "leading", e) === f ? [...u, t[c + 1]] : u, v = g.map((b) => N(b, e)), { joined: p, ranges: k } = Xe(v, g.map((b) => b.spacing)), m = await Ra(g, v, p, k, d, Mt(d, e), e);
    ss(u, p, k, m), es(r, e, l, u);
    for (let b = o; b <= c; b++) K(a, b, r);
    o = c + 1;
  }
  return K(i, t.length, r), r;
}
function Yt(n, e) {
  return e.skip.size > 0 && n.some((t) => e.skip.has(t) && !Bn.has(t) && !ns(t, n, e));
}
function Pa(n, e) {
  if (kn.has(n)) return [];
  const t = A(n);
  return t.filter(
    (s) => !ns(s, t, e) && s !== "footnote" && s !== "pagebreak" && !te.has(s)
  );
}
function Ms(n, e) {
  return Pa(n, e).some((t) => e.contextualize.has(t) && lc(t, n, e));
}
function Rt(n, e) {
  const t = n.find((s) => Bn.has(s));
  if (t !== void 0)
    return e.repeated && t !== "abbreviation" ? "never" : e.interruptions[t] ?? "after";
}
function Sc(n, e) {
  const t = Ut(se(n.text)), s = ie(n) ?? t?.plain ?? $(t?.ssml ?? "");
  if (!s) return [];
  if (gc(s)) {
    const i = Z(e, "pagebreak.number", void 0, { number: s.trim() });
    if (i !== void 0) return [J(i, e)];
  }
  return _(n) ? Kn(n, e) : t ? Jn(n, t, e.format, e.language, e) : [];
}
function zs(n) {
  n.plain !== void 0 && (n.plain += "."), n.ssml !== void 0 && (n.ssml += ".");
}
function bc(n, e) {
  const t = Sc(n, e);
  if (!e.contextualize.has("pagebreak")) return t;
  const s = e.i18n.exists("pagebreak.block.start") ? "pagebreak.block.start" : "pagebreak.inline", i = Z(e, s);
  if (i === void 0) return t;
  const a = J(i, e);
  if (t.length === 0) return [a];
  for (const o of t) o.source = n;
  const r = Qn([a, ...t], e);
  return r ? (zs(r), [r]) : (zs(t[t.length - 1]), [a, ...t]);
}
function wc(n, e) {
  if (_(n)) return Kn(n, e);
  const t = Ut(He(n));
  return t ? Jn(n, t, e.format, e.language, e) : [];
}
const Xt = "", rt = "";
function is(n) {
  return A(n).includes("term") || (n.children ?? []).some(is);
}
const kn = /* @__PURE__ */ new Set();
function Aa(n) {
  return is(n) ? [n, ...(n.children ?? []).flatMap(Aa)] : [];
}
function xa(n, e, t, s, i, a) {
  if (e.length === 0) return;
  const r = A(n).find((p) => te.has(p)), o = e.length > 1 ? e.find(is) : void 0, l = e.filter((p) => p !== o), c = r && s.contextualize.has(r) ? Z(s, `${r}.inline`) : void 0, u = r && a && o ? Z(s, `${r}.term`, void 0, { term: Xt, value: rt }) : void 0, h = a ? e : l;
  if (c === void 0 && !u) {
    me(h, t, s, i);
    return;
  }
  const d = kt(h[0], s) && !i, f = [];
  c !== void 0 && M(f, n, [J(c, s)]);
  const g = i || d, v = [...h, ...o ? Aa(o) : []];
  v.forEach((p) => kn.add(p));
  for (const p of (u ?? rt).split(new RegExp(`(${Xt}|${rt})`)))
    p === Xt ? me([o], f, s, g) : p === rt ? me(l, f, s, g) : p && M(f, n, [J(p, s)]);
  v.forEach((p) => kn.delete(p)), d && f.length > 0 && (f[0].blockStart = !0), es(t, s, n, f);
}
function kc(n, e, t, s, i) {
  const a = t.length;
  A(n).some((r) => te.has(r)) ? n.children?.length && xa(n, n.children, t, s, i, e.kind === "after") : We(n, t, s, i);
  for (const r of t.slice(a)) r.interruptions = [e, ...r.interruptions ?? []];
}
function Ec(n, e, t, s) {
  const i = Hn(t, e.start, e.end, s);
  if (i) {
    s.aliasLocates.add(i);
    for (const a of n)
      a.locate = i, na(a, t, e, i), a.edgeLocates = { leading: i, trailing: i };
  }
}
function js(n, e, t) {
  const { tags: s, ssml: i } = n;
  if (i === void 0) return;
  const a = N(n, t);
  if (e === "leading") {
    const [l] = i.match(/^(?:\s|<\/[^>]+>)*/);
    n.ssml = i.slice(l.length).replace(/^((?:<[^/!?][^>]*>)*)\s+/, "$1"), s && (n.tags = { ...s, open: s.open.slice(0, s.open.length - (l.split("</").length - 1)) });
  } else {
    const [l] = i.match(new RegExp("(?:\\s|<[^/!?][^>]*(?<!\\/)>)*$"));
    n.ssml = i.slice(0, i.length - l.length).replace(/\s+((?:<\/[^>]+>)*)$/, "$1"), s && (n.tags = { ...s, close: s.close.slice(0, s.close.length - (l.split("<").length - 1)) });
  }
  const r = N(n, t), o = e === "leading" ? a.length - r.length : 0;
  n.spans && (n.spans = Dt(n.spans, o, o + r.length));
}
const Cc = new RegExp(`^(?:[  ]*[${Ie}])+`, "u");
function Rc(n, e, t) {
  const s = e.match(Cc)?.[0], i = s?.trimStart(), a = n[t.format];
  if (!i || a === void 0) return;
  const [r] = t.format === "ssml" ? a.match(new RegExp("^(?:<[^/!?][^>]*(?<!\\/)>)*")) : [""];
  if (!a.startsWith(i, r.length)) return;
  const o = [...r.matchAll(/<([^\s/>]+)/g)].map(([, u]) => `</${u}>`).reverse().join("");
  let l = r + a.slice(r.length + i.length);
  for (let u = l; (u = l.replace(/^((?:<[^/!?][^>]*>)*)<([^\s/>]+)[^>]*><\/\2>/, "$1")) !== l; ) l = u;
  n[t.format] = l.replace(/^((?:<[^/!?][^>]*>)*)\s+/, "$1");
  const c = { ...n, [t.format]: r + i + o, spacing: s === i ? "touching" : "spaced" };
  return n.tags && (c.tags = { open: n.tags.open, close: n.tags.open, around: [] }), c;
}
function Ic(n, e, t, s, i, a) {
  const r = se(n.text)?.language, o = Q(r, s), l = new Map((n.children ?? []).map((S) => [S.id, S])), c = [];
  let u = 0, h;
  const d = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Set(), g = s.segmentation === "sentence", v = s.interruptions.abbreviation === "never", p = s.interruptions.abbreviation === "inline", k = Gn(n), m = [];
  let b;
  const E = (S, I) => {
    if (S.abbreviation === "alias") return;
    const T = c.slice(I).map((V) => {
      const oe = k.place(N(V, s));
      return oe && q(V, [oe]), oe;
    });
    S.abbreviation === "text" && (b = Is(T));
  }, C = (S, I) => {
    if (S.abbreviation !== "alias") return;
    const T = c.slice(I), V = $(S.abbreviationText), oe = p ? Is([k.place(V)]) : b;
    oe && Ec(T, oe, n, s);
    const B = p ? V : void 0;
    T.forEach((we, ke) => d.set(we, ke === 0 ? B : void 0));
  }, y = (S, I) => {
    const T = !p && d.has(c[I - 1]) && !new RegExp("^(?!\\p{Ps})\\p{P}", "u").test($(S.ssml ?? ""));
    S.touchesPrevious && I > 0 && c.length > I && !T && (c[I].spacing = "touching");
  }, w = (S) => {
    S.spacing !== "touching" && (S.spacing = "spaced");
  }, R = (S) => {
    const I = l.get(S);
    if (!I) return !1;
    const T = A(I);
    return Rt(T, s) !== void 0 && !T.some((V) => te.has(V));
  };
  let U;
  const z = (S) => {
    const I = c[S];
    !U || !I || (U.spaceAcross && w(I), U = void 0);
  }, Ue = (S) => {
    if (!h) return !0;
    const I = Rc(S, h.textAfter, s);
    if (I) {
      c.splice(h.at, 0, I), I.source = n;
      const T = k.place(N(I, s));
      T && q(I, [T]);
    }
    return h = void 0, !!N(S, s);
  }, Ne = Ni(e, R, r), { spaced: ae } = Ne;
  let re = Ne.ssml;
  s.format === "ssml" && (re = Qi(re, s.languageOverrides), (s.language === "block-level" || s.language === "none") && (re = Hi(re)));
  for (let S of zi(re)) {
    if (S.abbreviation && (S.abbreviation === "text" ? p : v)) continue;
    if (S.abbreviation === "alias" && !p && (S = { ...S, ssml: S.parenthesizedSsml, touchesPrevious: !1 }), S.placeholderId !== void 0) {
      const B = l.get(S.placeholderId);
      if (!B) continue;
      const we = c.length, ke = k.embed(B);
      U = R(S.placeholderId) ? { spaceAcross: ae.has(S.placeholderId) } : void 0;
      const Ee = h;
      h = void 0;
      const as = A(B), Ce = Rt(as, s);
      if (Ce === void 0) {
        const le = c.length;
        We(B, c, s, i);
        const Re = c.slice(le).filter((nt) => !nt.interruptions);
        Bl(Re, S.open), Re.forEach((nt) => nt.placement && f.add(nt)), Re.length > 0 && (/\s$/.test(S.textBefore) && w(Re[0]), U = { spaceAcross: /^\s/.test(S.textAfter) });
      } else {
        if (as.some((le) => te.has(le)) && M(c, B, wc(B, s)), Ce !== "never") {
          const le = c[c.length - 1];
          Ce === "inline" && le?.source === n && !le.interruptions && (js(le, "trailing", s), N(le, s) || c.pop()), Ce === "inline" && (h = { at: Ee?.at ?? c.length, textAfter: S.textAfter });
          const Re = u++ === 0 && (i || a);
          kc(B, { kind: Ce, node: n }, c, s, Re);
        }
        Ce !== "inline" && Ee && R(S.placeholderId) && (h = { at: Ee.at, textAfter: S.textAfter });
      }
      m.push({ embedding: ke, pieces: c.slice(we) });
      continue;
    }
    if (!S.ssml) continue;
    let I = c.length;
    const T = Rn(S.open ?? []) + S.ssml + ht(S.close ?? []);
    if (s.format === "plain" && s.language !== "block-level" && s.language !== "none" && Li(T)) {
      const B = zn(T, r).map((we) => {
        const ke = { plain: we.plain }, Ee = Q(we.language, s);
        return Ee && (ke.language = Ee), ke;
      });
      B.length === 0 ? h = void 0 : Ue(B[0]) || B.shift(), I = c.length, M(c, n, B), E(S, I), z(I), C(S, I), y(S, I);
      continue;
    }
    const V = {};
    o && (V.language = o), s.format === "ssml" ? (V.ssml = S.ssml, (S.open?.length || S.close?.length) && (V.tags = { open: S.open, close: S.close, around: [] }), h && js(V, "leading", s)) : V.plain = $(T);
    const oe = Ue(V);
    I = c.length, oe && (M(c, n, [V]), E(S, I), z(I), C(S, I), y(S, I));
  }
  k.finish();
  for (const { embedding: { child: S, range: I }, pieces: T } of m)
    I && !be(S) && T.forEach((V) => Wl(V, S, n, I.start));
  Ql(c, n, m.map(({ embedding: S }) => S));
  const Ht = c.some((S) => S.interruptions), tt = !g && (Ht || f.size > 0 || c.some((S) => vc(d.get(S) ?? "")));
  if (g && (Ht || d.size + f.size > 0) || tt) {
    c.forEach((S) => {
      if (S.interruptions) {
        S.interruptions[0].node = n;
        return;
      }
      const I = d.has(S) ? { kind: "alias", abbreviation: d.get(S) } : f.has(S) ? S.placement : void 0;
      S.placement = { ...I, node: n };
    }), Xn(t, n, c, void 0);
    return;
  }
  es(t, s, n, c);
}
function We(n, e, t, s, i = !1) {
  const a = A(n), r = ie(n), o = Rt(a, t) === "never", l = o && a.some((p) => te.has(p));
  if (Yt(a, t) || o && !l) return;
  const c = kt(n, t), u = c && !s, h = e.length, d = a.filter((p) => !ns(p, a, t)), f = Pa(n, t);
  for (const p of f) {
    const { variantKey: k, kindVariantKey: m, params: b } = yn(p, n, t);
    Os(e, n, t, p, "before", k, b, m);
  }
  const g = d.some((p) => t.contextualize.has(p));
  r !== void 0 && (g || a.includes("math")) && !ha(n) && !Ms(n, t) && !xs(r, n, t) && M(e, n, [Yn(r, t, _t(r, n, t))]);
  const v = ji(n);
  if (v !== void 0 && g && !t.repeated && !xs(v, n, t)) {
    const p = f.some((k) => t.contextualize.has(k));
    M(e, n, cc(v, n, p, t));
  }
  if (a.includes("noteref"))
    for (const p of n.children ?? []) {
      const k = A(p);
      if (!Yt(k, t))
        if (k.includes("footnote")) {
          const m = t.contextualize.has("footnote"), b = t.i18n.exists("footnote.block.start") || t.i18n.exists("footnote.block.end"), E = kt(p, t) && !s, C = m ? Z(t, b ? "footnote.block.start" : "footnote.inline") : void 0, y = m && (C !== void 0 || b), w = [];
          C !== void 0 && M(w, p, [J(C, t)]);
          const R = [];
          if (me([p], R, t, s || E), w.push(...R), E && R.length > 0 && (w[0].blockStart = !0), y && b) {
            const z = Z(t, "footnote.block.end");
            z !== void 0 && M(w, p, [J(z, t)]);
          }
          zl(w.filter((z) => !R.includes(z)), Ye(R, t) ?? void 0, t);
          const U = y && w.length > 1 ? Qn(w, t) : void 0;
          Xn(e, p, w, U);
        } else
          me([p], e, t, s);
    }
  else if (!a.some((p) => Ol.has(p))) {
    const p = _(n) ? void 0 : He(n)?.ssml, k = i || d.some((m) => Fi.has(m) && ts(m, t));
    if (p && Ss(p) && !k)
      Ic(n, p, e, t, s, c);
    else if (a.includes("pagebreak")) {
      if (M(e, n, bc(n, t)), n.children) {
        const m = s || c && e.length > h;
        me(n.children, e, t, m);
      }
    } else {
      if (!k && _(n))
        M(e, n, Kn(n, t));
      else {
        const E = k ? void 0 : Ut(He(n));
        E && M(e, n, Jn(n, E, t.format, t.language, t));
      }
      const m = _(n) ? new Set(Ft(n)) : void 0, b = m ? n.children?.filter((E) => !m.has(E)) : t.tableRowChildren.get(n) ?? n.children;
      if (b && !l) {
        const E = s || c && e.length > h;
        if (a.some((C) => te.has(C)))
          xa(n, b, e, t, E, Rt(a, t) === "after");
        else if (k && p && Ss(p)) {
          const C = new Set(qn(n));
          b.forEach((y, w) => {
            const R = A(y), U = C.has(y) && (R.length === 0 || R.some((z) => te.has(z)));
            We(y, e, t, w === 0 ? E : !1, U);
          });
        } else {
          const C = ac(n, t, (R) => !Yt(A(R), t) && Ms(R, t)), y = C ? b.filter((R) => R !== C) : b, w = t.tableRowChildren.has(n) ? { ...t, repeated: !0 } : void 0;
          y.forEach((R, U) => {
            const z = w && !n.children?.includes(R) ? w : t;
            We(R, e, z, U === 0 ? E : !1);
          });
        }
      }
    }
  }
  u && e.length > h && (e[h].blockStart = !0);
  for (const p of f) {
    const { variantKey: k, params: m } = yn(p, n, t);
    Os(e, n, t, p, "after", k, m);
  }
}
function me(n, e, t, s) {
  n.forEach((i, a) => We(i, e, t, a === 0 ? s : !1));
}
async function Va(n, e, t, s) {
  const { plain: i, pieces: a } = ye(n);
  if (!i) return;
  const r = Oa(i, a, await t(e, i, s));
  if (r.length <= 1) return;
  const o = [], l = new In();
  let c = 0;
  for (const h of a) {
    if (h.kind === "separator") continue;
    if (h.kind === "element") {
      l.node(h.chain, h.node);
      continue;
    }
    let d = h.start;
    const f = h.start + h.text.length;
    for (; d < f; ) {
      const g = r[c], v = Math.min(f, g.end), p = v >= g.end && c < r.length - 1;
      let k = h.text.slice(d - h.start, v - h.start);
      p && (k = k.replace(/[ \t\r\n]+$/, "")), l.text(h.chain, k), d = v, p && (o.push(l.flush()), c++);
    }
  }
  const u = l.flush().replace(/[ \t\r\n]+$/, "");
  return u && o.push(u), o;
}
function Oa(n, e, t) {
  const s = /* @__PURE__ */ new Map();
  for (const i of e) {
    if (i.kind !== "text") continue;
    const a = i.chain.find(ui);
    if (!a) continue;
    const r = i.start + i.text.length, o = s.get(a);
    o ? o.end = r : s.set(a, { start: i.start, end: r });
  }
  return s.size ? kl(n, t, (i, a) => [...s.values()].some((r) => r.start < i.contentEnd && r.end > a.start)) : t;
}
function Ta(n, e) {
  const { plain: t, pieces: s } = ye(n);
  return Oa(t, s, e);
}
async function Pc(n, e) {
  const t = n.language ?? "en", s = Mt(t, e), i = e.format === "ssml" ? n.ssml : n.plain;
  if (!i) return;
  const a = await e.segmenter(t, Gt(i, e.format), s);
  if (a.length <= 1) return;
  if (e.format !== "ssml") return a.map((l) => ({ text: l.text, start: l.start, end: l.contentEnd }));
  const r = Ta(i, a), o = r.length > 1 ? await Va(i, t, async () => r) : void 0;
  if (o)
    return r.map((l, c) => ({ text: o[c], start: l.start, end: l.contentEnd }));
}
const Bs = /* @__PURE__ */ new Set([
  "cell",
  "rowheader",
  "columnheader",
  "row",
  "table",
  "list",
  "listItem",
  "heading1",
  "heading2",
  "heading3",
  "heading4",
  "heading5",
  "heading6"
]);
function Ds(n) {
  return n ? A(Array.isArray(n) ? n[1] : n) : [];
}
function Fs(n, e, t) {
  const s = wa(n, e);
  return (t.ancestorChains.get(s) ?? []).filter((i) => A(i).some((a) => a !== "presentation"));
}
function Ac(n, e) {
  return n.length === e.length && n.every((t, s) => t === e[s]);
}
function _s(n, e, t) {
  const s = n.edgeLocates?.[e];
  if (s && !t.aliasLocates.has(s)) return !0;
  const { source: i } = n;
  return !!i && !Array.isArray(i) && _(i);
}
function xc(n, e) {
  const t = n.placement?.node;
  return t !== void 0 && t === e.placement?.node;
}
function Vc(n, e, t) {
  const s = t.format === "ssml" ? n.ssml : n.plain, i = t.format === "ssml" ? e.ssml : e.plain;
  if (!s || !i) return !1;
  if (xc(n, e)) return !0;
  if (!Ze(n.language ?? "en", e.language ?? "en") || n.synthetic || e.synthetic) return !1;
  const a = n.source, r = e.source;
  return !(!a || !r || !t.segmentationReconstruct && Et(a, "trailing", t) !== Et(r, "leading", t) || Ds(a).some((o) => Bs.has(o)) || Ds(r).some((o) => Bs.has(o)) || !Ac(Fs(a, "trailing", t), Fs(r, "leading", t)) || _s(n, "trailing", t) || _s(e, "leading", t));
}
async function Oc(n, e, t) {
  Zi(n);
  const s = n.synthetic || he(n) ? void 0 : await Pc(n, e);
  if (!s) {
    he(n) && yc(n, e), t.push(n);
    return;
  }
  const { source: i } = n, a = Array.isArray(i) ? void 0 : i, r = a ? j(a, e.ancestorChains) : void 0, o = a && _(a) ? ve(a, e) : void 0, l = n.edgeLocates, c = jt(n, e);
  s.forEach(({ text: u, start: h, end: d }, f) => {
    const g = { [e.format]: u, source: i };
    n.language !== void 0 && (g.language = n.language), n.locate && !r && (g.locate = n.locate), q(g, Dt(c, h, d));
    const v = (f === 0 ? l?.leading : void 0) ?? (f === s.length - 1 ? l?.trailing : void 0) ?? o;
    v && r && (g.locate = v), n.blockStart && f === 0 && (g.blockStart = !0), t.push(g);
  });
}
async function Tc(n, e, t, s, i, a, r) {
  return n.some(he) ? Ra(n, e, t, s, i, a, r) : r.segmenter(i, t, a);
}
async function La(n, e) {
  const t = Ua(n, e), s = Mt(t, e), i = n.map((c) => N(c, e)), { joined: a, ranges: r } = Xe(i, n.map((c) => c.spacing)), o = await Tc(n, i, a, r, t, s, e), l = new Array(n.length - 1).fill(!1);
  for (const c of o) {
    const u = Oe(r, c.start), h = c.end > c.start ? Oe(r, c.end - 1) : u;
    for (let d = u; d < h; d++) l[d] = !0;
  }
  return l;
}
function Lc(n, e, t, s, i, a) {
  const r = ra(n.slice(s, i + 1), e.slice(s, i + 1), a);
  return Dt(r, t.start, t.contentEnd);
}
function Ua(n, e) {
  const t = Ye(n, e);
  return t !== null ? t ?? "en" : n[0].language ?? "en";
}
function Uc(n, e, t, s, i) {
  const a = Oe(t, n.start), r = n.end > n.start ? Oe(t, n.end - 1) : a, o = Wi(e.slice(a, r + 1), i);
  return o.map(([l, c], u) => {
    const h = a + l, d = a + c - 1, f = u === o.length - 1, g = u === 0 ? n.start : t[h].start, v = f ? n.contentEnd : t[d].end, p = f ? n.end : t[d + 1].start, k = Ye(e.slice(h, d + 1), i) ?? void 0;
    return { boundary: { text: s.slice(g, v), start: g, end: p, contentEnd: v }, startIdx: h, endIdx: d, language: k, sentenceEnd: f ? n.end : void 0 };
  });
}
function Nc(n, e, t, s) {
  const i = [];
  let a = n;
  for (const r of e) {
    if (r <= a.startIdx || r > a.endIdx) continue;
    const { start: o } = a.boundary, l = t[r - 1].end;
    i.push({ ...a, boundary: { text: s.slice(o, l), start: o, end: t[r].start, contentEnd: l }, endIdx: r - 1, sentenceEnd: void 0 });
    const c = { ...a.boundary, text: s.slice(t[r].start, a.boundary.contentEnd), start: t[r].start };
    a = { ...a, boundary: c, startIdx: r };
  }
  return i.push(a), i;
}
async function Mc(n, e, t, s, i) {
  const a = n.map((y) => y.source), r = n.map((y) => y.spacing), o = Ua(n, e), l = Mt(o, e), c = () => {
    const y = n.map((w) => N(w, e));
    return { plainParts: y, ...Xe(y, r) };
  };
  let { plainParts: u, joined: h, ranges: d } = c(), f;
  if (!n.some(he)) f = await e.segmenter(o, h, l);
  else {
    const y = await Ia(n, u, o, l, e);
    f = Sn(y, n, h, d), ss(n, h, d, f) && ({ plainParts: u, joined: h, ranges: d } = c(), f = Sn(y, n, h, d));
  }
  const g = e.format === "ssml" ? Ta(gn(n, n.map((y) => y.ssml ?? ""), u, d), f) : f, v = g.length > 0 ? g : [{ text: h, start: 0, end: h.length, contentEnd: h.length }], p = [...i.keys()].sort((y, w) => y - w), k = v.flatMap((y) => Uc(y, n, d, h, e)).flatMap((y) => Nc(y, p, d, h));
  let m, b;
  if (e.format === "ssml") {
    b = gn(n, n.map((w) => Ki(w, e)), u, d);
    const y = k.map((w) => w.boundary);
    m = k.length > 1 ? await Va(b, o, async () => y, l) : void 0;
  }
  const E = new Set(n.filter((y) => y.blockStart)), C = (y, w) => {
    if (y !== void 0)
      for (let R = 0; R < n.length; R++)
        (d[R].end <= y || w === k.length - 1) && K(s, R, t);
  };
  k.forEach(({ boundary: y, startIdx: w, endIdx: R, language: U, sentenceEnd: z }, Ue) => {
    for (const V of p) d[V].start <= y.start && K(i, V, t);
    const Ne = e.format === "ssml" ? m ? m[Ue] : b : y.text, ae = { [e.format]: Ne }, re = e.language === "none" ? Q(void 0, e) : U ?? "en";
    re && (ae.language = re), n.slice(w, R + 1).filter((V) => E.delete(V)).length > 0 && (ae.blockStart = !0), q(ae, Lc(n, d, y, w, R, e));
    const tt = j(a[w], e.ancestorChains), S = a[w], I = (_(S) ? ve(S, e) : void 0) ?? Ke(tt, Gt(Ne, e.format)), T = w !== R ? Zn(tt, j(a[R], e.ancestorChains), I) : I;
    T && (ae.locate = T), ae.source = w === R ? a[w] : [a[w], a[R]], t.push(ae), C(z, Ue);
  });
  for (const y of p) K(i, y, t);
}
async function Na(n, e) {
  if (e.segmentation !== "sentence") return n;
  const { host: t, runs: s } = ka(n), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map();
  for (const c of s) {
    const u = await Na(c.pieces, e), h = Ea(c, t);
    h === void 0 ? Ct(i, Ca(c, t), u) : Ct(a, h, u);
  }
  const r = (c, u, h) => new Map([...c].filter(([d]) => d >= u && d <= h).map(([d, f]) => [d - u, f])), o = [];
  let l = 0;
  for (; l < t.length; ) {
    K(i, l, o);
    let c = l;
    for (; c + 1 < t.length && Vc(t[c], t[c + 1], e); ) c++;
    const u = t.slice(l, c + 1), h = u.length > 1 ? await La(u, e) : [];
    let d = 0;
    for (let f = 0; f < u.length; f++)
      if (!(f < u.length - 1 && h[f])) {
        if (K(i, l + d, o), d === f)
          await Oc(u[d], e, o), K(a, l + d, o);
        else {
          const g = [l + d, l + f];
          await Mc(u.slice(d, f + 1), e, o, r(a, ...g), r(i, ...g));
          for (let v = l + d; v <= l + f; v++)
            a.delete(v), i.delete(v);
        }
        d = f + 1;
      }
    l = c + 1;
  }
  return K(i, t.length, o), o;
}
function zc(n, e) {
  return Object.keys(e.substitutions).length === 0 ? n : n.map((t) => {
    if (t.ssml) {
      const { ssml: o, replacements: l } = Bo(t.ssml, e.substitutions);
      if (o === t.ssml) return t;
      const c = bt(t);
      return c && (c.replacements = l), { ...t, ssml: o };
    }
    const s = t.plain;
    if (!s) return t;
    const { text: i, replacements: a } = zo(s, e.substitutions);
    if (i === s) return t;
    const r = bt(t);
    return r && (r.replacements = a), { ...t, plain: i };
  });
}
async function jc(n, e) {
  const t = n.map(() => !1), s = (i) => {
    const a = n[i - 1], r = n[i];
    return !r.blockStart && !Ze(a.language, r.language) && !!N(a, e).trim() && !!N(r, e).trim();
  };
  for (let i = 0; i < n.length; ) {
    let a = i + 1;
    for (; a < n.length && s(a); ) a++;
    a - i > 1 && (await La(n.slice(i, a), e)).forEach((o, l) => t[i + l + 1] = o), i = a;
  }
  return t;
}
async function tu(n, e = {}) {
  return (await Ma(n, e)).utterances;
}
async function Ma(n, e = {}) {
  const t = [], s = await Ul(n, e);
  me(n, t, s, !1);
  const i = s.segmentation === "sentence" ? t : await wn(t, s), a = await Na(i, s), r = await jc(a, s);
  return {
    utterances: zc(oc(a, s), s),
    sources: a.map((o) => o.source),
    blockStarts: a.map((o) => !!o.blockStart),
    continuations: r
  };
}
const je = (n, e) => Object.entries(n).find(([t]) => x(t) === e)?.[1];
function $s(n) {
  const e = new Set(n.map(De)), t = new Set(n.map((s) => sn(s.source)));
  return { boundary: e.size === 1 ? [...e][0] : !0, source: t.size === 1 ? [...t][0] : void 0 };
}
class Bc {
  constructor(e, t, s) {
    this.engine = e, this.preference = t, this.mainLanguages = s;
  }
  engine;
  preference;
  mainLanguages;
  // The engine's voices, as last listed.
  voices = [];
  // The loaded content's languages, in reading order.
  contentLanguages = [];
  voiceIds = /* @__PURE__ */ new Set();
  // Keyed by `pickKey()`: the voice picked for content in a language, null when it has none.
  picked = /* @__PURE__ */ new Map();
  picking = /* @__PURE__ */ new Map();
  // The engine's latest voice listing: one resolving after a newer one started gives way to it.
  listing = null;
  /**
   * The voice content in `language` is read with: the preferred one for its tag; for `en-US`, the one preferred for
   * `en` if it's an `en-US` voice; for `en` that isn't a main language, that of the content's first `en-*`;
   * else the picked one for its tag, then the preferred and picked ones for its base language.
   */
  voiceFor(e, t = this.picks()) {
    const s = this.availablePreference();
    if (typeof s == "string") return s;
    if (!e) return;
    const i = s ?? {}, a = x(e), r = Y(e), o = je(i, a);
    if (o) return o;
    const l = this.regionalOf(e);
    if (l) return this.voiceFor(l, t);
    if (a !== r) {
      const c = je(i, r), u = c && this.voices.find((h) => L(h) === c);
      if (u && x(u.language) === a) return c;
    }
    return je(t, a) ?? je(i, r) ?? je(t, r);
  }
  // The picks content in their tag is read with, e.g. not an en-US pick when an en-US voice is preferred for en.
  pickedRecord() {
    const e = this.picks(), t = Object.fromEntries(Object.entries(e).filter(([s, i]) => this.voiceFor(s, e) === i));
    return Object.keys(t).length > 0 ? t : null;
  }
  // The voice picked for each main and content language.
  picks() {
    const e = {};
    for (const t of /* @__PURE__ */ new Set([...this.mainLanguages(), ...this.contentLanguages])) {
      const s = this.pickedVoice(t);
      s && (e[this.pickedVoiceKey(t, s)] ??= L(s));
    }
    return e;
  }
  // The preference's voices the engine has, by their ids; an engine listing no voice can't tell, so it's trusted with them.
  availablePreference() {
    const e = this.preference();
    if (typeof e == "string") return this.listedVoiceId(e) ?? null;
    if (!e) return null;
    const t = Object.fromEntries(Object.entries(e).flatMap(([s, i]) => {
      const a = this.listedVoiceId(i);
      return a ? [[s, a]] : [];
    }));
    return Object.keys(t).length > 0 ? t : null;
  }
  setContentLanguages(e) {
    this.contentLanguages = e;
  }
  // The content's languages whose voice is still waiting to be picked.
  unpicked() {
    return this.contentLanguages.filter((e) => this.pickedVoice(this.regionalOf(e) ?? e) === void 0);
  }
  // Lists the engine's voices for the main and content languages, and picks one for each, the main language first.
  async pick() {
    const e = this.mainLanguages(), t = [...new Set([...e, ...this.contentLanguages].map((a) => x(a)).filter(Boolean))];
    let s = this.engine.getAvailableVoices(t, this.preferredVoiceIds());
    this.listing = s;
    let i = await s;
    for (; s !== this.listing; )
      s = this.listing, i = await s;
    (i.length !== this.voices.length || i.some((a) => !this.voiceIds.has(L(a)))) && (this.voices = i, this.voiceIds = new Set(i.map((a) => L(a))), this.picked.clear(), this.picking.clear()), e[0] && await this.pickVoice(e[0]), await Promise.all(t.filter((a) => !this.regionalOf(a)).map((a) => this.pickVoice(a)));
  }
  // The content's region a bare language that isn't a main one is read as, e.g. `en-GB` for `en`; it gets no pick of its own.
  regionalOf(e) {
    const t = x(e), s = Y(e), i = this.mainLanguages();
    if (!(t !== s || i.some((a) => x(a) === t)))
      return [...i, ...this.contentLanguages].find((a) => Y(a) === s && x(a) !== s);
  }
  // The main language's voice prefers boundary events, from any source; the others match its boundary support and kind of source.
  // Without a main language, all match what the preference's voices share.
  voiceMatch(e) {
    const [t] = this.mainLanguages();
    if (!t) return $s(this.preferredVoices());
    if (x(e) === x(t)) return { boundary: !0 };
    const s = this.picked.get(this.pickKey(t, { boundary: !0 })), i = this.voiceFor(t, s ? { [this.pickedVoiceKey(t, s)]: L(s) } : {});
    return $s(this.voices.filter((a) => L(a) === i));
  }
  // The preference's voices the engine lists.
  preferredVoices() {
    const e = this.availablePreference();
    return (typeof e == "string" ? [e] : Object.values(e ?? {})).flatMap((s) => this.voices.filter((i) => L(i) === s));
  }
  pickKey(e, t) {
    return `${x(e)}:${t.boundary}:${t.source ?? ""}`;
  }
  // `undefined` until picked
  pickedVoice(e) {
    return this.picked.get(this.pickKey(e, this.voiceMatch(e)));
  }
  async pickVoice(e) {
    const t = this.voiceMatch(e), s = this.pickKey(e, t);
    if (this.picked.has(s)) return;
    let i = this.picking.get(s);
    if (!i) {
      const a = this.voices;
      i = Xs(e, a, t.boundary, t.source).then((r) => {
        this.voices === a && this.picked.set(s, r);
      }).finally(() => this.picking.delete(s)), this.picking.set(s, i);
    }
    await i;
  }
  // Listed whatever their language, so they're kept rather than taken for another browser's.
  preferredVoiceIds() {
    const e = this.preference();
    return typeof e == "string" ? [e] : e ? Object.values(e) : [];
  }
  listedVoiceId(e) {
    if (this.voices.length === 0) return e;
    const t = Tt(this.voices, e);
    return t && L(t);
  }
  // A pick is for the language's region only when the voice is of it, else for its base language.
  pickedVoiceKey(e, t) {
    const [s, i] = O(e);
    return i && O(t.language)[1] === i ? e : Y(s) === Y(e) ? s : e;
  }
}
function Gs(n, e, t) {
  return n.flatMap((s, i) => s === t && (n[i - 1] !== t || e[i]) ? [i] : []);
}
class nu {
  engine;
  languages;
  // null until loaded, so the engine's "ready" for the previous content is told apart from empty content.
  contentQueue = null;
  // `contentQueue` as loaded, before `voice` stamped it — re-stamped when that changes.
  loadedQueue = [];
  events = new Je();
  // Navigator owns the state, not the engine
  navigatorState = "idle";
  // Scheduled by the "end" handler's pauseDuration delay — cleared on
  // stop()/pause()/destroy() so a stale delayed speak() can't fire after
  // playback was told to stop or pause.
  pendingAdvanceTimeout = null;
  // Preferences API (Configurable<SpeechSettings, SpeechPreferences>)
  _defaults;
  _preferences;
  _settings;
  _preferencesEditor = null;
  preferencesEditorVoice = null;
  contextualizationOverrides;
  segmentationOverrides;
  substitutions;
  // The raw GND source, retained only when content was loaded via
  // `loadGndContent()`. Its absence is what makes submitPreferences()'s
  // extraction-affecting fields (format, verbosity, skip, contextualize,
  // language, segmentation) a no-op on content loaded via loadContent() — prosody
  // fields (rate/pitch/volume/pauseDuration/autoPause) still apply.
  source;
  // The language of the loaded content as a whole, given with it.
  contentLanguage;
  // Parallel to `contentQueue`, from the extraction that produced it — lets
  // reextract() find where to resume after a reload (see resolveResumeIndex).
  contentSources = [];
  // Parallel to `contentQueue`: whether each utterance begins a new
  // block-level element. loadContent() content has no boundaries of its own.
  contentBlockStarts = [];
  // Whether each utterance continues the sentence of the one before it.
  contentContinuations = [];
  // Set by setContentQueue() when a reload should resume mid-queue rather
  // than at the start; consumed once by the engine's "ready" handler.
  pendingResumeIndex = null;
  pendingResumeState = null;
  // Index to speak() on the next play() when autoPause has stopped playback between utterances.
  pendingAutoPauseIndex = null;
  voiceSelection;
  reportedLanguageFallbacks = /* @__PURE__ */ new Set();
  // `settings.voice` as "voiceschanged" last told it, so loads and refreshes racing each other tell a change once.
  notifiedVoice = null;
  // Bumped by every setContentQueue(), so a load still waiting for its voices knows it was superseded.
  loadGeneration = 0;
  // "waiting" was told and nothing has ended it yet.
  waiting = !1;
  constructor(e, t = {}) {
    this.engine = e, this._defaults = new ps(t.defaults), this._preferences = new Ve(t.preferences), this._settings = new Kt(this._preferences, this._defaults), this.contextualizationOverrides = t.contextualizationOverrides, this.segmentationOverrides = t.segmentationOverrides, this.substitutions = t.substitutions, this.languages = t.languages ?? [], this.voiceSelection = new Bc(e, () => this._settings.voice, () => this.spokenLanguages()), this.setupEngineListeners(), this.applyEngineParameters(), this.notifiedVoice = this.spokenVoice(), this.initializeEngine();
  }
  // Unlike pauseDuration/autoPause (read live off settings), the engine owns rate/pitch/volume and must be pushed.
  applyEngineParameters() {
    this.engine.setRate(this._settings.rate), this.engine.setPitch(this._settings.pitch), this.engine.setVolume(this._settings.volume);
  }
  async initializeEngine() {
    try {
      await this.engine.initialize?.(), await this.refreshVoices();
    } catch (e) {
      console.warn("Failed to initialize speech engine:", e);
    }
  }
  // The languages voices are picked for ahead: the configured ones, as `languageOverrides` speaks them, else the content's.
  spokenLanguages() {
    return (this.languages.length > 0 ? this.languages : this.contentLanguage ? [this.contentLanguage] : []).map((t) => Dn(t, this._settings.languageOverrides) ?? t);
  }
  // Picks again, re-stamping loaded content whose voice that changes, and tells when the spoken voices change.
  async refreshVoices() {
    if (await this.voiceSelection.pick(), this.loadedQueue.length > 0 && this.stamped().some((e, t) => e.voice !== this.contentQueue?.[t]?.voice)) {
      const { index: e, state: t } = this.resumeTarget();
      await this.setContentQueue(this.loadedQueue, e, t);
    }
    this.notifyVoicesChanged();
  }
  notifyVoicesChanged() {
    const e = this.spokenVoice();
    this.sameSettingValue(this.notifiedVoice, e) || (this.notifiedVoice = e, this.emitEvent({ type: "voiceschanged" }));
  }
  spokenVoice() {
    return this.settings.voice;
  }
  setupEngineListeners() {
    this.engine.on("start", (e) => {
      this.setNavigatorState("playing");
      const t = this.getCurrentContent();
      t && this.emitUtteranceBoundary(t), this.emitEvent({ type: "start", detail: e.detail });
    }), this.engine.on("end", () => {
      const e = this.engine.getCurrentUtteranceIndex(), t = this.engine.getUtteranceCount();
      if (e < t - 1) {
        const s = this.contentContinuations[e + 1] === !0, i = this._settings.autoPause === "utterance" || this.contentBlockStarts[e + 1] === !0;
        if (this._settings.autoPause !== "none" && i && !s)
          this.pendingAutoPauseIndex = e + 1, this.setNavigatorState("paused"), this.emitEvent({ type: "pause" });
        else {
          const a = s ? 0 : this._settings.pauseDuration;
          this.pendingAdvanceTimeout = setTimeout(() => {
            this.pendingAdvanceTimeout = null, this.engine.speak(e + 1);
          }, a);
        }
      } else
        this.engine.setCurrentUtteranceIndex(0), this.setNavigatorState("idle");
      this.emitEvent({ type: "end" });
    }), this.engine.on("pause", () => {
      this.setNavigatorState("paused"), this.emitEvent({ type: "pause" });
    }), this.engine.on("resume", () => {
      this.setNavigatorState("playing"), this.emitEvent({ type: "resume" });
    }), this.engine.on("stop", () => {
      this.setNavigatorState("idle"), this.emitEvent({ type: "stop" });
    }), this.engine.on("error", (e) => {
      this.setNavigatorState("idle"), this.emitEvent(e);
    }), this.engine.on("ready", () => {
      if (this.contentQueue === null) return;
      const e = this.pendingResumeIndex, t = this.pendingResumeState;
      if (this.pendingResumeIndex = null, this.pendingResumeState = null, this.navigatorState === "loading") {
        if (this.contentQueue.length === 0) {
          this.setNavigatorState("idle"), t === "playing" && this.emitEvent({ type: "stop" });
          return;
        }
        if (t === "playing") {
          this.setNavigatorState("playing"), this.engine.speak(e ?? 0);
          return;
        }
        if (t === "paused") {
          const s = e ?? 0;
          this.pendingAutoPauseIndex = s, s > 0 ? this.engine.setCurrentUtteranceIndex(s, () => this.setNavigatorState("paused")) : this.setNavigatorState("paused");
          return;
        }
        this.setNavigatorState("ready"), this.emitEvent({ type: "ready" });
      }
    }), this.engine.on("boundary", (e) => {
      const { charIndex: t, charLength: s } = e.detail ?? {}, i = this.loadedQueue[this.getCurrentUtteranceIndex()], a = i && typeof t == "number" && typeof s == "number" ? tl(i, t, s) : void 0;
      this.emitEvent(a ? { ...e, detail: { ...e.detail, ...a } } : e);
    }), this.engine.on("mark", (e) => {
      this.emitEvent(e);
    }), this.engine.on("loading", () => {
      this.navigatorState === "playing" && this.emitEvent({ type: "waiting" });
    }), this.engine.on("voiceschanged", () => {
      this.refreshVoices();
    }), this.engine.on("enginefallback", (e) => this.emitEvent(e)), this.engine.on("enginerecovered", (e) => this.emitEvent(e));
  }
  setNavigatorState(e) {
    this.navigatorState = e;
  }
  // Voice Management
  async getVoices() {
    return this.engine.getAvailableVoices();
  }
  // Content Management
  loadContent(e, t = {}) {
    if (this.source)
      throw new Error("loadContent() cannot be used after loadGndContent() — the two are exclusive. Create a new navigator instance to switch content sources.");
    this.contentLanguage = t.language, this.setContentQueue(e);
  }
  async loadGndContent(e, t = {}) {
    this.source = e, this.contentLanguage = t.language, await this.reextract();
  }
  async setContentQueue(e, t = null, s = null) {
    this.clearPendingAdvance(), this.pendingAutoPauseIndex = null, (this.navigatorState === "playing" || this.navigatorState === "paused") && this.engine.stop(), this.loadedQueue = Array.isArray(e) ? [...e] : [e], this.contentQueue = null, this.pendingResumeIndex = t, this.pendingResumeState = s, this.setNavigatorState("loading"), this.emitEvent({ type: "loading" }), s === "playing" && this.emitEvent({ type: "waiting" });
    const i = ++this.loadGeneration, a = this.loadedQueue.map((o) => this.withLanguage(o)).filter((o) => !o.voice && o.language);
    if (this.voiceSelection.setContentLanguages([...new Set(a.map((o) => o.language))]), this.voiceSelection.unpicked().length > 0 && (await this.voiceSelection.pick().catch(() => {
    }), i !== this.loadGeneration))
      return;
    const r = this.stamped();
    this.contentQueue = r, this.reportLanguageFallbacks(r), this.engine.loadUtterances(r, t ?? void 0), this.emitContentChangeEvent({ content: r }), this.notifyVoicesChanged();
  }
  stamped() {
    const e = /* @__PURE__ */ new Map();
    return this.loadedQueue.map((t) => this.withVoice(this.withLanguage(t), e));
  }
  // Once per language, for content in a language the engine has no voice for, spoken with the engine's own.
  reportLanguageFallbacks(e) {
    if (!(this.voiceSelection.voices.length === 0 || this.voiceSelection.unpicked().length > 0))
      for (const t of e) {
        if (t.voice || !t.language) continue;
        const s = x(t.language);
        this.reportedLanguageFallbacks.has(s) || (this.reportedLanguageFallbacks.add(s), this.emitEvent({ type: "languagefallback", detail: { language: t.language, reason: "no-matching-voice" } }));
      }
  }
  // The content's language when a loadContent() utterance has none; extraction applies it to loadGndContent()'s.
  withLanguage(e) {
    return this.source !== void 0 || this.contentLanguage === void 0 || e.language ? e : { ...e, language: this.contentLanguage };
  }
  // The utterance's own voice, else the one for its language, looked up once per language into `voices`.
  withVoice(e, t) {
    if (e.voice) return e;
    t.has(e.language) || t.set(e.language, this.voiceSelection.voiceFor(e.language));
    const s = t.get(e.language);
    return s ? { ...e, voice: s } : e;
  }
  // Re-runs extraction from `this.source`, resuming near the old position if playback was underway.
  async reextract() {
    if (!this.source) return;
    const { index: e, state: t } = this.resumeTarget(), s = this.contentSources, i = this.contentBlockStarts, { utterances: a, sources: r, blockStarts: o, continuations: l } = await Ma(this.source, {
      format: this._settings.format,
      interruptions: this._settings.interruptions,
      skip: this._settings.skip,
      contextualize: this._settings.contextualize,
      contextualization: {
        contextualizations: this.contextualizationOverrides?.contextualizations,
        shapes: Co(this._settings.verbosity, this.contextualizationOverrides?.shapes),
        params: this.contextualizationOverrides?.params
      },
      language: this._settings.language,
      contentLanguage: this.contentLanguage,
      languageOverrides: this._settings.languageOverrides,
      segmentation: {
        mode: this._settings.segmentation,
        reconstruct: this._settings.reconstruct,
        suppressions: this.segmentationOverrides?.suppressions,
        segmenter: this.segmentationOverrides?.segmenter
      },
      substitutions: this.substitutions
    });
    this.contentSources = r, this.contentBlockStarts = o, this.contentContinuations = l;
    const c = t && e !== null ? this.resolveResumeIndex(s, i, e, r, o) : null;
    await this.setContentQueue(a, c, t);
  }
  // Nearest node at or before oldIndex that's still present in newSources.
  // A reconstructed-sentence span (a `[first, last]` tuple) is a fresh array
  // each extraction, so it never matches by identity — skipped in favor of
  // the next plain single-node entry further back.
  // A node read in several runs, like a rowheader in each row it spans or a paragraph around a note read inline,
  // resumes at the same run when both extractions have as many, else at its first.
  resolveResumeIndex(e, t, s, i, a) {
    for (let r = Math.min(s, e.length - 1); r >= 0; r--) {
      const o = e[r];
      if (o === void 0 || Array.isArray(o)) continue;
      const l = Gs(i, a, o);
      if (l.length === 0) continue;
      const c = Gs(e, t, o), u = c.filter((h) => h <= r).length - 1;
      return l[c.length === l.length ? u : 0];
    }
    return null;
  }
  getCurrentContent() {
    const e = this.getCurrentUtteranceIndex();
    return this.contentQueue?.[e] ?? null;
  }
  getContentQueue() {
    return [...this.contentQueue ?? []];
  }
  getCurrentUtteranceIndex() {
    return this.engine.getCurrentUtteranceIndex();
  }
  // Where play() continues: the utterance autoPause or a pause between utterances withheld, else the current one.
  resumePosition() {
    return this.pendingAutoPauseIndex ?? this.getCurrentUtteranceIndex();
  }
  // The playback a reload restores: the current one, or the one a reload still loading was to restore.
  resumeTarget() {
    if (this.navigatorState === "loading") return { index: this.pendingResumeIndex, state: this.pendingResumeState };
    const e = this.navigatorState === "playing" || this.navigatorState === "paused" ? this.navigatorState : null;
    return { index: e ? this.resumePosition() : null, state: e };
  }
  // Playback Control - Navigator coordinates engine operations
  play() {
    if (this.navigatorState === "paused")
      if (this.setNavigatorState("playing"), this.pendingAutoPauseIndex !== null) {
        const e = this.pendingAutoPauseIndex;
        this.pendingAutoPauseIndex = null, this.engine.speak(e);
      } else
        this.engine.resume();
    else if (this.navigatorState === "ready" || this.navigatorState === "idle")
      this.setNavigatorState("playing"), this.engine.speak();
    else {
      if (this.navigatorState === "playing")
        return;
      this.navigatorState === "loading" && this.pendingResumeState !== "playing" && (this.pendingResumeState = "playing", this.emitEvent({ type: "waiting" }));
    }
  }
  pause() {
    if (this.navigatorState === "playing") {
      if (this.pendingAdvanceTimeout !== null) {
        this.clearPendingAdvance(), this.pendingAutoPauseIndex = this.getCurrentUtteranceIndex() + 1, this.setNavigatorState("paused"), this.emitEvent({ type: "pause" });
        return;
      }
      this.pendingAutoPauseIndex = null, this.setNavigatorState("paused"), this.engine.pause();
    } else this.navigatorState === "loading" && this.pendingResumeState === "playing" && (this.pendingResumeState = "paused", this.emitEvent({ type: "pause" }));
  }
  stop() {
    this.clearPendingAdvance(), this.pendingAutoPauseIndex = null, this.setNavigatorState("idle"), this.engine.stop(), this.emitEvent({ type: "stop" });
  }
  clearPendingAdvance() {
    this.pendingAdvanceTimeout !== null && (clearTimeout(this.pendingAdvanceTimeout), this.pendingAdvanceTimeout = null);
  }
  skipToPosition(e, t = !1) {
    const s = this.getCurrentUtteranceIndex();
    return ne(e, this.contentQueue?.length ?? 0) ? (e === s || (this.clearPendingAdvance(), this.navigatorState === "paused" && !t ? (this.pendingAutoPauseIndex !== null && (this.pendingAutoPauseIndex = e), this.engine.setCurrentUtteranceIndex(e, (i) => {
      if (i) {
        const a = this.getCurrentContent();
        a && this.emitUtteranceBoundary(a), this.emitEvent({
          type: "skip",
          detail: { position: e }
        });
      }
    })) : (this.pendingAutoPauseIndex = null, this.setNavigatorState("playing"), this.engine.speak(e))), !0) : !1;
  }
  // Navigation - Navigator coordinates with proper state management
  next(e = !1) {
    const t = this.getCurrentUtteranceIndex();
    return this.skipToPosition(t + 1, e);
  }
  previous(e = !1) {
    const t = this.getCurrentUtteranceIndex();
    return this.skipToPosition(t - 1, e);
  }
  jumpTo(e, t = !1) {
    return this.skipToPosition(e, t);
  }
  // State - Navigator is the single source of truth
  getState() {
    return this.navigatorState;
  }
  // Events
  on(e, t) {
    return this.events.on(e, t);
  }
  // A wait is told once, until what ends it.
  emitEvent(e) {
    if (e.type === "waiting") {
      if (this.waiting) return;
      this.waiting = !0;
    } else (e.type === "start" || e.type === "pause" || e.type === "stop" || e.type === "error") && (this.waiting = !1);
    this.events.emit(e.type, e);
  }
  // Real engines rarely emit a native "sentence" boundary mark (the Web Speech
  // API allows it but implementations don't), so the navigator synthesizes the
  // whole-utterance boundary itself whenever the current utterance changes.
  // Same `detail.locate` key as a "word" boundary uses (see engine.on("boundary")
  // above) — only its type differs, a LocatorOptions[] here vs a single
  // LocatorOptions there — and the same "resolve, then skip if there's nothing
  // to show" shape, since there's no raw engine event to fall back to unenriched.
  emitUtteranceBoundary(e) {
    const t = this._settings.segmentation, s = nl(e, t);
    if (!s.length) return;
    const i = t === "sentence" ? "sentence" : "structure";
    this.emitEvent({
      type: "boundary",
      detail: { name: i, charIndex: 0, charLength: (e.plain ?? "").length, locate: s }
    });
  }
  emitContentChangeEvent(e) {
    this.emitEvent({ type: "contentchange", detail: e });
  }
  // Preferences API (Configurable<SpeechSettings, SpeechPreferences>)
  get settings() {
    return this.settingsWith(this.voiceSelection.pickedRecord());
  }
  // `picks` are the voice defaults; the preference's voices the engine doesn't have give way to them.
  settingsWith(e) {
    return new Kt(
      this._preferences.merging(new Ve({ voice: this.voiceSelection.availablePreference() })),
      new ps({ ...this._defaults, voice: e })
    );
  }
  // Rebuilt, staged edits kept, once the spoken voices change, e.g. when they're picked after being read.
  get preferencesEditor() {
    const e = this.spokenVoice();
    return (this._preferencesEditor === null || !this.sameSettingValue(e, this.preferencesEditorVoice)) && (this._preferencesEditor = new vs(this._preferencesEditor?.preferences ?? this._preferences, this.settings), this.preferencesEditorVoice = e), this._preferencesEditor;
  }
  async submitPreferences(e) {
    !this.source && (this.contentQueue?.length ?? 0) > 0 && gs.some((t) => e[t] !== void 0) && console.warn(
      "submitPreferences(): extraction-affecting preferences (format, interruptions, verbosity, skip, contextualize, language, languageOverrides, segmentation, reconstruct) have no effect on content loaded via loadContent() — use loadGndContent() to re-extract on submission."
    ), this._preferences = this._preferences.merging(e), await this.applyPreferences();
  }
  async applyPreferences() {
    const e = this._settings;
    if (this._settings = new Kt(this._preferences, this._defaults), this.applyEngineParameters(), (!this.sameSettingValue(e.voice, this._settings.voice) || !this.sameSettingValue(e.languageOverrides, this._settings.languageOverrides)) && await this.voiceSelection.pick().catch(() => {
    }), this._preferencesEditor !== null && (this._preferencesEditor = new vs(this._preferences, this.settings)), gs.some((t) => !this.sameSettingValue(this.extractionValue(e, t), this.extractionValue(this._settings, t))))
      await this.reextract();
    else if (this.loadedQueue.length > 0 && !this.sameSettingValue(e.voice, this._settings.voice)) {
      const { index: t, state: s } = this.resumeTarget();
      await this.setContentQueue(this.loadedQueue, t, s);
    }
    this.notifyVoicesChanged();
  }
  // `reconstruct` only shapes extraction in sentence segmentation.
  extractionValue(e, t) {
    return t === "reconstruct" ? e.segmentation === "sentence" && e.reconstruct : e[t];
  }
  // Arrays (skip/contextualize) compare as sets and records (languageOverrides) by entries, not by reference.
  sameSettingValue(e, t) {
    if (Array.isArray(e) && Array.isArray(t))
      return e.length === t.length && e.every((s) => t.includes(s));
    if (e && t && typeof e == "object" && typeof t == "object") {
      const s = Object.entries(e);
      return s.length === Object.keys(t).length && s.every(([i, a]) => t[i] === a);
    }
    return e === t;
  }
  async destroy() {
    this.loadGeneration++, this.loadedQueue = [], this.clearPendingAdvance(), this.events.clear(), await this.engine.destroy();
  }
}
export {
  So as BooleanPreference,
  ze as EnumPreference,
  Wc as FallbackEngineProvider,
  fo as FallbackSpeechEngine,
  ru as Locator,
  ou as LocatorLocations,
  lu as LocatorText,
  pe as Preference,
  it as RangePreference,
  yo as ReadiumSpeechDecorationController,
  nu as ReadiumSpeechNavigator,
  Zc as ReadiumSpeechProviderRegistry,
  Qc as RoutingEngineProvider,
  po as RoutingSpeechEngine,
  ps as SpeechDefaults,
  Ve as SpeechPreferences,
  vs as SpeechPreferencesEditor,
  bi as SpeechServerAudioDecodeError,
  oo as SpeechServerEngine,
  Kc as SpeechServerEngineProvider,
  _e as SpeechServerError,
  wi as SpeechServerNetworkError,
  Si as SpeechServerStallError,
  Kt as SpeechSettings,
  ms as StringArrayPreference,
  ds as WebSpeechEngine,
  qc as WebSpeechEngineProvider,
  P as WebSpeechVoiceManager,
  Ln as autoPauseScopes,
  Cl as blockLevelRoles,
  il as builtInSubstitutions,
  hl as builtInSuppressions,
  Ae as chineseVariantMap,
  Ws as compareAlphabetically,
  Ks as compareByPreferredRegion,
  Eo as contextualizationShapesAtVerbosity,
  ko as contextualizedAtVerbosity,
  xe as createJsonOrderMap,
  vo as createLocator,
  jn as defaultContextualizations,
  O as extractLangRegionFromBCP47,
  tu as extractUtterances,
  Tn as extractionFormats,
  gs as extractionPreferenceKeys,
  Zs as filterByBoundarySupport,
  hr as filterByLanguages,
  ir as filterBySource,
  on as filterOutNoveltyVoices,
  ln as filterOutVeryLowQualityVoices,
  tn as getLanguageDisplayName,
  lt as getQualityValue,
  L as getVoiceId,
  xt as groupVoicesByLanguage,
  Rl as interruptionRoles,
  Ri as interruptionValues,
  an as isNoveltyVoice,
  lo as isRecoverableFailure,
  rn as isVeryLowQualityVoice,
  On as languageModes,
  mt as pauseDurationRangeConfig,
  Js as pickBestVoiceByRegion,
  ei as pickDefaultVoice,
  Xs as pickLanguageVoice,
  yt as pitchRangeConfig,
  vt as rateRangeConfig,
  tl as resolveBoundaryLocate,
  nl as resolveUtteranceLocate,
  Xc as resolveUtteranceSourceText,
  Un as segmentationModes,
  Jc as setupDecorations,
  Yc as shapeableRoles,
  eu as skippableRoles,
  wo as skippedAtVerbosity,
  nn as sortAlphabetically,
  sr as sortByPreferredRegion,
  fe as sortByQuality,
  Qs as sortVoicesByRegions,
  Ja as valueForLanguage,
  Vn as verbosityPresets,
  sn as voiceSourceKind,
  St as volumeRangeConfig
};
