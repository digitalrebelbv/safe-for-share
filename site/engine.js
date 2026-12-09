/* Detection engine: plain pattern matching, no network, no AI. */
const B0 = "(?<![\\p{L}\\p{N}_@])";
const B1 = "(?![\\p{L}\\p{N}_])";
const CAP = "\\p{Lu}(?:\\p{Ll}+(?:\\p{Lu}\\p{Ll}+)?|['’]\\p{Lu}\\p{Ll}+)(?:-\\p{Lu}\\p{Ll}+)?";
const STREET = "(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Boulevard|Blvd|Lane|Ln|Court|Ct|Way|Place|Pl|Terrace|Ter|Circle|Cir|Parkway|Pkwy|Highway|Hwy|Trail|Trl|Square|Sq)";
const PARTICLES = "(?:van|de|der|den|von|da|di|del|du|dos|das|la|le|bin|ibn|al|ter|ten)";
const MONTHS = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const PLACE_KW = "(?:Elementary|Middle School|High School|School|Academy|Shelter|Hospital|Clinic|Church|Center|Centre|Apartments|Motel|Hotel|College|University|Library|Mission|Village|Manor|Ministries|Ministry)";

const TYPES = {
  PERSON: { label: "Person", fam: "person" },
  PRIVATE: { label: "From your list", fam: "person" },
  EMAIL: { label: "Email", fam: "contact" },
  PHONE: { label: "Phone", fam: "contact" },
  HANDLE: { label: "Social handle", fam: "contact" },
  LINK: { label: "Link", fam: "contact" },
  ADDRESS: { label: "Address", fam: "place" },
  PLACE: { label: "Place", fam: "place" },
  DATE: { label: "Date", fam: "time" },
  AGE: { label: "Age or grade", fam: "time" },
  ID: { label: "ID number", fam: "number" },
  MONEY: { label: "Money", fam: "number" },
  NUMBER: { label: "Number or money", fam: "number" },
  CONTACT: { label: "Contact detail", fam: "contact" },
  DETAIL: { label: "Sensitive detail", fam: "detail" }
};

const FIRSTNAMES = new Set((
  "aaliyah abigail ada adriana aisha aiyana alejandra alexa alexandra alexis alice alicia alina alisha alyssa amanda amara amber amelia amina amira amy ana anaya andrea angel angela angelica angelina anita ann anna annabelle anne antonia aria ariana ariel arianna ashley asia aubrey audrey ava avery bailey barbara beatriz bella beth bethany bianca brenda brianna bridget brittany brooke caitlyn camila carla carmen carol caroline carolyn cassandra catalina catherine cecilia chanel charlotte chelsea cheryl chloe christina christine cindy claire clara claudia courtney crystal cynthia daisy dakota dana daniela danielle daphne deborah denise destiny diana diamond dolores donna dorothy ebony eleanor elena eliana elisa elizabeth ella ellie elsa emily emma erica erika esperanza esther eva evelyn fatima fernanda fiona francesca gabriela gabriella genesis georgia gianna gloria guadalupe hailey hannah harper heather heidi helen ileana imani irene iris isabel isabella isabelle itzel jacqueline jada jade jamie janelle janet janice jasmine jayla jazmin jennifer jessica jillian joanna jocelyn josephine joy juanita julia juliana julie kaitlyn kara karen karina kate katherine kathleen kathryn katie kayla keisha kelly kendra kennedy keyla khadija kiara kimberly kristen kylie laila latoya laura lauren layla leah leila leticia lillian lily linda lisa lola lorena lucia lucy luna lydia mackenzie madeline madison maggie makayla malia mallory margaret maria mariah mariana marisol marissa martha mary maya megan melanie melissa mercedes mia michelle mila miranda molly monica monique nadia naomi natalia natalie nayeli nevaeh nia nicole nina noor nora norma olivia paige paola patricia paula priya rachel raquel rebecca regina renee riley rosa rosalind ruby ruth sabrina samantha sandra sara sarah savannah selena serena shania shanice shannon sharon shayla sierra sofia sophia stephanie susan sydney tamara tanisha tatiana taylor teresa tiana tiffany valentina valeria vanessa veronica victoria violet viviana wendy whitney ximena yasmin yolanda zara zoe zoey sophie sanne lotte anouk fleur femke noa lieke marieke ingrid mirjam esmee tess fenna maud fatma ayse mei yuki hana linh priyanka ananya deepa kavya neha pooja chioma ngozi adaeze ama abena fatou aminata ifeoma abby addison allison carly casey erin gwen holly jenna jill kristin leslie lindsey lori marie morgan nancy pamela peyton quinn robin shelby stacy tara tina tracy valerie vivian yvonne zuri " +
  "aaron abdul adam ahmed aiden alejandro alex alexander ali andre andres andrew angelo anthony antonio ari armando arthur benjamin brandon brian bryan caleb cameron carlos carter charles chris christian christopher cody colin connor cristian damian daniel dante darius darnell david deandre demetrius derek devon diego dominic donovan dylan edgar eduardo elijah elias emmanuel enrique eric esteban ethan evan ezekiel fernando francisco gabriel gavin george gerardo giovanni gregory hassan hector henry hugo ian isaac isaiah ivan jacob jalen jamal james jamir jason javier jayden jeffrey jeremiah jeremy jesus joel john jonathan jordan jorge jose joseph joshua juan julian justin kai kareem keith kenneth kevin khalil kyle lamar landon leo leonardo liam logan lorenzo lucas luis malik manuel marco marcus mario martin mason mateo matthew mauricio max michael miguel mohamed mohammed muhammad nathan nicholas noah omar oscar pablo patrick pedro rafael ramon raul ricardo richard robert roberto ryan samuel santiago scott sean sebastian sergio simon stephen steven terrell thomas timothy tomas trevor tyler tyrone victor vincent wesley william xavier yusuf zachary daan sem luuk bram thijs lars ruben pieter kees joost sven emre mehmet aarav arjun sanjay ravi kofi kwame adrian alan bobby bruce carl craig dennis donald edward frank gary jack jake jerry joe larry louis luke nate paul peter roger ronald russell sam shawn terry todd tony travis troy walter wayne zach"
).split(/\s+/));

const STOP = new Set((
  "the a an and but or if so of to in on at by for with from as is was are were be been our her his their my your its this that these those she he they we i you it me us them " +
  "mr mrs ms miss mx dr rev officer judge coach pastor sister brother mentor parent client student participant youth case note notes intake delivery update report meeting " +
  "spring summer fall winter today tomorrow yesterday tonight please thanks thank dear hi hello best kind regards ai team staff board director manager coordinator teacher nurse doctor " +
  "mom dad mother father grandma grandpa aunt uncle spoke program programs services service family families community volunteer volunteers " +
  "monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december " +
  "english spanish american african latina latino black white asian christmas thanksgiving easter ramadan google zoom facebook instagram whatsapp chatgpt claude gemini " +
  "north south east west street avenue road drive boulevard lane court way apt apartment unit room suite"
).split(/\s+/));
const PLACE_WORDS = new Set("elementary middle high school academy shelter hospital clinic church center centre apartments motel hotel college university library mission village manor ministries ministry".split(" "));

const TOPICS = ["mental health", "domestic violence", "restraining order", "foster care", "self-harm", "self harm", "pregnant", "pregnancy", "miscarriage", "abortion", "hiv", "sti", "diagnosis", "diagnosed", "medication", "depression", "anxiety", "adhd", "autism", "ptsd", "bipolar", "schizophrenia", "suicidal", "suicide", "abuse", "abused", "assault", "assaulted", "rape", "trafficking", "trafficked", "police", "arrested", "arrest", "probation", "parole", "jail", "prison", "incarcerated", "custody", "cps", "immigration", "undocumented", "deportation", "deported", "asylum", "refugee", "eviction", "evicted", "homeless", "homelessness", "disability", "iep", "therapy", "therapist", "rehab", "overdose", "addiction", "substance use", "transgender", "gay", "lesbian", "bisexual", "queer", "lgbtq"];

const norm = s => s.toLowerCase().replace(/\s+/g, " ").trim();
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const bare = t => t.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
const isStop = (t, withPlaces) => { const b = bare(t); return STOP.has(b) || (withPlaces && PLACE_WORDS.has(b)); };

function tokens(str) { return [...str.matchAll(/\S+/g)].map(m => ({ t: m[0], i: m.index })); }
function spanOf(s, toks, a, b) { return [s + toks[a].i, s + toks[b].i + toks[b].t.length]; }

// Keep the first run of non-stop words, at least `min` long.
function trimRun(str, s, min, withPlaces = true) {
  const toks = tokens(str);
  let a = 0;
  while (a < toks.length && isStop(toks[a].t, withPlaces)) a++;
  let b = a;
  while (b < toks.length && !isStop(toks[b].t, withPlaces)) b++;
  if (b - a < min) return null;
  return spanOf(s, toks, a, b - 1);
}

function add(spans, text, re, type, prio, opts = {}) {
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text))) {
    if (!m[0].length) { re.lastIndex++; continue; }
    let s = m.index, e = s + m[0].length;
    if (opts.group && m.indices && m.indices[opts.group]) [s, e] = m.indices[opts.group];
    if (opts.post) { const r = opts.post(text.slice(s, e), s); if (!r) continue; [s, e] = r; }
    const str = text.slice(s, e);
    spans.push({ start: s, end: e, type, prio, conf: opts.conf || "sure", text: str, key: opts.key ? opts.key(str) : norm(str) });
  }
}

function scan(text, opts = {}) {
  const spans = [];
  if (!text) return spans;
  const list = opts.list || [], manual = opts.manual || [], override = opts.override || new Map();
  const personRe = new RegExp("^" + CAP + "(?:\\s+" + CAP + "){1,2}$", "u");

  // What the user told us to hide always wins.
  manual.forEach(m => add(spans, text, new RegExp(B0 + escRe(m.text).replace(/\s+/g, "\\s+") + B1, "giu"), m.type, 0, { key: () => norm(m.text) }));
  list.forEach(l => add(spans, text, new RegExp(B0 + escRe(l).replace(/\s+/g, "\\s+") + B1, "giu"), personRe.test(l) ? "PERSON" : "PRIVATE", 1, { key: () => norm(l) }));

  add(spans, text, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "EMAIL", 2);
  add(spans, text, /\b(?:https?:\/\/|www\.)[^\s<>"]*[^\s<>".,;:!?)]/g, "LINK", 2);
  add(spans, text, /(?<![\w.@])@[A-Za-z0-9_]{2,30}\b/g, "HANDLE", 3);
  add(spans, text, /\b(?:\d{4}[ -]){3}\d{4}\b/g, "ID", 3);
  add(spans, text, /\b\d{3}-\d{2}-\d{4}\b/g, "ID", 3);
  add(spans, text, /\b(?:[Cc]ase|[Cc]lient|[Ss]tudent|[Mm]ember|[Ff]ile|[Rr]ecord|[Aa]ccount|[Pp]olicy|[Mm]edicaid|[Mm]edicare|[Ll]icense|[Pp]assport|[Pp]atient|SNAP|EBT|SSN|ID)\s*(?:#|[Nn]o\.?|[Nn]umber|ID|[Cc]ard)?\s*[:#]?\s*((?=[A-Za-z0-9-]*\d)[A-Za-z0-9][A-Za-z0-9-]{3,})\b/gd, "ID", 3, { group: 1 });
  add(spans, text, /\b\d{7,}\b/g, "ID", 4.5);

  add(spans, text, /(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\b\d{3}[\s.-])\d{3}[\s.-]\d{4}\b/g, "PHONE", 4);
  add(spans, text, /\+\d{1,3}[\s.-]?\(?\d{1,4}\)?(?:[\s.-]?\d{2,4}){2,4}\b/g, "PHONE", 4);
  add(spans, text, /\b0\d{1,3}[\s-]?\d{6,8}\b/g, "PHONE", 4);

  add(spans, text, new RegExp("\\b\\d{1,5}[A-Za-z]?\\s+(?:[NSEW]\\.?\\s+)?(?:(?:" + CAP + "|\\d+(?:st|nd|rd|th))\\s+){1,3}" + STREET + "\\b\\.?(?:\\s+[NSEW]\\b\\.?)?(?:,?\\s*(?:[Aa]pt|[Aa]partment|[Uu]nit|[Ss]uite|[Ss]te|#)\\.?\\s*#?[A-Za-z0-9-]+)?", "gu"), "ADDRESS", 5);
  add(spans, text, /\b(?:[Aa]pt|[Aa]partment|[Uu]nit|[Rr]oom|[Rr]m|[Ss]uite)\.?\s*#?\s*[A-Za-z]?\d+[A-Za-z]?\b/g, "ADDRESS", 5);
  add(spans, text, new RegExp(B0 + "(?:" + CAP + "\\s+){0,2}" + CAP + ",\\s*[A-Z]{2}\\s+\\d{5}(?:-\\d{4})?\\b", "gu"), "ADDRESS", 5);
  add(spans, text, /\b[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/g, "ADDRESS", 5);
  add(spans, text, new RegExp(B0 + "\\p{Lu}\\p{Ll}+(?:straat|laan|weg|plein|gracht|singel|kade|dijk|pad)\\s+\\d{1,4}\\s?[a-zA-Z]?" + B1, "gu"), "ADDRESS", 5);
  add(spans, text, /\b\d{4}\s?[A-Z]{2}\b/g, "ADDRESS", 5);

  add(spans, text, /\b\d{4}-\d{2}-\d{2}\b/g, "DATE", 6);
  add(spans, text, /(?<![\d\/.-])\d{1,2}[\/.-]\d{1,2}[\/.-](?:\d{4}|\d{2})(?![\d\/-]|\.\d)/g, "DATE", 6);
  add(spans, text, /(?<![\d\/])\d{1,2}\/\d{1,2}(?![\d\/])/g, "DATE", 6);
  add(spans, text, new RegExp("\\b" + MONTHS + "\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b", "g"), "DATE", 6);
  add(spans, text, new RegExp("\\b\\d{1,2}(?:st|nd|rd|th)?\\s+" + MONTHS + "\\.?(?:,?\\s+\\d{4})?\\b", "g"), "DATE", 6);

  // People: titles, labels like "Client:", and known first names.
  add(spans, text, new RegExp("\\b(?:Mr|Mrs|Ms|Miss|Mx|Dr|Rev|Officer|Judge|Coach|Pastor)\\.?\\s+" + CAP + "(?:\\s+" + CAP + ")?" + B1, "gu"), "PERSON", 7, {
    post: (str, s) => { const toks = tokens(str); let b = toks.length - 1; while (b > 1 && isStop(toks[b].t, true)) b--; return spanOf(s, toks, 0, b); }
  });
  add(spans, text, new RegExp("(?:^|[^\\p{L}])(?:[Nn]ame|[Cc]lient|[Pp]articipant|[Ss]tudent|[Pp]arent|[Gg]uardian|[Mm]other|[Ff]ather|[Mm]om|[Dd]ad|[Ss]on|[Dd]aughter|[Cc]hild|[Ss]ister|[Bb]rother|[Aa]unt|[Uu]ncle|[Gg]randmother|[Gg]randma|[Cc]aseworker|[Yy]outh|[Gg]irl|[Bb]oy|[Nn]amed|[Cc]alled|[Bb]oyfriend|[Gg]irlfriend|[Hh]usband|[Ww]ife|[Pp]artner)(?:\\s+[Nn]ame)?(?:\\s*[:,-]\\s*|\\s+(?:is\\s+)?)(" + CAP + "(?:[ \\t]+" + CAP + "){0,2})", "gdu"), "PERSON", 7, {
    group: 1, post: (str, s) => trimRun(str, s, 1)
  });

  const capRe = new RegExp(B0 + CAP + "(?:[ \\t]+(?:" + PARTICLES + "[ \\t]+){0,2}" + CAP + "){0,3}" + B1, "gu");
  let m;
  while ((m = capRe.exec(text))) {
    const s = m.index, toks = tokens(m[0]);
    const fi = toks.findIndex(t => FIRSTNAMES.has(bare(t.t)) && !isStop(t.t, true));
    if (fi >= 0) {
      let b = fi;
      while (b + 1 < toks.length && b - fi < 4 && !isStop(toks[b + 1].t, true)) b++;
      const [a0, b0] = spanOf(s, toks, fi, b);
      spans.push({ start: a0, end: b0, type: "PERSON", prio: 7, conf: "sure", text: text.slice(a0, b0), key: norm(text.slice(a0, b0)) });
      continue;
    }
    const run = trimRun(m[0], s, 1);
    if (!run) continue;
    const str = text.slice(run[0], run[1]);
    if (tokens(str).length === 1) {
      // A lone capitalized word only counts mid-sentence.
      const before = text.slice(0, run[0]).replace(/[\s"'(“‘*-]+$/, "");
      if (!before || /[.!?:;\n]$/.test(before)) continue;
    }
    spans.push({ start: run[0], end: run[1], type: "PERSON", prio: 12, conf: "possible", text: str, key: norm(str) });
  }

  add(spans, text, new RegExp(B0 + "(?:(?:" + CAP + "(?:['\u2019]s)?|St\\.)\\s+){1,4}" + PLACE_KW + "(?:\\s+(?:School|Center|Centre))?" + B1, "gu"), "PLACE", 6.8, {
    post: (str, s) => {
      const toks = tokens(str); let a = 0;
      while (a < toks.length && isStop(toks[a].t, false)) a++;
      return toks.length - a >= 2 ? spanOf(s, toks, a, toks.length - 1) : null;
    }
  });

  add(spans, text, /\b\d{1,2}[- ]?(?:year|yr)s?[- ]old\b/gi, "AGE", 10);
  add(spans, text, /\b[Aa]ge[sd]?\s*:?\s*\d{1,2}\b/g, "AGE", 10);
  add(spans, text, /\b\d{1,2}(?:st|nd|rd|th)[- ]grade(?:r)?\b/gi, "AGE", 10);
  add(spans, text, /\b[Gg]rade\s+\d{1,2}\b/g, "AGE", 10);
  add(spans, text, /[$€£]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kK]\b)?/g, "MONEY", 10);
  add(spans, text, /\b\d[\d,]*(?:\.\d{2})?\s?(?:dollars|USD|euros?|EUR)\b/gi, "MONEY", 10);

  add(spans, text, new RegExp("\\b(?:" + TOPICS.map(escRe).join("|") + ")\\b", "gi"), "DETAIL", 13, { conf: "topic" });

  // A first name or surname on its own gets the same placeholder as the full name.
  const strong = spans.filter(s => s.type === "PERSON" && s.conf === "sure");
  const owners = new Map();
  strong.forEach(s => {
    if (tokens(s.text).length < 2) return;
    for (const t of s.text.matchAll(new RegExp(CAP, "gu"))) {
      const w = t[0];
      if (w.length < 3 || isStop(w, true)) continue;
      if (!owners.has(w)) owners.set(w, new Set());
      owners.get(w).add(s.key);
    }
  });
  owners.forEach((keys, w) => {
    if (keys.size !== 1) return; // shared surname: can't tell who is meant
    const key = [...keys][0];
    const re = new RegExp(B0 + escRe(w) + B1, "gu");
    let a;
    while ((a = re.exec(text))) {
      const st = a.index, en = st + w.length;
      if (strong.some(s => s.start <= st && s.end >= en && s.end - s.start > w.length)) continue;
      spans.push({ start: st, end: en, type: "PERSON", prio: 6.5, conf: "sure", text: w, key });
    }
  });

  spans.sort((a, b) => a.prio - b.prio || (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const kept = [];
  for (const s of spans) if (!kept.some(k => s.start < k.end && k.start < s.end)) kept.push(s);
  kept.sort((a, b) => a.start - b.start);
  kept.forEach(s => {
    s.group = s.type + ":" + s.key;
    s.active = override.has(s.group) ? override.get(s.group) : s.conf === "sure";
  });
  return kept;
}

function buildSafe(text, spans) {
  const counters = {}, ph = new Map(), rep = new Map();
  let out = "", pos = 0;
  for (const s of spans) {
    if (!s.active) continue;
    if (!ph.has(s.group)) {
      const p = s.type === "PRIVATE" ? "PRIVATE" : s.type;
      counters[p] = (counters[p] || 0) + 1;
      ph.set(s.group, "[" + p + "_" + counters[p] + "]");
    }
    const r = rep.get(s.group);
    if (!r || s.text.length > r.text.length) rep.set(s.group, { text: s.text, type: s.type });
    out += text.slice(pos, s.start) + ph.get(s.group);
    pos = s.end;
  }
  out += text.slice(pos);
  const key = [...ph].map(([g, p]) => ({ group: g, ph: p, original: rep.get(g).text, type: rep.get(g).type }));
  return { safe: out, ph, key };
}

function restore(answer, key) {
  const map = new Map(key.map(k => [k.ph.slice(1, -1), k.original]));
  const prefixes = Object.keys(TYPES).join("|");
  return answer.replace(new RegExp("\\[?\\b(" + prefixes + ")_(\\d+)\\b\\]?", "g"), (all, p, n) => map.get(p + "_" + n) ?? all);
}
