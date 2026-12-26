"use client";
import { cityPhoto } from "@/lib/cities";
import { urlFor, type City } from "@/lib/cities";
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type AnchorHTMLAttributes,
} from "react";
import {
  Trees,
  Droplets,
  BookOpen,
  BusFront,
  Trophy,
  ShieldCheck,
  Ellipsis,
  X,
  Check,
  MapPin,
  Bookmark,
  MessagesSquare,
  ThumbsUp,
  Flag,
  Share2,
  ChevronDown,
} from "lucide-react";
import { create } from "zustand";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { motion } from "motion/react";
import {
  categories,
  type View,
  type Project,
  type Votes,
  short,
  closed,
  projectStatus,
  titleOf,
} from "@/lib/model";
import Dialog from "@mui/material/Dialog";
export const icons = [
  Trees,
  Droplets,
  BookOpen,
  BusFront,
  Trophy,
  ShieldCheck,
  Ellipsis,
];
export const colours = [
  "#148451",
  "#0978b7",
  "#8b51bd",
  "#265ae4",
  "#bf6307",
  "#c44c48",
  "#495675",
];
type Context = {
  d: View;
  ta: boolean;
  t: (en: string, ta: string) => string;
  go: (url: string) => void;
  path: string;
  toast: (s: string) => void;
  run: (body: any, files?: File[]) => Promise<string | null>;
  refresh: () => Promise<View>;
  busy: boolean;
  protect: (url?: string) => boolean;
  lang: (language?: string) => void;
  language: string;
  switchCity: (city: City) => void;
};
export const App = createContext<Context>(null!);
export const useApp = () => useContext(App);
export const useWallet = create<{
  v: Votes | null;
  set: (v: Votes | null) => void;
}>((set) => ({ v: null, set: (v) => set({ v }) }));
let client: SupabaseClient;
export const supa = () =>
  (client ||= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  ));
export async function api(
  backend: string,
  body?: any,
  files?: File[],
  city: City = typeof window === "undefined"
    ? "chennai"
    : ((new URLSearchParams(location.search).get("city") ||
        localStorage.diCity ||
        "chennai") as City),
) {
  if (typeof window !== "undefined" && (window as any).diPreview)
    return (window as any).diPreview(city, body, files);
  const headers: Record<string, string> = { "x-decide-chennai": "1" };
  if (backend === "supabase") {
    const session = (await supa().auth.getSession()).data.session;
    if (session) headers.Authorization = "Bearer " + session.access_token;
  }
  let payload: FormData | string | undefined;
  if (files?.length) {
    payload = new FormData();
    payload.set("payload", JSON.stringify(body));
    for (const file of files) payload.append("file", file);
  } else if (body) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const r = await fetch("/api/civic?city=" + city, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers,
    body: payload,
  });
  const data = await r
    .json()
    .catch(() => ({ error: "Request failed. Please try again." }));
  if (!r.ok || data.error) throw new Error(data.error);
  return data;
}
export function A({
  href,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { go, d } = useApp();
  return (
    <a
      href={urlFor(href, d.city)}
      {...rest}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        rest.onClick?.(e);
        go(href);
      }}
    >
      {children}
    </a>
  );
}
export function Logo() {
  return (
    <A className="logo" href="/">
      <img src="/icon.svg" alt="" />
      <span>DECIDE INDIA.</span>
    </A>
  );
}
export function Select({
  children,
  value,
  onChange,
  label,
  cls = "",
}: {
  children: ReactNode;
  value: string | number;
  onChange: (v: string) => void;
  label: string;
  cls?: string;
}) {
  return (
    <span className={"select " + cls}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <ChevronDown size={17} />
    </span>
  );
}
export function Popup({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { t } = useApp();
  return (
    <Dialog
      open
      onClose={close}
      fullWidth
      maxWidth="xs"
      aria-label={title}
      slotProps={{
        paper: { style: { borderRadius: 24, margin: 16, width: "100%" } },
      }}
    >
      <div className="pad stack">
        <div className="row between">
          <h2>{title}</h2>
          <button
            className="icon"
            onClick={close}
            aria-label={t("Close", "மூடு")}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </Dialog>
  );
}
export function Heading({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="row between wrap heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Save({ id }: { id: string }) {
  const { d, t, protect, run } = useApp(),
    saved = d.profile?.saved.includes(id);
  return (
    <button
      aria-pressed={!!saved}
      aria-label={t(
        saved ? "Remove bookmark" : "Save",
        saved ? "நீக்கு" : "சேமி",
      )}
      className={"icon save " + (saved ? "blue" : "")}
      onClick={() => protect() && run({ action: "save", id })}
    >
      <Bookmark fill={saved ? "currentColor" : "none"} size={19} />
    </button>
  );
}
export function ProjectImage({ p }: { p: Project }) {
  const { d } = useApp();
  const photo = p.files.find((f) => f.kind === "image"),
    Icon = icons[p.cat];
  return photo || p.photo ? (
    <img
      className="cover"
      alt=""
      src={
        photo ? "/api/civic?file=" + photo.id : "/photos/" + cityPhoto(d.city, p.photo) + ".jpg"
      }
      loading="lazy"
    />
  ) : (
    <div className="cover placeholder" style={{ color: colours[p.cat] }}>
      <Icon size={64} strokeWidth={1.2} />
    </div>
  );
}
export function Category({ i }: { i: number }) {
  const { ta, t } = useApp(),
    Icon = icons[i];
  return (
    <span className="category" style={{ color: colours[i] }}>
      <Icon size={16} />
      {t(categories[i][0], categories[i][1])}
    </span>
  );
}
export function ProjectCard({ p }: { p: Project }) {
  const { d, ta, t } = useApp(),
    url = "/projects/" + p.id,
    open = p.phase === "ballot" && !closed(d.round);
  return (
    <article className="card">
      <div className="pic">
        <A href={url} aria-label={titleOf(p, ta)}>
          <ProjectImage p={p} />
        </A>
        <Save id={p.id} />
      </div>
      <div className="cardBody">
        <div className="between row meta">
          <Category i={p.cat} />
          <span className="row tight">
            <MapPin size={15} />
            {p.area}
          </span>
        </div>
        <h3>
          <A href={url}>{titleOf(p, ta)}</A>
        </h3>
        <div className="between row small">
          <strong>
            {p.cost ? short(p.cost, ta) : t("Cost pending", "மதிப்பீடு தேவை")}
          </strong>
          <A className="row tight muted" href={url + "?tab=discussion"}>
            <MessagesSquare size={16} />
            {
              d.comments.filter((c) => !c.hidden && c.topic === p.id).length
            }{" "}
            {t("comments", "கருத்துகள்")}
          </A>
        </div>
        <div className="row between foot">
          <span className={"status " + (open ? "green" : "")}>
            {open ? t("Voting open", "வாக்குப்பதிவு") : projectStatus(p, ta)}
          </span>
          <A
            href={open ? "/voting?project=" + p.id : url}
            className="btn tint compact"
          >
            {open ? t("Vote", "வாக்களி") : t("View project", "திட்டம்")}
          </A>
        </div>
      </div>
    </article>
  );
}
export function Tabs({
  items,
  active,
  set,
}: {
  items: string[];
  active: number;
  set: (v: number) => void;
}) {
  return (
    <div className="tabs">
      {items.map((x, i) => (
        <button
          key={x}
          onClick={() => set(i)}
          className={active === i ? "on" : ""}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
export function Share({ path }: { path: string }) {
  const { t, toast, d } = useApp();
  return (
    <button
      className="icon"
      aria-label={t("Share", "பகிரவும்")}
      onClick={async () => {
        const link = location.origin + urlFor(path, d.city);
        try {
          await navigator.clipboard.writeText(link);
          toast(t("Link copied", "இணைப்பு நகலெடுக்கப்பட்டது"));
        } catch {
          prompt(t("Copy this link", "இணைப்பு"), link);
        }
      }}
    >
      <Share2 size={18} />
    </button>
  );
}
export function Feedback({
  id,
  appeal = false,
}: {
  id: string;
  appeal?: boolean;
}) {
  const { run, t, d, protect, toast } = useApp(),
    [pop, set] = useState(false),
    [text, write] = useState(""),
    liked = d.profile?.likes.includes(id),
    label = appeal ? t("Appeal", "முறையீடு") : t("Report", "புகார்");
  return (
    <>
      <button
        className={"textBtn " + (liked ? "blue" : "muted")}
        onClick={() => protect() && run({ action: "like", id })}
      >
        <ThumbsUp size={16} />
        {d.likes[id] || 0}
      </button>
      <button className="textBtn muted" onClick={() => protect() && set(true)}>
        <Flag size={15} />
        {label}
      </button>
      {pop && (
        <Popup title={label} close={() => set(false)}>
          <textarea
            aria-label={label}
            placeholder={t("Tell moderators what happened", "காரணம்")}
            value={text}
            onChange={(e) => write(e.target.value)}
          />
          <button
            className="btn"
            onClick={async () => {
              if (
                await run({
                  action: "report",
                  id,
                  text: (appeal ? "Appeal · " : "") + text,
                })
              ) {
                set(false);
                toast(t("Sent to moderators", "அனுப்பப்பட்டது"));
              }
            }}
          >
            {t("Submit", "அனுப்பு")}
          </button>
        </Popup>
      )}
    </>
  );
}
export function Follow({ id }: { id: string }) {
  const { d, t, protect, run } = useApp(),
    on = d.profile?.follow.includes(id);
  return (
    <button
      className="btn line compact"
      onClick={() => protect() && run({ action: "follow", id })}
    >
      {on ? (
        <>
          <Check size={16} />
          {t("Following", "பின்தொடர்கிறீர்கள்")}
        </>
      ) : (
        t("Follow", "பின்தொடர்")
      )}
    </button>
  );
}
export function Reveal({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}
