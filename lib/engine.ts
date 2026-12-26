import { createHash } from "node:crypto";
import { cities, groups, type City, type Hub } from "./cities";
import { social, actionHub, initPerson, erasePerson } from "./network";
import { z } from "zod";
import {
  type View,
  type Round,
  type Archive,
  type Project,
  type Profile,
  type Votes,
  type Comment,
  type Thread,
  type Notice,
  type Report,
  type Idea,
  type Attachment,
  spent,
  closed,
  allocate,
  issue,
  spam,
  wardFor,
  validPoint,
} from "./model";
import { geo, seed } from "./seed";
export class Invalid extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
function check(v: unknown, m = "Invalid request", status = 400): asserts v {
  if (!v) throw new Invalid(m, status);
}
const field = (min = 1, max = 1200) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine(
      (s) => !spam(s),
      "Remove links, personal details or repeated text.",
    );
const coord = z.object({ lat: z.number(), lng: z.number() });
const draft = coord.extend({
  title: z.string().max(110),
  need: z.string().max(1500),
  plan: z.string().max(1500),
  cat: z.number().int(),
  area: z.string().max(60),
  cost: z.number().int(),
  people: z.number().int().nonnegative().max(50000000).optional(),
  benefit: z.string().max(500).optional(),
  months: z.number().int().min(0).max(120).optional(),
  maintenance: z.number().int().min(0).max(1e8).optional(),
  items: z
    .array(
      z.object({
        name: z.string().max(80),
        qty: z.number().int().min(0).max(1e6),
        rate: z.number().int().min(0).max(1e8),
      }),
    )
    .max(20)
    .optional(),
  polygon: z.array(coord).max(60).optional(),
  citywide: z.boolean().optional(),
  reportedWard: z.number().int().min(1).max(9999).optional(),
});
type Person = Profile & {
  rosterHash?: string;
  id: string;
  own: string[];
  draft?: Idea;
  events: Notice[];
  times: number[];
};
type Ballot = { votes: Votes; receipt: string; at: number; cycle: number };
export type State = {
  routing?: import("./phone").Routing;
  city: City;
  hub?: Hub;
  retiredRefs?: Record<string, number>;
  telephony?: import("./phone").PhoneState;
  projects: Project[];
  threads: Thread[];
  comments: Comment[];
  reports: Report[];
  users: Record<string, Person>;
  ballots: Record<string, Ballot>;
  round: Round;
  archives: Archive[];
  audit: Notice[];
  announcement: string;
  demo: boolean;
};
export type Actor = { id: string; admin: boolean; campus?: string };
export function initial(
  demo = true,
  now = Date.now(),
  city: City = "chennai",
): State {
  const content = demo
    ? seed(now, city)
    : { projects: [], threads: [], comments: [] };
  const round = {
    name: cities[city].name + (demo ? " 2027" : " consultation"),
    start: now,
    budget: 100000000,
    deadline: now + 183 * 864e5,
    closed: !demo,
    ids: content.projects.filter((x) => x.phase === "ballot").map((p) => p.id),
  };
  return {
    ...content,
    city,
    users: {},
    reports: [],
    ballots: {},
    round,
    archives: [],
    audit: [],
    announcement: "",
    demo,
  };
}
export const key = (s: State, id: string) => s.round.start + "_" + id;
const current = (s: State) =>
  Object.values(s.ballots).filter((b) => b.cycle === s.round.start);
export function view(s: State, a: Actor, rev: number): View {
  const u = s.users[a.id];
  if (u?.disable) a = { ...a, admin: false };
  const b = s.ballots[key(s, a.id)],
    admin = a.admin || (!u?.disable && u?.role === "admin"),
    mod = admin || (!u?.disable && u?.role === "moderator"),
    users = Object.values(s.users),
    likes: Votes = {},
    pollCounts: View["pollCounts"] = {};
  const isClosed = closed(s.round),
    live = current(s);
  for (const t of s.threads)
    if (t.options)
      pollCounts[t.id] = t.options.map(
        (_, i) => users.filter((u) => u.polls[t.id] === i).length,
      );
  for (const member of users)
    for (const id of member.likes) likes[id] = (likes[id] || 0) + 1;
  const profile = u
    ? {
        name: u.name,
        area: u.area,
        saved: u.saved,
        follow: u.follow,
        likes: u.likes,
        polls: u.polls,
        role: admin
          ? ("admin" as const)
          : u.disable
            ? ("citizen" as const)
            : u.role,
        eligible: u.eligible && (s.demo || !!u.rosterHash),
        mail: u.mail,
        seen: u.seen,
        lang: u.lang,
        disable: u.disable,
      }
    : null;
  const threads = s.threads.filter((t) => !t.hidden || mod);
  const comments = s.comments
    .filter(
      (c) =>
        threads.some((t) => t.id === c.topic) ||
        s.projects.some((p) => p.id === c.topic),
    )
    .map((c) => (c.hidden && !mod ? { ...c, text: "", author: "" } : c));
  return {
    rev,
    city: s.city,
    social: { ...social(s, a, !!admin, !!mod), campus: a.campus },
    signed: !!a.id,
    uid: a.id,
    profile,
    admin,
    projects: s.projects,
    threads,
    comments,
    round: s.round,
    announcement: s.announcement,
    reports: mod ? s.reports : [],
    results: isClosed
      ? allocate(
          s.projects,
          s.round,
          live.map((b) => b.votes),
        )
      : [],
    archives: s.archives,
    votes: b?.votes || {},
    receipt: b?.receipt || "",
    own: u?.own || [],
    likes,
    pollCounts,
    voters: live.filter((b) => Object.keys(b.votes).length > 0).length,
    stamp: String(s.round.start),
    demo: s.demo,
    backend: process.env.DC_BACKEND || "local",
    memberCount: users.length,
    users: admin
      ? users.map(({ name, id, role, eligible, disable, rosterHash }) => ({
          rostered: !!rosterHash,
          name,
          id,
          role,
          eligible,
          disable,
        }))
      : [],
    audit: admin ? s.audit : [],
    notices: u?.events || [],
    draft: u?.draft,
    contact: process.env.DC_CONTACT || "",
    google: process.env.DC_GOOGLE_OAUTH === "true",
    phone: process.env.DC_PHONE_OTP === "true",
    ai: !!(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL),
  };
}
export function validateVotes(v: unknown, r: Round, now: number): Votes {
  check(!closed(r, now) && now >= r.start, "Voting is closed.");
  check(v && typeof v === "object" && !Array.isArray(v), "Invalid ballot.");
  const entries = Object.entries(v);
  check(
    entries.length <= 100 &&
      entries.every(
        ([id, n]) =>
          r.ids.includes(id) && Number.isInteger(n) && n > 0 && n <= 10,
      ),
    "Enter whole votes between 1 and 10 for eligible projects.",
  );
  const votes = Object.fromEntries(entries);
  check(spent(votes) <= 100, "This ballot exceeds 100 credits.");
  return votes;
}
export function mutate(
  s: State,
  a: Actor,
  input: unknown,
  now = Date.now(),
  files: Attachment[] = [],
) {
  const req = z.record(z.unknown()).parse(input),
    action = z.string().parse(req.action),
    id = typeof req.id === "string" ? req.id : "";
  check(a.id, "Sign in to participate.", 401);
  const p = s.projects.find((p) => p.id === id),
    t = s.threads.find((p) => p.id === id),
    c = s.comments.find((c) => c.id === id);
  const u = s.users[a.id];
  const admin = a.admin || u?.role === "admin",
    mod = admin || u?.role === "moderator",
    reviewer = admin || u?.role === "reviewer";
  check(!u?.disable, "This account has been suspended.", 403);
  if (action === "profile") {
    const name = field(2, 48).parse(req.name),
      area = field(2, 60).parse(req.area);
    s.users[a.id] = {
      ...(u || {
        id: a.id,
        role: "citizen",
        eligible: s.demo,
        own: [],
        times: [],
        events: [],
        saved: [],
        follow: [],
        polls: {},
        seen: 0,
        likes: [],
      }),
      name,
      area,
      lang: req.lang === "ta" ? "ta" : "en",
      mail: req.mail === true,
    };
    initPerson(s, a.id);
    return a.id;
  }
  check(u, "Complete your profile first.", 403);
  const notify = (msg: string, target: string, link: string, all = false) => {
    for (const person of Object.values(s.users))
      if (
        all ||
        (person.id !== a.id &&
          (person.own.includes(target) || person.follow.includes(target)))
      ) {
        person.events.unshift({ text: msg, link, at: now });
        person.events.length = Math.min(person.events.length, 100);
      }
  };
  const audit = (text: string) => {
    s.audit.unshift({ at: now, text: u.name + " · " + text, link: id });
  };
  const link = "/projects/" + id;
  if (
    [
      "proposal",
      "thread",
      "comment",
      "report",
      "connect",
      "mail",
      "evidence",
      "apply",
    ].includes(action)
  ) {
    u.times = u.times.filter((x) => x > now - 60000);
    check(u.times.length < 10, "Take a short break before posting again.", 429);
    u.times.push(now);
  }
  if (action === "delete") {
    for (const x of [...s.projects, ...s.comments, ...s.threads])
      if (u.own.includes(x.id)) x.author = "Former resident";
    if (u.rosterHash && s.ballots[key(s, a.id)])
      (s.retiredRefs ??= {})[u.rosterHash] = s.round.start;
    erasePerson(s, a.id);
    delete s.users[a.id];
    return "";
  }
  if (action === "seen") {
    u.seen = now;
    return "";
  }
  if (action === "draft") {
    u.draft = draft.parse(req.idea);
    return "";
  }
  if (action === "discard") {
    delete u.draft;
    return "";
  }
  if (action === "proposal") {
    const idea = draft.parse(req.idea);
    check(
      !id || (p && p.phase === "discussion" && u.own.includes(id)),
      "Only your own open proposals can be edited.",
    );
    const err = issue(
      idea,
      s.projects.filter((x) => x.id !== id),
      req.ta === true,
      s.city,
    );
    check(!err, err);
    if (idea.benefit) field(1, 500).parse(idea.benefit);
    if (idea.items?.length)
      check(
        idea.items.every(
          (i) => !spam(i.name) && i.name.trim() && i.qty > 0 && i.rate > 0,
        ) && idea.items.reduce((s, i) => s + i.qty * i.rate, 0) === idea.cost,
        "Check the item amounts.",
      );
    if (idea.polygon?.length)
      check(
        idea.polygon.length >= 3 &&
          idea.polygon.every((x) => validPoint(x, s.city)),
        "Draw at least three points inside the current city.",
      );
    const loc =
      idea.citywide || s.city !== "chennai"
        ? {
            ward: idea.citywide ? undefined : idea.reportedWard,
            zone: undefined,
          }
        : wardFor(idea, geo());
    const history = p
      ? [
          {
            at: now,
            text: "Proposal edited",
            before: draft.parse(p),
            who: u.name,
          },
          ...p.history,
        ]
      : [
          {
            at: now,
            text: "Passed basic checks and published for discussion",
            who: u.name,
          },
        ];
    if (p) {
      Object.assign(p, idea, loc, {
        history,
        files: files.length ? files : p.files,
      });
      notify("Proposal revised · " + p.title, id, link);
    } else {
      const pid =
        cities[s.city].code +
        "-" +
        new Date(now).getUTCFullYear() +
        "-" +
        String(s.projects.length + 1).padStart(6, "0");
      s.projects.unshift({
        ...idea,
        ...loc,
        id: pid,
        phase: "discussion",
        at: now,
        author: u.name,
        progress: 0,
        spent: 0,
        files,
        history,
      });
      u.own.push(pid);
      u.events.unshift({
        at: now,
        text: "Published · " + idea.title,
        link: "/projects/" + pid,
      });
    }
    delete u.draft;
    return p?.id || s.projects[0].id;
  }
  if (action === "vote") {
    check(
      u.eligible && (s.demo || !!u.rosterHash),
      "Residency approval is required.",
      403,
    );
    check(
      req.stamp === String(s.round.start),
      "This is a different voting round. Refresh your ballot.",
      409,
    );
    const k = key(s, a.id),
      old = s.ballots[k],
      votes = validateVotes(req.votes, s.round, now);
    check(old || Object.keys(votes).length, "Choose at least one project.");
    if (old && JSON.stringify(old.votes) === JSON.stringify(votes))
      return old.receipt;
    check(
      (old?.receipt || "") === req.receipt,
      "Your ballot changed in another tab. Reload before voting.",
      409,
    );
    const receipt = crypto.randomUUID();
    s.ballots[k] = { votes, at: now, receipt, cycle: s.round.start };
    u.events.unshift({
      at: now,
      text: "Ballot saved · " + s.round.name,
      link: "/voting",
    });
    return receipt;
  }
  if (action === "thread") {
    const title = field(8, 120).parse(req.title),
      text = field(12, 1800).parse(req.text);
    if (id) {
      check(t && !t.hidden && u.own.includes(id));
      Object.assign(t, { title, text });
      return id;
    }
    const tid = crypto.randomUUID(),
      options = z
        .array(field(1, 70))
        .min(2)
        .max(5)
        .optional()
        .parse(req.options);
    let team: number | undefined;
    if (req.team !== undefined) {
      team = z
        .number()
        .int()
        .min(0)
        .max(groups.length - 1)
        .parse(req.team);
      check(
        initPerson(s, a.id).teams.includes(team),
        "Join this community before posting.",
      );
    }
    s.threads.unshift({
      team,
      id: tid,
      author: u.name,
      title,
      text,
      at: now,
      options,
      category: field(1, 40).parse(req.category || "General"),
    });
    u.own.push(tid);
    return tid;
  }
  if (action === "poll") {
    check(
      t?.options &&
        !t.hidden &&
        Number.isInteger(req.choice) &&
        t.options[req.choice as number],
    );
    u.polls[id] = req.choice as number;
    return id;
  }
  if (action === "comment") {
    check(p || (t && !t.hidden));
    const parent = typeof req.parent === "string" ? req.parent : "",
      text = field(2, 1200).parse(req.text),
      cid = crypto.randomUUID();
    if (parent)
      check(
        s.comments.find((c) => c.id === parent && c.topic === id && !c.hidden),
      );
    const kind = z.enum(["pro", "concern", "idea"]).parse(req.kind);
    s.comments.push({
      id: cid,
      text,
      topic: id,
      parent,
      author: u.name,
      kind,
      at: now,
    });
    u.own.push(cid);
    const path = p ? link : "/discussions/" + id;
    notify("New comment · " + (p || t)?.title, id, path);
    if (parent) notify("Reply from " + u.name, parent, path);
    return cid;
  }
  if (action === "save" || action === "like" || action === "follow") {
    check(p || t || c);
    const k =
      action === "save" ? "saved" : action === "follow" ? "follow" : "likes";
    u[k] = u[k].includes(id) ? u[k].filter((x) => x !== id) : [...u[k], id];
    return id;
  }
  if (action === "report") {
    check(p || t || c || id === "contact");
    s.reports.unshift({
      id: crypto.randomUUID(),
      target: id,
      reason: u.name + " · " + field(4, 600).parse(req.text),
      at: now,
    });
    return id;
  }
  if (action === "review") {
    check(
      reviewer &&
        p &&
        (p.phase === "discussion" ||
          p.phase === "rejected" ||
          p.phase === "ready"),
      "This proposal cannot be reviewed.",
      403,
    );
    const phase = z.enum(["discussion", "ready", "rejected"]).parse(req.phase);
    const note = field(4, 600).parse(req.text);
    if (phase === "ready") {
      const cost = z.number().int().positive().max(1e8).parse(req.cost);
      p.cost = cost;
    }
    p.phase = phase;
    p.history.unshift({ at: now, text: phase + " · " + note, who: u.name });
    notify(phase + " · " + p.title, id, link);
    audit(phase + " · " + p.title);
    return id;
  }
  if (action === "moderate") {
    check(mod, "Moderator access required.", 403);
    if (c || t) {
      const obj = c || t!;
      obj.hidden = !obj.hidden;
    } else check(s.reports.some((r) => r.id === id));
    s.reports = s.reports.filter((r) => r.id !== id && r.target !== id);
    audit("Moderated " + id);
    return id;
  }
  if (!["user", "announce", "pin", "close", "round", "update"].includes(action))
    return actionHub(s, a, req, now);
  check(admin, "Admin access required.", 403);
  switch (action) {
    case "user": {
      const member = s.users[id];
      check(
        member && id !== a.id && id !== process.env.DC_ADMIN_UID,
        "This user cannot be modified.",
      );
      if (!s.demo && req.eligible === true && !member.rosterHash) {
        const ref = String(req.reference || "")
          .trim()
          .toUpperCase();
        check(
          /^R-[A-Z0-9]{12,40}$/.test(ref),
          "Enter the random roster code assigned after residency verification.",
        );
        const digest = createHash("sha256").update(ref).digest("hex");
        check(
          !Object.values(s.users).some((x) => x.rosterHash === digest) &&
            s.retiredRefs?.[digest] !== s.round.start,
          "This roster code is already linked to an account or ballot.",
          409,
        );
        member.rosterHash = digest;
      }
      member.role = z
        .enum(["citizen", "moderator", "reviewer", "admin"])
        .parse(req.role);
      member.eligible = req.eligible === true;
      member.disable = req.disable === true;
      audit("Access updated · " + member.name);
      break;
    }
    case "announce":
      s.announcement = field(1, 400).parse(req.text);
      notify(s.announcement, "", "/", true);
      audit("Published announcement");
      break;
    case "pin":
      check(t);
      t.pinned = !t.pinned;
      audit("Updated pinned discussion");
      break;
    case "close": {
      check(
        !s.round.closed && req.stamp === String(s.round.start),
        "Round already finalised.",
      );
      check(
        s.demo || now >= s.round.deadline,
        "Wait until the published deadline.",
      );
      s.round.closed = true;
      if (s.demo) s.round.deadline = Math.min(now, s.round.deadline);
      const ballots = current(s),
        results = allocate(
          s.projects,
          s.round,
          ballots.map((b) => b.votes),
        );
      for (const r of results) {
        const project = s.projects.find((p) => p.id === r.id)!;
        project.phase = r.selected ? "selected" : "unfunded";
        project.history.unshift({
          at: now,
          text: r.selected
            ? "Selected · " + s.round.name
            : "Not funded · " + s.round.name,
        });
      }
      s.archives.unshift({
        ...s.round,
        results,
        voters: ballots.filter((b) => Object.keys(b.votes).length > 0).length,
      });
      notify("Results published · " + s.round.name, "", "/results", true);
      audit("Finalised " + s.round.name);
      break;
    }
    case "round": {
      check(s.round.closed, "Finalise the current round first.");
      const name = field(3, 80).parse(req.name),
        budget = z.number().int().min(1).max(1e11).parse(req.budget),
        deadline = z
          .number()
          .int()
          .gt(now + 60000)
          .parse(req.deadline);
      const selected = s.projects.filter(
        (p) => p.phase === "ready" && p.cost > 0 && p.cost <= budget,
      );
      check(selected.length, "Approve at least one affordable proposal first.");
      s.round = {
        name,
        budget,
        start: now,
        deadline,
        closed: false,
        ids: selected.map((p) => p.id),
      };
      for (const p of selected) {
        p.phase = "ballot";
        p.history.unshift({ at: now, text: "Ballot opened · " + name });
      }
      notify("Voting open · " + name, "", "/voting", true);
      audit("Opened " + name);
      break;
    }
    case "update": {
      check(p && p.phase === "selected");
      check(
        files.length <= 1 && files.every((f) => f.kind === "image"),
        "Attach a single site photo.",
      );
      if (files[0]) p.files.push(files[0]);
      p.progress = z.number().int().min(0).max(100).parse(req.progress);
      p.spent = z.number().int().nonnegative().parse(req.spent);
      p.history.unshift({
        at: now,
        photo: files[0]?.id,
        text:
          p.progress +
          "% · ₹" +
          p.spent +
          " · " +
          field(4, 900).parse(req.text),
        who: u.name,
      });
      notify("Progress · " + p.title, id, link);
      audit("Project update · " + p.title);
      break;
    }
    default:
      throw new Invalid("Unknown action.");
  }
  return id;
}
