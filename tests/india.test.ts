import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { world, readCity, writeCity } from "../lib/world";
import { cities, cityIds } from "../lib/cities";
import { validPoint } from "../lib/model";
import { hub, saveDigest, snapshot } from "../lib/network";
import { issueAccess, receive } from "../lib/phone";
import { key } from "../lib/engine";
const a = { id: "a", admin: false },
  b = { id: "b", admin: false },
  owner = { id: "admin", admin: true },
  guest = { id: "", admin: false };
function setup() {
  const w = world(true);
  for (const x of [a, b, owner])
    writeCity(w, "chennai", x, {
      action: "profile",
      name: "Name " + x.id,
      area: "Anna Nagar",
    });
  const read = (person = a) => readCity(w, "chennai", person, 1);
  const run = (
    actor: typeof a,
    action: string,
    params: Record<string, unknown>,
    at = Date.now(),
  ) => writeCity(w, "chennai", actor, { action, ...params }, [], at);
  return { w, s: w.chennai, read, run };
}
test("Each metro has distinct, valid projects, ballots, permissions and bookmarks", () => {
  const { w } = setup();
  for (const [i, c] of cityIds.entries()) {
    const v = readCity(w, c, a, 1),
      id = v.round.ids[0];
    assert(
      v.projects.every(
        (x) => validPoint(x, c) && x.id.startsWith(cities[c].code),
      ),
    );
    const req = {
      action: "vote",
      stamp: v.stamp,
      receipt: "",
      votes: { [id]: i + 1 },
    };
    writeCity(w, c, a, req);
    writeCity(w, c, a, { action: "save", id });
    assert.throws(() => writeCity(w, cityIds[(i + 1) % 5], a, req));
    const src = v.projects[0];
    assert.throws(() =>
      writeCity(w, cityIds[(i + 1) % 5], a, {
        action: "proposal",
        idea: { ...src, title: "Completely new residential shade project" },
      }),
    );
  }
  for (const [i, c] of cityIds.entries()) {
    const v = readCity(w, c, a, 1);
    assert.deepEqual(v.votes, { [v.round.ids[0]]: i + 1 });
    assert.deepEqual(v.profile?.saved, [v.round.ids[0]]);
  }
  assert.equal(readCity(w, "delhi", a, 1).social.unique, 3);
  writeCity(w, "mumbai", a, { action: "delete" });
  for (const c of cityIds) assert.equal(readCity(w, c, a, 1).profile, null);
});
test("A second organiser verifies only completed shifts. Certificates default to private, can be shared and revoked", () => {
  const { s, read, run } = setup();
  const e = read().social.events[0],
    apply = { id: e.id, skills: "Tree survey", availability: "Full shift" };
  e.capacity = 1;
  const id = run(a, "apply", apply),
    next = run(b, "apply", apply);
  assert.throws(() => run(a, "apply", apply));
  assert.throws(() => run(a, "verify", { id, state: "Accepted" }));
  run(owner, "verify", { id, state: "Accepted" });
  assert.throws(() => run(owner, "verify", { id: next, state: "Accepted" }));
  assert.throws(() =>
    run(owner, "verify", { id, state: "Verified", hours: 1 }),
  );
  const end = e.at + 3600000 * e.hours;
  assert.throws(() =>
    run(owner, "verify", { id, state: "Verified", hours: 10 }, end),
  );
  run(owner, "verify", { id, state: "Verified", hours: 1 }, end);
  assert.equal(read(guest).social.entries.length, 0);
  assert.equal(read().social.stats[0].hours, 1);
  assert.deepEqual(read().votes, {});
  run(a, "shareProof", { id });
  assert.equal(read(guest).social.entries[0].hours, 1);
  assert.equal(read(guest).social.entries[0].availability, "");
  run(owner, "verify", { id, state: "Declined" });
  assert.equal(read(guest).social.entries.length, 0);
  assert.equal(read().social.stats[0].hours, 0);
});
test("Connections require consent. Private mail stays out of public and organiser views", () => {
  const { read, run } = setup();
  const info = {
    visible: true,
    bio: "Books and clean water",
    interests: [],
    links: { GitHub: "https://github.com/example" },
  };
  assert.throws(() =>
    run(a, "portfolio", {
      ...info,
      links: { GitHub: "https://example.org/example" },
    }),
  );
  const first = run(a, "portfolio", info),
    second = run(b, "portfolio", info);
  assert.throws(() => run(a, "mail", { id: second, text: "Private note" }));
  run(a, "connect", { id: second });
  run(b, "replyRequest", { id: first, accept: true });
  run(a, "mail", { id: second, text: "Private note" });
  assert.equal(read(b).social.mail[0].text, "Private note");
  assert.equal(read(guest).social.mail.length, 0);
  assert.equal(read(owner).social.mail.length, 0);
  run(b, "block", { id: first });
  assert.throws(() => run(a, "mail", { id: second, text: "Another note" }));
  run(a, "portfolio", { ...info, visible: false });
  assert(!read(guest).social.directory.some((x) => x.id === first));
});
test("Review gates, summary citations and community completion follow-up", () => {
  const { s, run, read } = setup();
  const id = run(a, "evidence", {
    note: "Water standing at the corner after rain",
    area: "Adyar",
  });
  assert.equal(read(guest).social.challenges.length, 0);
  run(owner, "checkEvidence", { id, approve: true });
  assert.equal(read(guest).social.stats[0].proofs, 1);
  const p = s.projects.find((x) => x.phase === "selected")!;
  assert.throws(() => run(a, "confirmWork", { id: p.id, value: "yes" }));
  run(owner, "update", {
    id: p.id,
    text: "Finishing the new crossing",
    spent: 1000,
    progress: 100,
  });
  run(a, "confirmWork", { id: p.id, value: "yes" });
  run(a, "confirmWork", { id: p.id, value: "no" });
  assert.equal(read(guest).social.checks[p.id].yes, 0);
  const t = s.threads[0],
    source = s.comments.find((x) => x.topic === t.id)!;
  saveDigest(s, owner, t.id, {
    themes: [{ text: "Sample summary", ids: [source.id] }],
    by: "",
    at: Date.now(),
    lang: "en",
    source: "quotes",
    approved: false,
    snapshot: snapshot(s, t.id),
  });
  assert.equal(read(guest).social.digests[t.id], undefined);
  run(owner, "publishDigest", { id: t.id });
  assert(read(guest).social.digests[t.id]);
  run(owner, "moderate", { id: source.id });
  assert.equal(read(guest).social.digests[t.id], undefined);
});
test("Gateway routes and retries across five cities. Voting consumes one code and uses the web receipt", () => {
  process.env.DC_GATEWAY_SECRET = randomUUID();
  process.env.DC_PHONE_NUMBER = "+12025550110";
  const { w, s, read, run } = setup(),
    sender = "+12025550111";
  let channel: "ivr" | "sms" = "sms";
  const say = (input: string, event: string = randomUUID()) =>
    receive(w, { channel, input, event, session: "test", sender });
  for (let i = 0; i < 5; i++) {
    say("START");
    assert.match(say(String(i + 1)).text, new RegExp(cities[cityIds[i]].name));
    say("1");
    say("2");
    say("1");
    say("STOP");
    assert.equal(hub(w[cityIds[i]]).phoneFeedback.length, 1);
  }
  const pin = issueAccess(s, a, a.id, sender, true);
  for (const x of ["START", "1", "3", "1", pin, "1", "1", "8", "2", "1"])
    say(x);
  assert.match(say("7").text, /Over 100/);
  for (const x of ["6", "0", "3", "1", "1"]) say(x);
  const r = say("1", "confirm");
  assert(r.receipt);
  assert.deepEqual(say("1", "confirm"), r);
  assert.deepEqual(Object.values(read().votes), [8, 6]);
  channel = "ivr";
  for (const x of ["START", "1#", "3#", "1#"]) say(x);
  assert.match(say(pin).text, /Invalid/);
  const second = issueAccess(s, a, a.id, sender, true);
  for (const x of [
    "START",
    "1#",
    "3#",
    "1#",
    second,
    "4",
    "1",
    "1",
    "3",
    "0",
    "3",
    "1",
  ])
    say(x);
  run(a, "vote", {
    votes: { [s.round.ids[0]]: 4 },
    stamp: read().stamp,
    receipt: r.receipt,
  });
  assert.match(say("1").text, /changed/);
  assert.deepEqual(Object.values(s.ballots[key(s, a.id)].votes), [4]);
  assert(!JSON.stringify(w).includes(sender));
});
test("Opening a city does not inflate participation figures or copy rights", () => {
  const { w } = setup();
  const out = readCity(w, "delhi", a, 1);
  assert.equal(out.profile?.name, "Name a");
  assert.equal(out.memberCount, 0);
  assert.equal(out.admin, false);
  assert.equal(w.delhi.users[a.id], undefined);
});
test("Ballot language codes are available in all six supported languages", () => {
  const { w } = setup();
  for (const [i, language] of ["en", "ta", "hi", "mr", "kn", "bn"].entries()) {
    const turn = (input: string) =>
      receive(w, {
        channel: "sms",
        session: "language",
        event: randomUUID(),
        sender: "+12025550111",
        input,
      });
    for (const step of ["START", "2", "3"]) turn(step);
    assert.equal(turn(String(i + 1)).lang, language + "-IN");
    turn("STOP");
  }
});
