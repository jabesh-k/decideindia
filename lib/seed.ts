import {
  type Project,
  type Thread,
  type Comment,
  wardFor,
  point,
} from "./model";
import { readFileSync } from "node:fs";
import { cities, type City } from "./cities";
import { places } from "./model";
export const geo = () =>
  JSON.parse(readFileSync(process.cwd() + "/public/Wards.geojson", "utf8"));
// Illustrative ideas. The images are reference photography, not documentation of these sites.
const ideas: [
  string,
  string,
  string,
  number,
  number,
  number,
  string,
  string,
][] = [
  [
    "Neighbourhood park revitalisation",
    "அக்கம்பக்கப் பூங்கா சீரமைப்பு",
    "Anna Nagar",
    0,
    35,
    7,
    "Families need more shaded places to walk and rest in the afternoon.",
    "Repair the walking loop, plant native shade trees and add accessible benches near the play area.",
  ],
  [
    "Safer streets for pedestrians",
    "பாதசாரிகளுக்குப் பாதுகாப்பான சாலைகள்",
    "George Town",
    3,
    65,
    1,
    "Pedestrians share narrow market lanes with deliveries and traffic.",
    "Create continuous pavements, raised crossings and timed delivery bays along the market street.",
  ],
  [
    "Community library & study centre",
    "சமூக நூலகம் மற்றும் படிப்பு மையம்",
    "Ambattur",
    2,
    25,
    12,
    "Students need a quiet place to study after school without paying for private study rooms.",
    "Convert a community hall into a lending library with 60 study desks, Tamil books and free Wi-Fi.",
  ],
  [
    "Lake restoration & walking track",
    "ஏரி சீரமைப்பும் நடைபாதையும்",
    "Velachery",
    1,
    120,
    22,
    "Residents want a cleaner lake edge and a continuous safe place to walk.",
    "Survey outfalls, restore wetland plants and build a permeable walking path outside the floodplain.",
  ],
  [
    "Community basketball court",
    "சமூகக் கூடைப்பந்து மைதானம்",
    "Perambur",
    4,
    18,
    14,
    "Local students have limited access to public courts outside school hours.",
    "Resurface the court, install two adjustable hoops and mark accessible viewing spaces.",
  ],
  [
    "Protected cycling corridor",
    "பாதுகாப்பான மிதிவண்டிப் பாதை",
    "Adyar",
    3,
    80,
    3,
    "Short journeys by bicycle are difficult alongside fast traffic.",
    "Build a separated two-kilometre cycle lane with protected junctions and secure parking.",
  ],
  [
    "Solar-powered street lighting",
    "சூரிய ஆற்றல் தெருவிளக்குகள்",
    "T. Nagar",
    5,
    32,
    15,
    "Dark stretches near bus stops make the walk home uncomfortable.",
    "Install shielded solar lamps along walking routes and publish a maintenance schedule.",
  ],
  [
    "Rainwater harvesting network",
    "மழைநீர் சேகரிப்பு",
    "Porur",
    1,
    45,
    6,
    "Public buildings discharge roof runoff onto busy footpaths during rain.",
    "Install silt traps, recharge wells and inspection points at ten public buildings.",
  ],
  [
    "Accessible public toilets",
    "மாற்றுத்திறனாளிகளுக்கான கழிப்பிடங்கள்",
    "Marina Beach",
    6,
    22,
    22,
    "Beach visitors need accessible facilities along the promenade.",
    "Add step-free toilets, clear signs and staffed maintenance at two entrances.",
  ],
  [
    "Waste segregation centre",
    "கழிவுப் பிரிப்பு மையம்",
    "Guindy",
    0,
    40,
    19,
    "Households need an easier way to drop off sorted dry waste.",
    "Create a staffed collection centre for paper, metal, plastic and e-waste with weekly collections.",
  ],
  [
    "Public drinking water stations",
    "பொது குடிநீர் நிலையங்கள்",
    "Mylapore",
    1,
    15,
    1,
    "Shoppers and street vendors have few places to refill water bottles.",
    "Provide five accessible refill stations with public test results and service logs.",
  ],
  [
    "Senior recreation centre",
    "முதியோர் பொழுதுபோக்கு மையம்",
    "Besant Nagar",
    6,
    28,
    5,
    "Older residents need a place to meet away from traffic and heat.",
    "Adapt an existing room for indoor games, gentle exercise and community meetings.",
  ],
  [
    "Flood-resilient footpaths",
    "வெள்ளத்தால் பாதிக்காத நடைபாதைகள்",
    "Madipakkam",
    3,
    65,
    6,
    "Monsoon water regularly cuts off walking routes to local bus stops.",
    "Raise low points, align drainage inlets and provide accessible crossings.",
  ],
  [
    "Free Wi-Fi & digital learning hub",
    "இலவச இணையக் கற்றல் மையம்",
    "Egmore",
    2,
    24,
    13,
    "Job applicants need reliable access to computers and online services.",
    "Provide shared workstations, free Wi-Fi and digital literacy sessions twice a week.",
  ],
  [
    "Urban community garden",
    "சமூக நகர்ப்புறத் தோட்டம்",
    "Nungambakkam",
    0,
    16,
    7,
    "Children have limited opportunities to learn about growing vegetables.",
    "Build raised garden beds and a compost station with volunteer-led gardening classes.",
  ],
  [
    "Step-free bus shelters",
    "படிக்கட்டில்லா பேருந்து நிழற்குடைகள்",
    "Thiruvanmiyur",
    3,
    50,
    3,
    "Waiting passengers face sun and rain without adequate seating.",
    "Upgrade four stops with shade, seating and level wheelchair boarding areas.",
  ],
  [
    "Clock tower walking loop",
    "கோபுர நடைப்பாதை",
    "Anna Nagar",
    0,
    30,
    5,
    "Visitors need an accessible route around the tower gardens.",
    "Restore paths, add shade and provide tactile signage on the park loop.",
  ],
  [
    "Station wayfinding signs",
    "ரயில் நிலைய வழிகாட்டிகள்",
    "Chennai Central",
    3,
    19,
    2,
    "First-time visitors find it difficult to locate connecting buses.",
    "Install bilingual signs indicating walking times, accessible routes and nearby bus stops.",
  ],
  [
    "Mobile lending library",
    "நடமாடும் நூலகம்",
    "Manali",
    2,
    20,
    12,
    "Young readers live far from permanent lending facilities.",
    "Run a mobile library on a weekly route with books in Tamil and English.",
  ],
  [
    "Flood warning boards",
    "வெள்ள எச்சரிக்கை பலகைகள்",
    "Kolathur",
    5,
    14,
    6,
    "Low crossings need clear warnings during heavy rain.",
    "Add water-level indicators and signed detours at vulnerable road crossings.",
  ],
  [
    "Neighbourhood repair café",
    "பழுதுபார்க்கும் சமூக மையம்",
    "Royapuram",
    6,
    9,
    19,
    "Household items are discarded when simple repairs might extend their life.",
    "Set up a weekend repair workshop with trained volunteers and tool lending.",
  ],
  [
    "Public reading room",
    "பொது வாசிப்பு அறை",
    "Triplicane",
    2,
    17,
    13,
    "Shift workers need a quiet space to read newspapers and study in the evening.",
    "Extend the public reading room with task lights, newspapers and accessible desks.",
  ],
  [
    "Market recycling points",
    "சந்தை மறுசுழற்சி நிலையங்கள்",
    "Kotturpuram",
    0,
    12,
    19,
    "Market packaging currently ends up mixed with food waste.",
    "Install separate staffed recycling points with bilingual instructions and daily removal.",
  ],
  [
    "School crossing upgrades",
    "பள்ளி அருகே பாதுகாப்பான கடவைகள்",
    "Kodambakkam",
    5,
    26,
    3,
    "School gates are crowded with vehicles at opening and closing times.",
    "Introduce raised crossings, clear sight lines and pedestrian waiting areas.",
  ],
  [
    "Sports equipment library",
    "விளையாட்டுப் பொருட்கள் நூலகம்",
    "Ashok Nagar",
    4,
    11,
    26,
    "Buying equipment can keep young people out of organised sport.",
    "Launch free equipment lending at the playground and train local coaches.",
  ],
  [
    "Bicycle stands near transit",
    "மிதிவண்டி நிறுத்தங்கள்",
    "Tondiarpet",
    3,
    8,
    16,
    "Commuters lack secure bicycle parking near transit stops.",
    "Install covered, frame-lockable bicycle stands at high-use stops.",
  ],
  [
    "Shaded rest areas",
    "நிழலுடன் ஓய்விடங்கள்",
    "Sholinganallur",
    0,
    36,
    7,
    "Summer temperatures make long walks difficult for residents.",
    "Plant shade trees and place water points and seats along a public walking route.",
  ],
  [
    "Civic information counter",
    "மக்கள் தகவல் மையம்",
    "Chennai Central",
    6,
    12,
    4,
    "Residents need help navigating municipal applications and forms.",
    "Pilot a bilingual information counter with step-free access and printed guidance.",
  ],
  [
    "Coastal clean-up stations",
    "கடற்கரை தூய்மை நிலையங்கள்",
    "Thiruvottiyur",
    1,
    21,
    22,
    "Plastic litter collects near shoreline access points.",
    "Provide collection equipment and organise regular supervised beach clean-ups.",
  ],
  [
    "After-school sports programme",
    "பள்ளிக்குப் பின் விளையாட்டுப் பயிற்சி",
    "Valasaravakkam",
    4,
    14,
    14,
    "Students need affordable access to supervised sport close to home.",
    "Offer weekly coached basketball sessions on existing community courts.",
  ],
];
export function seed(now: number, city: City = "chennai") {
  const data = city === "chennai" ? geo() : null;
  const authors = [
    "Meera S.",
    "Karthik R.",
    "Nila K.",
    "Arun V.",
    "Priya S.",
    "Fathima A.",
  ];
  const local = Object.keys(places(city));
  const cityIdeas = city === "chennai" ? ideas : ideas.slice(0, 10);
  const specials: Record<string, string[]> = {
    mumbai: [
      "Shaded promenade",
      "Safer station approaches",
      "Community reading room",
      "Restore Powai lake trails",
    ],
    bengaluru: [
      "Neighbourhood tree canopy",
      "Walkable shopping streets",
      "Extended library hours",
      "Revive Ulsoor Lake",
    ],
    kolkata: [
      "Restore pocket parks",
      "Heritage walking route",
      "College Street reading room",
      "Lake path restoration",
    ],
    delhi: [
      "Cooler public gardens",
      "Safe lanes in Old Delhi",
      "Free study centre",
      "Restore the lake edge",
    ],
  };
  const projects: Project[] = cityIdeas.map(
    ([title, t, area, cat, cost, photo, need, plan], i) => {
      if (city !== "chennai") {
        area = local[i];
        title = specials[city][i] || title;
        plan = plan
          .replace("Tamil books", "local language books")
          .replace("Beach", "Park");
        if (i === 8) {
          need = "People need accessible facilities near busy stops.";
          plan =
            "Install step-free toilets with signs and staffed maintenance.";
        }
        if (i === 5) photo = 16;
        if (i === 7) photo = 22;
        if (i === 0) {
          need =
            "People walking in " + area + " need respite from afternoon heat.";
          plan =
            "Survey shade along public paths in " +
            area +
            " and add benches, drinking water and native trees.";
        }
        if (i === 1) {
          need =
            "People in " +
            area +
            " have trouble crossing busy lanes at peak times.";
          plan =
            "Co-design wider paths and raised crossings with residents and street vendors at " +
            area +
            ".";
        }
        if (i === 2 && city === "bengaluru") {
          need =
            "Students and workers cannot use the library before closing time.";
          plan =
            "Trial longer evening opening hours, staff shifts and accessible lighting for three months.";
        }
        if (i === 3) {
          need =
            "Seasonal flooding and litter limit access to the water in " +
            area +
            ".";
          plan =
            "Map outfalls in " +
            area +
            ", protect nesting areas and create an accessible lakeside walking loop.";
        }
        if (i === 8) photo = 16;
      } else if (i < 3) {
        title = [
          "Anna Nagar park renewal",
          "Safer market streets",
          "Community study centre",
        ][i];
      }
      const at = now - (60 - i) * 86400000,
        loc = point(area, city);
      if (i === 16 || i === 27) loc.lng -= 0.004;
      return {
        title,
        ta: [t],
        area,
        cat,
        cost: cost * 100000,
        photo,
        need,
        plan,
        ...loc,
        ...(data ? wardFor(loc, data) : {}),
        id: cities[city].code + "-2027-" + String(i + 1).padStart(6, "0"),
        at,
        author: authors[i % 6],
        files: [],
        phase:
          i < (data ? 24 : 6)
            ? "ballot"
            : i < (data ? 28 : 8)
              ? "discussion"
              : i === (data ? 28 : 8)
                ? "selected"
                : "ready",
        history: [
          { at, text: "Published for discussion" },
          {
            at: at + 86400000,
            text:
              i < (data ? 24 : 6)
                ? "Reviewed and included in the demo ballot"
                : i === (data ? 28 : 8)
                  ? "Prior pilot · selected for funding"
                  : i === (data ? 29 : 9)
                    ? "Approved for next round"
                    : "Community review opened",
          },
        ],
        spent: i === (data ? 28 : 8) ? 630000 : 0,
        progress: i === (data ? 28 : 8) ? 30 : 0,
      };
    },
  );
  const threads: Thread[] = [
    {
      title: "Which roads need safer crossings first?",
      text: "Share a junction and the time of day when crossing is most difficult. What change would help?",
      category: "Transport",
      options: ["Raised crossings", "Longer signals", "Refuge islands"],
    },
    {
      title: "How can we keep lake paths accessible during the monsoon?",
      text: "The walking track should work for wheelchair users too. Which design details should the review team include?",
      category: "Water",
    },
    {
      title: "Could libraries stay open later during exams?",
      text: "Would evening opening hours or Sunday study sessions be more useful to your family?",
      category: "Education",
      options: ["Weekday evenings", "Sundays", "Both"],
    },
    {
      title: "Where should " + cities[city].name + " plant more shade trees?",
      text: "Tell us about a route you walk in the heat. Please name public landmarks only.",
      category: "Parks & nature",
    },
  ].map((x, i) => ({
    ...x,
    team: [1, 3, 2, 0][i],
    id: "forum-" + i,
    at: now - (i + 2) * 86400000,
    author: authors[i + 1],
  }));
  const comments: Comment[] = [];
  const examples = [
    [
      "Could the paths have a smooth surface for wheelchairs?",
      "Please retain the old trees along the walking loop.",
      "A bench near the play area would help grandparents.",
    ],
    [
      "Please keep access clear for street vendors.",
      "Morning deliveries could use a separate time window.",
    ],
    [
      "A good selection of regional non-fiction would help.",
      "Can the library stay open until 9 pm during exams?",
    ],
    ["The design should include a buffer around nesting areas."],
    ["Can we reserve a weekly session for beginners?"],
    ["I would use this route to reach the bus stop."],
    [
      "The turn near the school gate gets busy around 8 am.",
      "A longer signal would help older residents cross safely.",
    ],
    ["A firm surface with gentle slopes would work in the rain."],
    ["Sundays work best for my study group."],
    ["There is very little shade between the bus stop and the market."],
  ];
  [...projects.slice(0, 6), ...threads].forEach((x, i) =>
    examples[i].forEach((text, j) =>
      comments.push({
        topic: x.id,
        id: "reply-" + i + "-" + j,
        text,
        kind: "idea",
        author: authors[(i + 2 + j) % 6],
        parent: "",
        at: now - 7200000 * (8 - j),
      }),
    ),
  );
  return { projects, threads, comments };
}
