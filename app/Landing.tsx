"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Asterisk,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  X,
} from "lucide-react";
import { cities, cityIds, urlFor, type City } from "@/lib/cities";
import "./landing.css";

const photographs: Record<City, number> = {
  chennai: 2,
  mumbai: 201,
  bengaluru: 302,
  kolkata: 401,
  delhi: 501,
};

const spotlights: {
  city: City;
  title: string;
  photo: number;
  id: string;
  challengePhoto: number;
}[] = [
  {
    city: "chennai",
    title: "Anna Nagar park renewal",
    photo: 103,
    id: "DCH-2027-000001",
    challengePhoto: 122,
  },
  {
    city: "mumbai",
    title: "Shaded promenade",
    photo: 207,
    id: "MUM-2027-000001",
    challengePhoto: 213,
  },
  {
    city: "bengaluru",
    title: "Revive Ulsoor Lake",
    photo: 322,
    id: "BLR-2027-000004",
    challengePhoto: 322,
  },
  {
    city: "kolkata",
    title: "College Street reading room",
    photo: 405,
    id: "KOL-2027-000003",
    challengePhoto: 413,
  },
  {
    city: "delhi",
    title: "Cooler public gardens",
    photo: 503,
    id: "DEL-2027-000001",
    challengePhoto: 512,
  },
];

const navigation = [
  ["home", "Home"],
  ["how", "How it works"],
  ["cities", "Cities"],
  ["faq", "FAQ"],
];

const steps = [
  {
    title: "Propose an idea",
    text: "Find the spot on the map. Describe the problem, add a photo and tell neighbours what would help.",
    photo: 107,
    alt: "A pavement beside market stalls in Chennai",
    action: "Propose a project",
    path: "/proposals/new",
  },
  {
    title: "Discuss it together",
    text: "Ask a question or share a local detail. A shopkeeper, a student and a bus driver may see the same junction very differently.",
    photo: 111,
    alt: "Residents walking through a market in Chennai",
    action: "Join a discussion",
    path: "/discussions",
  },
  {
    title: "Vote on priorities",
    text: "Divide 100 credits between projects. Spend more on the changes that matter most to you. Try a practice ballot below.",
    photo: 304,
    alt: "A train at a Bengaluru Metro platform",
    action: "Open voting",
    path: "/voting",
  },
  {
    title: "Follow the work",
    text: "See which projects were selected, check their milestones and look for updates on what has been spent.",
    photo: 231,
    alt: "Mumbai’s Bandra–Worli Sea Link at sunset",
    action: "Track projects",
    path: "/tracker",
  },
];

const faq = [
  [
    "What is participatory budgeting?",
    "Residents help choose how to spend a shared budget. They suggest projects, discuss costs and vote on priorities. The organiser sets the funding and eligibility rules for each round.",
  ],
  [
    "Do I need an account?",
    "You can explore cities and read public proposals without signing in. You’ll need an account to post, join a discussion or submit a ballot. A voting round may also require proof of eligibility.",
  ],
  [
    "Does a vote guarantee funding?",
    "No. A practice vote has no financial effect. In a funded round, available money, feasibility checks and the organiser’s published rules determine what can go ahead.",
  ],
  [
    "Can I volunteer in my neighbourhood?",
    "Yes. Choose a city and open Volunteer to see local opportunities, dates and roles. You can also join a community group or contribute observations to a city challenge.",
  ],
  [
    "Can I take part in my own language?",
    "Open the language menu in the city workspace to choose a language. Available translations vary by section. Residents’ posts stay in the language they used.",
  ],
];

const photo = (id: number) => "/photos/" + id + ".jpg";

function Brand() {
  return (
    <a href="#home" className="di-brand" aria-label="Decide India home">
      <img src="/icon.svg" alt="" width={34} height={34} />
      Decide India
    </a>
  );
}

function Navigation() {
  const [active, setActive] = useState("home");
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const sections = navigation.map(([key]) => document.getElementById(key)!);
    function update() {
      const current = sections.filter(
        (el) => el.getBoundingClientRect().top <= innerHeight * 0.34,
      );
      setActive(current.at(-1)?.id || "home");
    }
    function close(e: Event) {
      if (!bar.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
        menu.current?.focus();
      }
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <nav
      ref={bar}
      className={"di-float" + (open ? " is-open" : "")}
      aria-label="Main navigation"
    >
      <div onClick={() => setOpen(false)}>
        <Brand />
      </div>
      <div className="di-jumps" id="di-jumps">
        {navigation.map(([key, title]) => (
          <a
            key={key}
            href={"#" + key}
            aria-current={active === key ? "location" : undefined}
            onClick={() => setOpen(false)}
          >
            {title}
          </a>
        ))}
      </div>
      <a className="di-enter" href="/auth/login">
        Sign in{" "}
        <span>
          <ArrowUpRight size={18} />
        </span>
      </a>
      <button
        className="di-hamburger"
        ref={menu}
        aria-expanded={open}
        aria-controls="di-jumps"
        aria-label={open ? "Close navigation" : "Open navigation"}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </nav>
  );
}

function CityChooser({ path, close }: { path: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const current = dialog.current!;
    current.showModal();
    return () => current.close();
  }, []);
  return (
    <dialog
      className="di-chooser"
      ref={dialog}
      aria-labelledby="di-choice-heading"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <button
          className="di-close"
          aria-label="Close city picker"
          onClick={close}
        >
          <X size={21} />
        </button>
        <h2 id="di-choice-heading">Choose your city</h2>
        {cityIds.map((city) => (
          <a key={city} href={urlFor(path, city)}>
            <img src={photo(photographs[city])} alt="" />
            <span>
              {cities[city].name}
              <small>{cities[city].state}</small>
            </span>
            <ArrowUpRight size={20} />
          </a>
        ))}
      </div>
    </dialog>
  );
}

function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const canPlay = useRef(false);
  useEffect(() => {
    const el = video.current!;
    el.muted = true;
    el.defaultMuted = true;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    let visible = true;
    function update() {
      if (canPlay.current && visible && !document.hidden)
        el.play().catch(() => setPlaying(false));
      else el.pause();
    }
    function preference() {
      canPlay.current = !motion.matches && !connection?.saveData;
      update();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    motion.addEventListener("change", preference);
    document.addEventListener("visibilitychange", update);
    preference();
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", update);
      el.pause();
    };
  }, []);
  function toggle() {
    const el = video.current!;
    canPlay.current = el.paused;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  }
  return (
    <>
      <div className="di-film" aria-hidden="true">
        <picture>
          <source
            media="(max-width: 750px) and (orientation: portrait)"
            srcSet="/landing/mumbai-small.jpg"
          />
          <img alt="" src="/landing/mumbai.jpg" fetchPriority="high" />
        </picture>
        <video
          ref={video}
          muted
          playsInline
          loop
          disablePictureInPicture
          preload="none"
          onPlaying={(e) => {
            e.currentTarget.classList.add("di-ready");
            setFailed(false);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onError={(e) => {
            // A mobile source being skipped does not imply that the desktop file failed.
            if (
              e.currentTarget.error ||
              e.target === e.currentTarget.lastElementChild
            )
              setFailed(true);
          }}
          hidden={failed}
        >
          <source
            media="(max-width: 750px) and (orientation: portrait)"
            src="/landing/mumbai-small.mp4"
            type="video/mp4"
          />
          <source src="/landing/mumbai.mp4" type="video/mp4" />
        </video>
      </div>
      {!failed && (
        <button
          type="button"
          className="di-pause"
          aria-label={
            playing ? "Pause background video" : "Play background video"
          }
          onClick={toggle}
        >
          {playing ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
        </button>
      )}
    </>
  );
}

function Spotlight({ demo }: { demo: boolean }) {
  const [index, setIndex] = useState(0);
  const spot = spotlights[index],
    place = cities[spot.city];
  const change = (by: number) =>
    setIndex((i) => (i + by + spotlights.length) % spotlights.length);
  return (
    <section
      className="di-spot"
      aria-label={demo ? "Featured projects" : "City challenges"}
      aria-roledescription="carousel"
    >
      <div className="di-spot-title">
        <span className="di-signal" />
        {demo ? "Featured project" : "City challenge"}
        <button aria-label="Previous spotlight" onClick={() => change(-1)}>
          <ChevronLeft size={18} />
        </button>
        <button aria-label="Next spotlight" onClick={() => change(1)}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <a
          className="di-feature"
          key={spot.city}
          href={urlFor(
            demo ? "/projects/" + spot.id : "/challenges",
            spot.city,
          )}
        >
          <div className="di-shot">
            <img src={photo(demo ? spot.photo : spot.challengePhoto)} alt="" />
          </div>
          <div className="di-feature-row">
            <div>
              <small>
                <MapPin size={14} />
                {place.name}, {place.state}
                {demo ? " · Demo" : ""}
              </small>
              <strong>{demo ? spot.title : place.focus}</strong>
            </div>
            <span>
              <ArrowUpRight size={21} />
            </span>
          </div>
        </a>
      </div>
    </section>
  );
}

function SectionTag({ children }: { children: string }) {
  return (
    <div className="di-label">
      <Asterisk aria-hidden="true" strokeWidth={3} size={22} />
      {children}
    </div>
  );
}

function How({ choose }: { choose: (p: string) => void }) {
  const [active, setActive] = useState(0);
  const scene = steps[active];
  return (
    <section id="how" className="di-pad">
      <div className="di-intro-text">
        <SectionTag>How it works</SectionTag>
        <h2
          className="di-words"
          aria-label="Decide India gives you a say in your neighbourhood’s budget. From safer streets to greener parks, you help choose what gets built."
        >
          {"Decide India gives you a say in your neighbourhood’s budget. From safer streets to greener parks, you help choose what gets built."
            .split(" ")
            .map((word, i) => (
              <span key={i} aria-hidden="true">
                {word}{" "}
              </span>
            ))}
        </h2>
      </div>
      <div className="di-process di-appear">
        <div className="di-scenery">
          <img
            key={scene.photo}
            src={photo(scene.photo)}
            alt={scene.alt}
            loading="lazy"
          />
        </div>
        <div className="di-steps">
          {steps.map(({ title, text, action, path }, i) => (
            <div key={title} className={i === active ? "is-current" : ""}>
              <h3>
                <button
                  aria-expanded={i === active}
                  aria-disabled={i === active}
                  aria-controls={"step-" + i}
                  onClick={() => setActive(i)}
                >
                  <small>0{i + 1}</small>
                  {title}
                  {i === active ? <Minus /> : <Plus />}
                </button>
              </h3>
              <div id={"step-" + i} hidden={active !== i}>
                <p>{text}</p>
                <button className="di-action" onClick={() => choose(path)}>
                  {action}
                  <ArrowUpRight size={19} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Practice() {
  const labels = ["Park renewal", "Safer streets", "Study centre"];
  const initial = [5, 4, 3];
  const [votes, set] = useState(initial);
  const balance = 100 - votes.reduce((sum, v) => sum + v * v, 0);
  function vote(i: number, dir: number) {
    set(votes.map((v, n) => (n === i ? v + dir : v)));
  }
  return (
    <section className="di-practice">
      <div className="di-pad di-practice-inner di-appear">
        <div>
          <SectionTag>Quadratic voting</SectionTag>
          <h2>
            How would you
            <br />
            spend 100 credits?
          </h2>
          <p>
            On each project, one vote costs one credit, two votes cost four, and
            three cost nine. Try moving votes between projects to see how far
            your credits go.
          </p>
        </div>
        <div className="di-wallet">
          <div className="di-wallet-title">
            <strong>Practice ballot</strong>
            <button onClick={() => set([0, 0, 0])}>Reset</button>
          </div>
          {labels.map((label, i) => (
            <div className="di-vote" key={label}>
              <div>
                {label}
                <small>
                  {votes[i] ** 2} {votes[i] === 1 ? "credit" : "credits"}
                </small>
              </div>
              <button
                aria-label={"Remove a vote for " + label}
                disabled={!votes[i]}
                onClick={() => vote(i, -1)}
              >
                <Minus size={17} />
              </button>
              <strong aria-label={votes[i] + " votes"}>{votes[i]}</strong>
              <button
                aria-label={"Add a vote for " + label}
                disabled={balance < votes[i] * 2 + 1}
                onClick={() => vote(i, 1)}
              >
                <Plus size={17} />
              </button>
            </div>
          ))}
          <div className="di-balance" role="status">
            <span>
              {balance} {balance === 1 ? "credit" : "credits"} left
            </span>
            <small>Practice only</small>
          </div>
          <progress aria-label="Credits used" value={100 - balance} max={100} />
        </div>
      </div>
    </section>
  );
}

function CityList() {
  return (
    <section id="cities" className="di-pad di-cities">
      <SectionTag>Explore India</SectionTag>
      <h2>Find your city.</h2>
      <div className="di-city-grid di-appear">
        {cityIds.map((city) => (
          <a href={urlFor("/", city)} key={city}>
            <img src={photo(photographs[city])} loading="lazy" alt="" />
            <span>{cities[city].name}</span>
            <i>
              <ArrowUpRight />
            </i>
          </a>
        ))}
      </div>
    </section>
  );
}

function Questions() {
  const [question, set] = useState<number | null>(null);
  return (
    <section className="di-pad di-questions" id="faq">
      <div>
        <SectionTag>FAQ</SectionTag>
        <h2>
          Common
          <br /> questions.
        </h2>
      </div>
      <div>
        {faq.map(([q, a], i) => (
          <div key={q}>
            <h3>
              <button
                aria-expanded={question === i}
                aria-controls={"answer-" + i}
                onClick={() => set(i === question ? null : i)}
              >
                {q}
                {question === i ? <Minus /> : <Plus />}
              </button>
            </h3>
            <p id={"answer-" + i} hidden={question !== i}>
              {a}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function useLandingMotion() {
  useEffect(() => {
    const intro = document.querySelector<HTMLElement>(".di-landing")!;
    const text = intro.querySelector<HTMLElement>(".di-words")!;
    const film = intro.querySelector<HTMLElement>(".di-film")!;
    const words = Array.from(text.querySelectorAll("span"));
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function paint() {
      frame = 0;
      const box = text.getBoundingClientRect();
      const progress = Math.min(
        1,
        Math.max(
          0,
          (innerHeight * 0.96 - box.top) / (box.height + innerHeight * 0.24),
        ),
      );
      film.style.setProperty(
        "--di-offset",
        Math.min(innerHeight, Math.max(0, scrollY)) * 0.22 + "px",
      );
      words.forEach((word, i) =>
        word.classList.toggle("di-ink", i < Math.ceil(progress * words.length)),
      );
    }
    function scroll() {
      if (!frame && !motion.matches) frame = requestAnimationFrame(paint);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) {
            target.classList.add("di-seen");
            observer.unobserve(target);
          }
        });
      },
      { rootMargin: "0px 0px 3% 0px" },
    );
    intro.querySelectorAll(".di-appear").forEach((el) => observer.observe(el));
    intro.classList.add("di-enhanced");
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    motion.addEventListener("change", scroll);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      motion.removeEventListener("change", scroll);
    };
  }, []);
}

export default function Landing({ demo }: { demo: boolean }) {
  const [path, choose] = useState("");
  useLandingMotion();
  return (
    <main className="di-landing" id="home">
      <a className="di-skip" href="#how">
        Skip to how it works
      </a>
      <Navigation />
      <section className="di-hero" aria-label="Decide India">
        <Film />
        <div className="di-hero-inner">
          <div className="di-lead">
            <h1>
              Your city.
              <br />
              Your voice<span>.</span>
            </h1>
            <p>
              Propose neighbourhood projects and vote on how you’d spend your
              city’s budget.
            </p>
            <div className="di-cta-row">
              <button className="di-primary" onClick={() => choose("/")}>
                <span>Choose your city</span>
                <i>
                  <ArrowUpRight size={24} />
                </i>
              </button>
              <a href="#how">
                How it works <ArrowDown size={17} />
              </a>
            </div>
          </div>
          <Spotlight demo={demo} />
        </div>
      </section>
      <How choose={choose} />
      <Practice />
      <CityList />
      <Questions />
      <div className="di-ending" role="contentinfo">
        <div className="di-pad">
          <div className="di-last-call">
            <h2>Have a local idea?</h2>
            <button
              className="di-primary"
              onClick={() => choose("/proposals/new")}
            >
              <span>Propose an idea</span>
              <i>
                <ArrowUpRight />
              </i>
            </button>
          </div>
          <div className="di-bottom">
            <Brand />
            <button onClick={() => choose("/explore")}>Projects</button>
            <button onClick={() => choose("/volunteer")}>Volunteer</button>
            <button onClick={() => choose("/communities")}>Communities</button>
            <a href="/auth/register">Create account</a>
            <a href="#home">
              Back to top <ArrowUp size={17} />
            </a>
          </div>
          <div className="di-credits">
            <span>Decide India · Team Jumper Wires</span>
            <a
              href="https://www.pexels.com/video/bandra-worli-sea-link-mumbai-india-27890193/"
              target="_blank"
              rel="noreferrer"
            >
              Mumbai footage by Live Shive
            </a>
            <a href="/photos/sources.txt" target="_blank" rel="noreferrer">
              Photo credits
            </a>
          </div>
        </div>
      </div>
      {path && <CityChooser path={path} close={() => choose("")} />}
    </main>
  );
}
