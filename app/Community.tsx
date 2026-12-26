"use client";
import { localText } from "@/lib/ta";
import { WorkCheck, DigestPanel } from "./Participation";
import { useState, useEffect, useRef } from "react";
import {
  A,
  Heading,
  Select,
  Popup,
  ProjectImage,
  Category,
  Tabs,
  Empty,
  Share,
  Save,
  Feedback,
  Follow,
  useApp,
  useWallet,
} from "./ui";
import { cities } from "@/lib/cities";
import { AreaInput } from "./Account";
import {
  type Idea,
  type Point,
  validPoint,
  issue,
  point as getPoint,
  blank,
  places,
  categories,
  day,
  titleOf,
  money,
  projectStatus,
  closed,
  spent,
  distance,
  similar,
} from "@/lib/model";
import {
  ChevronRight,
  MessagesSquare,
  Plus,
  CheckCircle,
  FileText,
  Trash2,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
const MapPanel = dynamic(() => import("./Map"), { ssr: false });
export function Propose({ editId }: { editId: string }) {
  const { d, t, ta, run, go, toast, busy } = useApp(),
    areas = places(d.city),
    point = (v: string) => getPoint(v, d.city),
    existing = d.projects.find((p) => p.id === editId);
  const [step, jump] = useState(0),
    [p, change] = useState<Idea>(() => {
      const sp = new URLSearchParams(location.search);
      if (existing) return { ...existing };
      const a =
        sp.get("area") ||
        (d.profile!.area === "Citywide" ? "" : d.profile!.area);
      const pos = { lat: Number(sp.get("lat")), lng: Number(sp.get("lng")) };
      if (validPoint(pos, d.city))
        return {
          ...blank,
          ...pos,
          area: Object.keys(areas).sort(
            (a, b) => distance(point(a), pos) - distance(point(b), pos),
          )[0],
        };
      if (sp.has("title"))
        return {
          ...blank,
          title: sp.get("title")!.slice(0, 110),
          need: sp.get("body")?.slice(0, 1500) || "",
          area: a,
          ...point(a),
        };
      return d.draft || { ...blank, area: a, ...point(a) };
    });
  const [files, attach] = useState<File[]>([]),
    [saved, stamp] = useState(""),
    [help, setHelp] = useState(""),
    [estimate, ask] = useState(false);
  const set = (v: Partial<Idea>) => change((x) => ({ ...x, ...v }));
  const steps = ta
    ? ["யோசனை", "இடம்", "செலவு", "கோப்புகள்", "சோதனை", "முன்னோட்டம்"]
    : ["Idea", "Location", "Cost", "Files", "Checks", "Preview"];
  const list = p.items || [],
    total = list.reduce((s, i) => s + i.qty * i.rate, 0);
  function items(next: typeof list) {
    set({ items: next, cost: next.reduce((s, i) => s + i.qty * i.rate, 0) });
  }
  const problem =
    issue(
      p,
      d.projects.filter((x) => x.id !== editId),
      ta,
      d.city,
    ) ||
    (list.some((x) => !x.name.trim() || x.rate <= 0 || x.qty <= 0) ||
    (list.length && p.cost !== total)
      ? t(
          "Give each expense a name, quantity and price.",
          "செலவு விவரங்களை நிரப்பவும்.",
        )
      : "") ||
    (p.polygon?.length && p.polygon.length < 3
      ? t("Complete or clear the area outline.", "எல்லையை நிறைவு செய்யவும்.")
      : "");
  const duplicate = d.projects
    .filter(
      (x) =>
        x.id !== editId &&
        ((distance(x, p) < 1.2 && x.cat === p.cat) ||
          similar(x.title, p.title) > 0.58),
    )
    .slice(0, 3);
  const published = useRef(false);
  async function save() {
    if (published.current || editId) return;
    if ((await run({ action: "draft", idea: p })) !== null)
      stamp(t("Draft saved", "வரைவு சேமிக்கப்பட்டது"));
  }
  useEffect(() => {
    if (editId || (!p.title && !p.plan && !p.need)) return;
    stamp("");
    const timer = setTimeout(save, 1400);
    return () => clearTimeout(timer);
  }, [p]);
  async function publish() {
    if (problem) {
      toast(problem);
      return;
    }
    published.current = true;
    const id = await run({ action: "proposal", idea: p, id: editId }, files);
    if (id) {
      toast(t("Published for discussion", "விவாதத்திற்கு வெளியிடப்பட்டது"));
      go("/projects/" + id);
    } else published.current = false;
  }
  const num = (key: "people" | "months" | "maintenance", label: string) => (
    <label>
      {label}
      <input
        type="number"
        min={0}
        value={p[key] || ""}
        onChange={(e) => set({ [key]: Number(e.target.value) })}
      />
    </label>
  );
  const map = (pos: Point) =>
    set({ lat: +pos.lat.toFixed(6), lng: +pos.lng.toFixed(6) });
  if (
    editId &&
    (!existing || !d.own.includes(editId) || existing.phase !== "discussion")
  )
    return <Empty>{t("This version is locked.", "திருத்த முடியாது.")}</Empty>;
  return (
    <main className="narrow stack">
      <Heading
        title={
          editId
            ? t("Edit proposal", "திருத்து")
            : t("Propose an idea", "யோசனை அளி")
        }
        description={t(
          "Share a change that would benefit your neighbourhood.",
          "உங்கள் பகுதிக்கான மேம்பாட்டை முன்மொழியுங்கள்.",
        )}
      />
      <div className="wizard">
        {steps.map((s, i) => (
          <button
            key={i}
            className={i <= step ? "done" : ""}
            onClick={() => jump(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="box pad stack">
        <div className="row between">
          <small>{step + 1} / 6</small>
          <small className="green">{saved}</small>
        </div>
        {step === 0 && (
          <>
            <h2>{t("What would you change?", "எதை மாற்ற விரும்புகிறீர்கள்?")}</h2>
            <label>
              {t("Project title", "திட்டத் தலைப்பு")}
              <input
                maxLength={110}
                placeholder={t(
                  "A shaded walking path in " + Object.keys(areas)[0],
                  "அடையாறில் நிழல் நடைபாதை",
                )}
                value={p.title}
                onChange={(e) => set({ title: e.target.value })}
              />
            </label>
            <label>
              {t("Category", "வகை")}
              <Select
                label="Category"
                value={p.cat}
                onChange={(v) => set({ cat: +v })}
              >
                {categories.map((x, i) => (
                  <option key={i} value={i}>
                    {x[+ta]}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              {t("What problem do you see?", "சிக்கல் என்ன?")}
              <textarea
                maxLength={1500}
                placeholder={t(
                  "Describe who is affected and why.",
                  "யார் பாதிக்கப்படுகிறார்கள்?",
                )}
                value={p.need}
                onChange={(e) => set({ need: e.target.value })}
              />
            </label>
            <label>
              {t("Your proposed solution", "உங்கள் தீர்வு")}
              <textarea
                maxLength={1500}
                placeholder={t(
                  "What should be built or improved?",
                  "எதை மேம்படுத்த வேண்டும்?",
                )}
                value={p.plan}
                onChange={(e) => set({ plan: e.target.value })}
              />
            </label>
            {d.ai && (
              <>
                <button
                  className="textBtn"
                  onClick={async () =>
                    setHelp(
                      (await run({
                        action: "assist",
                        text: p.need + " " + p.plan,
                      })) || "",
                    )
                  }
                >
                  {t(
                    "Writing assistant · Send text for writing suggestions",
                    "எழுத்து உதவி பெறுக",
                  )}
                </button>
                {help && (
                  <div className="panel">
                    <p>{help}</p>
                    <button
                      className="btn tint"
                      onClick={() => set({ plan: help.slice(0, 1500) })}
                    >
                      {t("Use draft", "பயன்படுத்து")}
                    </button>
                  </div>
                )}
              </>
            )}
            <label>
              {t("Expected benefits (optional)", "நன்மைகள்")}
              <input
                maxLength={500}
                value={p.benefit || ""}
                onChange={(e) => set({ benefit: e.target.value })}
              />
            </label>
            {num(
              "people",
              t("People who could benefit (optional)", "பயனாளிகள்"),
            )}
          </>
        )}
        {step === 1 && (
          <>
            <h2>{t("Pin the location", "இடத்தைத் தேர்ந்தெடுக்கவும்")}</h2>
            <label className="row">
              <input
                type="checkbox"
                checked={!!p.citywide}
                onChange={(e) =>
                  set({
                    citywide: e.target.checked,
                    area: e.target.checked
                      ? cities[d.city].name
                      : d.profile!.area,
                    ...point(
                      e.target.checked ? cities[d.city].name : d.profile!.area,
                    ),
                  })
                }
              />
              {t("City-wide project", "நகரம் முழுவதும்")}
            </label>
            {!p.citywide && (
              <>
                <AreaInput
                  value={p.area}
                  set={(v) =>
                    set({
                      area: v,
                      ...(Object.hasOwn(areas, v) &&
                      !location.search.includes("lat=")
                        ? point(v)
                        : {}),
                    })
                  }
                />
                {d.city !== "chennai" && (
                  <label>
                    Ward number (optional, resident supplied)
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      value={p.reportedWard || ""}
                      onChange={(e) =>
                        set({
                          reportedWard: e.target.value
                            ? +e.target.value
                            : undefined,
                        })
                      }
                    />
                  </label>
                )}
                <p className="small">
                  {t(
                    "Tap a public location or drag the pin. Confirm the position before continuing.",
                    "வரைபடத்தில் இடத்தைக் குறிக்கவும்.",
                  )}
                </p>
                <MapPanel
                  projects={[]}
                  pos={p}
                  onPoint={map}
                  poly={p.polygon}
                  setPoly={(polygon) => set({ polygon })}
                />
                <div className="grid2">
                  {(["lat", "lng"] as const).map((k, i) => (
                    <label key={k}>
                      {i
                        ? t("Longitude", "தீர்க்கரேகை")
                        : t("Latitude", "அட்சரேகை")}
                      <input
                        type="number"
                        step=".000001"
                        value={p[k]}
                        onChange={(e) => set({ [k]: Number(e.target.value) })}
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <h2>{t("Estimate the cost", "செலவு மதிப்பீடு")}</h2>
            <label className="row">
              <input
                type="checkbox"
                checked={estimate}
                onChange={(e) => {
                  ask(e.target.checked);
                  if (e.target.checked) items([]);
                }}
              />
              {t("Request help estimating the cost", "மதிப்பிட உதவி தேவை")}
            </label>
            {!estimate && (
              <>
                <label>
                  {t("Total in rupees", "மொத்தம் ₹")}
                  <input
                    type="number"
                    min="0"
                    max={100000000}
                    disabled={!!list.length}
                    placeholder="3500000"
                    value={p.cost || ""}
                    onChange={(e) => set({ cost: Number(e.target.value) })}
                  />
                </label>
                {list.map((item, i) => (
                  <div className="row expense" key={i}>
                    {(["name", "qty", "rate"] as const).map((k, j) => (
                      <label key={k}>
                        {
                          [
                            t("Expense", "செலவு"),
                            t("Qty", "எண்"),
                            t("Unit ₹", "விலை"),
                          ][j]
                        }
                        <input
                          type={j ? "number" : "text"}
                          min="1"
                          value={item[k] || ""}
                          onChange={(e) =>
                            items(
                              list.map((x, n) =>
                                n === i
                                  ? {
                                      ...x,
                                      [k]: j
                                        ? Number(e.target.value)
                                        : e.target.value,
                                    }
                                  : x,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                    <button
                      className="icon"
                      aria-label="Remove"
                      onClick={() => items(list.filter((_, n) => n !== i))}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
                {list.length < 20 && (
                  <button
                    className="textBtn"
                    onClick={() =>
                      items([...list, { name: "", qty: 1, rate: 0 }])
                    }
                  >
                    <Plus size={16} />
                    {t("Build itemised estimate", "செலவைச் சேர்")}
                  </button>
                )}
                <strong>{money(p.cost)}</strong>
              </>
            )}
            <div className="grid2">
              {num("months", t("Duration in months", "மாதங்கள்"))}
              {num("maintenance", t("Annual upkeep in ₹", "பராமரிப்பு ₹"))}
            </div>
            <small>
              {t(
                "Zero cost requests an estimate. Reviewers confirm the amount before voting.",
                "தொகை ஆய்வுக்குப் பிறகு உறுதி செய்யப்படும்.",
              )}
            </small>
          </>
        )}
        {step === 3 && (
          <>
            <h2>{t("Supporting files", "ஆதாரக் கோப்புகள்")}</h2>
            <p>
              {t(
                "Optional · Public photos and PDFs only. Three files, 2.8 MB each, 4 MB total. Files upload at publication. New uploads replace earlier files.",
                "பொது புகைப்படங்கள் மற்றும் PDF மட்டும். மொத்தம் 4 MB.",
              )}
            </p>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => attach([...(e.target.files || [])])}
            />
            {files.map((f, i) => (
              <small key={i}>{f.name}</small>
            ))}
          </>
        )}
        {step === 4 && (
          <>
            <h2>{t("Proposal checks", "திட்டச் சரிபார்ப்பு")}</h2>
            {problem ? (
              <p className="red">{problem}</p>
            ) : (
              <div className="green row">
                <CheckCircle />
                {t(
                  "Basic checks passed. You can preview your idea.",
                  "சரிபார்ப்பு முடிந்தது.",
                )}
              </div>
            )}
            <p>
              {t(
                "We check essential fields, repeated text, contact details, possible duplicates, costs and coordinates. Passing these checks does not confirm feasibility.",
                "தகவல், நகல், இருப்பிடம் மற்றும் செலவுகள் சரிபார்க்கப்படும்.",
              )}
            </p>
            {!!duplicate.length && (
              <>
                <h3>{t("Related projects to review", "பிற திட்டங்கள்")}</h3>
                {duplicate.map((q) => (
                  <a
                    key={q.id}
                    className="lineRow blue"
                    target="_blank"
                    href={"/projects/" + q.id}
                  >
                    {q.title} · {q.area}
                  </a>
                ))}
              </>
            )}
          </>
        )}
        {step === 5 && (
          <>
            <small>
              {t("Preview", "முன்னோட்டம்")} · {p.area}
            </small>
            <h2>{p.title}</h2>
            <Category i={p.cat} />
            <p>{p.need}</p>
            <p>{p.plan}</p>
            <p>{p.benefit}</p>
            <strong>
              {p.cost
                ? money(p.cost)
                : t("Estimate requested", "மதிப்பீடு கோரப்பட்டது")}
            </strong>
            <small>
              {files.length} {t("new attachments", "புதிய கோப்புகள்")}
            </small>
            {problem ? (
              <p className="red">{problem}</p>
            ) : (
              <p className="info">
                {t(
                  "This proposal will be public. It can enter a future ballot after review.",
                  "பொதுவில் வெளியிடப்படும். ஆய்வுக்குப் பின் வாக்களிப்பு.",
                )}
              </p>
            )}
          </>
        )}
        <div className="row wrap divider">
          {step > 0 && (
            <button className="btn line" onClick={() => jump(step - 1)}>
              {t("Back", "முந்தைய")}
            </button>
          )}
          {!editId && (
            <button className="textBtn" disabled={busy} onClick={save}>
              {t("Save draft", "சேமி")}
            </button>
          )}
          <button
            className="btn push"
            disabled={busy || (!!problem && step === 5)}
            onClick={() => {
              if (step === 5) publish();
              else {
                jump(step === 4 && problem ? 0 : step + 1);
                scrollTo(0, 0);
              }
            }}
          >
            {step === 5
              ? t("Publish proposal", "வெளியிடு")
              : step === 4 && problem
                ? t("Fix details", "திருத்து")
                : t("Next", "அடுத்து")}
          </button>
        </div>
      </div>
    </main>
  );
}
function Comments({ topic }: { topic: string }) {
  const { d, t, ta, run, protect, busy } = useApp(),
    [text, set] = useState(""),
    [kind, choose] = useState("idea"),
    [reply, to] = useState(""),
    [sort, order] = useState("latest");
  const items = d.comments.filter((x) => x.topic === topic);
  const active = items.find((x) => x.id === reply),
    writer = useRef<HTMLTextAreaElement>(null);
  const render = (parent: string, depth = 0): React.ReactNode =>
    items
      .filter((c) => c.parent === parent)
      .sort((a, b) =>
        sort === "latest"
          ? b.at - a.at
          : (d.likes[b.id] || 0) - (d.likes[a.id] || 0),
      )
      .map((c) => (
        <div
          id={"reply-" + c.id}
          key={c.id}
          className={"comment " + (depth && depth < 4 ? "indent" : "")}
        >
          {c.hidden ? (
            <small>{t("Hidden by moderator", "மறைக்கப்பட்டது")}</small>
          ) : (
            <>
              <div className="row wrap">
                <b>{c.author}</b>
                <small>{day(c.at, ta)}</small>
                <small className="push">
                  {c.kind === "concern"
                    ? t("Concern", "கவலை")
                    : c.kind === "pro"
                      ? t("In favour", "ஆதரவு")
                      : t("Suggestion", "யோசனை")}
                </small>
              </div>
              <p>{localText(c.text, ta && c.id.startsWith("reply-"))}</p>
              <div className="row">
                <button
                  className="textBtn"
                  onClick={() => {
                    to(c.id);
                    writer.current?.focus();
                  }}
                >
                  {t("Reply", "பதில்")}
                </button>
                <Feedback id={c.id} />
              </div>
            </>
          )}
          {render(c.id, depth + 1)}
        </div>
      ));
  return (
    <div className="stack">
      <div className="row between wrap">
        <h3>
          {t("Discussion", "விவாதம்")} ({items.length})
        </h3>
        <Select cls="auto" label="Sort comments" value={sort} onChange={order}>
          <option value="latest">{t("Latest", "புதியவை")}</option>
          <option value="top">{t("Most helpful", "பயனுள்ளவை")}</option>
        </Select>
      </div>
      <DigestPanel id={topic} />{" "}
      {active && (
        <button className="textBtn" onClick={() => to("")}>
          {t("Replying to", "பதில்")} {active.author}
          <X size={14} />
        </button>
      )}
      <textarea
        ref={writer}
        maxLength={1200}
        aria-label="Comment"
        placeholder={t("Share your thoughts…", "உங்கள் கருத்து…")}
        value={text}
        onChange={(e) => set(e.target.value)}
      />
      <div className="row wrap between">
        <Select cls="auto" value={kind} onChange={choose} label="Contribution">
          <option value="idea">{t("Suggestion", "யோசனை")}</option>
          <option value="pro">{t("In favour", "ஆதரவு")}</option>
          <option value="concern">{t("Concern", "கவலை")}</option>
        </Select>
        <button
          className="btn"
          disabled={busy}
          onClick={async () => {
            if (
              protect() &&
              (await run({
                action: "comment",
                text,
                kind,
                id: topic,
                parent: reply,
              }))
            ) {
              set("");
              to("");
            }
          }}
        >
          {t("Post comment", "கருத்திடு")}
        </button>
      </div>
      {render("")}
    </div>
  );
}
export function ProjectPage({ id }: { id: string }) {
  const { d, t, ta, go, protect } = useApp(),
    p = d.projects.find((x) => x.id === id),
    [tab, set] = useState(
      location.search.includes("discussion")
        ? 1
        : location.search.includes("history")
          ? 3
          : 0,
    );
  const [photo, show] = useState(0),
    v = useWallet((x) => x.v) ?? d.votes;
  if (!p) return <Empty>{t("Project unavailable", "திட்டம் கிடைக்கவில்லை")}</Empty>;
  const images = p.files.filter((f) => f.kind === "image");
  const open = p.phase === "ballot" && !closed(d.round);
  return (
    <main className="wrapPage stack">
      <div className="row bread">
        <A href="/">{t("Projects", "திட்டங்கள்")}</A>
        <ChevronRight size={16} />
        {p.id}
      </div>
      <div className="split">
        <div className="stack">
          <div className="projectImage">
            {images.length ? (
              <img
                src={"/api/civic?file=" + images[photo].id}
                alt={titleOf(p, ta)}
              />
            ) : (
              <ProjectImage p={p} />
            )}
          </div>
          {images.length > 1 && (
            <div className="row">
              {images.map((i, n) => (
                <button className="tinyImg" key={i.id} onClick={() => show(n)}>
                  <img
                    className="cover"
                    alt={"Photo " + (n + 1)}
                    src={"/api/civic?file=" + i.id}
                  />
                </button>
              ))}
            </div>
          )}
          <div className="row wrap">
            <Category i={p.cat} />
            <small>
              {p.area}{" "}
              {p.ward &&
                " · Ward " +
                  p.ward +
                  (p.zone ? " · " + p.zone : " · resident supplied")}
            </small>
          </div>
          <h1>{titleOf(p, ta)}</h1>
          <p className="small">
            {p.author} · {day(p.at, ta)}{" "}
            {p.photo &&
              " · " + t("Demo project · illustrative photo", "மாதிரி திட்டம்")}
          </p>
          <Tabs
            active={tab}
            set={set}
            items={
              ta
                ? ["விவரம்", "விவாதம்", "செலவு", "வரலாறு", "வரைபடம்", "கோப்புகள்"]
                : [
                    "Overview",
                    "Discussion",
                    "Budget",
                    "Updates & history",
                    "Map",
                    "Files",
                  ]
            }
          />
          {tab === 0 && (
            <>
              <h3>{t("The problem", "சிக்கல்")}</h3>
              <p>{localText(p.need, ta && !!p.ta)}</p>
              <h3>{t("The proposal", "தீர்வு")}</h3>
              <p>{localText(p.plan, ta && !!p.ta)}</p>
              <WorkCheck project={p} /> {p.benefit && <p>{p.benefit}</p>}
              {!!p.people && (
                <small>
                  {p.people} {t("potential beneficiaries", "பயனாளிகள்")}
                </small>
              )}
              <button className="textBtn" onClick={() => set(1)}>
                {t("Join the discussion", "விவாதத்தில் சேரவும்")}
              </button>
            </>
          )}
          {tab === 1 && <Comments topic={id} />}
          {tab === 2 && (
            <>
              <h2>
                {t("Project budget", "நிதி")} · {money(p.cost)}
              </h2>
              {p.items?.map((x, i) => (
                <div className="lineRow" key={i}>
                  {x.name} · {x.qty} × {money(x.rate)}
                  <strong className="push">{money(x.qty * x.rate)}</strong>
                </div>
              ))}
              <p>
                {t("Annual upkeep", "ஆண்டு பராமரிப்பு")} ·{" "}
                {p.maintenance ? money(p.maintenance) : "—"}
                <br />
                {t("Duration in months", "மாதங்கள்")} · {p.months || "—"}
              </p>
              <p>
                {t("Spent", "செலவிட்டது")} · {money(p.spent)}
              </p>
            </>
          )}
          {tab === 3 &&
            p.history
              .slice()
              .sort((a, b) => b.at - a.at)
              .map((x, i) => (
                <div className="panel" key={i}>
                  <small>
                    {day(x.at, ta)} · {x.who || "Decide India"}
                  </small>
                  <p>{localText(x.text, ta)}</p>
                  {x.photo && (
                    <img
                      src={"/api/civic?file=" + x.photo}
                      alt={"Site update on " + day(x.at)}
                    />
                  )}
                  {x.before && (
                    <details>
                      <summary>{t("Previous version", "முந்தைய பதிவு")}</summary>
                      <p>
                        {x.before.title}
                        <br />
                        {x.before.need}
                        <br />
                        {x.before.plan}
                        <br />
                        {money(x.before.cost)}
                      </p>
                    </details>
                  )}
                </div>
              ))}
          {tab === 4 && <MapPanel projects={[p]} />}
          {tab === 5 &&
            (p.files.length ? (
              p.files.map((f, i) => (
                <a
                  className="lineRow blue"
                  key={f.id}
                  href={"/api/civic?file=" + f.id}
                  target="_blank"
                >
                  <FileText />
                  {t("Attachment", "கோப்பு")} {i + 1} · {f.kind}
                </a>
              ))
            ) : (
              <Empty>{t("No supporting files", "கோப்புகள் இல்லை")}</Empty>
            ))}
        </div>
        <aside className="box pad stack sticky projectSide">
          <div className="row between">
            <strong className="status green">
              {open ? t("Voting open", "வாக்களிப்பு") : projectStatus(p, ta)}
            </strong>
            <div className="row tight">
              <Save id={id} />
              <Share path={"/projects/" + id} />
            </div>
          </div>
          <div>
            <small>{t("Project cost", "செலவு")}</small>
            <h2>
              {p.cost
                ? money(p.cost)
                : t("Awaiting estimate", "மதிப்பீடு நிலுவை")}
            </h2>
          </div>
          {open ? (
            <>
              <p>
                {t("Voting closes", "முடிவு")} · {day(d.round.deadline, ta)}
              </p>
              <div className="panel">
                <b>{100 - spent(v)} / 100</b> {t("credits left", "புள்ளிகள்")}
              </div>
              <button
                className="btn"
                onClick={() => go("/voting?project=" + id)}
              >
                {t("Vote on this project", "வாக்களி")}
              </button>
            </>
          ) : p.phase === "selected" ? (
            <>
              <progress value={p.progress} max="100" />
              <small>
                {p.progress}% · {money(p.spent)}
              </small>
            </>
          ) : (
            <p>{p.history.slice().sort((a, b) => b.at - a.at)[0]?.text}</p>
          )}
          {p.phase === "discussion" && d.own.includes(id) && (
            <A className="btn line" href={"/proposals/" + id + "/edit"}>
              {t("Edit proposal", "திருத்து")}
            </A>
          )}
          <div className="row wrap between">
            <Follow id={id} />
            <Feedback
              id={id}
              appeal={p.phase === "rejected" && d.own.includes(id)}
            />
          </div>
        </aside>
      </div>
    </main>
  );
}
export function Discussion({ id }: { id?: string }) {
  const { d, t, ta, run, busy, go, protect } = useApp(),
    thread = d.threads.find((x) => x.id === id);
  const group = new URLSearchParams(location.search).get("team");
  const [newPost, open] = useState(group !== null && !id),
    [title, edit] = useState(thread?.title || ""),
    [text, write] = useState(thread?.text || ""),
    [opts, options] = useState(""),
    [query, search] = useState(""),
    [sort, order] = useState("top"),
    [category, choose] = useState("General"),
    [filter, select] = useState("");
  const count = (id: string) =>
    d.comments.filter((c) => c.topic === id && !c.hidden).length;
  const threads = d.threads
    .filter(
      (x) =>
        !x.hidden &&
        (!filter || x.category === filter) &&
        [x.title, x.text, x.author]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        (sort === "latest" ? b.at - a.at : count(b.id) - count(a.id)),
    );
  const cats = [
    "General",
    ...categories.map((x) => x[0]),
    "Youth",
    "Accessibility",
    "Budget",
    "Public services",
  ];
  if (id && !thread)
    return <Empty>{t("Discussion unavailable", "விவாதம் கிடைக்கவில்லை")}</Empty>;
  return (
    <main className="narrow stack">
      {thread ? (
        <>
          <A className="bread" href="/discussions">
            {t("All discussions", "அனைத்து விவாதங்கள்")}
          </A>
          <div className="stack box pad">
            <small>
              {thread.category} · {thread.author} · {day(thread.at, ta)}
            </small>
            <h1>
              {localText(thread.title, ta && thread.id.startsWith("forum-"))}
            </h1>
            <p>{thread.text}</p>
            {thread.options && (
              <div className="panel stack">
                <b>{t("Community poll · no credits spent", "கருத்துக்கணிப்பு")}</b>
                {thread.options.map((x, i) => (
                  <button
                    key={i}
                    className={
                      "btn " + (d.profile?.polls[id!] === i ? "" : "line")
                    }
                    onClick={() =>
                      protect() && run({ action: "poll", id, choice: i })
                    }
                  >
                    {x} · {d.pollCounts[id!][i]}
                  </button>
                ))}
              </div>
            )}
            <div className="row wrap">
              <Feedback id={id!} />
              <Share path={"/discussions/" + id} />
              <Save id={id!} />
              <Follow id={id!} />
              {d.own.includes(id!) && (
                <button className="textBtn" onClick={() => open(true)}>
                  {t("Edit", "திருத்து")}
                </button>
              )}
            </div>
            <A
              className="btn tint"
              href={
                "/proposals/new?" +
                new URLSearchParams({ title: thread.title, body: thread.text })
              }
            >
              {t("Turn into a proposal", "திட்டமாக மாற்று")}
            </A>
          </div>
          <div className="box pad">
            <Comments topic={id!} />
          </div>
        </>
      ) : (
        <>
          <Heading
            title={t("Discussions", "விவாதங்கள்")}
            description={t(
              "Ask a question, share local experience or start a community poll.",
              "கேள்வி கேளுங்கள் அல்லது கருத்துக்கணிப்பைத் தொடங்குங்கள்.",
            )}
          >
            <button className="btn" onClick={() => protect() && open(true)}>
              <Plus size={17} />
              {t("New discussion", "புதிய விவாதம்")}
            </button>
          </Heading>
          <input
            type="search"
            placeholder={t("Search discussions", "தேடவும்")}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="grid2">
            <Select label="Topic" value={filter} onChange={select}>
              <option value="">{t("All topics", "அனைத்தும்")}</option>
              {cats.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
            <Select label="Order" value={sort} onChange={order}>
              <option value="top">{t("Most discussed", "அதிக விவாதம்")}</option>
              <option value="latest">{t("Latest", "புதியவை")}</option>
            </Select>
          </div>
          {threads.map((x) => (
            <article key={x.id} className="box pad stack">
              <small>
                {x.pinned && "★ "}
                {x.category} · {x.author} · {day(x.at, ta)}
              </small>
              <A href={"/discussions/" + x.id}>
                <h3>{x.title}</h3>
              </A>
              <p>{x.text}</p>
              <div className="row wrap">
                <A className="textBtn" href={"/discussions/" + x.id}>
                  <MessagesSquare size={17} />
                  {count(x.id)} {t("replies", "பதில்கள்")}
                </A>
                <Feedback id={x.id} />
                <span className="push" />
                <Follow id={x.id} />
              </div>
            </article>
          ))}
          {!threads.length && (
            <Empty>{t("No discussions found", "விவாதங்கள் இல்லை")}</Empty>
          )}
        </>
      )}
      {newPost && (
        <Popup title={t("Discussion", "விவாதம்")} close={() => open(false)}>
          <label>
            {t("Title", "தலைப்பு")}
            <input
              value={title}
              maxLength={120}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <label>
            {t("Details", "விவரம்")}
            <textarea
              value={text}
              maxLength={1800}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          {!id && (
            <>
              <Select label="Topic" value={category} onChange={choose}>
                {cats.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </Select>
              <label>
                {t(
                  "Optional poll · 2–5 choices, one per line",
                  "கருத்துக்கணிப்பு · வரிக்கு ஒரு பதில்",
                )}
                <textarea
                  value={opts}
                  onChange={(e) => options(e.target.value)}
                />
              </label>
            </>
          )}
          <button
            className="btn"
            disabled={busy}
            onClick={async () => {
              const res = await run({
                action: "thread",
                team: group === null ? undefined : Number(group),
                title,
                text,
                category,
                id,
                options: opts.trim()
                  ? opts.split("\n").filter(Boolean)
                  : undefined,
              });
              if (res) {
                open(false);
                go("/discussions/" + res);
              }
            }}
          >
            {t("Publish", "வெளியிடு")}
          </button>
        </Popup>
      )}
    </main>
  );
}
