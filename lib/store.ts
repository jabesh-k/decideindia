import { world, type World } from "./world";
import { cityIds } from "./cities";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { Invalid, type State } from "./engine";
import { createHash, randomBytes } from "node:crypto";
export const local = process.env.DC_BACKEND !== "supabase";
export const demo = process.env.DC_DEMO !== "false";
export const base = process.env.DC_DATA_DIR || process.cwd() + "/.data";
export function cloud() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Invalid("Supabase server variables are missing.", 503);
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
const g = globalThis as typeof globalThis & { dcdb?: DatabaseSync };
export function db() {
  if (!demo || process.env.VERCEL)
    throw new Invalid("Select the Supabase backend before going live.", 503);
  if (g.dcdb) return g.dcdb;
  mkdirSync(base, { recursive: true, mode: 0o700 });
  const d = new DatabaseSync(base + "/india.sqlite");
  d.exec(`PRAGMA busy_timeout = 5000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY,rev INTEGER NOT NULL,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE,hash TEXT,salt TEXT,admin INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,used INTEGER,expires INTEGER);`);
  g.dcdb = d;
  return d;
}
type Row = { city?: string; kind: string; key: string; body: any };
const lists = ["projects", "threads", "comments", "reports"] as const;
function cityRows(s: State) {
  const { users, ballots, projects, threads, comments, reports, ...core } = s;
  const data: Row[] = [{ kind: "workspace", key: "main", body: core }];
  for (const kind of lists)
    for (const body of s[kind]) data.push({ kind, key: body.id, body });
  for (const kind of ["users", "ballots"] as const)
    for (const [key, body] of Object.entries(s[kind]))
      data.push({ kind, key, body });
  return data;
}
function rows(w: World) {
  return cityIds.flatMap((city) =>
    cityRows(w[city]).map((x) => ({ ...x, city })),
  );
}
function decodeCity(data: Row[]) {
  const s = {
    ...data.find((x) => x.kind === "workspace")!.body,
    users: {},
    ballots: {},
    projects: [],
    comments: [],
    reports: [],
    threads: [],
  } as State;
  for (const { kind, key, body } of data)
    if (kind === "users" || kind === "ballots") s[kind][key] = body;
  for (const k of lists)
    (s as any)[k] = data
      .filter((x) => x.kind === k)
      .map((x) => x.body)
      .sort((a, b) => (k === "comments" ? a.at - b.at : b.at - a.at));
  return s;
}
function decode(data: Row[]): World {
  return Object.fromEntries(
    cityIds.map((k) => [k, decodeCity(data.filter((r) => r.city === k))]),
  ) as World;
}
async function read() {
  if (local) {
    const d = db();
    const row = d.prepare("SELECT rev,data FROM workspace WHERE id=1").get() as
      { rev: number; data: string } | undefined;
    if (row) return { rev: row.rev, s: JSON.parse(row.data) as World };
    d.prepare("INSERT OR IGNORE INTO workspace VALUES(1,1,?)").run(
      JSON.stringify(world(demo)),
    );
    return readLocal(d);
  }
  const { data, error } = await cloud().rpc("di_read");
  if (error || !data)
    throw new Invalid(
      "Could not read Supabase. Verify the migration and server key.",
      503,
    );
  return {
    rev: Number(data.rev),
    s: data.rev ? decode(data.rows) : world(demo),
  };
}
function readLocal(d: DatabaseSync) {
  const row = d.prepare("SELECT rev,data FROM workspace WHERE id=1").get()!;
  return { rev: Number(row.rev), s: JSON.parse(row.data as string) as World };
}
async function commit(s: World, rev: number, old: Map<string, string>) {
  if (local)
    return !!db()
      .prepare("UPDATE workspace SET rev=rev+1,data=? WHERE id=1 AND rev=?")
      .run(JSON.stringify(s), rev).changes;
  const changes: Row[] = [];
  for (const r of rows(s)) {
    const k = r.city + ":" + r.kind + ":" + r.key;
    if (JSON.stringify(r.body) !== old.get(k)) changes.push(r);
    old.delete(k);
  }
  for (const k of old.keys()) {
    const [city, kind, key] = k.split(":");
    changes.push({ city, kind, key, body: null });
  }
  const { data, error } = await cloud().rpc("di_commit", {
    expected: rev,
    changes,
  });
  if (error)
    throw new Invalid(
      "Database refused the change. Reload the page and check the active round.",
      409,
    );
  return data === true;
}
export async function transact<T>(
  fn: (s: World, rev: number) => T,
  write = false,
) {
  for (let i = 0; i < 5; i++) {
    const { s, rev } = await read();
    if (s.chennai.demo !== demo)
      throw new Invalid(
        "The database mode differs from DC_DEMO. Use a separate database for live rounds.",
        503,
      );
    const save = write || !rev;
    const before = new Map<string, string>(
      save && !local && rev
        ? rows(s).map((r) => [
            r.city + ":" + r.kind + ":" + r.key,
            JSON.stringify(r.body),
          ])
        : [],
    );
    const result = fn(s, rev + (save ? 1 : 0));
    if (!save || (await commit(s, rev, before))) return result;
  }
  throw new Invalid("Another change was saved. Please retry.", 409);
}
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const token = () => randomBytes(32).toString("hex");
export async function limit(key: string, max = 30) {
  const k = hash(key);
  if (local) {
    const d = db(),
      now = Date.now();
    d.prepare("delete from limits where expires<?").run(now);
    const x = d
      .prepare(
        "insert into limits values (?,1,?) on conflict(k) do update set used=used+1 returning used",
      )
      .get(k, now + 60000)!;
    if (Number(x.used) > max)
      throw new Invalid("Please wait a minute and retry.", 429);
  } else {
    const { data, error } = await cloud().rpc("di_limit", { k, cap: max });
    if (error || !data)
      throw new Invalid("Too many requests. Wait a minute and retry.", 429);
  }
}
