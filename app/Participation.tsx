"use client";
import { cityPhoto } from "@/lib/cities";
import { useState } from "react";
import {
  A,
  Heading,
  useApp,
  Logo,
  Popup,
  Empty,
  Share,
  ProjectImage,
  useWallet,
} from "./ui";
import {
  cities,
  cityIds,
  groups,
  tier,
  levels,
  steps,
  roles,
  urlFor,
  type EventItem,
} from "@/lib/cities";
import {
  places,
  day,
  short,
  closed,
  projectStatus,
  money,
  type Project,
} from "@/lib/model";
import { eventTime } from "./Home";
import { NeedLogin } from "./Network";
import { download } from "./Account";
import { QRCodeSVG } from "qrcode.react";
import {
  Clock3,
  MapPin,
  UsersRound,
  ArrowUpRight,
  CalendarPlus,
  CheckCircle,
  ArrowRight,
  Download,
} from "lucide-react";
const fullUrl = (path: string) =>
  typeof window !== "undefined" && (window as any).diPreview
    ? location.href.split("#")[0] + "#" + path
    : location.origin + path;
const fmt = (at: number) =>
  new Date(at).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
function eventLink(e: EventItem) {
  return (
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: e.title,
      location: e.area,
      dates: fmt(e.at) + "/" + fmt(e.at + e.hours * 3600000),
      details: e.notes,
    })
  );
}
export function Participation() {
  const { d, path, run, protect, go, busy, t, ta, toast } = useApp(),
    s = d.social,
    p = s.me,
    city = cities[d.city],
    [, base, id] = path.split("/");
  const [skills, setSkills] = useState(""),
    [when, setWhen] = useState(""),
    [area, setArea] = useState(""),
    [note, setNote] = useState(""),
    [query, set] = useState(""),
    [applying, apply] = useState(false);
  const events = s.events.slice().sort((a, b) => a.at - b.at),
    event = events.find((e) => e.id === id),
    mine = s.entries.filter((x) => x.owner === p?.id),
    myEvent = mine.find((x) => x.event === id),
    service = base === "volunteer",
    entries = mine.filter((x) => x.state === "Verified"),
    hours = entries.reduce((n, x) => n + x.hours, 0);
  const open = events.filter(
    (e) =>
      (!service || e.kind === "Service") &&
      e.at > Date.now() &&
      (
        e.title +
        " " +
        e.notes +
        " " +
        e.organiser +
        " " +
        e.area +
        " " +
        e.role
      )
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const links = (
    <div className="row wrap">
      <A className="btn line" href="/events">
        Events
      </A>
      <A className="btn line" href="/volunteer">
        Volunteer
      </A>
      <A className="btn" href="/volunteer/mine">
        My service
      </A>
      {d.admin && (
        <A className="btn line" href="/actions">
          Organiser desk
        </A>
      )}
    </div>
  );
  if (base === "actions") return <Desk />;
  if (base === "impact") return <Impact />;
  if (base === "tracker") return <Tracker />;
  if (base === "phone") return <Telephone />;
  if (base === "challenges") {
    const accepted = s.challenges.filter((x) => x.status === "Published");
    return (
      <main className="diPage stack">
        <Heading title={city.name + " " + city.focus} description={city.task} />
        <div className="diBlock stack">
          <b>
            {accepted.length} of {city.goal} reviewed observations
          </b>
          <progress max={city.goal} value={accepted.length} />
          <small>
            {d.demo ? "Practice goal" : "Community goal"} · Only approved
            observations count.
          </small>
        </div>
        <div className="diPairs">
          <form
            className="diBlock stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                protect() &&
                (await run({ action: "evidence", area, note }))
              ) {
                toast("Submitted for review");
                setArea("");
                setNote("");
              }
            }}
          >
            <h2>Submit an observation</h2>
            <label>
              Public landmark or street
              <input
                required
                value={area}
                maxLength={70}
                onChange={(e) => setArea(e.target.value)}
              />
            </label>
            <label>
              What did you see and when?
              <textarea
                required
                minLength={12}
                maxLength={450}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <small>
              Keep private addresses and contact details out of the report.
              Approved observations appear publicly.
            </small>
            <button disabled={busy} className="btn">
              Send for review
            </button>
          </form>
          <section className="diBlock stack">
            <h2>Observations</h2>
            {s.challenges.length === 0 && <p>No observations yet.</p>}
            {s.challenges.map((x) => (
              <div key={x.id}>
                <small>
                  {x.status} · {day(x.at)}
                </small>
                <h3>{x.area}</h3>
                <p>{x.note}</p>
              </div>
            ))}
          </section>
        </div>
      </main>
    );
  }
  if (base === "verify") {
    const x = s.entries.find(
        (x) => x.serial === id && x.serial && x.state === "Verified",
      ),
      event = events.find((e) => e.id === x?.event);
    if (!x || !event)
      return <Empty>Certificate unavailable, private or revoked.</Empty>;
    const url = fullUrl(urlFor("/verify/" + id, d.city));
    return (
      <main className="diPage">
        <div className="narrow stack">
          <div className="diCert stack">
            <Logo />
            <small>
              {d.demo
                ? "DEMO ONLY · NO OFFICIAL SERVICE CREDIT"
                : "COMMUNITY SERVICE RECORD"}
            </small>
            <h1>Certificate of volunteering</h1>
            <p>Awarded to</p>
            <h2>{x.name}</h2>
            <b>
              {x.hours} verified hours · {event.title}
            </b>
            <span>
              {city.name} · {day(event.at)}
            </span>
            <span>
              {event.organiser} · verified {day(x.at)}
            </span>
            {x.letter && (
              <div>
                <h3>Organiser statement</h3>
                <p>{x.letter}</p>
              </div>
            )}
            {x.shared && !(window as any).diPreview ? (
              <QRCodeSVG value={url} size={126} marginSize={4} />
            ) : (
              <small>
                {(window as any).diPreview
                  ? "Offline preview · online verification requires hosting."
                  : "Private · choose Publish under My service to enable QR verification."}
              </small>
            )}
            <small className="break">{x.serial}</small>
          </div>
          <div className="noPrint row wrap">
            <button className="btn" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            {x.shared && !(window as any).diPreview && (
              <>
                <Share path={"/verify/" + id} />
                <a
                  className="btn line"
                  href={
                    "https://www.linkedin.com/sharing/share-offsite/?url=" +
                    encodeURIComponent(url)
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Share to LinkedIn
                </a>
              </>
            )}
            <A className="btn line" href="/volunteer/mine">
              My service
            </A>
          </div>
        </div>
      </main>
    );
  }
  if (service && id === "mine") {
    if (!p) return <NeedLogin />;
    return (
      <main className="diPage stack">
        <Heading
          title="My service"
          description={
            "Only organiser-verified hours count toward recognition in " +
            city.name +
            "."
          }
        >
          {links}
        </Heading>
        <div className="diPairs">
          <div className="diBlock stack">
            <Logo />
            <h2>{p.name}</h2>
            <b>
              {tier(hours)} · {hours} hours
            </b>
            <small>
              {d.demo ? "Practice ID" : "Volunteer ID"} · {p.id}
            </small>
            <p>
              {p.interests.join(" · ") ||
                "Choose what you’d like to help with."}
            </p>
            <div className="row wrap">
              <A href="/settings" className="btn line compact">
                Edit interests
              </A>
              <A href="/portfolio" className="btn compact">
                My portfolio
              </A>
            </div>
          </div>
          <div className="diBlock">
            <h2>Recognition levels</h2>
            {levels.map((l, i) => (
              <div className="diItem" key={l}>
                {hours >= steps[i] && <CheckCircle size={16} />}
                {l}
                <small className="push">{steps[i]} hours</small>
              </div>
            ))}
          </div>
        </div>
        <h2>Applications and certificates</h2>
        {!mine.length && (
          <A className="diBlock" href="/volunteer">
            Find your first opportunity →
          </A>
        )}
        {mine.map((x) => {
          const ev = events.find((e) => e.id === x.event);
          return (
            <div className="diBlock stack" key={x.id}>
              <div className="row between wrap">
                <A href={"/events/" + x.event}>
                  <b>{ev?.title} ↗</b>
                </A>
                <b>{x.state}</b>
              </div>
              <small>
                {ev?.area} · {day(ev?.at || x.at)}
              </small>
              {["Applied", "Accepted"].includes(x.state) && (
                <button
                  className="btn line"
                  onClick={() => {
                    if (confirm("Withdraw your registration?"))
                      run({ action: "withdraw", id: x.id });
                  }}
                >
                  Withdraw
                </button>
              )}
              {x.state === "Verified" && (
                <div className="row wrap">
                  <A className="btn" href={"/verify/" + x.serial}>
                    Certificate · {x.hours} hours
                  </A>
                  <button
                    className="btn line"
                    onClick={() => {
                      if (
                        x.shared ||
                        confirm(
                          "Publish your name, event and verified hours for anyone to see?",
                        )
                      )
                        run({ action: "shareProof", id: x.id });
                    }}
                  >
                    {x.shared ? "Make private" : "Publish certificate"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </main>
    );
  }
  if (event) {
    const service = event.kind === "Service",
      left = event.capacity - s.seats[event.id];
    return (
      <main className="diPage stack">
        <Heading
          title={event.title}
          description={event.organiser + " · " + city.name}
        >
          {links}
        </Heading>
        <div className="diPairs">
          <div className="diBlock stack">
            <img
              src={"/photos/" + cityPhoto(d.city, event.picture) + ".jpg"}
              className="diBanner"
              alt=""
            />
            <h2>{service ? event.role : "Community meetup"}</h2>
            <p>{event.notes}</p>
            <p>{event.skills}</p>
            {event.perks && <p>Organiser perks · {event.perks}</p>}
            <A href={"/communities/" + event.team} className="textBtn">
              {groups[event.team].title} ↗
            </A>
          </div>
          <section className="diBlock stack">
            <h2>{d.demo ? "Sample event" : event.kind}</h2>
            <span className="row">
              <Clock3 size={18} />
              {day(event.at)} · {eventTime(event.at)} IST · {event.hours}h
            </span>
            <a
              href={
                "https://www.google.com/maps/search/?api=1&query=" +
                encodeURIComponent(event.area + ", " + city.name + ", India")
              }
              target="_blank"
              rel="noreferrer"
              className="row"
            >
              <MapPin size={18} />
              {event.area} ↗
            </a>
            <span className="row">
              <UsersRound size={18} />
              {left} of {event.capacity} spots left
            </span>
            {d.demo && (
              <small>
                Practice registration only. No in-person gathering is scheduled.
              </small>
            )}
            {myEvent && !["Declined", "Withdrawn"].includes(myEvent.state) ? (
              <A className="btn" href="/volunteer/mine">
                {myEvent.state} · View registration
              </A>
            ) : (
              <button
                className="btn"
                disabled={left < 1 || event.at <= Date.now()}
                onClick={() => {
                  if (protect()) {
                    setSkills(p?.interests.join(", ") || "");
                    apply(true);
                  }
                }}
              >
                {event.at <= Date.now()
                  ? "Closed"
                  : left < 1
                    ? "Full"
                    : service
                      ? t("Apply to volunteer", "விண்ணப்பி")
                      : "Reserve a place"}
              </button>
            )}
            <a
              href={eventLink(event)}
              className="btn line"
              rel="noreferrer"
              target="_blank"
            >
              <CalendarPlus size={18} />
              Add to Google Calendar
            </a>
            <Share path={"/events/" + id} />
          </section>
        </div>
        {applying && (
          <Popup
            title={service ? "Volunteer application" : "Reserve a place"}
            close={() => apply(false)}
          >
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await run({
                    action: "apply",
                    id,
                    skills: service ? skills : "Attendee",
                    availability: service ? when : "Full event",
                  })
                ) {
                  apply(false);
                  toast(service ? "Application sent" : "Place reserved");
                }
              }}
            >
              <b>
                {event.title} · {day(event.at)}
              </b>
              {service && (
                <>
                  <label>
                    Skills or interests
                    <textarea
                      required
                      maxLength={240}
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                    />
                  </label>
                  <label>
                    Availability
                    <input
                      required
                      maxLength={100}
                      value={when}
                      onChange={(e) => setWhen(e.target.value)}
                      placeholder="Available for the full shift"
                    />
                  </label>
                </>
              )}
              <label className="row">
                <input type="checkbox" required />
                Share this registration with the organisers
              </label>
              <button className="btn" disabled={busy}>
                {service ? "Submit application" : "Confirm"}
              </button>
            </form>
          </Popup>
        )}
      </main>
    );
  }
  return (
    <main className="diPage stack">
      <Heading
        title={service ? "Volunteer in " + city.name : city.name + " events"}
        description={
          service
            ? "Choose a role, apply for a local shift and build your service record."
            : "Discover community activities and open forums."
        }
      >
        {links}
      </Heading>
      {service && (
        <div className="diBlock row wrap between">
          <div>
            <h2>Volunteer perks</h2>
            <p>
              Digital ID, verified hours, printable certificates and a shareable
              portfolio.
            </p>
            <small>
              Partner benefits depend on the organiser. Volunteering never adds
              voting credits.
            </small>
          </div>
          <A className="btn line" href="/settings">
            Choose interests
          </A>
        </div>
      )}
      <input
        type="search"
        placeholder="Search by role, neighbourhood or activity"
        aria-label="Search events"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      <div className="diCards">
        {open.map((e) => (
          <article key={e.id} className="diCard">
            <div className="diPic">
              <A href={"/events/" + e.id}>
                <img
                  className="cover"
                  src={"/photos/" + cityPhoto(d.city, e.picture) + ".jpg"}
                  alt=""
                />
              </A>
              <span className="diStatus">
                {e.capacity - s.seats[e.id]} places left
              </span>
            </div>
            <div className="diPad">
              <h3>{e.title}</h3>
              <small>
                {e.area} · {day(e.at)} · {e.hours}h
              </small>
              <b>{e.kind === "Service" ? e.role : "Meetup"}</b>
              <p>{e.organiser}</p>
              <A href={"/events/" + e.id} className="btn line">
                View details <ArrowUpRight size={17} />
              </A>
            </div>
          </article>
        ))}
      </div>
      {!open.length && <Empty>No upcoming events match.</Empty>}
      <A className="diChallenge" href="/challenges">
        <h3>City challenge · {city.focus}</h3>
        <ArrowRight size={18} />
      </A>
    </main>
  );
}
function Desk() {
  const { d, run, busy, toast } = useApp(),
    s = d.social;
  if (!d.admin) return <Empty>Administrator access required</Empty>;
  return (
    <main className="diPage stack">
      <Heading
        title="Organiser desk"
        description={
          cities[d.city].name + " · Review registrations, hours and evidence."
        }
      >
        <A className="btn" href="/admin">
          Administration
        </A>
      </Heading>
      <details className="diBlock">
        <summary>Schedule an activity</summary>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              x = Object.fromEntries(new FormData(form)) as Record<
                string,
                string
              >;
            if (
              await run({
                ...x,
                action: "event",
                team: Number(x.team),
                at: Date.parse(x.at + ":00+05:30"),
                capacity: +x.capacity,
                hours: +x.hours,
              })
            ) {
              form.reset();
              toast("Event published");
            }
          }}
        >
          <div className="diPairs">
            {Object.entries({
              title: "Activity title",
              organiser: "Organiser",
              area: "Meeting point",
              skills: "Requirements and eligibility",
              notes: "Instructions",
            }).map(([k, l]) => (
              <label key={k}>
                {l}
                <input
                  name={k}
                  maxLength={k === "notes" ? 600 : k === "skills" ? 240 : 80}
                  required
                />
              </label>
            ))}
            <label>
              Confirmed partner perks (optional)
              <input
                name="perks"
                maxLength={220}
                placeholder="Training, placement support or merchandise"
              />
            </label>
            <label>
              Kind
              <select className="select" name="kind">
                <option>Service</option>
                <option>Meetup</option>
              </select>
            </label>
            <label>
              Community
              <select className="select" name="team">
                {groups.map((g, i) => (
                  <option key={i} value={i}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Role
              <select name="role" className="select">
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Start in IST
              <input name="at" type="datetime-local" required />
            </label>
            <label>
              Duration (hours)
              <input name="hours" type="number" min="1" max="12" required />
            </label>
            <label>
              Capacity
              <input
                name="capacity"
                type="number"
                min="1"
                max="5000"
                required
              />
            </label>
          </div>
          <button disabled={busy} className="btn">
            Publish activity
          </button>
        </form>
      </details>
      {s.gateway && (
        <details className="diBlock">
          <summary>Assisted phone voting · issue code</summary>
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget,
                v = Object.fromEntries(new FormData(f));
              const pin = await run({
                ...v,
                action: "phoneCode",
                consent: true,
              });
              if (pin) {
                f.reset();
                alert(
                  "Give the code privately to the resident. Expires in 15 minutes. " +
                    pin,
                );
              }
            }}
          >
            <label>
              Resident
              <select name="uid" required className="select">
                {d.users
                  .filter((x) => x.eligible && !x.disable)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} · {x.id.slice(0, 8)}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Resident’s phone with country code
              <input name="number" type="tel" required />
            </label>
            <label className="row">
              <input type="checkbox" required />I checked the resident’s
              identity and have permission to issue a phone code.
            </label>
            <button className="btn">Issue code</button>
          </form>
        </details>
      )}
      <h2>Registrations</h2>
      {!s.entries.length && <p>No registrations yet.</p>}
      {s.entries.map((x) => {
        const e = s.events.find((e) => e.id === x.event)!;
        return (
          <div className="diBlock stack" key={x.id}>
            <h3>
              {x.name} · {e.title}
            </h3>
            <p>
              {x.skills} · {x.availability} · {x.state}
            </p>
            {s.me?.id !== x.owner && (
              <div className="row wrap">
                {x.state === "Applied" && (
                  <button
                    className="btn"
                    onClick={() =>
                      run({ action: "verify", id: x.id, state: "Accepted" })
                    }
                  >
                    Accept
                  </button>
                )}
                {x.state === "Accepted" && e.kind === "Service" && (
                  <button
                    className="btn"
                    disabled={e.at + e.hours * 3600000 > Date.now()}
                    onClick={() => {
                      const n = prompt(
                        "Hours personally verified (max " + e.hours + ")",
                      );
                      if (n)
                        run({
                          action: "verify",
                          id: x.id,
                          state: "Verified",
                          hours: +n,
                        });
                    }}
                  >
                    Verify after shift
                  </button>
                )}
                {x.state === "Verified" && (
                  <button
                    className="btn line"
                    onClick={() => {
                      const text = prompt(
                        "Issue an experience statement. The volunteer can share this publicly.",
                        x.letter || "",
                      );
                      if (text) run({ action: "letter", id: x.id, text });
                    }}
                  >
                    Experience statement
                  </button>
                )}
                {!["Declined", "Withdrawn"].includes(x.state) && (
                  <button
                    className="btn line"
                    onClick={() => {
                      if (
                        confirm(
                          "Decline this entry and revoke any certificate?",
                        )
                      )
                        run({ action: "verify", id: x.id, state: "Declined" });
                    }}
                  >
                    Decline or revoke
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <h2>City challenge</h2>
      {s.challenges.map((x) => (
        <div className="diBlock stack" key={x.id}>
          <b>
            {x.area} · {x.status}
          </b>
          <p>{x.note}</p>
          <div className="row wrap">
            {[true, false].map((v) => (
              <button
                className="btn line"
                key={String(v)}
                onClick={() =>
                  run({ action: "checkEvidence", id: x.id, approve: v })
                }
              >
                {v ? "Publish" : "Decline"}
              </button>
            ))}
          </div>
        </div>
      ))}
      {!s.challenges.length && <p>No evidence yet.</p>}
      <h2>Anonymous phone feedback</h2>
      {s.phoneFeedback.map((x, i) => (
        <p key={i}>
          {day(x.at)} · {x.text}
        </p>
      ))}
      {!s.phoneFeedback.length && <p>No responses yet.</p>}
    </main>
  );
}
function Impact() {
  const { d, go, switchCity } = useApp(),
    s = d.social;
  const rows = [
    [
      "City",
      "Accounts",
      "Proposals",
      "Voters",
      "Selected (INR)",
      "Spent (INR)",
      "Delivered",
      "Resident confirmations¹",
      "Service hours",
      "Reports reviewed²",
      "Areas",
    ],
    ...s.stats.map((x) => [
      cities[x.city].name,
      x.members,
      x.projects,
      x.voters,
      x.funds,
      x.spent,
      x.delivered,
      x.confirmed,
      x.hours,
      x.proofs,
      x.areas,
    ]),
  ];
  return (
    <main className="diPage stack">
      <Heading
        title="India impact"
        description={
          s.unique +
          " distinct accounts · " +
          (d.demo
            ? "Demo figures, including simulated budgets"
            : "Community consultations")
        }
      >
        <button
          className="btn"
          onClick={() =>
            download(
              "Decide-India.csv",
              rows.map((r) => r.join(",")).join("\r\n"),
              "text/csv",
            )
          }
        >
          <Download size={16} />
          Download CSV
        </button>
      </Heading>
      <div className="diTable">
        <table>
          <thead>
            <tr>
              {rows[0].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(1).map((r, i) => (
              <tr key={i}>
                {r.map((x, j) => (
                  <td key={j}>
                    {j === 0 ? (
                      <button
                        className="textBtn"
                        onClick={() => {
                          if (d.city === cityIds[i]) go("/");
                          else switchCity(cityIds[i]);
                        }}
                      >
                        {x} ↗
                      </button>
                    ) : j === 4 || j === 5 ? (
                      short(+x)
                    ) : (
                      x
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        ¹ Completed projects with at least one positive resident report. ²
        Published challenge observations. Accounts can participate in multiple
        cities. Selected costs are separate from reported expenditure.
      </p>
      <div className="diPairs">
        {s.stats.map((x) => (
          <div key={x.city} className="diBlock stack">
            <h3>
              {cities[x.city].name} · {cities[x.city].focus}
            </h3>
            <progress value={x.proofs} max={cities[x.city].goal} />
            <p>
              {x.proofs} of {cities[x.city].goal} observations · {x.areas} areas
              with project proposals
            </p>
          </div>
        ))}
      </div>
      <div className="diBlock stack">
        <h2>{cities[d.city].name} · participation gaps</h2>
        <p>Neighbourhoods in the pilot list without a published proposal</p>
        <div className="row wrap">
          {Object.keys(places(d.city))
            .filter((a) => !d.projects.some((p) => p.area === a))
            .map((a) => (
              <A
                key={a}
                href={"/proposals/new?area=" + encodeURIComponent(a)}
                className="btn line compact"
              >
                {a} +
              </A>
            ))}
          {Object.keys(places(d.city)).every((a) =>
            d.projects.some((p) => p.area === a),
          ) && <span>All listed areas have at least one proposal.</span>}
        </div>
        <small>
          Coverage is based on the locality list, not a population survey.
          Participation gaps by demographic group require additional evidence.
        </small>
      </div>
      <div className="diBlock stack">
        <h2>{cities[d.city].name} · environmental evidence</h2>
        <p>
          Reviewed reports for {cities[d.city].focus}. These are observations,
          not measured climate outcomes.
        </p>
        {s.challenges
          .filter((c) => c.status === "Published")
          .slice(0, 6)
          .map((c) => (
            <div key={c.id}>
              <b>{c.area}</b>
              <p>{c.note}</p>
            </div>
          ))}
        <A href="/challenges" className="textBtn">
          Review the challenge →
        </A>
      </div>
    </main>
  );
}
function Tracker() {
  const { d, t, ta } = useApp(),
    [q, change] = useState(""),
    [fund, choose] = useState("");
  const list = d.projects
    .filter(
      (p) =>
        (p.title + " " + p.area).toLowerCase().includes(q.toLowerCase()) &&
        (!fund || (d.social.funds[p.id] || "Unassigned") === fund),
    )
    .sort(
      (a, b) => Number(b.phase === "selected") - Number(a.phase === "selected"),
    );
  return (
    <main className="diPage stack">
      <Heading
        title={t("Project tracker", "திட்ட முன்னேற்றம்")}
        description="Follow decisions, project costs and delivery."
      >
        <div className="row wrap">
          <A className="btn line" href="/impact">
            India impact
          </A>
          <A className="btn" href="/budget/simulator">
            Budget simulator
          </A>
        </div>
      </Heading>
      <div className="diPairs">
        <input
          value={q}
          onChange={(e) => change(e.target.value)}
          type="search"
          placeholder="Search project or area"
          aria-label="Search project or area"
        />
        <label className="row">
          Source
          <select
            value={fund}
            className="select"
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">All proposed sources</option>
            {["Municipal", "CSR", "Community", "Unassigned"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="diPairs">
        {list.map((p) => (
          <div className="diBlock stack" key={p.id}>
            <A className="diItem" href={"/projects/" + p.id + "?tab=history"}>
              <span className="tinyImg">
                <ProjectImage p={p} />
              </span>
              <div style={{ flex: 1 }}>
                <b>{p.title}</b>
                <small>
                  {p.area} · {projectStatus(p, ta)}
                </small>
              </div>
              <ArrowUpRight size={18} />
            </A>
            <p>
              {money(p.spent)} spent · {money(p.cost)} estimated
            </p>
            <small>
              {p.history.slice().sort((a, b) => b.at - a.at)[0]?.text}
            </small>
            {p.phase === "selected" && (
              <>
                <progress value={p.progress} max={100} />
                <b>{p.progress}% complete</b>
              </>
            )}
            <WorkCheck project={p} />
          </div>
        ))}
      </div>
      {!list.length && <Empty>No matches yet.</Empty>}
    </main>
  );
}
export function WorkCheck({ project: p }: { project: Project }) {
  const { d, run, protect } = useApp(),
    s = d.social,
    c = s.checks[p.id];
  return (
    <div className="stack">
      <small>Proposed source · {s.funds[p.id] || "Unassigned"}</small>
      {d.admin && (
        <label>
          Funding source
          <select
            className="select"
            value={s.funds[p.id] || "Unassigned"}
            onChange={(e) =>
              run({ action: "fund", id: p.id, source: e.target.value })
            }
          >
            {["Unassigned", "CSR", "Municipal", "Community"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      )}
      {p.phase === "selected" && p.progress === 100 && (
        <>
          <b>Did this solve the problem?</b>
          <div className="row wrap">
            {["yes", "no"].map((value) => (
              <button
                className={"btn compact " + (c?.mine === value ? "" : "line")}
                key={value}
                onClick={() =>
                  protect() && run({ action: "confirmWork", id: p.id, value })
                }
              >
                {value === "yes" ? "Yes" : "No"} ·{" "}
                {value === "yes" ? c?.yes || 0 : c?.no || 0}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
export function DigestPanel({ id }: { id: string }) {
  const { d, run, busy } = useApp(),
    digest = d.social.digests[id],
    staff = d.admin || d.profile?.role === "moderator";
  if (!staff && !digest) return null;
  return (
    <div className="diBlock stack">
      <b>
        {digest?.approved ? "Reviewed discussion summary" : "Review a summary"}
      </b>
      {digest && (
        <>
          <small>
            {digest.source === "ai" ? "AI draft" : "Source extracts"} ·{" "}
            {digest.approved
              ? "Published by " + digest.by
              : "Visible to moderators"}
          </small>
          {digest.themes.map((v, i) => (
            <div key={i}>
              <p>{v.text}</p>
              <div className="row wrap">
                {v.ids.map((x, j) => (
                  <button
                    className="textBtn"
                    key={x}
                    onClick={() =>
                      document
                        .getElementById("reply-" + x)
                        ?.scrollIntoView({ block: "center" })
                    }
                  >
                    Source {j + 1}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
      {staff && (
        <div className="row wrap">
          <button
            className="btn line compact"
            disabled={busy}
            onClick={() => run({ action: "summarize", id })}
          >
            Extract comments
          </button>
          {d.ai && (
            <button
              className="btn line compact"
              disabled={busy}
              onClick={() => {
                if (
                  confirm(
                    "Send public comments without author fields to the configured AI provider?",
                  )
                )
                  run({ action: "summarize", ai: true, id });
              }}
            >
              Draft with AI
            </button>
          )}
          {digest && (
            <button
              className="btn compact"
              onClick={() => run({ action: "publishDigest", id })}
            >
              {digest.approved ? "Unpublish" : "Approve and publish"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function Telephone() {
  const { d, run, busy, toast, protect } = useApp(),
    [number, set] = useState(""),
    [pin, show] = useState(""),
    [reply, display] = useState<any>(),
    [input, type] = useState(""),
    wallet = useWallet();
  async function turn(value: string) {
    if (!protect()) return;
    const text = await run({ action: "phonePractice", input: value });
    if (text) {
      const out = JSON.parse(text);
      display(out);
      type("");
      if (out.receipt) wallet.set(null);
    }
  }
  return (
    <main className="diPage stack">
      <Heading
        title="SMS & IVR"
        description={
          cities[d.city].name +
          " · Phone and web ballots share the same voting credits."
        }
      />
      <div className="diPairs">
        <div className="diBlock stack">
          <h2>Join by phone</h2>
          {d.social.gateway ? (
            <>
              <b>{d.social.gateway}</b>
              <p>
                Call or send START. Choose {cityIds.indexOf(d.city) + 1} for{" "}
                {cities[d.city].name}. Choose 1 for updates and feedback, 2 to
                register anonymous volunteer interest or 3 for voting. End
                keypad answers with #.
              </p>
              <form
                className="stack"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!protect()) return;
                  const result = await run({
                    action: "phoneCode",
                    number,
                    consent: true,
                  });
                  if (result) show(result);
                }}
              >
                <label>
                  Voting phone with country code
                  <input
                    required
                    type="tel"
                    value={number}
                    onChange={(e) => set(e.target.value)}
                    placeholder="+91…"
                  />
                </label>
                <label className="row">
                  <input type="checkbox" required />I control this phone and
                  consent to use it for this round. Carrier rates may apply.
                </label>
                <button className="btn" disabled={busy}>
                  Get single-use voting code
                </button>
              </form>
              {pin && (
                <p>
                  Private code <b>{pin}</b> · valid 15 minutes. Use only from
                  the registered phone.
                </p>
              )}
            </>
          ) : (
            <p>
              Calling and texting are offline until the organiser connects a
              gateway and service number.
            </p>
          )}
          <small>
            Feedback and interest counts are anonymous and advisory. Only
            approved participants can use a ballot code. Phone providers may
            retain message content.
          </small>
        </div>
        {d.demo && (
          <section className="diBlock stack">
            <h2>Practice the phone ballot</h2>
            <p>
              Use English, Tamil, Hindi, Marathi, Kannada or Bengali ballot
              prompts. Project text stays in its original language. This text
              simulation uses your current demo ballot. Confirming replaces the
              previous ballot, including votes cast on the web.
            </p>
            {reply && (
              <div className="panel" aria-live="polite">
                {reply.text}
              </div>
            )}
            {reply && !reply.done ? (
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  turn(input);
                }}
              >
                <label>
                  Keypad reply
                  <input
                    value={input}
                    onChange={(e) => type(e.target.value)}
                    inputMode="numeric"
                    maxLength={12}
                    autoFocus
                  />
                </label>
                <div className="row wrap">
                  <button className="btn" disabled={busy}>
                    Send
                  </button>
                  <button
                    className="btn line"
                    type="button"
                    onClick={() => turn("STOP")}
                  >
                    End session
                  </button>
                </div>
              </form>
            ) : (
              <button
                className="btn"
                disabled={closed(d.round) || busy}
                onClick={() => turn("START")}
              >
                Start practice
              </button>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
