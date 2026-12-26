"use client";
import { cityPhoto } from "@/lib/cities";
import { useState, useEffect } from "react";
import {
  MapPin,
  ChevronDown,
  Globe2,
  Mail,
  Bell,
  LayoutGrid,
  Map as MapIcon,
  Plus,
  UsersRound,
  MessagesSquare,
  Vote,
  Wallet,
  HandHeart,
  CalendarDays,
  ChartNoAxesCombined,
  Bookmark,
  Settings2,
  Search,
  ChevronRight,
  ArrowUpRight,
  ArrowRight,
  Sun,
  Moon,
  LocateFixed,
  Landmark,
  UserRound,
  Clock3,
  Ellipsis,
  Check,
  LogOut,
  SlidersHorizontal,
  Milestone,
  ShieldCheck,
  Menu,
  MessageCircle,
  Phone,
  MapPinned,
  Coins,
  Layers3,
  CircleHelp,
  Compass,
} from "lucide-react";
import { A, Logo, useApp, Popup, Save, ProjectImage, useWallet } from "./ui";
import { cities, cityIds, groups, type EventItem } from "@/lib/cities";
import {
  validPoint,
  closed,
  spent,
  day,
  short,
  distance,
  point,
  titleOf,
  projectStatus,
  places,
  type Project,
} from "@/lib/model";
import { languages } from "@/lib/languages";
export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
}
export const eventTime = (at: number) =>
  new Date(at)
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
      hour12: true,
    })
    .toUpperCase();
export function Top() {
  const { t, d, go, protect, path, switchCity, lang, language, toast } =
    useApp();
  const [panel, set] = useState(""),
    [q, type] = useState(""),
    [dark, night] = useState(false);
  const name = cities[d.city].name,
    u = d.profile;
  useEffect(() => {
    night(document.documentElement.classList.contains("night"));
  }, []);
  useEffect(() => {
    set("");
    type("");
  }, [path, d.city]);
  const toggle = () => {
    document.documentElement.classList.toggle("night", !dark);
    localStorage.theme = dark ? "light" : "dark";
    night(!dark);
  };
  function locate() {
    if (!navigator.geolocation) {
      toast("Location unavailable. Choose your city below.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const c = cityIds.find((c) => validPoint(p, c));
        if (!c) {
          toast("Outside the five pilot areas. Choose a city manually.");
          return;
        }
        switchCity(c);
        set("");
        toast("Located in " + cities[c].name);
      },
      () => toast("Location unavailable. Choose a city manually."),
      { timeout: 8000 },
    );
  }
  const links: [string, string, typeof MapPin][] = [
    ["/", t("Home", "முகப்பு"), LayoutGrid],
    ["/map", t("Map", "வரைபடம்"), MapIcon],
    ["/communities", t("Communities", "குழுக்கள்"), UsersRound],
    ["/discussions", t("Discussions", "விவாதங்கள்"), MessagesSquare],
    ["/voting", t("Voting", "வாக்களி"), Vote],
    ["/budget", t("City budget", "நிதி"), Wallet],
    ["/volunteer", t("Volunteer", "தன்னார்வம்"), HandHeart],
    ["/events", t("Events", "நிகழ்வுகள்"), CalendarDays],
    ["/tracker", t("Project tracker", "முன்னேற்றம்"), ChartNoAxesCombined],
    ["/dashboard/saved", t("Saved", "சேமித்தவை"), Bookmark],
    ["/settings", t("Settings", "அமைப்புகள்"), Settings2],
    ["/explore", t("Explore projects", "திட்டங்கள்"), Compass],
    ["/proposals/new", t("Propose an idea", "யோசனை அளி"), Plus],
    ["/challenges", "City challenge", Milestone],
    ["/impact", "India impact", Landmark],
    ["/phone", "SMS & IVR", Phone],
    ["/people", "People", UserRound],
    ["/how-it-works", "How it works", CircleHelp],
  ];
  if (d.admin || (u && u.role !== "citizen"))
    links.push(["/admin", "Administration", ShieldCheck]);
  if (d.admin) links.push(["/actions", "Organiser desk", ShieldCheck]);
  const search = q.trim().toLowerCase(),
    match = (a: string) => a.toLowerCase().includes(search);
  const found = [
    ...d.projects
      .filter((p) => match(p.title + " " + p.area))
      .map((p) => [p.title, p.area, "/projects/" + p.id]),
    ...d.threads
      .filter((x) => match(x.title))
      .map((x) => [x.title, "Discussion", "/discussions/" + x.id]),
    ...d.social.events
      .filter((x) => match(x.title + " " + x.area))
      .map((x) => [x.title, "Event", "/events/" + x.id]),
    ...groups.flatMap((x, i) =>
      match(x.title) ? [[x.title, "Group", "/communities/" + i]] : [],
    ),
    ...d.social.directory
      .filter((x) => match(x.name))
      .map((x) => [x.name, "Resident", "/u/" + x.id]),
    ...links.filter((x) => match(x[1])).map((x) => [x[1], "Page", x[0]]),
  ].slice(0, 7);
  const open = (p: string) => {
    set("");
    type("");
    go(p);
  };
  const unread = d.notices.filter((x) => x.at > (u?.seen || 0)).length;
  return (
    <>
      <header className="diTop">
        <Logo />
        <button className="diCity" onClick={() => set("City")}>
          <MapPin size={17} />
          {name}
          <ChevronDown size={15} />
        </button>
        <div
          className="diLookup"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) type("");
          }}
        >
          <Search size={21} />
          <input
            type="search"
            value={q}
            placeholder={t(
              "Search projects, places and people",
              "திட்டங்கள், இடங்கள், மக்கள்",
            )}
            aria-label="Search across city"
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && search)
                open(found[0]?.[2] || "/explore?q=" + encodeURIComponent(q));
              if (e.key === "Escape") type("");
            }}
          />
          <button
            aria-label="Search filters"
            onClick={() =>
              open("/explore?filters=1&q=" + encodeURIComponent(q))
            }
          >
            <SlidersHorizontal size={19} />
          </button>
          {search && (
            <div className="diDrop">
              {found.map(([title, meta, href]) => (
                <button onClick={() => open(href)} key={href}>
                  <span>{title}</span>
                  <small>{meta}</small>
                </button>
              ))}
              {!found.length && <p>No matches in {name}</p>}
            </div>
          )}
        </div>
        <div className="diTools">
          <button
            className="diLang"
            aria-label="Language"
            onClick={() => set("Language")}
          >
            <Globe2 size={18} />
            {language.toUpperCase()}
            <ChevronDown size={13} />
          </button>
          <A
            className="diRound hidePhone"
            href="/messages"
            aria-label="Messages"
          >
            <Mail size={20} />
          </A>
          <A
            className="diRound"
            href="/dashboard/notifications"
            aria-label="Notifications"
          >
            <Bell size={20} />
            {!!unread && <i className="unseen" />}
          </A>
          {u ? (
            <button
              className="diRound diAvatar avatar"
              aria-label="My account"
              onClick={() => set("My account")}
            >
              {d.social.me?.picture ? (
                <img className="headpic" src={d.social.me.picture} alt="" />
              ) : (
                initials(u.name)
              )}
            </button>
          ) : (
            <A className="btn" href="/auth/login">
              {t("Sign in", "உள்நுழை")}
            </A>
          )}
        </div>
      </header>
      <nav className="diRail" aria-label="Main navigation">
        <div className="diNavGroup">
          <small className="diNavLabel">{t("Discover", "கண்டறிய")}</small>
          {[["/", "Home", LayoutGrid], ["/explore", "Projects", Compass], ["/map", "City map", MapIcon], ["/communities", "Communities", UsersRound]].map(([href, text, Icon]: any) => (
            <A key={href} href={href} className={"railBtn " + (path === href || (href !== "/" && path.startsWith(href + "/")) ? "chosen" : "")}>
              <Icon size={19} /><span>{text}</span>
            </A>
          ))}
        </div>
        <div className="diNavGroup">
          <small className="diNavLabel">{t("Decide", "முடிவு செய்ய")}</small>
          {[["/proposals/new", "Propose an idea", Plus], ["/discussions", "Discussions", MessagesSquare], ["/voting", "Voting", Vote], ["/budget", "City budget", Wallet]].map(([href, text, Icon]: any) => (
            <A key={href} href={href} className={"railBtn " + (path === href || (href !== "/" && path.startsWith(href + "/")) ? "chosen" : "")}>
              <Icon size={19} /><span>{text}</span>
            </A>
          ))}
        </div>
        <div className="diNavGroup">
          <small className="diNavLabel">{t("Contribute", "பங்களிக்க")}</small>
          {[["/volunteer", "Volunteer", HandHeart], ["/events", "Events", CalendarDays], ["/challenges", "City challenges", Milestone]].map(([href, text, Icon]: any) => (
            <A key={href} href={href} className={"railBtn " + (path === href || (href !== "/" && path.startsWith(href + "/")) ? "chosen" : "")}>
              <Icon size={19} /><span>{text}</span>
            </A>
          ))}
        </div>
        <div className="diNavGroup">
          <small className="diNavLabel">{t("Track", "கண்காணிக்க")}</small>
          {[["/tracker", "Project progress", ChartNoAxesCombined], ["/impact", "City impact", Landmark]].map(([href, text, Icon]: any) => (
            <A key={href} href={href} className={"railBtn " + (path === href || (href !== "/" && path.startsWith(href + "/")) ? "chosen" : "")}>
              <Icon size={19} /><span>{text}</span>
            </A>
          ))}
        </div>
        <div className="railGap" />
        <button className="railBtn" onClick={() => set("All pages")} aria-label="More pages">
          <Ellipsis size={19} /><span>More features</span>
        </button>
        <div className="railGap" />
        <button className="railBtn" onClick={toggle} aria-label="Toggle theme">
          {dark ? <Sun size={20} /> : <Moon size={20} />}
          <span>{dark ? "Light" : "Dark"} mode</span>
        </button>
        <A className="railBtn" href="/settings" aria-label="Settings">
          <Settings2 size={20} />
          <span>{t("Settings", "அமைப்புகள்")}</span>
        </A>
      </nav>
      <div className="diNav">
        {[0, 11, 4, 6].map((i) => {
          const [href, text, Icon] = links[i];
          return (
            <A href={href} key={href} className={path === href ? "chosen" : ""}>
              <Icon size={21} />
              {i === 4 ? t("Decide", "முடிவு") : text}
            </A>
          );
        })}
        <button onClick={() => set("All pages")}>
          <Menu size={21} />
          Menu
        </button>
      </div>
      {panel && (
        <Popup title={panel} close={() => set("")}>
          <div className="diMenu">
            {panel === "City" && (
              <>
                <button onClick={locate}>
                  <LocateFixed size={18} />
                  Detect my city
                </button>
                {cityIds.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      switchCity(c);
                      set("");
                    }}
                  >
                    <MapPin size={18} />
                    {cities[c].name}
                    <small>{cities[c].state}</small>
                    {d.city === c && <Check size={18} className="push" />}
                  </button>
                ))}
                <small>
                  Location is optional. Changing city keeps each ballot
                  separate.
                </small>
              </>
            )}
            {panel === "Language" && (
              <>
                {Object.entries(languages).map(([id, l]) => (
                  <button
                    key={id}
                    onClick={() => {
                      lang(id);
                      set("");
                    }}
                  >
                    {l}
                    {language === id && <Check className="push" size={18} />}
                  </button>
                ))}
                <small>
                  Regional translations cover navigation and key actions. Other
                  text falls back to English. Residents’ posts stay in their
                  original language.
                </small>
              </>
            )}
            {panel === "All pages" && (
              <>
                <button onClick={() => set("Language")}>
                  <Globe2 size={19} />
                  Language
                </button>
                <button onClick={() => open("/dashboard/notifications")}>
                  <Bell size={19} />
                  Notifications
                </button>
              </>
            )}
            {panel === "All pages" &&
              links.map(([href, text, Icon]) => (
                <button key={href} onClick={() => open(href)}>
                  <Icon size={19} />
                  {text}
                </button>
              ))}
            {panel === "My account" && (
              <>
                <b>{u?.name}</b>
                <button onClick={() => open("/dashboard")}>My dashboard</button>
                <button onClick={() => open("/portfolio")}>
                  Civic profile
                </button>
                <button onClick={() => open("/settings")}>
                  Connected accounts
                </button>
                <button onClick={() => open("/volunteer/mine")}>
                  My volunteering
                </button>
                {d.admin && (
                  <>
                    <button onClick={() => open("/admin")}>
                      Administration
                    </button>
                    <button onClick={() => open("/actions")}>
                      Organiser desk
                    </button>
                  </>
                )}
              </>
            )}
            {["My account", "All pages"].includes(panel) && (
              <>
                <button onClick={() => open("/messages")}>
                  <Mail size={18} />
                  Messages
                </button>
                <button onClick={toggle}>
                  {dark ? <Sun size={18} /> : <Moon size={18} />}Switch
                  appearance
                </button>
                {u && (
                  <button onClick={() => open("/auth/logout")}>
                    <LogOut size={18} />
                    Sign out
                  </button>
                )}
              </>
            )}
          </div>
        </Popup>
      )}
    </>
  );
}
export function Section({
  name,
  href,
  extra,
}: {
  name: string;
  href: string;
  extra?: React.ReactNode;
}) {
  const { t } = useApp();
  return (
    <div className="diSection">
      <h2>{name}</h2>
      {extra}
      <A href={href}>
        {t("View all", "அனைத்தும்")}
        <ArrowRight size={16} />
      </A>
    </div>
  );
}
export function PhotoCard({ p }: { p: Project }) {
  const { t, ta, d } = useApp(),
    url = "/projects/" + p.id,
    live = p.phase === "ballot" && !closed(d.round),
    comments = d.comments.filter((x) => x.topic === p.id && !x.hidden);
  return (
    <article className="diCard">
      <div className="diPic">
        <A href={url} aria-label={titleOf(p, ta)}>
          <ProjectImage p={p} />
        </A>
        <Save id={p.id} />
        <span className="diStatus">
          <i className={live ? "" : "gray"} />
          {live ? t("Voting open", "வாக்குப்பதிவு") : projectStatus(p, ta)}
        </span>
      </div>
      <div className="diPad">
        <h3>
          <A href={url}>{titleOf(p, ta)}</A>
        </h3>
        <div className="diMeta">
          <MapPin size={14} />
          {p.area}
          <span className="push" />
          <strong>{p.cost ? short(p.cost, ta) : "TBD"}</strong>
        </div>
        <div className="diSupport">
          <span className="diFaces">
            {Array.from(new Set([p.author, ...comments.map((c) => c.author)]))
              .slice(0, 3)
              .map((a, i) => (
                <span key={a}>{initials(a)}</span>
              ))}
          </span>
          <A className="diCount" href={url + "?tab=discussion"}>
            <MessageCircle size={15} />
            {comments.length}
          </A>
          <A className="toProject" href={url}>
            {t("View project", "பார்")}
            <ArrowUpRight size={15} />
          </A>
        </div>
      </div>
    </article>
  );
}
export function EventRow({ e }: { e: EventItem }) {
  const { d, ta } = useApp();
  return (
    <A href={"/events/" + e.id} className="diEvent">
      <img alt="" src={"/photos/" + cityPhoto(d.city, e.picture) + ".jpg"} />
      <div>
        <strong>{e.title}</strong>
        <small>
          {e.area} · {e.hours}h
        </small>
        <small>{day(e.at, ta)}</small>
      </div>
      <span className="diRound">
        <ArrowUpRight size={17} />
      </span>
    </A>
  );
}
export function Home() {
  const { d, t, ta, go, protect } = useApp();
  const city = cities[d.city];
  const u = d.profile;
  const projects = d.projects.filter(
    (p) => p.phase !== "rejected" && p.phase !== "unfunded",
  );
  const hubs = [
    {
      title: t("Explore your city", "உங்கள் நகரை ஆராயுங்கள்"),
      description: t("Browse neighbourhood ideas, local projects and the city map.", "பகுதி யோசனைகள், உள்ளூர் திட்டங்கள் மற்றும் நகர வரைபடத்தைப் பாருங்கள்."),
      href: "/explore",
      action: t("Explore projects", "திட்டங்களைப் பாருங்கள்"),
      icon: Compass,
      project: projects[0],
      secondary: [
        [t("City map", "நகர வரைபடம்"), "/map"],
        [t("Communities", "சமூகக் குழுக்கள்"), "/communities"],
      ],
    },
    {
      title: t("Shape decisions", "முடிவுகளை வடிவமைக்கவும்"),
      description: t("Propose an idea, discuss it and take part in budget choices.", "யோசனையை முன்வைத்து விவாதித்து, நிதி முடிவுகளில் பங்கேற்கவும்."),
      href: "/voting",
      action: t("Open voting", "வாக்களிக்கவும்"),
      icon: Vote,
      project: projects[1] || projects[0],
      secondary: [
        [t("Propose an idea", "யோசனை அளிக்கவும்"), "/proposals/new"],
        [t("Discussions", "விவாதங்கள்"), "/discussions"],
      ],
    },
    {
      title: t("Contribute locally", "உள்ளூரில் பங்களிக்கவும்"),
      description: t("Find volunteer shifts, community events and city activities.", "தன்னார்வப் பணிகள், சமூக நிகழ்வுகள் மற்றும் நகரச் செயல்பாடுகளைக் கண்டறியுங்கள்."),
      href: "/volunteer",
      action: t("Find opportunities", "வாய்ப்புகளைப் பாருங்கள்"),
      icon: HandHeart,
      project: projects[2] || projects[0],
      secondary: [
        [t("My volunteering", "என் தன்னார்வப் பணி"), "/volunteer/mine"],
        [t("Events", "நிகழ்வுகள்"), "/events"],
      ],
    },
    {
      title: t("Follow progress", "முன்னேற்றத்தைப் பின்தொடருங்கள்"),
      description: t("See project milestones, updates and the impact people report.", "திட்டத்தின் கட்டங்கள், புதுப்பிப்புகள் மற்றும் மக்கள் தெரிவிக்கும் விளைவுகளைப் பாருங்கள்."),
      href: "/tracker",
      action: t("Track projects", "திட்ட முன்னேற்றம்"),
      icon: ChartNoAxesCombined,
      project: projects.find((p) => p.phase === "selected") || projects[0],
      secondary: [
        [t("City impact", "நகரத்தின் தாக்கம்"), "/impact"],
        [t("City budget", "நகர நிதி"), "/budget"],
      ],
    },
  ];
  return (
    <main className="spaceLanding">
      <div className="spaceIntro">
        <div>
          <div className="spaceEyebrow"><MapPin size={15} /> {city.name} <span>·</span> {d.demo ? t("Demo workspace", "மாதிரி இடம்") : t("Community workspace", "சமூக இடம்")}</div>
          <h1>{u ? `${u.name.split(" ")[0]}, ${t("your city is yours to shape.", "உங்கள் நகரை வடிவமைப்பது உங்கள் கையில்.")}` : t("Your city is yours to shape.", "உங்கள் நகரை வடிவமைப்பது உங்கள் கையில்.")}</h1>
          <p>{t("Find your way in. Every part of Decide India has a clear place.", "Decide India-வில் ஒவ்வொரு அம்சத்திற்கும் தெளிவான இடம் உள்ளது.")}</p>
        </div>
        <button className="btn" onClick={() => protect("/proposals/new") && go("/proposals/new")}>
          <Plus size={18} /> {t("Propose an idea", "யோசனை அளிக்கவும்")}
        </button>
      </div>
      <section className="spaceGrid" aria-label="Decide India spaces">
        {hubs.map((hub, i) => {
          const Icon = hub.icon;
          return (
            <article className="spaceCard" key={hub.title}>
              <div className="spaceArtwork">
                {hub.project ? <ProjectImage p={hub.project} /> : <div className="spaceArtworkEmpty"><Icon size={58} /></div>}
                <span className="spaceArtworkIcon"><Icon size={19} /></span>
                <small>{String(i + 1).padStart(2, "0")} / 04</small>
              </div>
              <div className="spaceCardBody">
                <h2>{hub.title}</h2>
                <p>{hub.description}</p>
                <div className="spaceActions">
                  <A className="btn" href={hub.href}>{hub.action}<ArrowUpRight size={16} /></A>
                  {hub.secondary.map(([label, href]) => <A className="spaceSecondary" key={href} href={href}>{label}<ArrowRight size={14} /></A>)}
                </div>
              </div>
            </article>
          );
        })}
      </section>
      <section className="spaceFoot">
        <div>
          <span className="spaceFootIcon"><CalendarDays size={20} /></span>
          <div><b>{t("Want to take part in person?", "நேரில் பங்கேற்க விரும்புகிறீர்களா?")}</b><small>{t("See upcoming local events, workshops and volunteer shifts.", "உள்ளூர் நிகழ்வுகள், பயிலரங்குகள் மற்றும் தன்னார்வப் பணிகளைப் பாருங்கள்.")}</small></div>
        </div>
        <A href="/events">{t("View the city calendar", "நகர நிகழ்வுகளைப் பாருங்கள்")}<ArrowRight size={16} /></A>
      </section>
    </main>
  );
}
