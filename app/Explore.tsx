"use client";
import { useState, useRef, useEffect } from "react";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  Map as MapIcon,
  ArrowDownWideNarrow,
  Grid2X2,
  ChevronDown,
  LocateFixed,
  MessagesSquare,
  LayoutGrid,
} from "lucide-react";
import {
  A,
  Popup,
  Select,
  icons,
  ProjectCard,
  Empty,
  useApp,
  colours,
} from "./ui";
import {
  places,
  distance,
  categories,
  titleOf,
  short,
  type Point,
} from "@/lib/model";
import dynamic from "next/dynamic";
const MapPanel = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => <div className="empty">Loading…</div>,
});
export function Explore() {
  const { t, ta, d, path, go, toast } = useApp(),
    map = path === "/map";
  const [query, search] = useState(""),
    [area, place] = useState(""),
    [cat, choose] = useState(-1),
    [sort, order] = useState("featured"),
    [filter, open] = useState(false),
    [stage, phase] = useState(""),
    [limit, max] = useState(0),
    [ward, setWard] = useState(""),
    [saved, only] = useState(false),
    [local, near] = useState<Point>(),
    [size, more] = useState(9),
    [focus, suggest] = useState(false);
  const [recent, history] = useState<string[]>([]);
  const list = useRef<HTMLElement>(null);
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    if (sp.has("cat")) choose(Number(sp.get("cat")));
    if (sp.has("stage")) phase(sp.get("stage")!);
    if (sp.has("area")) place(sp.get("area")!);
    if (sp.get("filters")) open(true);
    if (sp.has("q")) search(sp.get("q")!);
    if (path.startsWith("/categories/")) choose(Number(path.split("/")[2]));
    if (path.startsWith("/wards/")) setWard(path.split("/")[2]);
    try {
      history(JSON.parse(localStorage["di-recent-" + d.city] || "[]"));
    } catch {}
  }, [path]);
  const q = query.trim().toLowerCase();
  const locations = [
    ...new Set([
      ...Object.keys(places(d.city)),
      ...d.projects.map((x) => x.area),
    ]),
  ].sort();
  const cm = (id: string) =>
    d.comments.filter((x) => !x.hidden && x.topic === id).length;
  const results = d.projects.filter(
    (p) =>
      (cat < 0 || cat === p.cat) &&
      (!area || p.area === area) &&
      (!ward || String(p.ward) === ward) &&
      (!limit || p.cost <= limit) &&
      (!stage || p.phase === stage) &&
      (!saved || d.profile?.saved.includes(p.id)) &&
      (!local || distance(p, local) < 6) &&
      [
        p.title,
        p.ta?.[0],
        p.area,
        p.need,
        p.plan,
        "Ward " + p.ward,
        p.zone,
        ...categories[p.cat],
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  if (sort === "recent") results.sort((a, b) => b.at - a.at);
  if (sort === "popular") results.sort((a, b) => cm(b.id) - cm(a.id));
  if (sort === "lowest") results.sort((a, b) => a.cost - b.cost);
  if (sort === "trending")
    results.sort(
      (a, b) =>
        cm(b.id) + (d.likes[b.id] || 0) - cm(a.id) - (d.likes[a.id] || 0),
    );
  if (sort === "closing")
    results.sort((a, b) => +(b.phase === "ballot") - +(a.phase === "ballot"));
  if (local) results.sort((a, b) => distance(a, local) - distance(b, local));
  const count =
    Number(!!stage) +
    Number(!!limit) +
    Number(saved) +
    Number(!!ward) +
    Number(!!local);
  function clear() {
    search("");
    place("");
    choose(-1);
    order("featured");
    setWard("");
    max(0);
    only(false);
    near(undefined);
    phase("");
  }
  function submit(s: string) {
    search(s);
    if (s) {
      const rec = [s, ...recent.filter((i) => i !== s)].slice(0, 4);
      history(rec);
      localStorage["di-recent-" + d.city] = JSON.stringify(rec);
    }
    suggest(false);
    list.current?.scrollIntoView({ behavior: "smooth" });
  }
  const bar = (
    <div
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) suggest(false);
      }}
    >
      <Search size={21} />
      <input
        aria-label={t("Search projects", "திட்டங்களைத் தேடு")}
        placeholder={t("Search projects or places", "திட்டம், இடம்")}
        type="search"
        value={query}
        onFocus={() => suggest(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit(query);
          if (e.key === "Escape") suggest(false);
        }}
        onChange={(e) => search(e.target.value)}
      />
      <div className="searchArea">
        <MapPin size={17} />
        <Select
          label={t("Neighbourhood", "பகுதி")}
          value={area}
          onChange={(v) => {
            place(v);
            suggest(false);
          }}
        >
          <option value="">{t("All areas", "அனைத்தும்")}</option>
          {locations.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </div>
      {focus && (q || recent.length > 0) && (
        <div className="suggestions">
          {!q &&
            recent.map((x) => (
              <button key={x} onClick={() => submit(x)}>
                <Search size={16} />
                {x}
              </button>
            ))}
          {q &&
            results.slice(0, 3).map((x) => (
              <A key={x.id} href={"/projects/" + x.id}>
                <MapPin size={16} />
                {titleOf(x, ta)}
              </A>
            ))}
          {q &&
            d.threads
              .filter((x) => x.title.toLowerCase().includes(q))
              .slice(0, 2)
              .map((x) => (
                <A key={x.id} href={"/discussions/" + x.id}>
                  <MessagesSquare size={16} />
                  {x.title}
                </A>
              ))}
          {q && (
            <button onClick={() => submit(query)}>
              <Search size={16} />
              {t("Show matching projects", "தேடல் முடிவுகள்")} ({results.length})
            </button>
          )}
        </div>
      )}
    </div>
  );
  const chips = (
    <div className="chips">
      <button
        className={cat === -1 ? "chip active" : "chip"}
        onClick={() => choose(-1)}
      >
        <LayoutGrid size={17} />
        {t("All projects", "அனைத்தும்")}
      </button>
      {categories.map((pair, i) => {
        const Icon = icons[i];
        return (
          <button
            className={"chip " + (cat === i ? "active" : "")}
            key={i}
            onClick={() => choose(cat === i ? -1 : i)}
          >
            <Icon size={18} color={cat === i ? "currentColor" : colours[i]} />
            {t(pair[0], pair[1])}
          </button>
        );
      })}
    </div>
  );
  const filters = (
    <>
      <button
        className={"btn line compact " + (count ? "blue" : "")}
        onClick={() => open(true)}
      >
        <SlidersHorizontal size={17} />
        {t("Filters", "வடிகட்டி")}
        {count ? " (" + count + ")" : ""}
      </button>
      {filter && (
        <Popup
          title={t("Filter projects", "திட்ட வடிகட்டி")}
          close={() => open(false)}
        >
          <label>
            {t("Project stage", "திட்ட நிலை")}
            <Select label="Status" value={stage} onChange={phase}>
              <option value="">{t("All stages", "அனைத்தும்")}</option>
              {[
                "ballot",
                "discussion",
                "ready",
                "selected",
                "unfunded",
                "rejected",
              ].map((x, i) => (
                <option key={x} value={x}>
                  {t(
                    [
                      "On ballot",
                      "Discussion",
                      "Next round",
                      "Selected",
                      "Not funded",
                      "Declined",
                    ][i],
                    [
                      "வாக்களிப்பு",
                      "விவாதம்",
                      "அடுத்த சுற்று",
                      "தேர்வு",
                      "நிதியில்லை",
                      "நிராகரிப்பு",
                    ][i],
                  )}
                </option>
              ))}
            </Select>
          </label>
          <label>
            {d.city === "chennai"
              ? t("Ward · reference boundaries", "வார்டு")
              : "Ward · resident supplied"}
            <Select label="Ward" value={ward} onChange={setWard}>
              <option value="">{t("All wards", "அனைத்து வார்டுகளும்")}</option>
              {[...new Set(d.projects.map((x) => x.ward).filter(Boolean))]
                .sort((a, b) => a! - b!)
                .map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
            </Select>
          </label>
          <label>
            {t("Maximum project cost", "அதிகபட்ச செலவு")}
            <Select label="Cost" value={limit} onChange={(v) => max(+v)}>
              <option value={0}>{t("No limit", "எல்லை இல்லை")}</option>
              {[1000000, 2500000, 5000000, 10000000].map((n) => (
                <option value={n} key={n}>
                  {short(n, ta)}
                </option>
              ))}
            </Select>
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={saved}
              onChange={(e) => only(e.target.checked)}
            />
            {t("Saved projects only", "சேமித்தவை மட்டும்")}
          </label>
          <button
            className="textBtn"
            onClick={() => {
              if (local) near(undefined);
              else
                navigator.geolocation?.getCurrentPosition(
                  (x) =>
                    near({ lat: x.coords.latitude, lng: x.coords.longitude }),
                  () =>
                    toast(
                      t(
                        "Location unavailable. Choose an area.",
                        "இடத்தைக் கண்டறிய முடியவில்லை.",
                      ),
                    ),
                );
            }}
          >
            <LocateFixed size={18} />
            {local
              ? t("Remove distance limit", "தூர வரம்பை நீக்கு")
              : t("Near me · within 6 km", "என் அருகில் · 6 கிமீ")}
          </button>
          <div className="row between">
            <button className="textBtn" onClick={clear}>
              {t("Reset all", "மீட்டமை")}
            </button>
            <button className="btn" onClick={() => open(false)}>
              {t("Show projects", "காட்டு")} ({results.length})
            </button>
          </div>
        </Popup>
      )}
    </>
  );
  const controls = (
    <div className="row controls">
      <div className="row sort tight">
        <ArrowDownWideNarrow size={18} />
        <Select label="Sort" value={sort} onChange={order}>
          {[
            "featured",
            "recent",
            "popular",
            "lowest",
            "trending",
            "closing",
          ].map((x, i) => (
            <option key={x} value={x}>
              {t(
                [
                  "Featured",
                  "Latest",
                  "Most discussed",
                  "Lowest cost",
                  "Trending",
                  "Closing soon",
                ][i],
                [
                  "சிறப்பு",
                  "புதியவை",
                  "அதிக விவாதம்",
                  "குறைந்த தொகை",
                  "பிரபலம்",
                  "விரைவில் முடிவு",
                ][i],
              )}
            </option>
          ))}
        </Select>
      </div>
      {filters}
      <button
        className="btn line compact"
        onClick={() =>
          go(
            (map ? "/explore" : "/map") +
              "?" +
              new URLSearchParams({ area, q: query, cat: String(cat), stage }),
          )
        }
      >
        {map ? <Grid2X2 size={17} /> : <MapIcon size={18} />}
        {map ? t("Grid view", "பட்டியல்") : t("Map view", "வரைபடம்")}
      </button>
    </div>
  );
  if (map)
    return (
      <main className="wrapPage stack mapPage">
        <div className="row between wrap">
          {bar}
          {controls}
        </div>
        {chips}
        <MapPanel projects={results} discover />
      </main>
    );
  return (
    <main className="wrapPage">
      <div className="explorebar">{bar}</div>
      <section className="explore" ref={list}>
        <div className="row between wrap topline">
          <h2>
            {t("Explore projects", "திட்டங்களை ஆராயுங்கள்")}{" "}
            <span className="count">{results.length}</span>
          </h2>
          {controls}
        </div>
        {chips}
        {results.length ? (
          <div className="cards">
            {results.slice(0, size).map((p) => (
              <ProjectCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <Empty>
            {t("No projects match this search.", "பொருத்தமான திட்டங்கள் இல்லை.")}{" "}
            <button className="textBtn" onClick={clear}>
              {t("Clear filters", "மீட்டமை")}
            </button>
          </Empty>
        )}
        {results.length > size && (
          <div className="center">
            <button className="btn line" onClick={() => more(size + 9)}>
              {t("Show more projects", "மேலும் காட்டு")}
              <ChevronDown size={17} />
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
