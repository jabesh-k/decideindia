import { languageOptions, phoneText } from "./phone-text";
import { localText } from "./ta";
import { randomInt, createHmac } from "node:crypto";
import { Invalid, mutate, key, type State, type Actor } from "./engine";
import { closed, titleOf, spent, short, type Votes } from "./model";
import { cities, cityIds, type City } from "./cities";
import { hub } from "./network";
import type { World } from "./world";
const briefText = (x: string, length: number) => x.slice(0, length);

export type Channel = "sms" | "ivr";
type Stage =
  "lang" | "pin" | "menu" | "project" | "amount" | "review" | "confirm" | "end";
type Call = {
  uid: string;
  cycle: number;
  prior: string;
  phone: string;
  ta: boolean;
  language?: number;
  stage: Stage;
  votes: Votes;
  pos: number;
  review: number;
  until: number;
  errors: number;
};
type Prompt = { text: string; lang: string; done: boolean; receipt?: string };
export type PhoneState = {
  codes: Record<
    string,
    {
      hash: string;
      expires: number;
      uid: string;
      round: number;
      attempts?: number;
    }
  >;
  sessions: Record<string, Call>;
  events: Record<string, { until: number; result: Prompt }>;
};
const secret = () => process.env.DC_GATEWAY_SECRET || "";
const hash = (value: string) =>
  createHmac("sha256", secret()).update(value).digest("hex");
const validate = (f: boolean, msg: string) => {
  if (!f) throw new Invalid(msg);
};
export function issueAccess(
  s: State,
  a: Actor,
  uid: string,
  number: string,
  consent: boolean,
  now = Date.now(),
) {
  const person = s.users[uid],
    issuer = s.users[a.id];
  if (
    !issuer ||
    issuer.disable ||
    !(a.admin || issuer.role === "admin" || a.id === uid)
  )
    throw new Invalid("Admin access required.", 403);
  validate(
    secret().length >= 32 &&
      /^\+[1-9]\d{7,14}$/.test(process.env.DC_PHONE_NUMBER || ""),
    "Phone service is offline.",
  );
  validate(
    !!person?.eligible &&
      (s.demo || !!person.rosterHash) &&
      !person.disable &&
      !closed(s.round, now) &&
      consent,
    "Check eligibility, consent and deadline.",
  );
  validate(
    /^\+[1-9]\d{7,14}$/.test(number),
    "Enter a number with country code.",
  );
  const pb = phoneBook(s, now),
    pin = String(randomInt(10000000, 100000000)),
    phone = hash("phone:" + number);
  for (const [k, c] of Object.entries(pb.codes))
    if (c.uid === uid || c.hash === phone) delete pb.codes[k];
  for (const [k, c] of Object.entries(pb.sessions))
    if (c.uid === uid || c.phone === phone) delete pb.sessions[k];
  pb.codes[hash("pin:" + phone + pin)] = {
    hash: phone,
    expires: now + 15 * 60000,
    uid,
    round: s.round.start,
  };
  s.audit.unshift({
    at: now,
    text: issuer.name + " · Phone access issued",
    link: "",
  });
  return pin;
}
function phoneBook(s: State, now: number): PhoneState {
  const book: PhoneState = (s.telephony ??= {
    sessions: {},
    codes: {},
    events: {},
  });
  for (const [k, x] of Object.entries(book.sessions))
    if (x.until < now) delete book.sessions[k];
  for (const [k, x] of Object.entries(book.events))
    if (x.until < now) delete book.events[k];
  for (const [k, x] of Object.entries(book.codes))
    if (x.expires < now) delete book.codes[k];
  return book;
}
export type Incoming = {
  channel: Channel;
  sender: string;
  session: string;
  event: string;
  input: string;
};
export function converse(
  s: State,
  request: Incoming,
  now = Date.now(),
  demoActor?: Actor,
): Prompt {
  const { channel, sender, session, event } = request,
    sim = !!demoActor,
    voice = channel === "ivr";
  if (
    sim &&
    (!s.demo ||
      !demoActor.id ||
      !s.users[demoActor.id]?.eligible ||
      s.users[demoActor.id].disable)
  )
    throw new Invalid("Simulation needs an eligible demo account.", 403);
  const pb = phoneBook(s, now),
    phone = hash(sim ? "demo:" + demoActor!.id : "phone:" + sender),
    sid = hash([channel, phone, session].join(":")),
    eid = hash(sid + "|" + event);
  if (pb.events[eid]) return pb.events[eid].result;
  const input = request.input.trim().toUpperCase().replace(/#$/, "");
  let c = pb.sessions[sid],
    r = s.round;
  const start = !c || input === "START" || input === "BEGIN";
  if (start) {
    c = pb.sessions[sid] = {
      uid: "",
      phone,
      stage: "lang",
      cycle: r.start,
      ta: false,
      pos: 0,
      review: 0,
      errors: 0,
      prior: "",
      votes: {},
      until: now + 15 * 60000,
    };
  }
  const T = (en: string, ta: string) =>
    c.ta ? ta : phoneText(en, c.language || 1);
  function send(text: string, end = false, receipt?: string): Prompt {
    const result = {
      text,
      done: end,
      lang: ["", "en-IN", "ta-IN", "hi-IN", "mr-IN", "kn-IN", "bn-IN"][
        c.language || 1
      ],
      receipt,
    };
    pb.events[eid] = { until: now + 10 * 60000, result };
    if (end) delete pb.sessions[sid];
    return result;
  }
  const quit = () =>
    send(T("Session ended. No changes.", "அமர்வு முடிந்தது. மாற்றமில்லை."), true);
  if (["STOP", "CANCEL", "EXIT"].includes(input)) return quit();
  if (c.cycle !== r.start || closed(r, now) || !r.ids.length)
    return send("Ballot unavailable. வாக்களிப்பு கிடைக்கவில்லை.", true);
  if (start)
    return send(
      "Decide India. " +
        cities[s.city].name +
        ". " +
        languageOptions +
        (voice ? " End with #. எண் கொடுத்து # அழுத்தவும்." : ""),
    );
  const project = () => s.projects.find((p) => p.id === r.ids[c.pos])!;
  function load(uid: string) {
    const b = s.ballots[key(s, uid)];
    c.uid = uid;
    c.prior = b?.receipt || "";
    c.votes = { ...b?.votes };
    c.stage = "menu";
  }
  function canVote() {
    return (
      !!s.users[c.uid]?.eligible &&
      (s.demo || !!s.users[c.uid].rosterHash) &&
      !s.users[c.uid].disable
    );
  }
  if (c.uid && !canVote()) return quit();
  const picks = () => r.ids.filter((id) => c.votes[id]);
  const mode: string = s.demo ? "demo" : "consultation";
  const status = () =>
    mode === "demo"
      ? T("Demo", "பயிற்சி")
      : mode === "binding"
        ? T("Authorised ballot", "அங்கீகரிக்கப்பட்ட வாக்கு")
        : T("Advisory", "ஆலோசனை");
  function prompt(): string {
    switch (c.stage) {
      case "lang":
        return languageOptions;
      case "pin":
        return (
          status() +
          T(
            ". Enter your one-use 8 digit code. 0 exit.",
            ". 8 இலக்க ஒருமுறை குறியீட்டை இடவும். 0 வெளியேறு.",
          )
        );
      case "menu":
        return (
          status() +
          " · " +
          (100 - spent(c.votes)) +
          T(
            " credits left. 1 projects, 2 rules, 3 review, 4 clear draft, 5 help, 0 exit.",
            " புள்ளிகள் மீதம். 1 திட்டங்கள், 2 விதிகள், 3 சரிபார், 4 வரைவை அழி, 5 உதவி, 0 வெளியேறு.",
          )
        );
      case "project": {
        const p = project();
        return (
          c.pos +
          1 +
          "/" +
          r.ids.length +
          " " +
          titleOf(p, c.ta) +
          " · " +
          p.area +
          " · " +
          short(p.cost, c.ta) +
          ". " +
          (c.votes[p.id] || 0) +
          T(
            " votes. 1 edit, 2 next, 3 back, 4 details, 0 menu.",
            " வாக்குகள். 1 மாற்று, 2 அடுத்து, 3 முன், 4 விவரம், 0 பட்டியல்.",
          )
        );
      }
      case "amount":
        return T(
          "Enter votes 0 to 10. 0 removes. 3 costs 9. 8 costs 64. 99 back.",
          "0 முதல் 10 வரை வாக்குகள். 0 நீக்கு. 3க்கு 9 புள்ளி. 8க்கு 64. 99 திரும்பு.",
        );
      case "review": {
        const id = picks()[c.review],
          n = c.votes[id];
        return (
          titleOf(
            s.projects.find((p) => p.id === id)!,
            c.ta,
          ) +
          " · " +
          n +
          T(" votes, ", " வாக்கு, ") +
          n * n +
          T(" credits. 1 continue, 0 menu.", " புள்ளிகள். 1 தொடர, 0 பட்டியல்.")
        );
      }
      case "confirm":
        return (
          status() +
          " · " +
          spent(c.votes) +
          "/100. " +
          (!picks().length
            ? T("Withdraw ballot?", "வாக்கைத் திரும்பப் பெறவா?")
            : c.prior
              ? T("Replace ballot?", "வாக்கை மாற்றவா?")
              : T("Submit ballot?", "வாக்கைச் சமர்ப்பிக்கவா?")) +
          T(" 1 confirm, 0 menu.", " 1 உறுதி, 0 பட்டியல்.")
        );
      default:
        return "";
    }
  }
  function bad(reason = "") {
    if (++c.errors >= 3) return quit();
    return send(
      (reason || T("Invalid choice.", "தவறான தேர்வு.")) + " " + prompt(),
    );
  }
  if (input === "REPEAT" || input === "*" || !input) return send(prompt());
  switch (c.stage) {
    case "lang":
      if (!/^[1-6]$/.test(input)) return bad();
      c.language = Number(input);
      c.ta = input === "2";
      if (sim) load(demoActor!.id);
      else c.stage = "pin";
      break;
    case "pin": {
      if (input === "0") return quit();
      const k = hash("pin:" + phone + input),
        code = pb.codes[k];
      if (!code || code.hash !== phone || code.round !== r.start) {
        for (const [id, pending] of Object.entries(pb.codes))
          if (pending.hash === phone) {
            pending.attempts = (pending.attempts || 0) + 1;
            if (pending.attempts >= 5) delete pb.codes[id];
          }
        return bad();
      }
      delete pb.codes[k];
      load(code.uid);
      if (!canVote()) return quit();
      break;
    }
    case "menu":
      if (input === "0") return quit();
      if (input === "1") c.stage = "project";
      else if (input === "2")
        return send(
          T(
            "100 credits. Pay votes squared per project. 8 and 6 use all 100. Only your latest confirmed ballot counts.",
            "100 புள்ளிகள். ஒவ்வொரு திட்டத்திற்கும் வாக்குகளின் வர்க்கமே செலவு. 8 மற்றும் 6 வாக்குகள் 100 புள்ளிகள். கடைசி உறுதி மட்டுமே செல்லும்.",
          ) +
            " " +
            prompt(),
        );
      else if (input === "3") {
        if (!picks().length && !c.prior)
          return bad(
            T("Choose a project first.", "முதலில் திட்டத்தைத் தேர்ந்தெடுக்கவும்."),
          );
        c.review = 0;
        c.stage = picks().length ? "review" : "confirm";
      } else if (input === "4") c.votes = {};
      else if (input === "5")
        return send(
          T(
            "Ask the workshop facilitator for help. Repeat with *. ",
            "பயிற்சி உதவியாளரை அணுகவும். மீண்டும் கேட்க *. ",
          ) + prompt(),
        );
      else return bad();
      break;
    case "project":
      if (input === "0") c.stage = "menu";
      else if (input === "1") c.stage = "amount";
      else if (input === "2" || input === "3")
        c.pos =
          (c.pos + (input === "2" ? 1 : -1) + r.ids.length) % r.ids.length;
      else if (input === "4")
        return send(
          briefText(
            (c.ta && project().ta?.[2]) ||
              localText(project().plan, c.ta && s.demo),
            240,
          ) +
            " " +
            prompt(),
        );
      else return bad();
      break;
    case "amount": {
      if (input !== "99") {
        if (!/^(?:[0-9]|10)$/.test(input)) return bad();
        const v = { ...c.votes, [project().id]: Number(input) };
        if (!Number(input)) delete v[project().id];
        if (spent(v) > 100)
          return bad(T("Over 100 credits.", "100 புள்ளிகளுக்கு மேல்."));
        c.votes = v;
      }
      c.stage = "project";
      break;
    }
    case "review":
      if (input === "0") c.stage = "menu";
      else if (input === "1") {
        if (++c.review === picks().length) c.stage = "confirm";
      } else return bad();
      break;
    case "confirm":
      if (input === "0") {
        c.stage = "menu";
        break;
      }
      if (input !== "1") return bad();
      if ((s.ballots[key(s, c.uid)]?.receipt || "") !== c.prior)
        return send(
          T("Ballot changed. Start again.", "வாக்கு மாறியது. மீண்டும் தொடங்கவும்."),
          true,
        );
      const receipt = mutate(
        s,
        { id: c.uid, admin: false },
        {
          action: "vote",
          stamp: String(c.cycle),
          receipt: c.prior,
          votes: c.votes,
        },
        now,
        [],
      );
      return send(
        (picks().length
          ? T("Ballot saved. ", "வாக்கு பதிவானது. ")
          : T("Withdrawn. ", "திரும்பப் பெறப்பட்டது. ")) +
          T("Reference ", "குறியீடு ") +
          receipt.slice(0, 8).toUpperCase().split("").join(" "),
        true,
        receipt,
      );
  }
  c.errors = 0;
  return send(prompt());
}
// The provider must authenticate inbound callers before forwarding events.
// Only the opaque keyed digest is retained for routing. Public feedback never casts a ballot.
type Route = {
  until: number;
  city?: City;
  page: "pick" | "home" | "project" | "rate" | "vote";
  index: number;
};
export type Routing = {
  rows: Record<string, Route>;
  events: Record<string, { until: number; out: Prompt }>;
};
export function receive(w: World, x: Incoming, now = Date.now()): Prompt {
  const routing = (w.chennai.routing ??= { rows: {}, events: {} } as Routing);
  for (const dict of [routing.rows, routing.events])
    for (const [k, v] of Object.entries(dict))
      if (v.until < now) delete dict[k];
  const key = hash("route:" + x.channel + x.sender + x.session),
    event = hash(key + ":" + x.event);
  if (routing.events[event]) return routing.events[event].out;
  const q = x.input.trim().replace(/#$/, ""),
    until = now + 15 * 60000;
  const start = !routing.rows[key] || /^START$/i.test(q);
  if (start) routing.rows[key] = { page: "pick", index: 0, until };
  const r = routing.rows[key];
  const reply = (out: Prompt) => {
    routing.events[event] = { until, out };
    if (out.done) delete routing.rows[key];
    return out;
  };
  const send = (text: string, done = false) =>
    reply({ text, lang: "en-IN", done });
  if (/^(STOP|EXIT|CANCEL)$/i.test(q)) {
    if (r.page === "vote" && r.city) converse(w[r.city], x, now);
    return send("Session ended.", true);
  }
  if (start || r.page === "pick") {
    if (start || !/^[1-5]$/.test(q))
      return send(
        "Decide India. 1 Chennai, 2 Mumbai, 3 Bengaluru, 4 Kolkata, 5 Delhi." +
          (x.channel === "ivr" ? " End each answer with #." : ""),
      );
    r.city = cityIds[+q - 1];
    r.page = "home";
  } else if (r.city) {
    const s = w[r.city],
      h = hub(s),
      list = s.projects.slice().sort((a, b) => a.id.localeCompare(b.id));
    if (r.page === "vote") return reply(converse(s, x, now));
    if (r.page === "home") {
      if (q === "1" && list.length) r.page = "project";
      else if (q === "2") {
        h.phoneFeedback.unshift({
          at: now,
          text: "Volunteer interest · " + x.channel,
        });
        const next = h.events
          .filter((e) => e.at > now && e.kind === "Service")
          .sort((a, b) => a.at - b.at)[0];
        return send(
          "Interest counted anonymously. " +
            (next
              ? next.title +
                ", " +
                next.area +
                ", " +
                new Date(next.at).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })
              : "No upcoming shifts.") +
            " 0 exit.",
        );
      } else if (q === "3") {
        r.page = "vote";
        return reply(converse(s, { ...x, input: "START" }, now));
      } else if (q === "0") return send("Goodbye.", true);
    } else if (r.page === "project") {
      if (q === "0") r.page = "home";
      else if (q === "1") r.index = (r.index + 1) % list.length;
      else if (q === "2") {
        r.page = "rate";
        return send("Feedback only. 1 support, 2 concern, 0 cancel.");
      }
    } else if (r.page === "rate") {
      if (["1", "2"].includes(q))
        h.phoneFeedback.unshift({
          at: now,
          text:
            list[r.index]?.id +
            " · " +
            (q === "1" ? "Support" : "Concern") +
            " · " +
            x.channel,
        });
      r.page = "project";
    }
    if (r.page === "project") {
      const p = list[r.index];
      return send(
        p.title +
          " · " +
          p.area +
          " · " +
          p.phase +
          ". " +
          p.progress +
          "%. 1 next, 2 feedback, 0 menu.",
      );
    }
  }
  return send(
    cities[r.city!].name +
      ". 1 project updates, 2 register anonymous volunteer interest, 3 vote with a code, 0 exit.",
  );
}
