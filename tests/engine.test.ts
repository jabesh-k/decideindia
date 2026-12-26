import test from "node:test";
import assert from "node:assert/strict";
import {
  mutate,
  view,
  initial,
  validateVotes,
  Invalid,
  type Actor,
} from "../lib/engine";
import {
  allocate,
  spent,
  issue,
  point,
  spam,
  wardFor,
  type Project,
  type Round,
  type Idea,
} from "../lib/model";
import { geo } from "../lib/seed";
const now = Date.now(),
  r: Round = {
    budget: 100,
    name: "Test",
    start: now - 100,
    deadline: now + 50000,
    ids: ["a", "b", "c", "d", "e"],
    closed: false,
  };
for (const [v, n] of [
  [{ a: 1 }, 1],
  [{ a: 5 }, 25],
  [{ a: 10 }, 100],
  [{ a: 6, b: 5, c: 4, d: 3, e: 2 }, 90],
  [{ a: 8, b: 6 }, 100],
] as const)
  test("Quadratic cost " + JSON.stringify(v), () =>
    assert.equal(spent(validateVotes(v, r, now)), n),
  );
for (const v of [
  { a: 8, b: 7 },
  { a: -1 },
  { a: 11 },
  { a: 0 },
  { a: 0.5 },
  { a: "8" },
  { a: NaN },
  { fake: 1 },
  null,
  [],
  { a: true },
])
  test("Rejects " + JSON.stringify(v), () =>
    assert.throws(() => validateVotes(v, r, now), Invalid),
  );
test("Deadline is exclusive", () =>
  assert.throws(() => validateVotes({ a: 1 }, r, r.deadline), Invalid));
test("Allocation sorts by score, then lower cost, then ID. Skip expensive and zero-support proposals.", () => {
  const p = [70, 50, 30, 30, 0].map((cost, i) => ({
    cost,
    id: r.ids[i],
    title: "test",
  })) as Project[];
  const list = allocate(p, r, [{ a: 6, b: 5, c: 3, d: 3 }]);
  assert.deepEqual(
    list.filter((x) => x.selected).map((x) => x.id),
    ["a", "c"],
  );
});
const citizen: Actor = { id: "u", admin: false },
  admin: Actor = { id: "v", admin: true };
const user = { action: "profile", name: "Test Resident", area: "Adyar" };
const idea: Idea = {
  title: "Reading garden for Adyar",
  plan: "Create two shaded reading benches alongside the garden.",
  need: "This local park has no seating in the shade during summer.",
  cat: 2,
  cost: 100000,
  area: "Adyar",
  ...point("Adyar"),
};
test("Screening accepts normal Tamil and English", () => {
  for (const s of [
    "Test Resident",
    "Adyar",
    "எங்கள் பகுதிக்கு ஒரு புதிய நூலகம் வேண்டும்.",
  ])
    assert(!spam(s));
  for (const s of [
    "AAAAAAAAAA",
    "free money",
    "buy now",
    "www.spam.org",
    "me@company.in",
    "9876543210",
  ])
    assert(spam(s));
  assert(!issue(idea, []));
  assert(issue({ ...idea, lat: 3 }, []));
  assert(issue({ ...idea, need: "" }, []));
  assert(issue(idea, [{ ...idea } as Project]));
  assert(wardFor(idea, geo()).ward);
});
test("Profiles, ballots, private totals, stale writes and closure", () => {
  const s = initial(true, now);
  mutate(s, citizen, user);
  mutate(s, admin, { ...user, name: "Organiser" });
  const q = {
    action: "vote",
    stamp: String(s.round.start),
    votes: { [s.round.ids[0]]: 8 },
    receipt: "",
  };
  const receipt = mutate(s, citizen, q);
  assert.equal(mutate(s, citizen, q), receipt);
  assert.throws(() =>
    mutate(s, citizen, { ...q, votes: { [s.round.ids[1]]: 1 } }),
  );
  const pub = view(s, { id: "", admin: false }, 1);
  assert.deepEqual(pub.results, []);
  assert.deepEqual(pub.votes, {});
  assert(!JSON.stringify(view(s, admin, 1)).includes(receipt));
  assert.throws(() => mutate(s, citizen, { action: "close", stamp: q.stamp }));
  mutate(s, admin, { action: "close", stamp: q.stamp });
  assert.equal(view(s, citizen, 2).results[0].score, 8);
  assert.throws(() => mutate(s, citizen, q));
});
test("Live eligibility, moderation, duplicate, new cycle and version freeze", () => {
  const s = initial(false, now);
  assert.throws(() => mutate(s, { id: "", admin: false }, user));
  mutate(s, citizen, { ...user, role: "admin", eligible: true });
  assert(!s.users.u.eligible);
  assert.equal(s.users.u.role, "citizen");
  mutate(s, admin, { ...user, name: "Independent Reviewer" });
  const id = mutate(s, citizen, { action: "proposal", idea });
  assert.throws(() => mutate(s, citizen, { action: "proposal", idea }));
  const review = {
    action: "review",
    id,
    text: "Feasibility checked",
    phase: "ready",
    cost: 120000,
  };
  assert.throws(() => mutate(s, citizen, review));
  mutate(s, admin, review);
  mutate(
    s,
    admin,
    {
      action: "round",
      name: "Pilot",
      budget: 200000,
      deadline: now + 86400000,
    },
    now + 1000,
  );
  assert.throws(() => mutate(s, citizen, { action: "proposal", id, idea }));
  const vote = {
    action: "vote",
    stamp: String(s.round.start),
    votes: { [id]: 4 },
    receipt: "",
  };
  assert.throws(() => mutate(s, citizen, vote, now + 2000));
  mutate(s, admin, {
    action: "user",
    id: citizen.id,
    role: "citizen",
    eligible: true,
    reference: "R-EXAMPLETEST123",
  });
  assert(mutate(s, citizen, vote, now + 2000));
  assert.throws(() =>
    mutate(s, admin, { action: "close", stamp: vote.stamp }, now + 3000),
  );
});
test("Community polls, replies and saved items are independent from credits", () => {
  const s = initial(false);
  mutate(s, citizen, user);
  const id = mutate(s, citizen, {
    action: "thread",
    title: "Where to put a library?",
    text: "Please vote for a location.",
    options: ["North", "South"],
  });
  mutate(s, citizen, { action: "poll", choice: 1, id });
  const parent = mutate(s, citizen, {
    action: "comment",
    text: "I would like to help.",
    kind: "idea",
    id,
  });
  mutate(s, citizen, {
    action: "comment",
    text: "We also need some desks.",
    kind: "idea",
    id,
    parent,
  });
  mutate(s, citizen, { action: "save", id });
  const page = view(s, citizen, 1);
  assert.deepEqual(page.pollCounts[id], [0, 1]);
  assert.deepEqual(page.votes, {});
  assert.equal(page.comments[1].parent, parent);
  assert(page.profile?.saved.includes(id));
});
