import { z } from "zod";
import {
  groups,
  makeHub,
  type Circle,
  type Social,
  type Stats,
  type Digest,
} from "./cities";
import { spam, places } from "./model";
import { Invalid, type Actor, type State } from "./engine";
export function hub(s: State) {
  const h = (s.hub ??= makeHub(
    s.city,
    Object.keys(places(s.city)),
    s.demo,
    s.round.start,
  ));
  return h;
}
export function directory(s: State) {
  const h = hub(s);
  return Object.values(h.people)
    .filter((p) => p.visible)
    .map(({ id, name, bio, teams, links, picture }) => ({
      id,
      name,
      bio,
      teams,
      links,
      picture,
    }));
}
export function publicSources(s: State, topic: string) {
  if (
    !s.projects.some((p) => p.id === topic) &&
    !s.threads.some((t) => !t.hidden && t.id === topic)
  )
    return [];
  return s.comments.filter((c) => !c.hidden && c.topic === topic);
}
export const snapshot = (s: State, topic: string) =>
  publicSources(s, topic)
    .map((c) => c.id)
    .join();
export function saveDigest(s: State, a: Actor, topic: string, d: Digest) {
  const u = s.users[a.id];
  if (
    !u ||
    u.disable ||
    !(a.admin || u.role === "admin" || u.role === "moderator") ||
    d.snapshot !== snapshot(s, topic) ||
    !d.snapshot
  )
    throw new Invalid("Discussion changed. Create a fresh draft.", 409);
  hub(s).digests[topic] = d;
}
export function stats(s: State): Stats {
  const h = hub(s),
    chosen = s.projects.filter((p) => p.phase === "selected");
  return {
    city: s.city,
    members: Object.keys(s.users).length,
    projects: s.projects.length,
    funds: chosen.reduce((n, p) => n + p.cost, 0),
    spent: chosen.reduce((n, p) => n + p.spent, 0),
    delivered: chosen.filter((p) => p.progress === 100).length,
    confirmed: chosen.filter(
      (p) =>
        p.progress === 100 &&
        Object.values(h.checks[p.id] || {}).includes("yes"),
    ).length,
    hours: h.entries.reduce(
      (n, e) => n + (e.state === "Verified" ? e.hours : 0),
      0,
    ),
    proofs: h.challenges.filter((c) => c.status === "Published").length,
    voters: Object.values(s.ballots).filter(
      (b) => b.cycle === s.round.start && Object.keys(b.votes).length,
    ).length,
    areas: new Set(s.projects.filter((p) => !p.citywide).map((p) => p.area))
      .size,
  };
}
export function social(
  s: State,
  a: Actor,
  admin: boolean,
  mod: boolean,
): Social {
  const h = hub(s),
    me = h.people[a.id],
    pid = me?.id,
    visible = directory(s),
    byPID = Object.fromEntries(Object.values(h.people).map((p) => [p.id, p]));
  const entries = h.entries
    .filter(
      (e) => admin || e.owner === pid || (e.state === "Verified" && e.shared),
    )
    .map((e) => ({
      ...e,
      name: e.issuedTo || byPID[e.owner]?.name || "Former resident",
      skills: admin || e.owner === pid ? e.skills : "",
      availability: admin || e.owner === pid ? e.availability : "",
    }));
  return {
    whatsapp: /^\+[1-9]\d{7,14}$/.test(process.env.DI_WHATSAPP || "")
      ? process.env.DI_WHATSAPP
      : undefined,
    me,
    directory: visible,
    counts: groups.map(
      (_, i) =>
        Object.values(h.people).filter((p) => p.teams.includes(i)).length,
    ),
    events: h.events,
    seats: Object.fromEntries(
      h.events.map((e) => [
        e.id,
        h.entries.filter(
          (x) => x.event === e.id && ["Accepted", "Verified"].includes(x.state),
        ).length,
      ]),
    ),
    entries,
    challenges: h.challenges
      .filter((c) => c.status === "Published" || admin || c.owner === pid)
      .map((c) => ({ ...c, owner: admin || c.owner === pid ? c.owner : "" })),
    mail: h.mail.filter((m) => pid && (pid === m.from || pid === m.to)),
    checks: Object.fromEntries(
      Object.entries(h.checks).map(([k, v]) => [
        k,
        {
          yes: Object.values(v).filter((x) => x === "yes").length,
          no: Object.values(v).filter((x) => x === "no").length,
          mine: v[a.id] || "",
        },
      ]),
    ),
    digests: Object.fromEntries(
      Object.entries(h.digests).filter(
        ([k, v]) => (v.approved || mod) && v.snapshot === snapshot(s, k),
      ),
    ),
    phoneFeedback: admin ? h.phoneFeedback : [],
    funds: h.funds,
    stats: [stats(s)],
    unique: Object.keys(s.users).length,
    providers: [
      ...(process.env.DC_GOOGLE_OAUTH === "true" ? ["google"] : []),
      ...(process.env.DI_OAUTH || "")
        .split(",")
        .filter((p) =>
          ["azure", "apple", "linkedin_oidc", "github"].includes(p),
        ),
    ],
    gateway:
      (process.env.DC_GATEWAY_SECRET || "").length >= 32
        ? process.env.DC_PHONE_NUMBER || ""
        : "",
  };
}
export function initPerson(s: State, id: string) {
  const h = hub(s),
    user = s.users[id];
  const p = (h.people[id] ??= {
    id: crypto.randomUUID(),
    name: user.name,
    bio: "",
    visible: false,
    teams: [],
    links: {},
    interests: [],
    requests: [],
    following: [],
    friends: [],
    blocked: [],
  } as Circle);
  p.name = user.name;
  return p;
}
export function erasePerson(s: State, id: string) {
  const h = hub(s),
    p = h.people[id];
  if (!p) return;
  for (const x of Object.values(h.people))
    for (const k of ["friends", "requests", "following", "blocked"] as const)
      x[k] = x[k].filter((v) => v !== p.id);
  h.mail = h.mail.filter((m) => m.from !== p.id && m.to !== p.id);
  h.entries = h.entries.filter((x) => x.owner !== p.id);
  for (const x of h.challenges) if (x.owner === p.id) x.owner = "";
  for (const x of Object.values(h.checks)) delete x[id];
  delete h.people[id];
}
function ok(v: unknown, msg = "This action isn't available."): asserts v {
  if (!v) throw new Invalid(msg);
}
const text = (n = 1, m = 450) =>
  z
    .string()
    .trim()
    .min(n)
    .max(m)
    .refine((x) => !spam(x), "Remove spam, links or contact details.");
const toggle = <T>(a: T[], v: T) =>
  a.includes(v) ? a.filter((x) => x !== v) : [...a, v];
export function actionHub(
  s: State,
  a: Actor,
  q: Record<string, unknown>,
  now: number,
): string {
  const h = hub(s),
    u = s.users[a.id],
    p = initPerson(s, a.id),
    pid = p.id,
    id = typeof q.id === "string" ? q.id : "",
    admin = a.admin || u.role === "admin",
    mod = admin || u.role === "moderator";
  const otherKey = Object.keys(h.people).find((k) => h.people[k].id === id),
    other = otherKey ? h.people[otherKey] : undefined;
  const ping = (to: string, text: string, link: string) => {
    const key = Object.keys(h.people).find((k) => h.people[k].id === to);
    if (key && s.users[key])
      s.users[key].events.unshift({ at: now, text, link });
  };
  const uuid = () => crypto.randomUUID(),
    e = h.events.find((e) => e.id === id),
    entry = h.entries.find((x) => x.id === id);
  const audit = (text: string) =>
    s.audit.unshift({ at: now, text: u.name + " · " + text, link: id });
  switch (q.action) {
    case "portrait": {
      if (q.picture === null) delete p.picture;
      else
        p.picture = z
          .string()
          .max(50000)
          .regex(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/)
          .parse(q.picture);
      return pid;
    }
    case "team": {
      const i = z
        .number()
        .int()
        .min(0)
        .max(groups.length - 1)
        .parse(q.team);
      p.teams = toggle(p.teams, i);
      return "saved";
    }
    case "portfolio": {
      const links: Record<string, string> = {};
      for (const [key, host] of Object.entries({
        LinkedIn: "linkedin.com",
        GitHub: "github.com",
        Instagram: "instagram.com",
      })) {
        const value = z
          .string()
          .max(180)
          .parse((q.links as any)?.[key] || "")
          .trim();
        if (!value) continue;
        let l: URL;
        try {
          l = new URL(value);
        } catch {
          throw new Invalid("Use the full https:// profile link.");
        }
        ok(
          l.protocol === "https:" &&
            [host, "www." + host].includes(l.hostname) &&
            !l.username &&
            !l.password &&
            l.pathname.length > 1,
          "Check the " + key + " profile address.",
        );
        links[key] = l.origin + l.pathname;
      }
      const bio = text(0, 300).parse(q.bio);
      const interests = z.array(text(2, 40)).max(10).parse(q.interests);
      Object.assign(p, { links, bio, visible: q.visible === true, interests });
      if (!p.visible) {
        p.requests = [];
        p.friends = [];
        p.following = [];
        for (const x of Object.values(h.people)) {
          for (const k of ["requests", "friends", "following"] as const)
            x[k] = x[k].filter((v) => v !== pid);
        }
      }
      return pid;
    }
    case "connect":
    case "replyRequest":
    case "mail":
    case "subscribe":
    case "block":
    case "disconnect":
      ok(
        other && id !== pid && p.visible && other.visible,
        "Both profiles must be public to connect.",
      );
      if (q.action === "block" || q.action === "disconnect") {
        if (q.action === "block") p.blocked = toggle(p.blocked, id);
        for (const k of ["friends", "requests", "following"] as const) {
          p[k] = p[k].filter((x) => x !== id);
          other[k] = other[k].filter((x) => x !== pid);
        }
        return id;
      }
      ok(
        !p.blocked.includes(id) && !other.blocked.includes(pid),
        "Connection unavailable.",
      );
      if (q.action === "subscribe") p.following = toggle(p.following, id);
      if (q.action === "connect") {
        ok(
          !other.requests.includes(pid) && !other.friends.includes(pid),
          "Already connected or requested.",
        );
        other.requests.push(pid);
        ping(id, p.name + " asked to connect", "/messages");
      }
      if (q.action === "replyRequest") {
        ok(p.requests.includes(id));
        p.requests = p.requests.filter((k) => k !== id);
        other.requests = other.requests.filter((k) => k !== pid);
        if (q.accept === true) {
          p.friends.push(id);
          other.friends.push(pid);
          ping(id, p.name + " accepted your request", "/messages");
        }
      }
      if (q.action === "mail") {
        ok(
          p.friends.includes(id) && other.friends.includes(pid),
          "Ask to connect first.",
        );
        h.mail.push({
          id: uuid(),
          from: pid,
          to: id,
          at: now,
          text: text(1, 800).parse(q.text),
        });
        ping(id, "Message from " + p.name, "/messages/" + pid);
      }
      return id;
    case "event": {
      ok(admin);
      const row = z
        .object({
          title: text(4, 80),
          at: z.number().int().gt(now),
          area: text(2, 90),
          capacity: z.number().int().min(1).max(5000),
          organiser: text(2, 80),
          skills: text(2, 240),
          role: text(2, 60),
          notes: text(5, 600),
          perks: text(0, 220).optional(),
          team: z
            .number()
            .int()
            .min(0)
            .max(groups.length - 1),
          hours: z.number().int().min(1).max(12),
          kind: z.enum(["Service", "Meetup"]),
        })
        .parse(q);
      const eid = uuid();
      h.events.push({ ...row, id: eid, picture: groups[row.team].pic });
      audit("New event · " + row.title);
      return eid;
    }
    case "apply": {
      ok(e && e.at > now, "Registration closed.");
      ok(
        !h.entries.some(
          (x) =>
            x.owner === pid &&
            x.event === id &&
            !["Declined", "Withdrawn"].includes(x.state),
        ),
        "You've already applied.",
      );
      ok(
        h.entries.filter(
          (x) => x.event === id && ["Accepted", "Verified"].includes(x.state),
        ).length < e.capacity,
        "No places left.",
      );
      const x = uuid();
      h.entries.unshift({
        id: x,
        event: id,
        owner: pid,
        hours: 0,
        state: e.kind === "Meetup" ? "Accepted" : "Applied",
        at: now,
        skills: text(1, 240).parse(q.skills),
        availability: text(1, 100).parse(q.availability),
        shared: false,
      });
      return x;
    }
    case "withdraw":
      ok(
        entry &&
          entry.owner === pid &&
          ["Applied", "Accepted"].includes(entry.state),
      );
      entry.state = "Withdrawn";
      return id;
    case "verify": {
      ok(
        admin && entry && entry.owner !== pid,
        "A different organiser must verify participation.",
      );
      const ev = h.events.find((e) => e.id === entry.event);
      ok(ev);
      if (q.state === "Accepted") {
        ok(
          entry.state === "Applied" &&
            ev.at > now &&
            h.entries.filter(
              (x) =>
                x.event === ev.id && ["Verified", "Accepted"].includes(x.state),
            ).length < ev.capacity,
          "Event is full or closed.",
        );
        entry.state = "Accepted";
      } else if (q.state === "Declined") {
        ok(["Applied", "Accepted", "Verified"].includes(entry.state));
        entry.state = "Declined";
        entry.hours = 0;
        entry.shared = false;
        delete entry.serial;
        delete entry.issuedTo;
        delete entry.letter;
      } else {
        ok(
          entry.state === "Accepted" &&
            ev.kind === "Service" &&
            now >= ev.at + ev.hours * 3600000,
          "Verify only after the shift ends.",
        );
        entry.hours = z.number().int().min(1).max(ev.hours).parse(q.hours);
        entry.state = "Verified";
        entry.issuedTo = Object.values(h.people).find(
          (x) => x.id === entry.owner,
        )?.name;
        entry.serial = uuid();
      }
      entry.at = now;
      audit(entry.state + " · " + ev.title);
      ping(entry.owner, entry.state + " · " + ev.title, "/volunteer/mine");
      return id;
    }
    case "letter":
      ok(admin && entry && entry.state === "Verified" && entry.owner !== pid);
      entry.letter = text(12, 1000).parse(q.text);
      ping(entry.owner, "Experience statement added", "/volunteer/mine");
      audit("Service statement issued");
      return id;
    case "shareProof":
      ok(entry && entry.owner === pid && entry.state === "Verified");
      entry.shared = !entry.shared;
      return id;
    case "evidence": {
      const x = uuid();
      const area = text(2, 70).parse(q.area),
        note = text(12).parse(q.note);
      ok(
        !h.challenges.some((y) => y.note === note && y.status !== "Declined"),
        "This observation is already recorded.",
      );
      h.challenges.unshift({
        id: x,
        owner: pid,
        area,
        note,
        at: now,
        status: "Pending",
      });
      return x;
    }
    case "checkEvidence": {
      const x = h.challenges.find((x) => x.id === id);
      ok(
        x && admin && x.owner !== pid,
        "Another organiser must review the observation.",
      );
      x.status = q.approve === true ? "Published" : "Declined";
      audit("Challenge · " + x.status);
      ping(x.owner, "Observation · " + x.status, "/challenges");
      return id;
    }
    case "confirmWork": {
      ok(
        s.projects.some(
          (x) => x.id === id && x.phase === "selected" && x.progress === 100,
        ),
      );
      (h.checks[id] ??= {})[a.id] = z.enum(["yes", "no"]).parse(q.value);
      return id;
    }
    case "fund": {
      ok(admin && s.projects.some((p) => p.id === id));
      h.funds[id] = z
        .enum(["Municipal", "CSR", "Community", "Unassigned"])
        .parse(q.source);
      audit("Proposed source · " + h.funds[id]);
      return id;
    }
    case "publishDigest": {
      const d = h.digests[id];
      ok(
        mod && d && d.snapshot === snapshot(s, id),
        "Please refresh the summary.",
      );
      d.approved = !d.approved;
      d.by = u.name;
      audit("Summary review");
      return id;
    }
    default:
      throw new Invalid("Unknown action");
  }
}
