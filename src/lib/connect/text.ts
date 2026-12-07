/**
 * CatchZone Connect — text normalisation and carefully scoped spelling
 * tolerance. Pure functions, no network, no storage.
 *
 * Spelling tolerance is deliberately narrow:
 * 1. an explicit list of common misspellings and variants, then
 * 2. edit distance 1 (2 for very long words) only for words of 8+ letters,
 *    and only against a fixed vocabulary of key terms — never against
 *    ordinary words, so "looking" can never become "booking".
 */

/** Common misspellings and variants → canonical word(s). Applied per word. */
const ALIASES: Record<string, string> = {
  // websites
  webiste: "website", wesbite: "website", websit: "website", webite: "website", websitte: "website",
  webstie: "website", websute: "website", wbsite: "website", websites: "websites", webpage: "website",
  "web-site": "website", homepage: "website",
  // hospitality
  resturant: "restaurant", restuarant: "restaurant", restraunt: "restaurant", restaraunt: "restaurant",
  resteraunt: "restaurant", restaurent: "restaurant", restarant: "restaurant", resturants: "restaurants",
  takeway: "takeaway", "take-away": "takeaway", takaway: "takeaway", takeout: "takeaway",
  café: "cafe", caffe: "cafe", coffeeshop: "cafe",
  // AI and calls
  recepcionist: "receptionist", receptionst: "receptionist", recptionist: "receptionist",
  receptonist: "receptionist", receptionists: "receptionist", chatbot: "chatbot", "chat-bot": "chatbot",
  concierge: "concierge", conceirge: "concierge", concierg: "concierge",
  automatoin: "automation", automaton: "automation", automate: "automate", automated: "automate",
  automating: "automate", automations: "automation",
  // care
  maintainance: "maintenance", maintenence: "maintenance", maintanence: "maintenance",
  maintenace: "maintenance", maintance: "maintenance", mantainance: "maintenance",
  // scheduling
  apointment: "appointment", appoinment: "appointment", appoitment: "appointment", appointments: "appointment",
  calender: "calendar", calandar: "calendar", reservations: "reservation",
  // tools
  excell: "excel", spreadsheets: "spreadsheet", spredsheet: "spreadsheet", spreadshet: "spreadsheet",
  // schools and HR
  skool: "school", acadamy: "academy", acadmey: "academy",
  employees: "staff", employes: "staff", employess: "staff", colleagues: "staff",
  // apps
  aplication: "application", applicaton: "application", andriod: "android", iphones: "iphone",
  // misc
  plumbers: "plumber", electricians: "electrician", elecrician: "electrician", electrican: "electrician",
  instructer: "instructor", insructor: "instructor", instructors: "instructor",
  dashbord: "dashboard", dashboards: "dashboard", paperwrok: "paperwork", buisness: "business",
  bussiness: "business", busines: "business", languges: "languages", langauges: "languages",
  translaton: "translation", tranlation: "translation", qoute: "quote", quotation: "quote",
  consultaion: "consultation", consulation: "consultation", pricng: "pricing", prices: "price",
  costs: "cost", cheaper: "cheaper",
};

/** Key terms eligible for edit-distance tolerance (8+ letters only). */
const FUZZY_VOCABULARY = [
  "restaurant", "receptionist", "automation", "maintenance", "appointment", "electrician", "instructor",
  "concierge", "translation", "dashboard", "application", "spreadsheet", "reservation", "paperwork",
  "takeaway", "consultation", "ecosystem", "interpreter", "multilingual", "administration", "integration",
  "notifications", "reminders", "headteacher", "academy", "professional", "ecommerce", "assistant",
  "website", "platform", "business", "employees", "secondary", "primary", "property", "hospitality",
].filter((w) => w.length >= 8);

/** Ordinary words that must never be "corrected" into a key term. */
const PROTECTED = new Set([
  "looking", "cooking", "assistance", "platforms", "important", "something", "everything", "anything",
  "interested", "instruction", "instructions", "properly", "primarily", "applicable", "maintain",
  "maintained", "translate", "translated", "administer", "businesses", "professionals",
]);

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      // adjacent transposition counts as one edit
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, (prev2[j - 2] ?? 0) + 1);
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    prev2.splice(0, prev2.length, ...prev);
    prev = cur;
    if (rowMin > max) return max + 1;
  }
  return prev[b.length]!;
}

function correctWord(word: string): string {
  const alias = ALIASES[word];
  if (alias) return alias;
  if (word.length < 8 || PROTECTED.has(word) || !/^[a-z]+$/.test(word)) return word;
  const max = word.length >= 11 ? 2 : 1;
  let best: string | null = null;
  let bestDistance = max + 1;
  for (const term of FUZZY_VOCABULARY) {
    if (term === word) return word;
    const d = editDistance(word, term, max);
    if (d < bestDistance) {
      best = term;
      bestDistance = d;
    }
  }
  return best && bestDistance <= max ? best : word;
}

/**
 * Lower-cases, straightens quotes, expands a few contractions, keeps £ and
 * digits, removes everything else that could carry markup, and applies the
 * scoped spelling tolerance. The result is padded with spaces so phrase
 * checks can use word boundaries: ` website `.
 */
export function normalise(input: string): string {
  let text = input
    .slice(0, 400)
    .toLowerCase()
    // "café", "Zürich", "naïve": drop accents so they match plain spellings.
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/\be-?commerce\b/g, "ecommerce")
    .replace(/\bb ?& ?b\b/g, "bandb")
    .replace(/\bcan't\b|\bcannot\b|\bcant\b/g, "can not")
    .replace(/\bwon't\b/g, "will not")
    .replace(/\b(don't|dont)\b/g, "do not")
    .replace(/\b(doesn't|doesnt)\b/g, "does not")
    .replace(/\b(isn't|isnt)\b/g, "is not")
    .replace(/\b(i'm|im)\b/g, "i am")
    .replace(/\b(we're)\b/g, "we are")
    .replace(/\b(it's)\b/g, "it is")
    .replace(/\b(what's|whats)\b/g, "what is")
    .replace(/\b(you've|youve)\b/g, "you have")
    .replace(/\b(i've|ive)\b/g, "i have")
    .replace(/\b(we've)\b/g, "we have")
    .replace(/\b(i'd)\b/g, "i would")
    .replace(/\b(haven't|havent)\b/g, "have not")
    .replace(/\b(didn't|didnt)\b/g, "did not")
    .replace(/'s\b/g, "")
    .replace(/[^a-z0-9£.,/\s-]/g, " ")
    // keep "1,000" and "1.5" together; drop other punctuation
    .replace(/(\d),(\d{3})/g, "$1$2")
    .replace(/(\d)\.(\d)/g, "$1_$2")
    .replace(/[.,]/g, " ")
    .replace(/_/g, ".")
    .replace(/\s*\/\s*/g, " / ")
    .replace(/\s+/g, " ")
    .trim();
  text = text
    .split(" ")
    .map((w) => (w.includes("-") && !ALIASES[w] ? w.split("-").map(correctWord).join(" ") : correctWord(w)))
    .join(" ");
  return ` ${text} `;
}

/** True when any phrase occurs on word boundaries in normalised text. */
export function hasAny(text: string, phrases: readonly string[]): boolean {
  return phrases.some((p) => text.includes(` ${p} `) || (p.startsWith("£") && text.includes(p)));
}

/** Regular expression test on normalised text. */
export const matches = (text: string, re: RegExp) => re.test(text);
