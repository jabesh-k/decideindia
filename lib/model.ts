import { cities, type City, type Social } from "./cities";
export type Votes = Record<string, number>;
export type Point = { lat: number; lng: number };
export type Expense = { name: string; qty: number; rate: number };
export type Idea = Point & {
  title: string;
  area: string;
  cat: number;
  need: string;
  plan: string;
  cost: number;
  items?: Expense[];
  benefit?: string;
  months?: number;
  people?: number;
  maintenance?: number;
  polygon?: Point[];
  citywide?: boolean;
  reportedWard?: number;
};
export type Attachment = { id: string; kind: "pdf" | "image" };
export type Project = Idea & {
  id: string;
  author: string;
  at: number;
  photo?: number;
  files: Attachment[];
  ta?: string[];
  ward?: number;
  zone?: string;
  phase:
    "discussion" | "ready" | "rejected" | "ballot" | "selected" | "unfunded";
  history: {
    at: number;
    text: string;
    who?: string;
    before?: Idea;
    photo?: string;
  }[];
  progress: number;
  spent: number;
};
export type Thread = {
  id: string;
  title: string;
  text: string;
  author: string;
  at: number;
  ta?: string[];
  hidden?: boolean;
  options?: string[];
  team?: number;
  pinned?: boolean;
  category?: string;
};
export type Comment = {
  id: string;
  topic: string;
  author: string;
  at: number;
  text: string;
  parent: string;
  kind: string;
  hidden?: boolean;
};
export type Round = {
  name: string;
  budget: number;
  deadline: number;
  closed: boolean;
  ids: string[];
  start: number;
};
export type Result = {
  id: string;
  score: number;
  selected: boolean;
  cost: number;
  title: string;
};
export type Archive = Round & { results: Result[]; voters: number };
export type Role = "citizen" | "admin" | "moderator" | "reviewer";
export type Profile = {
  name: string;
  area: string;
  saved: string[];
  likes: string[];
  seen: number;
  follow: string[];
  polls: Votes;
  role: Role;
  eligible: boolean;
  mail?: boolean;
  disable?: boolean;
  lang?: string;
};
export type Report = { id: string; target: string; reason: string; at: number };
export type Notice = { text: string; at: number; link: string };
export type View = {
  city: City;
  social: Social;
  profile: Profile | null;
  signed: boolean;
  admin: boolean;
  projects: Project[];
  threads: Thread[];
  comments: Comment[];
  round: Round;
  reports: Report[];
  results: Result[];
  archives: Archive[];
  votes: Votes;
  receipt: string;
  own: string[];
  likes: Votes;
  voters: number;
  rev: number;
  stamp: string;
  demo: boolean;
  backend: string;
  memberCount: number;
  pollCounts: Record<string, number[]>;
  users: {
    name: string;
    id: string;
    role: Role;
    eligible: boolean;
    disable?: boolean;
    rostered?: boolean;
  }[];
  audit: Notice[];
  notices: Notice[];
  contact: string;
  google: boolean;
  phone: boolean;
  ai: boolean;
  announcement: string;
  uid: string;
  draft?: Idea;
};
export function distance(a: Point, b: Point) {
  return Math.hypot(
    (a.lat - b.lat) * 111.2,
    (a.lng - b.lng) * 111.2 * Math.cos(((a.lat + b.lat) * Math.PI) / 360),
  );
}
export function wardFor(p: Point, data: any) {
  for (const f of data.features) {
    let inside = false;
    for (const ring of f.geometry.coordinates)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x, y] = ring[i],
          [u, v] = ring[j];
        if (
          y > p.lat !== v > p.lat &&
          p.lng < ((u - x) * (p.lat - y)) / (v - y) + x
        )
          inside = !inside;
      }
    if (inside && f.properties.Ward_No)
      return {
        ward: f.properties.Ward_No,
        zone: f.properties.Zone_No + " · " + f.properties.Zone_Name,
      };
  }
  return { ward: undefined, zone: undefined };
}
export const titleOf = (p: Project | Thread, ta: boolean) =>
  ta && p.ta ? p.ta[0] : p.title;
export const blank: Idea = {
  title: "",
  area: "",
  lat: 13.08,
  lng: 80.245,
  cat: 0,
  need: "",
  plan: "",
  cost: 0,
  items: [],
  benefit: "",
};
export const categories = [
  ["Parks & nature", "பூங்கா"],
  ["Water", "நீர்"],
  ["Education", "கல்வி"],
  ["Transport", "போக்குவரத்து"],
  ["Sports", "விளையாட்டு"],
  ["Safety", "பாதுகாப்பு"],
  ["Other", "மற்றவை"],
];
export const areas: Record<string, number[]> = {
  "Marina Beach": [13.05, 80.282],
  "Chennai Central": [13.083, 80.275],
  Adyar: [13.0067, 80.257],
  Ambattur: [13.114, 80.154],
  "Anna Nagar": [13.085, 80.209],
  "Ashok Nagar": [13.035, 80.212],
  "Besant Nagar": [13.001, 80.267],
  Egmore: [13.073, 80.261],
  "George Town": [13.096, 80.285],
  Guindy: [13.01, 80.212],
  Kodambakkam: [13.052, 80.225],
  Kolathur: [13.122, 80.212],
  Kotturpuram: [13.018, 80.244],
  Madipakkam: [12.964, 80.198],
  Manali: [13.167, 80.257],
  Mylapore: [13.036, 80.267],
  Nungambakkam: [13.061, 80.239],
  Perambur: [13.119, 80.234],
  Porur: [13.038, 80.156],
  Royapuram: [13.112, 80.295],
  Sholinganallur: [12.899, 80.227],
  "T. Nagar": [13.041, 80.234],
  Thiruvanmiyur: [12.984, 80.26],
  Thiruvottiyur: [13.161, 80.305],
  Tondiarpet: [13.127, 80.29],
  Triplicane: [13.055, 80.276],
  Valasaravakkam: [13.041, 80.172],
  Velachery: [12.979, 80.22],
};
export const places = (city: City): Record<string, number[]> =>
  city === "chennai" ? areas : cities[city].places;
export const point = (area: string, city: City = "chennai"): Point => {
  const p = places(city),
    [lat, lng] = Object.hasOwn(p, area) ? p[area] : cities[city].center;
  return { lat, lng };
};
export function validPoint(p: Point, city: City = "chennai") {
  const [a, b, c, d] = cities[city].bounds;
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat >= a &&
    p.lat <= b &&
    p.lng >= c &&
    p.lng <= d
  );
}
export const spent = (v: Votes) =>
  Object.values(v).reduce((a, b) => a + b * b, 0);
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");
export const short = (n: number, ta = false) =>
  n >= 10000000
    ? "₹" + +(n / 10000000).toFixed(2) + (ta ? " கோடி" : " crore")
    : n >= 100000
      ? "₹" + +(n / 100000).toFixed(2) + (ta ? " லட்சம்" : " lakh")
      : money(n);
export const day = (n: number, ta = false) =>
  new Date(n).toLocaleDateString(ta ? "ta-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
export const closed = (r: Round, now = Date.now()) =>
  r.closed || now >= r.deadline;
export const projectStatus = (p: Project, ta = false) =>
  ({
    ballot: ["On ballot", "வாக்குப் பட்டியல்"],
    discussion: ["In discussion", "கலந்துரையாடல்"],
    ready: ["Next round", "அடுத்த சுற்று"],
    rejected: ["Declined", "நிராகரிக்கப்பட்டது"],
    selected: ["Selected", "தேர்வு செய்யப்பட்டது"],
    unfunded: ["Not funded", "நிதி ஒதுக்கப்படவில்லை"],
  })[p.phase][+ta];
export function allocate(
  projects: Project[],
  r: Round,
  ballots: Votes[],
): Result[] {
  let left = r.budget;
  return projects
    .filter((p) => r.ids.includes(p.id))
    .map((p) => ({
      id: p.id,
      title: p.title,
      cost: p.cost,
      score: ballots.reduce((s, b) => s + (b[p.id] || 0), 0),
      selected: false,
    }))
    .sort(
      (a, b) =>
        b.score - a.score || a.cost - b.cost || a.id.localeCompare(b.id),
    )
    .map((p) => {
      if (p.score > 0 && p.cost <= left) {
        p.selected = true;
        left -= p.cost;
      }
      return p;
    });
}
export function clean(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}
export function spam(s: string) {
  return (
    /(?:https?:|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\d[ -]?){10,}|(.)\1{7,}|\b(buy now|free money|earn cash|click here)\b)/iu.test(
      s,
    ) || /(\S{3,}\s+)\1{3,}/i.test(s + " ")
  );
}
export function similar(a: string, b: string) {
  const grams = (s: string) => {
    const t = clean(s);
    return new Set(
      Array.from({ length: Math.max(0, t.length - 2) }, (_, i) =>
        t.slice(i, i + 3),
      ),
    );
  };
  const x = grams(a),
    y = grams(b);
  return (2 * [...x].filter((v) => y.has(v)).length) / (x.size + y.size || 1);
}
export function issue(
  p: Idea,
  projects: Project[],
  ta = false,
  city: City = "chennai",
) {
  const msg = (a: string, b: string) => (ta ? b : a);
  if (!p.title || clean(p.title).length < 8 || p.title.length > 110)
    return msg(
      "Write a specific title (8–110 characters).",
      "தலைப்பு 8–110 எழுத்துகளுக்குள் இருக்க வேண்டும்.",
    );
  if (!Number.isInteger(p.cat) || !categories[p.cat])
    return msg("Choose a category.", "வகையைத் தேர்வு செய்யவும்.");
  if (!p.area?.trim() || p.area.length > 60 || !validPoint(p, city))
    return msg(
      "Choose a locality and pin within the " + cities[city].name + " area.",
      "நகரில் ஒரு இடத்தைத் தேர்வு செய்யவும்.",
    );
  if (!Number.isSafeInteger(p.cost) || p.cost < 0 || p.cost > 100000000)
    return msg(
      "Enter ₹1 to ₹10 crore or request a cost estimate.",
      "தொகையைச் சரிபார்க்கவும்.",
    );
  if (
    [p.plan, p.need].some(
      (s) => !s || clean(s).length < 20 || s.length > 1500,
    ) ||
    clean(p.need) === clean(p.plan)
  )
    return msg(
      "Describe both the problem and a distinct solution in at least 20 letters each.",
      "சிக்கலையும் தீர்வையும் தனித்தனியாக 20 எழுத்துகளுக்கு மேல் விளக்கவும்.",
    );
  if ([p.title, p.need, p.plan, p.area].some(spam))
    return msg(
      "Remove contact details, links, adverts or repeated text.",
      "தொடர்பு விவரங்கள், இணைப்புகள், விளம்பரங்களை நீக்கவும்.",
    );
  const duplicate = projects.find(
    (q) =>
      clean(q.title) === clean(p.title) ||
      ((clean(p.area) === clean(q.area) ||
        Math.hypot(q.lat - p.lat, q.lng - p.lng) < 0.005) &&
        similar(p.title, q.title) > 0.84),
  );
  return duplicate
    ? msg("Similar proposal already exists — ", "இதே போன்ற திட்டம் உள்ளது — ") +
        duplicate.title
    : "";
}
