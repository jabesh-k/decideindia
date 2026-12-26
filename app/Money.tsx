"use client";
import { useState, useEffect } from "react";
import {
  A,
  useApp,
  useWallet,
  Heading,
  Empty,
  ProjectImage,
  Popup,
  Select,
  Tabs,
  colours,
} from "./ui";
import { cities } from "@/lib/cities";
import { download } from "./Account";
import {
  type Project,
  type View,
  type Role,
  day,
  short,
  money,
  spent,
  closed,
  categories,
  projectStatus,
  titleOf,
} from "@/lib/model";
import { CheckCircle, Minus, Plus, Download, Wallet } from "lucide-react";
import Slider from "@mui/material/Slider";
import dynamic from "next/dynamic";
const Chart = dynamic(() => import("./Chart"), { ssr: false });
export function Voting() {
  const { d, t, ta, busy, run, protect, toast } = useApp(),
    wallet = useWallet(),
    [q, search] = useState(""),
    [review, set] = useState(false),
    [receipt, show] = useState(""),
    [mine, only] = useState(false);
  const v = wallet.v ?? d.votes,
    cost = spent(v),
    r = d.round,
    left = 100 - cost,
    focus = new URLSearchParams(location.search).get("project");
  const all = d.projects
    .filter((p) => r.ids.includes(p.id))
    .sort((a, b) => +(b.id === focus) - +(a.id === focus));
  const projects = all.filter(
    (p) =>
      (!mine || v[p.id]) &&
      [p.title, p.area, p.ta?.[0]]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const [done, over] = useState(closed(r));
  useEffect(() => {
    over(closed(r));
    const n = setInterval(() => over(closed(r)), 3000);
    return () => clearInterval(n);
  }, [d.stamp, r.closed]);
  function change(id: string, n: number) {
    const next = { ...v };
    if (n) next[id] = n;
    else delete next[id];
    if (spent(next) > 100 || n < 0 || n > 10) return;
    wallet.set(next);
  }
  async function send() {
    if (!protect()) return;
    const ok = await run({
      action: "vote",
      votes: v,
      stamp: d.stamp,
      receipt: d.receipt,
    });
    if (ok) {
      set(false);
      show(ok);
      wallet.set(null);
    }
  }
  if (done)
    return (
      <main className="narrow stack">
        <Heading
          title={t("Voting is closed", "வாக்குப்பதிவு முடிந்தது")}
          description={r.name}
        />
        <A href="/results" className="btn">
          {t("See results", "முடிவுகள்")}
        </A>
      </main>
    );
  return (
    <main className="wrapPage">
      <Heading
        title={t("Your ballot", "உங்கள் வாக்கு")}
        description={
          r.name +
          " · " +
          t("Voting closes ", "முடிவு ") +
          new Date(r.deadline).toLocaleString(ta ? "ta-IN" : "en-IN", {
            timeZone: "Asia/Kolkata",
          }) +
          " IST"
        }
      />
      <div className="split votePage">
        <div className="stack">
          <div className="row wrap">
            <input
              type="search"
              className="grow"
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder={t("Find a project", "தேடவும்")}
            />
            <button
              className={"btn compact " + (mine ? "tint" : "line")}
              onClick={() => only(!mine)}
            >
              {mine ? t("Show all", "அனைத்தும்") : t("My choices", "என் தேர்வு")}
            </button>
          </div>
          {projects.map((p) => {
            const n = v[p.id] || 0;
            return (
              <div
                key={p.id}
                className={"box voteRow " + (p.id === focus ? "focusCard" : "")}
              >
                <span className="tinyImg">
                  <ProjectImage p={p} />
                </span>
                <div className="grow">
                  <small>
                    {p.area} · {short(p.cost, ta)}
                  </small>
                  <A href={"/projects/" + p.id}>
                    <h3>{titleOf(p, ta)}</h3>
                  </A>
                  <small>
                    {n}² = {n * n}{" "}
                    {t(n === 1 ? "credit" : "credits", "புள்ளிகள்")}
                  </small>
                </div>
                <div className="stepper">
                  <div className="row between">
                    <button
                      className="icon"
                      aria-label={"Remove vote · " + p.title}
                      onClick={() => change(p.id, n - 1)}
                      disabled={!n}
                    >
                      <Minus size={18} />
                    </button>
                    <b>{n}</b>
                    <button
                      aria-label={"Add vote · " + p.title}
                      className="icon"
                      disabled={n === 10 || 2 * n + 1 > left}
                      onClick={() => change(p.id, n + 1)}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                  <small>
                    {n === 10
                      ? t("Maximum", "அதிகபட்சம்")
                      : t("Next vote costs ", "அடுத்த வாக்கு ") + (n * 2 + 1)}
                  </small>
                </div>
              </div>
            );
          })}
          {!projects.length && (
            <Empty>{t("No projects to display.", "திட்டங்கள் இல்லை.")}</Empty>
          )}
        </div>
        <aside className="box pad stack sticky wallet">
          <h3>
            <Wallet size={18} /> {t("Voting wallet", "வாக்குப்பை")}
          </h3>
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(var(--leaf) " + left + "%,var(--light) 0)",
            }}
          >
            <div>
              <strong>{left}</strong>
              <small>{t("credits left", "மீதம்")}</small>
            </div>
          </div>
          <div className="row between">
            <b>
              {cost}/100 {t("spent", "செலவு")}
            </b>
            <small>
              {Object.keys(v).length} {t("projects", "திட்டங்கள்")}
            </small>
          </div>
          <p className="small">
            {t(
              "Each project costs votes × votes. Three votes cost 9 credits. Four cost 16.",
              "மூன்று வாக்குகள் 9 புள்ளிகள். நான்கு வாக்குகள் 16 புள்ளிகள்.",
            )}
          </p>
          <button
            className="btn"
            onClick={() => set(true)}
            disabled={!cost && !d.receipt}
          >
            {t("Review ballot", "சரிபார்")}
          </button>
          <button
            className="textBtn"
            disabled={!wallet.v}
            onClick={() => wallet.set(null)}
          >
            {t("Undo changes", "மாற்றங்களை நீக்கு")}
          </button>
          {d.receipt && (
            <small className="break">
              {t("Last receipt", "கடைசி ரசீது")} · {d.receipt}
            </small>
          )}
          <small>
            {t(
              "Only a submitted ballot counts. Changes replace your previous choices.",
              "சமர்ப்பிக்கப்பட்ட வாக்குகள் மட்டுமே கணக்கிடப்படும்.",
            )}
          </small>
        </aside>
      </div>
      {review && (
        <Popup
          title={t("Review ballot", "வாக்கைப் பார்")}
          close={() => set(false)}
        >
          {all
            .filter((p) => v[p.id])
            .map((p) => (
              <div className="lineRow" key={p.id}>
                {titleOf(p, ta)}
                <b className="push">{v[p.id]}²</b>
              </div>
            ))}
          <b>
            {cost} / 100 {t("credits", "புள்ளிகள்")}
          </b>
          <p>
            {!cost
              ? t("Submit to withdraw all votes.", "அனைத்து வாக்குகளையும் நீக்கவா?")
              : t(
                  "Your choices are private. You can revise them until voting closes.",
                  "வாக்களிப்பு முடியும் வரை மாற்றலாம்.",
                )}
          </p>
          <button className="btn" disabled={busy} onClick={send}>
            {d.profile
              ? t("Submit ballot", "சமர்ப்பி")
              : t("Sign in to submit", "உள்நுழை")}
          </button>
        </Popup>
      )}
      {receipt && (
        <Popup
          title={t("Ballot saved", "வாக்கு சேமிக்கப்பட்டது")}
          close={() => show("")}
        >
          <CheckCircle size={42} className="green" />
          <p className="break">
            {t("Receipt", "ரசீது")} · {receipt}
          </p>
          <button
            className="btn"
            onClick={() =>
              download("ballot-receipt.json", { round: r.name, receipt })
            }
          >
            {t("Download receipt", "ரசீது பதிவிறக்கம்")}
          </button>
        </Popup>
      )}
    </main>
  );
}
function Simulator() {
  const { d, t, ta, go } = useApp(),
    b = d.round.budget,
    starter = [20, 20, 15, 15, 10, 10, 10];
  const [values, change] = useState(() => {
    const parts = new URLSearchParams(location.search)
      .get("plan")
      ?.split(",")
      .map(Number);
    return parts?.length === 7 &&
      parts.every((v) => Number.isInteger(v) && v >= 0 && v <= 100) &&
      parts.reduce((a, b) => a + b) <= 100
      ? parts
      : starter;
  });
  const sum = values.reduce((a, b) => a + b, 0);
  const [saved, set] = useState(false);
  return (
    <div className="box pad stack">
      <div className="row wrap between">
        <h2>{t("Budget simulator", "மாதிரி ஒதுக்கீடு")}</h2>
        <b className="blue">
          {money(Math.round((b * (100 - sum)) / 100))} {t("left", "மீதம்")}
        </b>
      </div>
      <p>
        {t(
          "Try allocating the budget yourself. Simulations do not affect the vote.",
          "இது பயிற்சிக்கு மட்டும்.",
        )}
      </p>
      {values.map((v, i) => (
        <div key={i}>
          <div className="row between">
            <strong>{categories[i][+ta]}</strong>
            <small>
              {v}% · {money(Math.round((b * v) / 100))}
            </small>
          </div>
          <Slider
            aria-label={categories[i][+ta]}
            value={v}
            min={0}
            max={100}
            sx={{ color: colours[i] }}
            onChange={(_, n) => {
              change(
                values.map((x, k) =>
                  k === i ? Math.min(Number(n), v + 100 - sum) : x,
                ),
              );
              set(false);
            }}
          />
        </div>
      ))}
      <div className="row wrap">
        <button
          className="btn"
          onClick={() => {
            localStorage["di-plan-" + d.city] = JSON.stringify(values);
            set(true);
          }}
        >
          {saved
            ? t("Saved on device", "சேமிக்கப்பட்டது")
            : t("Save plan", "சேமி")}
        </button>
        <button
          className="btn line"
          onClick={() =>
            change(
              JSON.parse(localStorage["di-plan-" + d.city] || "null") ||
                starter,
            )
          }
        >
          {t("Load saved", "ஏற்று")}
        </button>
        <button className="btn line" onClick={() => change(Array(7).fill(0))}>
          {t("Clear", "அழி")}
        </button>
        <button
          className="textBtn"
          onClick={() =>
            prompt(
              t("Copy this plan link", "இணைப்பை நகலெடு"),
              location.origin +
                "/budget/simulator?city=" +
                d.city +
                "&plan=" +
                values.join(","),
            )
          }
        >
          {t("Share plan", "பகிர்")}
        </button>
      </div>
    </div>
  );
}
async function exportRows(rows: (string | number)[][], format: string) {
  if (format === "pdf") {
    window.print();
    return;
  }
  if (format === "json") {
    download("decide-india.json", rows);
    return;
  }
  if (format === "csv") {
    download(
      "decide-india.csv",
      "\ufeff" +
        rows
          .map((row) =>
            row
              .map(
                (x) =>
                  '"' +
                  String(x)
                    .replace(/^([\s]*[=+@-])/, "'$1")
                    .replaceAll('"', '""') +
                  '"',
              )
              .join(","),
          )
          .join("\r\n"),
      "text/csv",
    );
    return;
  }
  const Excel = await import("exceljs");
  const book = new Excel.Workbook(),
    ws = book.addWorksheet("Budget");
  ws.addRows(rows);
  ws.getRow(1).font = { bold: true };
  ws.columns.forEach((c) => (c.width = 22));
  ws.getColumn(2).width = 48;
  download("decide-india.xlsx", new Blob([await book.xlsx.writeBuffer()]));
}
export function Budget() {
  const { d, t, ta, path, go } = useApp();
  const [area, filter] = useState(""),
    [cat, set] = useState(""),
    [cycle, pick] = useState(-1);
  const r = d.archives[cycle] || d.round,
    results = cycle >= 0 ? d.archives[cycle].results : d.results,
    done = closed(r);
  const pse = d.projects.filter(
    (p) =>
      (!area ||
        p.area === area ||
        "Zone " + p.zone === area ||
        "Ward " + p.ward === area) &&
      (!cat || p.cat === Number(cat)),
  );
  const ids = pse.map((p) => p.id),
    list = results.filter((x) => ids.includes(x.id)),
    total = results.reduce((s, x) => s + (x.selected ? x.cost : 0), 0);
  const chosen = pse.filter((p) => p.phase === "selected");
  const relevant = pse.filter((p) => r.ids.includes(p.id)),
    expense = chosen.reduce((s, p) => s + p.spent, 0);
  const labels = [
    ["/budget", "Budget", "நிதி"],
    ["/voting", "Voting", "வாக்கு"],
    ["/budget/simulator", "Simulator", "மாதிரி"],
    ["/results", "Results", "முடிவுகள்"],
    ["/transparency", "Transparency", "தரவு"],
    ["/implementation", "Progress", "முன்னேற்றம்"],
  ];
  const lines = [
    [
      "ID",
      "Project",
      "Area",
      "Category",
      "Cost INR",
      "Stage",
      "Expenditure INR",
      "Progress %",
      "Score",
    ],
    ...(path === "/implementation" ? chosen : relevant).map((p) => [
      p.id,
      p.title,
      p.area,
      categories[p.cat][0],
      p.cost,
      p.phase,
      p.spent,
      p.progress,
      list.find((x) => x.id === p.id)?.score ?? "",
    ]),
  ];
  const groups = categories.map((x, i) => ({
    name: x[+ta],
    value: relevant
      .filter(
        (p) =>
          p.cat === i &&
          (!done || results.find((y) => y.id === p.id)?.selected),
      )
      .reduce((n, p) => n + p.cost, 0),
    fill: colours[i],
  }));
  return (
    <main className="wrapPage stack">
      <Heading
        title={t("Community budget", "சமூக நிதி")}
        description={
          r.name +
          " · " +
          (d.demo
            ? t("Demo funds", "மாதிரி நிதி")
            : t("Participatory budgeting", "பங்கேற்பு நிதி"))
        }
      />
      <Tabs
        items={labels.map((x) => x[ta ? 2 : 1])}
        active={labels.findIndex((x) => x[0] === path)}
        set={(i) => go(labels[i][0])}
      />
      {path === "/budget/simulator" ? (
        <>
          <ProjectMix key={d.stamp} />
          <Simulator />
        </>
      ) : (
        <>
          <div className="row wrap">
            <Select cls="auto" label="Area" value={area} onChange={filter}>
              <option value="">
                {t("All neighbourhoods", "அனைத்து பகுதிகளும்")}
              </option>
              {[
                ...new Set(
                  d.projects.flatMap((p) => [
                    p.area,
                    ...(p.ward ? ["Ward " + p.ward] : []),
                    ...(p.zone ? ["Zone " + p.zone] : []),
                  ]),
                ),
              ]
                .sort()
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </Select>
            <Select cls="auto" label="Category" value={cat} onChange={set}>
              <option value="">{t("All categories", "அனைத்து வகைகள்")}</option>
              {categories.map((x, i) => (
                <option key={i} value={i}>
                  {x[+ta]}
                </option>
              ))}
            </Select>
            {path !== "/implementation" && (
              <Select
                cls="auto"
                label="Round"
                value={cycle}
                onChange={(v) => pick(+v)}
              >
                <option value={-1}>{d.round.name}</option>
                {d.archives.map(
                  (x, i) =>
                    x.start !== d.round.start && (
                      <option key={i} value={i}>
                        {x.name}
                      </option>
                    ),
                )}
              </Select>
            )}
          </div>
          {path === "/implementation" ? (
            <>
              <h2>
                {t("Selected projects", "தேர்ந்தெடுத்த திட்டங்கள்")} · {chosen.length}
              </h2>
              <p>
                {t("Reported spending across all rounds", "மொத்த செலவு")} ·{" "}
                {money(expense)}
              </p>
              {chosen.map((p) => (
                <A
                  className="box pad stack"
                  href={"/projects/" + p.id + "?tab=history"}
                  key={p.id}
                >
                  <h3>{titleOf(p, ta)}</h3>
                  <p>
                    {p.area} · {money(p.spent)} / {money(p.cost)}
                  </p>
                  <progress max="100" value={p.progress} />
                  <small>
                    {p.progress}% · {p.history[0]?.text}
                  </small>
                </A>
              ))}
              {!chosen.length && (
                <Empty>{t("No projects selected yet.", "திட்டங்கள் இல்லை.")}</Empty>
              )}
            </>
          ) : (
            <>
              <div className="grid3">
                {[
                  [t("City budget", "மொத்தம்"), money(r.budget)],
                  [t("Allocated", "ஒதுக்கீடு"), done ? money(total) : "—"],
                  [
                    t("Remaining", "மீதம்"),
                    done ? money(r.budget - total) : money(r.budget),
                  ],
                ].map((x) => (
                  <div className="panel stack" key={x[0]}>
                    <small>{x[0]}</small>
                    <h2>{x[1]}</h2>
                  </div>
                ))}
              </div>
              {!done && (
                <div className="info row wrap between">
                  {t(
                    "Individual scores stay hidden until voting closes.",
                    "வாக்குப்பதிவு முடியும் வரை முடிவுகள் மறைக்கப்பட்டிருக்கும்.",
                  )}{" "}
                  · {day(r.deadline, ta)}
                  <A className="btn compact" href="/voting">
                    {t("Open ballot", "வாக்களி")}
                  </A>
                </div>
              )}
              {path !== "/results" && (
                <div className="grid2">
                  <div className="box pad stack">
                    <h3>
                      {done
                        ? t("Selected costs", "ஒதுக்கப்பட்ட நிதி")
                        : t("Proposed costs", "மதிப்பிடப்பட்ட செலவு")}
                    </h3>
                    <Chart groups={groups} />
                  </div>
                  <div className="box pad stack">
                    <h3>{t("Participation", "பங்கேற்பு")}</h3>
                    <div className="lineRow">
                      {t("Matching projects", "திட்டங்கள்")}
                      <b className="push">{relevant.length}</b>
                    </div>
                    <div className="lineRow">
                      {t("City ballots", "வாக்காளர்கள்")}
                      <b className="push">
                        {cycle >= 0 ? d.archives[cycle].voters : d.voters}
                      </b>
                    </div>
                    <p>
                      {t(
                        "Each resident has 100 credits. Votes cost the square of the number assigned to each project. The city budget is shared across all areas.",
                        "ஒவ்வொருவருக்கும் 100 புள்ளிகள். நிதி நகரம் முழுவதும் பகிரப்படும்.",
                      )}
                    </p>
                    <A href="/how-it-works" className="textBtn">
                      {t("How funding works", "நிதி ஒதுக்கீடு")}
                    </A>
                  </div>
                </div>
              )}
              {done && (
                <div className="stack">
                  <h2>{t("Funding results", "நிதி முடிவுகள்")}</h2>
                  {list.map((x) => (
                    <A
                      className="lineRow wrap"
                      key={x.id}
                      href={"/projects/" + x.id}
                    >
                      <strong>{x.title}</strong>
                      <small>
                        {x.score} {t("votes", "வாக்குகள்")} · {money(x.cost)}
                      </small>
                      <b className={"push " + (x.selected ? "green" : "muted")}>
                        {x.selected
                          ? t("Selected", "தேர்வு")
                          : x.score
                            ? t("Exceeds balance", "மீதியை விட அதிகம்")
                            : t("No support", "வாக்குகள் இல்லை")}
                      </b>
                    </A>
                  ))}
                  {!list.length && (
                    <Empty>
                      {t(
                        "No published results in this selection.",
                        "முடிவுகள் இல்லை.",
                      )}
                    </Empty>
                  )}
                </div>
              )}
              {path !== "/results" && (
                <div className="stack">
                  <h3>{t("Round projects", "சுற்றுத் திட்டங்கள்")}</h3>
                  {relevant.map((p) => (
                    <A
                      key={p.id}
                      className="lineRow wrap"
                      href={"/projects/" + p.id}
                    >
                      <span>{titleOf(p, ta)}</span>
                      <small>{p.area}</small>
                      <b className="push">{money(p.cost)}</b>
                    </A>
                  ))}
                </div>
              )}
            </>
          )}
          <div className="row wrap exports">
            <Download size={18} />
            {["csv", "xlsx", "json", "pdf"].map((x) => (
              <button
                key={x}
                onClick={() => exportRows(lines, x)}
                className="btn line compact"
              >
                {x.toUpperCase()}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
function Review({ p, progress = false }: { p: Project; progress?: boolean }) {
  const { d, t, ta, busy, run, toast } = useApp(),
    [cost, price] = useState(p.cost),
    [note, set] = useState(""),
    [photo, attach] = useState<File>(),
    [uploadKey, resetFile] = useState(0),
    [pct, percent] = useState(p.progress),
    [amount, change] = useState(p.spent);
  async function update(phase: string) {
    const ok = await run(
      {
        action: progress ? "update" : "review",
        id: p.id,
        phase,
        cost,
        text: note,
        progress: pct,
        spent: amount,
      },
      photo ? [photo] : [],
    );
    if (ok) {
      attach(undefined);
      resetFile(uploadKey + 1);
      set("");
      toast(t("Saved", "சேமிக்கப்பட்டது"));
    }
  }
  return (
    <div className="box pad stack">
      <div className="row wrap between">
        <A href={"/projects/" + p.id}>
          <h3>{p.title}</h3>
        </A>
        <small>
          {projectStatus(p, ta)} · {p.id}
        </small>
      </div>
      <p>{p.plan}</p>
      {progress && (
        <label>
          Site update photo · public, up to 2.8 MB
          <input
            key={uploadKey}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => attach(e.target.files?.[0])}
          />
        </label>
      )}
      {progress ? (
        <div className="grid2">
          <label>
            Progress %
            <input
              type="number"
              min={0}
              max={100}
              value={pct}
              onChange={(e) => percent(+e.target.value)}
            />
          </label>
          <label>
            Total spent ₹
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => change(+e.target.value)}
            />
          </label>
        </div>
      ) : (
        <label>
          {t("Reviewed cost ₹", "ஆய்வுத் தொகை ₹")}
          <input
            type="number"
            min={1}
            value={cost}
            onChange={(e) => price(+e.target.value)}
          />
        </label>
      )}
      <label>
        {t("Public note", "குறிப்பு")}
        <input
          value={note}
          maxLength={600}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {progress ? (
        <button className="btn" disabled={busy} onClick={() => update("")}>
          {t("Post update", "சேமி")}
        </button>
      ) : (
        <div className="row wrap">
          {[
            ["ready", "Approve for next round", "அங்கீகரி"],
            ["discussion", "Request changes", "திருத்தக் கோரு"],
            ["rejected", "Decline", "நிராகரி"],
          ].map((x) => (
            <button
              key={x[0]}
              className={"btn compact " + (x[0] !== "ready" ? "line" : "")}
              disabled={busy}
              onClick={() => update(x[0])}
            >
              {t(x[1], x[2])}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function Person({ person }: { person: View["users"][number] }) {
  const { run, t, toast, d } = useApp(),
    [reference, setRef] = useState(""),
    [user, set] = useState(person);
  return (
    <div className="box pad stack">
      <b>{person.name}</b>
      <small className="break">{person.id}</small>
      {!d.demo && !person.rostered && user.eligible && (
        <label>
          Verified roster reference (random R- code, never a government ID)
          <input value={reference} onChange={(e) => setRef(e.target.value)} />
        </label>
      )}
      <div className="row wrap">
        <Select
          label="Role"
          cls="auto"
          value={user.role}
          onChange={(v) => set({ ...user, role: v as Role })}
        >
          {["citizen", "moderator", "reviewer", "admin"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
        <label className="row">
          <input
            type="checkbox"
            checked={user.eligible}
            onChange={(e) => set({ ...user, eligible: e.target.checked })}
          />
          Eligible
        </label>
        <label className="row">
          <input
            type="checkbox"
            checked={!!user.disable}
            onChange={(e) => set({ ...user, disable: e.target.checked })}
          />
          Suspended
        </label>
        <button
          className="btn compact push"
          onClick={async () => {
            if (
              confirm("Confirm access change for " + person.name + "?") &&
              (await run({ action: "user", ...user, reference }))
            )
              toast("Updated");
          }}
        >
          {t("Save", "சேமி")}
        </button>
      </div>
    </div>
  );
}
export function Admin() {
  const { d, path, t, ta, run, toast, busy } = useApp(),
    u = d.profile!,
    sub = path.split("/")[2] || "";
  const links = [
    ["", "Overview"],
    ["proposals", "Proposals"],
    ["reviews", "Technical review"],
    ["moderation", "Moderation"],
    ["appeals", "Appeals"],
    ["users", "Citizens"],
    ["voting", "Voting"],
    ["budgets", "Budget cycles"],
    ["results", "Results"],
    ["projects", "Implementation"],
    ["expenses", "Expenditure"],
    ["discussions", "Discussions"],
    ["analytics", "Analytics"],
    ["geography", "Geography"],
    ["categories", "Categories"],
    ["announcements", "Announcements"],
    ["audit-logs", "Audit log"],
    ["settings", "Settings"],
  ];
  const [name, set] = useState(""),
    [budget, amount] = useState(100000000),
    [end, until] = useState(""),
    [news, write] = useState(""),
    [pop, open] = useState(false);
  const allowed = links.filter(
    ([link]) =>
      d.admin ||
      link === "" ||
      (u.role === "reviewer" && ["reviews", "proposals"].includes(link)) ||
      (u.role === "moderator" &&
        ["moderation", "appeals", "discussions"].includes(link)),
  );
  const taNav = [
    "கண்ணோட்டம்",
    "திட்டங்கள்",
    "தொழில்நுட்ப ஆய்வு",
    "மேற்பார்வை",
    "முறையீடுகள்",
    "குடிமக்கள்",
    "வாக்குப்பதிவு",
    "நிதிச் சுற்றுகள்",
    "முடிவுகள்",
    "நடைமுறை",
    "செலவு",
    "விவாதம்",
    "பகுப்பாய்வு",
    "புவியியல்",
    "வகைகள்",
    "அறிவிப்புகள்",
    "செயல்பாட்டு பதிவு",
    "அமைப்புகள்",
  ];
  const labelFor = (k: string) => {
    const i = links.findIndex((l) => l[0] === k);
    return i < 0 ? "" : t(links[i][1], taNav[i]);
  };
  const title = allowed.some((l) => l[0] === sub) ? labelFor(sub) : "";
  const review = d.projects.filter((x) =>
    ["ready", "discussion", "rejected"].includes(x.phase),
  );
  const selected = d.projects.filter((x) => x.phase === "selected");
  if (!title || (!d.admin && u.role === "citizen"))
    return (
      <Empty>{t("Authorised organisers only.", "நிர்வாகிகளுக்கு மட்டும்.")}</Empty>
    );
  return (
    <main className="wrapPage dash">
      <aside className="side">
        {d.admin && <A href="/actions">Volunteer desk</A>}
        {allowed.map(([k, v]) => (
          <A
            className={k === sub ? "on" : ""}
            key={k}
            href={"/admin" + (k ? "/" + k : "")}
          >
            {labelFor(k)}
          </A>
        ))}
      </aside>
      <section className="stack">
        <Heading title={title} description={"Decide India · " + u.role} />
        {sub === "" && (
          <>
            <div className="stats panel">
              {[
                [d.memberCount, "Citizens"],
                [d.projects.length, "Projects"],
                [d.reports.length, "Reports"],
                [d.voters, "Ballots"],
              ].map(([v, k]) => (
                <div key={k}>
                  <strong>{v}</strong>
                  <small>{k}</small>
                </div>
              ))}
            </div>
            <h3>{d.round.name}</h3>
            <p>
              {money(d.round.budget)} · {day(d.round.deadline)} IST
            </p>
            <p>
              {review.filter((p) => p.phase === "discussion").length} proposals
              in discussion · {review.filter((p) => p.phase === "ready").length}{" "}
              ready for a future ballot.
            </p>
          </>
        )}
        {["proposals", "reviews"].includes(sub) && (
          <>
            {review.map((p) => (
              <Review key={p.id} p={p} />
            ))}
            {!review.length && <Empty>No open reviews</Empty>}
          </>
        )}
        {["moderation", "appeals"].includes(sub) && (
          <>
            {d.reports
              .filter((r) => sub !== "appeals" || r.reason.includes("Appeal"))
              .map((x) => {
                const post =
                  d.threads.find((t) => t.id === x.target) ||
                  d.comments.find((c) => c.id === x.target);
                return (
                  <div className="panel stack" key={x.id}>
                    <small>
                      {day(x.at)} · {x.target}
                    </small>
                    <p>{x.reason}</p>
                    {post ? (
                      <>
                        <p>{post.text}</p>
                        <button
                          className="textBtn"
                          onClick={() =>
                            run({ action: "moderate", id: x.target })
                          }
                        >
                          {post.hidden ? "Restore" : "Hide content"}
                        </button>
                      </>
                    ) : (
                      x.target !== "contact" && (
                        <A className="textBtn" href={"/projects/" + x.target}>
                          View project
                        </A>
                      )
                    )}
                    <button
                      className="btn line"
                      onClick={() => run({ action: "moderate", id: x.id })}
                    >
                      Mark resolved
                    </button>
                  </div>
                );
              })}
            <small>New reports and appeals appear here.</small>
          </>
        )}
        {sub === "users" && (
          <>
            <p>
              Approve eligibility only after independent resident verification.
              Your own access is locked.
            </p>
            {d.users
              .filter((x) => x.id !== d.uid)
              .map((x) => (
                <Person person={x} key={x.id} />
              ))}
          </>
        )}
        {["voting", "budgets"].includes(sub) && (
          <div className="box pad stack">
            <h3>
              {d.round.name} · {money(d.round.budget)}
            </h3>
            <p>
              100 credits per resident · {d.voters} ballots ·{" "}
              {day(d.round.deadline)} IST
            </p>
            {!d.round.closed ? (
              <button
                className="btn"
                onClick={() => open(true)}
                disabled={!d.demo && !closed(d.round)}
              >
                {t("Finalise results", "முடிவுகளை வெளியிடு")}
              </button>
            ) : (
              <>
                <h3>Open a new round</h3>
                <p>
                  All approved proposals within the budget will be frozen.
                  Inform participants of the rules before opening.
                </p>
                <label>
                  Name
                  <input value={name} onChange={(e) => set(e.target.value)} />
                </label>
                <label>
                  Budget ₹
                  <input
                    type="number"
                    value={budget}
                    onChange={(e) => amount(+e.target.value)}
                  />
                </label>
                <label>
                  Deadline (IST)
                  <input
                    type="datetime-local"
                    value={end}
                    onChange={(e) => until(e.target.value)}
                  />
                </label>
                <button
                  className="btn"
                  disabled={!name || !end}
                  onClick={() => open(true)}
                >
                  Review new round
                </button>
              </>
            )}
            {pop && (
              <Popup
                title={
                  d.round.closed ? "Start voting?" : "Finalise this round?"
                }
                close={() => open(false)}
              >
                <p>
                  {d.round.closed
                    ? name + " · " + money(budget) + " · " + end + " IST"
                    : "Voting will end immediately. Results and funding status will be published. This cannot be undone."}
                </p>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={async () => {
                    if (
                      (await run(
                        d.round.closed
                          ? {
                              action: "round",
                              name,
                              budget,
                              deadline: new Date(end + ":00+05:30").getTime(),
                            }
                          : { action: "close", stamp: d.stamp },
                      )) !== null
                    ) {
                      open(false);
                      toast("Round updated");
                    }
                  }}
                >
                  {t("Confirm", "உறுதி")}
                </button>
              </Popup>
            )}
          </div>
        )}
        {["results", "analytics"].includes(sub) && (
          <>
            <A
              href={sub === "results" ? "/results" : "/transparency"}
              className="btn"
            >
              Public dashboard & exports
            </A>
            {d.archives.map((x) => (
              <div className="panel" key={x.start}>
                {x.name} · {x.voters} ballots ·{" "}
                {x.results.filter((r) => r.selected).length} selections
              </div>
            ))}
          </>
        )}
        {["projects", "expenses"].includes(sub) && (
          <>
            {selected.map((p) => (
              <Review key={p.id} p={p} progress />
            ))}
            {!selected.length && <Empty>No funded projects</Empty>}
          </>
        )}
        {sub === "discussions" &&
          [...d.threads, ...d.comments].map((x) => (
            <div className="lineRow wrap" key={x.id}>
              <p>
                {x.author} · {x.text}
              </p>
              <button
                className="btn line compact"
                onClick={() => run({ action: "moderate", id: x.id })}
              >
                {x.hidden ? "Restore" : "Hide"}
              </button>
              {d.admin && "title" in x && (
                <button
                  className="textBtn"
                  onClick={() => run({ action: "pin", id: x.id })}
                >
                  {x.pinned ? "Unpin" : "Pin"}
                </button>
              )}
            </div>
          ))}
        {sub === "announcements" && (
          <>
            <textarea
              value={news}
              onChange={(e) => write(e.target.value)}
              placeholder="Public announcement"
            />
            <button
              className="btn"
              onClick={async () => {
                if ((await run({ action: "announce", text: news })) !== null) {
                  write("");
                  toast("Published");
                }
              }}
            >
              {t("Publish to all residents", "அனைவருக்கும் வெளியிடு")}
            </button>
          </>
        )}
        {sub === "audit-logs" && (
          <>
            {d.audit.map((x, i) => (
              <p key={i}>
                {day(x.at)} · {x.text}
              </p>
            ))}
            {!d.audit.length && <Empty>No actions yet</Empty>}
          </>
        )}
        {sub === "settings" && (
          <div className="panel stack">
            <p>Backend · {d.backend}</p>
            <p>{d.demo ? "Simulation" : "Resident verification required"}</p>
            <p>{cities[d.city].name} · Asia/Kolkata · INR</p>
            <p>
              Infrastructure settings are managed through server environment
              variables.
            </p>
          </div>
        )}
        {sub === "geography" && (
          <>
            <A className="btn line" href="/map">
              Map and reference overlays
            </A>
            {[...new Set(d.projects.map((p) => p.zone).filter(Boolean))].map(
              (x) => (
                <p key={x}>
                  {x} · {d.projects.filter((p) => p.zone === x).length} projects
                </p>
              ),
            )}
          </>
        )}
        {sub === "categories" &&
          categories.map((x, i) => (
            <A className="lineRow" key={i} href={"/categories/" + i}>
              {x[+ta]} · {d.projects.filter((p) => p.cat === i).length}
            </A>
          ))}
      </section>
    </main>
  );
}

function ProjectMix() {
  const { d } = useApp(),
    [ids, select] = useState<string[]>([]),
    [share, setShare] = useState(30),
    [pair, compare] = useState<string[]>([]);
  const projects = d.projects.filter((p) => d.round.ids.includes(p.id));
  const source = (id: string) => d.social.funds[id] || "Unassigned";
  const csr = Math.round((d.round.budget * share) / 100),
    city = d.round.budget - csr;
  const selected = projects.filter((p) => ids.includes(p.id));
  const total = selected.reduce((n, p) => n + p.cost, 0);
  const usedCSR = selected
    .filter((p) => source(p.id) === "CSR")
    .reduce((n, p) => n + p.cost, 0);
  const usedCity = total - usedCSR;
  return (
    <section className="box pad stack">
      <div className="row wrap between">
        <h2>Build a project shortlist</h2>
        <b>{money(d.round.budget - total)} left</b>
      </div>
      <p>
        Set a hypothetical CSR share. Each project must fit its funding source.
        Unassigned and community projects use the general pool here. This
        exercise does not submit a ballot or commit funds.
      </p>
      <label>
        CSR share · {share}%
        <input
          type="range"
          min={Math.ceil((usedCSR * 100) / d.round.budget)}
          max={100 - Math.ceil((usedCity * 100) / d.round.budget)}
          value={share}
          onChange={(e) => setShare(+e.target.value)}
        />
      </label>
      <div className="grid2">
        <div className="panel">
          Municipal / general remaining <b>{money(city - usedCity)}</b>
        </div>
        <div className="panel">
          CSR remaining <b>{money(csr - usedCSR)}</b>
        </div>
      </div>
      {projects.map((p) => {
        const chosen = ids.includes(p.id),
          allow =
            source(p.id) === "CSR"
              ? p.cost <= csr - usedCSR
              : p.cost <= city - usedCity;
        return (
          <div key={p.id} className="row wrap between">
            <label className="row">
              <input
                type="checkbox"
                checked={chosen}
                disabled={!chosen && !allow}
                onChange={() =>
                  select(
                    chosen ? ids.filter((v) => v !== p.id) : [...ids, p.id],
                  )
                }
              />
              <span>
                {p.title}
                <br />
                <small>
                  {source(p.id)} · {money(p.cost)}
                  {!chosen && !allow ? " · Over available budget" : ""}
                </small>
              </span>
            </label>
            <button
              className="btn line compact"
              aria-pressed={pair.includes(p.id)}
              onClick={() =>
                compare(
                  pair.includes(p.id)
                    ? pair.filter((v) => v !== p.id)
                    : [...pair.slice(-1), p.id],
                )
              }
            >
              {pair.includes(p.id) ? "Remove comparison" : "Compare"}
            </button>
          </div>
        );
      })}
      {pair.length > 0 && (
        <div className="grid2">
          {pair.map((id) => {
            const p = projects.find((p) => p.id === id);
            return p ? (
              <div className="panel stack" key={p.id}>
                <A href={"/projects/" + p.id}>
                  <b>{p.title} ↗</b>
                </A>
                <strong>
                  {money(p.cost)} · {p.area}
                </strong>
                <p>{p.plan}</p>
                <small>
                  Annual upkeep ·{" "}
                  {p.maintenance ? money(p.maintenance) : "Unknown"}
                </small>
              </div>
            ) : null;
          })}
        </div>
      )}
      <div className="row wrap">
        <button
          className="btn line"
          onClick={() => {
            select([]);
            compare([]);
            setShare(30);
          }}
        >
          Reset shortlist
        </button>
        <A className="btn" href="/voting">
          Go to voting
        </A>
      </div>
    </section>
  );
}
