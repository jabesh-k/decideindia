import { cityIds, type City } from "./cities";
import { initial, mutate, view, type Actor, type State } from "./engine";
import { stats, initPerson } from "./network";
import type { Attachment } from "./model";
export type World = Record<City, State>;
export const world = (demo: boolean, now = Date.now()) =>
  Object.fromEntries(
    cityIds.map((c, i) => [c, initial(demo, now - i, c)]),
  ) as World;
// A login is national. Permissions, participation, visibility and eligibility stay local.
function resident(w: World, c: City, a: Actor) {
  const s = w[c];
  if (a.id && !s.users[a.id]) {
    const person = Object.values(w)
      .map((x) => x.users[a.id])
      .find(Boolean);
    if (person) {
      mutate(s, a, {
        action: "profile",
        name: person.name,
        area: "Citywide",
        lang: person.lang,
      });
    }
  }
  return s;
}
export function readCity(w: World, c: City, a: Actor, rev: number) {
  // Browsing another city shouldn't create a stored membership or inflate counts.
  const provisional = a.id && !w[c].users[a.id];
  const statsBefore = cityIds.map((k) => stats(w[k]));
  const s = resident(w, c, a);
  const v = view(s, a, rev);
  if (provisional && s.users[a.id]) {
    delete s.users[a.id];
    if (s.hub) delete s.hub.people[a.id];
    v.memberCount = Object.keys(s.users).length;
    v.users = v.users.filter((x) => x.id !== a.id);
  }
  v.social.stats = statsBefore;
  v.social.unique = new Set(
    Object.values(w).flatMap((x) => Object.keys(x.users)),
  ).size;
  return v;
}
export function writeCity(
  w: World,
  c: City,
  a: Actor,
  b: any,
  files: Attachment[] = [],
  now = Date.now(),
) {
  const s = resident(w, c, a);
  if (b.action === "delete") {
    for (const state of Object.values(w))
      if (state.users[a.id]) mutate(state, a, b, now);
    return "";
  }
  const out = mutate(s, a, b, now, files);
  if (b.action === "profile") {
    for (const state of Object.values(w))
      if (state.users[a.id]) {
        state.users[a.id].name = s.users[a.id].name;
        initPerson(state, a.id);
      }
  }
  return out;
}
