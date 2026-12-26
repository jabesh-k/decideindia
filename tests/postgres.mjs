import { PGlite } from "@electric-sql/pglite";
import { postgis } from "@electric-sql/pglite-postgis";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import fs from "node:fs";
import assert from "node:assert/strict";
const pg = new PGlite({ extensions: { postgis, pg_trgm } });
try {
  await pg.exec(
    "create role anon;create role authenticated;create role service_role;create schema storage;create table storage.buckets(id text primary key,name text, public boolean,file_size_limit bigint,allowed_mime_types text[]);",
  );
  await pg.exec(fs.readFileSync("supabase/001_civic.sql", "utf8"));
  await pg.exec("set role service_role");
  const commit = async (expected, changes) =>
    (
      await pg.query("select public.di_commit($1,$2) as ok", [
        expected,
        JSON.stringify(changes),
      ])
    ).rows[0].ok;
  const get = async () =>
    (await pg.query("select public.di_read() as data")).rows[0].data;
  assert.equal((await get()).rev, 0);
  const round = {
    start: 1,
    deadline: Date.now() + 60000,
    closed: false,
    ids: ["test", "test2"],
  };
  assert(
    await commit(0, [
      { kind: "workspace", key: "main", body: { round } },
      { kind: "users", key: "person", body: { eligible: true } },
      {
        kind: "projects",
        key: "test",
        body: { lat: 13.046, lng: 80.2, title: "abc" },
      },
    ]),
  );
  let ballot = {
    kind: "ballots",
    key: "1_person",
    body: { votes: { test: 8, test2: 6 }, cycle: 1 },
  };
  assert(await commit(1, [ballot]));
  assert(!(await commit(1, [ballot])));
  assert.equal((await get()).rev, 2);
  ballot.body.votes.test = 10;
  await assert.rejects(commit(2, [ballot]), /credit limit/);
  assert.equal((await get()).rev, 2);
  assert(
    await commit(2, [
      {
        kind: "workspace",
        key: "main",
        body: { round: { ...round, closed: true } },
      },
    ]),
  );
  await assert.rejects(commit(3, [ballot]), /ineligible ballot/);
  // Same project and voter keys in a different city must resolve to that city's round and eligibility.
  const mumbai = {
    city: "mumbai",
    kind: "workspace",
    key: "main",
    body: { round },
  };
  assert(await commit(3, [mumbai]));
  const other = {
    ...ballot,
    city: "mumbai",
    body: { votes: { test: 7 }, cycle: 1 },
  };
  await assert.rejects(commit(4, [other]), /ineligible ballot/);
  assert(
    await commit(4, [
      {
        kind: "users",
        city: "mumbai",
        key: "person",
        body: { eligible: true },
      },
    ]),
  );
  assert(await commit(5, [other]));
  const state = await get();
  assert.equal(state.rows.filter((r) => r.kind === "ballots").length, 2);
  assert.equal(
    state.rows.find((r) => r.kind === "ballots" && r.city === "chennai").body
      .votes.test,
    8,
  );
  assert.equal(
    state.rows.find((r) => r.kind === "ballots" && r.city === "mumbai").body
      .votes.test,
    7,
  );
  await pg.exec("set role anon");
  await assert.rejects(get(), /permission denied/);
  console.log(
    "Postgres schema, PostGIS, revision, closed round, credit checks and anonymous read restrictions OK",
  );
} catch (e) {
  console.log(e.message, e.hint, e.detail);
  process.exitCode = 1;
}
await pg.close();
