export const cities = {
  chennai: {
    name: "Chennai",
    code: "DCH",
    state: "Tamil Nadu",
    center: [13.068, 80.222],
    bounds: [12.8, 13.3, 80.0, 80.36],
    tongue: "ta",
    focus: "Water Watch",
    goal: 500,
    task: "Record a public spot that floods after rain. Describe the direction of flow from a safe place.",
    places: {},
  },
  mumbai: {
    name: "Mumbai",
    code: "MUM",
    state: "Maharashtra",
    center: [19.07, 72.865],
    bounds: [18.87, 19.31, 72.75, 73.02],
    tongue: "mr",
    focus: "Walkability Audit",
    goal: 200,
    task: "Check a pavement for missing kerb ramps or obstacles. Name the nearest public landmark.",
    places: {
      Bandra: [19.06, 72.834],
      Dadar: [19.019, 72.842],
      Colaba: [18.914, 72.825],
      Powai: [19.119, 72.906],
      Andheri: [19.114, 72.869],
      Byculla: [18.977, 72.833],
      Worli: [19.011, 72.817],
      Chembur: [19.052, 72.899],
      Kurla: [19.072, 72.88],
      Borivali: [19.23, 72.856],
    },
  },
  bengaluru: {
    name: "Bengaluru",
    code: "BLR",
    state: "Karnataka",
    center: [12.97, 77.6],
    bounds: [12.74, 13.21, 77.36, 77.89],
    tongue: "kn",
    focus: "Lake Watch",
    goal: 100,
    task: "Record litter, broken fences or blocked paths visible from a public lake trail.",
    places: {
      Jayanagar: [12.93, 77.583],
      Indiranagar: [12.975, 77.64],
      Malleshwaram: [13.003, 77.57],
      Ulsoor: [12.981, 77.622],
      Koramangala: [12.937, 77.625],
      Whitefield: [12.969, 77.75],
      Hebbal: [13.036, 77.597],
      BTM: [12.916, 77.61],
      Yelahanka: [13.1, 77.596],
      Basavanagudi: [12.942, 77.57],
    },
  },
  kolkata: {
    name: "Kolkata",
    code: "KOL",
    state: "West Bengal",
    center: [22.56, 88.356],
    bounds: [22.39, 22.73, 88.2, 88.52],
    tongue: "bn",
    focus: "Accessibility Drive",
    goal: 300,
    task: "Check an entrance to a public facility for steps, handrails and clear wayfinding.",
    places: {
      Ballygunge: [22.527, 88.364],
      Esplanade: [22.565, 88.352],
      "College Street": [22.574, 88.363],
      Dhakuria: [22.51, 88.37],
      Jadavpur: [22.499, 88.37],
      Alipore: [22.537, 88.329],
      Kalighat: [22.52, 88.343],
      Tollygunge: [22.49, 88.347],
      Shyambazar: [22.602, 88.374],
      Gariahat: [22.52, 88.365],
    },
  },
  delhi: {
    name: "Delhi",
    code: "DEL",
    state: "Delhi",
    center: [28.62, 77.21],
    bounds: [28.4, 28.89, 76.83, 77.36],
    tongue: "hi",
    focus: "Shade Mapping",
    goal: 1000,
    task: "Identify a public waiting area exposed to midday heat and suggest a place for shade.",
    places: {
      "Lodhi Colony": [28.586, 77.224],
      "Chandni Chowk": [28.656, 77.23],
      "Mukherjee Nagar": [28.708, 77.205],
      "Hauz Khas": [28.55, 77.2],
      Rohini: [28.73, 77.11],
      Dwarka: [28.59, 77.05],
      Saket: [28.523, 77.214],
      Shahdara: [28.67, 77.29],
      "Karol Bagh": [28.65, 77.19],
      "Lajpat Nagar": [28.568, 77.243],
    },
  },
};
export type City = keyof typeof cities;
export const cityIds = Object.keys(cities) as City[];
export function cityOf(k?: string | null): City {
  return k && Object.hasOwn(cities, k) ? (k as City) : "chennai";
}
export function urlFor(path: string, city: City) {
  const [p, q] = path.split("?");
  const sp = new URLSearchParams(q);
  sp.set("city", city);
  return p + "?" + sp;
}
export const groups = [
  {
    title: "Climate Collective",
    text: "Map heat, restore tree cover and plan greener public spaces.",
    pic: 7,
    cats: [0, 1],
  },
  {
    title: "Better Streets",
    text: "Connect safer crossings, cycling and accessible transit.",
    pic: 16,
    cats: [3, 5],
  },
  {
    title: "Learning Circle",
    text: "Create inclusive reading rooms, libraries and free classes.",
    pic: 12,
    cats: [2],
  },
  {
    title: "Lake & River Watch",
    text: "Work together for cleaner water and healthier wetlands.",
    pic: 22,
    cats: [1],
  },
  {
    title: "Play for All",
    text: "Find safe places for recreation, sport and play.",
    pic: 26,
    cats: [4],
  },
  {
    title: "Neighbourhood Network",
    text: "Share local issues and coordinate community activities.",
    pic: 1,
    cats: [6],
  },
];
export const roles = [
  "Community ambassador",
  "Field researcher",
  "Environmental volunteer",
  "Digital volunteer",
  "Translator",
  "Accessibility volunteer",
  "Technical volunteer",
  "Project auditor",
  "Campus ambassador",
  "Event coordinator",
];
export const levels = [
  "Community Member",
  "Volunteer",
  "Contributor",
  "Community Champion",
  "City Ambassador",
  "Civic Leader",
];
export const steps = [0, 5, 25, 50, 100, 250];
export const tier = (hours: number) =>
  levels[steps.filter((x) => x <= hours).length - 1];
export type EventItem = {
  id: string;
  title: string;
  area: string;
  at: number;
  hours: number;
  capacity: number;
  organiser: string;
  skills: string;
  picture: number;
  team: number;
  role: string;
  notes: string;
  perks?: string;
  kind: "Service" | "Meetup";
};
export type Entry = {
  id: string;
  owner: string;
  event: string;
  state: "Applied" | "Accepted" | "Declined" | "Verified" | "Withdrawn";
  hours: number;
  skills: string;
  availability: string;
  shared: boolean;
  serial?: string;
  issuedTo?: string;
  letter?: string;
  at: number;
};
export type Challenge = {
  id: string;
  area: string;
  note: string;
  at: number;
  owner: string;
  status: "Pending" | "Published" | "Declined";
};
export type Circle = {
  id: string;
  name: string;
  bio: string;
  visible: boolean;
  links: Record<string, string>;
  teams: number[];
  following: string[];
  interests: string[];
  requests: string[];
  blocked: string[];
  friends: string[];
  picture?: string;
};
export type Mail = {
  id: string;
  from: string;
  to: string;
  at: number;
  text: string;
};
export type Digest = {
  themes: { text: string; ids: string[] }[];
  approved: boolean;
  by: string;
  source: string;
  at: number;
  snapshot: string;
  lang: string;
};
export type Hub = {
  people: Record<string, Circle>;
  events: EventItem[];
  entries: Entry[];
  challenges: Challenge[];
  mail: Mail[];
  checks: Record<string, Record<string, string>>;
  digests: Record<string, Digest>;
  phoneFeedback: { at: number; text: string }[];
  funds: Record<string, string>;
};
export type Stats = {
  city: City;
  members: number;
  projects: number;
  funds: number;
  spent: number;
  delivered: number;
  confirmed: number;
  hours: number;
  proofs: number;
  voters: number;
  areas: number;
};
export type Social = {
  me?: Circle;
  directory: Pick<
    Circle,
    "id" | "name" | "links" | "bio" | "teams" | "picture"
  >[];
  counts: number[];
  events: EventItem[];
  seats: Record<string, number>;
  entries: (Entry & { name: string })[];
  challenges: Challenge[];
  mail: Mail[];
  checks: Record<string, { yes: number; no: number; mine: string }>;
  digests: Record<string, Digest>;
  phoneFeedback: Hub["phoneFeedback"];
  funds: Hub["funds"];
  stats: Stats[];
  unique: number;
  providers: string[];
  gateway: string;
  campus?: string;
  whatsapp?: string;
};
export function makeHub(
  city: City,
  areas: string[],
  demo: boolean,
  now: number,
): Hub {
  let day = new Date(now + 19800000);
  day.setUTCHours(2, 30, 0, 0);
  let sat = day.getTime() + ((6 - day.getUTCDay() + 7) % 7 || 7) * 86400000;
  const name = cities[city].name;
  const events: EventItem[] = demo
    ? [
        [
          "Neighbourhood tree survey",
          0,
          0,
          7,
          2,
          24,
          2,
          0,
          "List tree species, note gaps in shade and photograph damaged tree guards.",
        ],
        [
          "Street safety walk",
          1,
          1,
          16,
          1,
          12,
          1,
          1,
          "Walk the route in pairs and record crossings that need better lighting.",
        ],
        [
          "Community book drive",
          2,
          7,
          13,
          3,
          20,
          8,
          2,
          "Help catalogue donated books and organise the children's section.",
        ],
        [
          "Waterfront clean-up",
          3,
          8,
          22,
          2,
          30,
          2,
          3,
          "Sort litter from the public path with the volunteer lead. Gloves provided.",
        ],
        [
          "Open budget forum",
          4,
          2,
          1,
          1,
          60,
          9,
          5,
          "Bring local ideas and discuss the trade-offs in the current budget.",
        ],
        [
          "Designing accessible streets",
          5,
          4,
          3,
          2,
          32,
          5,
          1,
          "Review local routes and propose step-free access improvements.",
        ],
      ].map(
        (
          [title, i, days, picture, hours, capacity, role, team, notes],
          index,
        ) => ({
          id: "ev-" + index,
          title: String(title),
          area: areas[Number(i)],
          at: sat + Number(days) * 86400000 + (index === 1 ? 3600000 : 0),
          hours: +hours,
          capacity: +capacity,
          organiser: name + " " + groups[+team].title,
          skills: "Open to all · orientation on site",
          role: roles[+role],
          picture: +picture,
          team: +team,
          notes: String(notes),
          kind: index < 4 ? "Service" : "Meetup",
        }),
      )
    : [];
  return {
    people: {},
    events,
    mail: [],
    entries: [],
    challenges: [],
    checks: {},
    digests: {},
    phoneFeedback: [],
    funds: {},
  };
}

// Legacy picture IDs are shared by saved projects, groups and events.
// Columns correspond to Chennai, Mumbai, Bengaluru, Kolkata and Delhi.
const cityPictures: Record<number, number[]> = {
  1: [107,220,307,407,504],
  2: [101,201,301,401,501],
  3: [144,224,324,419,524],
  4: [134,218,304,431,518],
  5: [141,217,311,418,511],
  6: [126,226,326,426,526],
  7: [145,203,312,406,503],
  12: [108,208,308,408,521],
  13: [121,205,321,421,514],
  14: [154,223,323,423,523],
  15: [125,225,329,425,525],
  16: [113,213,313,413,513],
  19: [139,228,335,428,528],
  22: [122,222,322,409,509],
  26: [143,234,310,416,510],
};
export function cityPhoto(city: City, id?: number) {
  if (!id) return id;
  const column = ["chennai", "mumbai", "bengaluru", "kolkata", "delhi"].indexOf(city);
  return cityPictures[id]?.[column] ?? id;
}
