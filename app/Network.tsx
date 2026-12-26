"use client";
import { cityPhoto } from "@/lib/cities";
import { useState, useEffect } from "react";
import { A, Heading, useApp, supa, Empty, Share } from "./ui";
import { cities, groups, roles, type Circle, tier } from "@/lib/cities";
import { day } from "@/lib/model";
import { EventRow, Section, initials } from "./Home";
import {
  Check,
  ArrowRight,
  ArrowUpRight,
  UserRoundPlus,
  Plus,
  Send,
  UsersRound,
} from "lucide-react";
export function NeedLogin() {
  const { go, path } = useApp();
  return (
    <main className="diPage">
      <div className="narrow diBlock stack">
        <h2>Sign in to participate</h2>
        <p>
          Use the same account across all five cities. Your voting eligibility
          is checked separately for each city.
        </p>
        <button
          className="btn"
          onClick={() => {
            sessionStorage.returnTo = path;
            go("/auth/login");
          }}
        >
          Sign in
        </button>
        <A className="btn line" href="/auth/register">
          Create account
        </A>
      </div>
    </main>
  );
}
export function Network() {
  const { d, path, t, go, run, protect, busy, toast } = useApp(),
    s = d.social,
    p = s.me,
    city = cities[d.city].name,
    [, base, id] = path.split("/");
  const [query, type] = useState(""),
    [message, set] = useState("");
  const match = (a: string) =>
    a.toLowerCase().includes(query.trim().toLowerCase());
  if (base === "communities") {
    const i = Number(id),
      g = groups[i],
      joined = p?.teams.includes(i);
    if (id && !g) return <Empty>Community unavailable</Empty>;
    const threads = d.threads.filter((x) => x.team === i),
      events = s.events.filter((x) => x.team === i),
      projects = d.projects.filter((x) => g?.cats.includes(x.cat));
    const button = (n: number) => (
      <button
        disabled={busy}
        className={"btn " + (p?.teams.includes(n) ? "line" : "")}
        onClick={() => protect() && run({ action: "team", team: n })}
      >
        {p?.teams.includes(n) ? (
          <>
            <Check size={17} />
            Leave community
          </>
        ) : (
          t("Join community", "குழுவில் சேர்")
        )}
      </button>
    );
    return (
      <main className="diPage stack">
        <Heading
          title={g ? g.title : t("Communities", "குழுக்கள்")}
          description={
            city +
            " · " +
            (g ? g.text : "Find neighbours working on the same things as you.")
          }
        >
          <A href="/people" className="btn">
            <UsersRound size={18} />
            People
          </A>
        </Heading>
        {g ? (
          <>
            <div className="diBlock stack">
              <img
                alt=""
                className="diBanner"
                src={"/photos/" + cityPhoto(d.city, g.pic) + ".jpg"}
              />
              <div className="row wrap between">
                <span>
                  {s.counts[i]} members · {threads.length} conversations
                </span>
                {button(i)}
              </div>
            </div>
            <div className="diPairs">
              <div className="diBlock stack">
                <h2>Group conversations</h2>
                {threads.map((x) => (
                  <A
                    className="diItem"
                    key={x.id}
                    href={"/discussions/" + x.id}
                  >
                    <div>
                      <b>{x.title}</b>
                      <small>
                        {x.author} · {x.options ? "Poll" : "Discussion"}
                      </small>
                    </div>
                    <ArrowRight className="push" size={18} />
                  </A>
                ))}
                {joined ? (
                  <A className="btn" href={"/discussions?team=" + i}>
                    <Plus size={17} />
                    Start a discussion or poll
                  </A>
                ) : (
                  <p>Join to start a conversation.</p>
                )}
              </div>
              <div className="diBlock stack">
                <h2>Related proposals</h2>
                {projects.slice(0, 5).map((x) => (
                  <A key={x.id} href={"/projects/" + x.id}>
                    {x.title} ↗
                  </A>
                ))}
                <A className="btn line" href="/proposals/new">
                  Propose an idea
                </A>
              </div>
            </div>
            <Section name="Group events" href="/events" />
            <div className="diPairs">
              {events.map((x) => (
                <EventRow key={x.id} e={x} />
              ))}
            </div>
            <div className="diBlock">
              <h2>Members with public profiles</h2>
              {s.directory
                .filter((x) => x.teams.includes(i))
                .map((x) => (
                  <A className="diItem" key={x.id} href={"/u/" + x.id}>
                    <b>{x.name}</b>
                    <ArrowRight size={16} />
                  </A>
                ))}
            </div>
            <A className="btn line" href="/communities">
              All communities
            </A>
          </>
        ) : (
          <>
            <input
              type="search"
              placeholder="Search communities"
              aria-label="Search communities"
              value={query}
              onChange={(e) => type(e.target.value)}
            />
            <div className="diCards">
              {groups.map(
                (item, k) =>
                  match(item.title + " " + item.text) && (
                    <article className="diCard" key={k}>
                      <div className="diPic">
                        <A href={"/communities/" + k}>
                          <img
                            className="cover"
                            alt=""
                            src={"/photos/" + cityPhoto(d.city, item.pic) + ".jpg"}
                          />
                        </A>
                      </div>
                      <div className="diPad">
                        <h3>
                          <A href={"/communities/" + k}>{item.title} ↗</A>
                        </h3>
                        <small>
                          {s.counts[k]} members ·{" "}
                          {d.threads.filter((x) => x.team === k).length}{" "}
                          discussions
                        </small>
                        <p>{item.text}</p>
                        {button(k)}
                      </div>
                    </article>
                  ),
              )}
            </div>
            {!groups.some((item) => match(item.title + " " + item.text)) && (
              <Empty>No matches</Empty>
            )}
          </>
        )}
      </main>
    );
  }
  if (!["people", "u"].includes(base) && !p) return <NeedLogin />;
  if (base === "settings") return <Settings p={p!} />;
  const person = s.directory.find((x) => x.id === id),
    owner = base === "portfolio" || (id === p?.id && !!id),
    who = owner ? p : person;
  const profileLink = (k: string) => "/u/" + k;
  const personRow = (x: (typeof s.directory)[number]) => (
    <A key={x.id} className="diItem" href={profileLink(x.id)}>
      <span className="diRound">
        {x.picture ? (
          <img className="headpic" alt="" src={x.picture} />
        ) : (
          initials(x.name)
        )}
      </span>
      <div>
        <b>{x.name}</b>
        <small>{x.bio || city}</small>
      </div>
      <ArrowUpRight size={17} className="push" />
    </A>
  );
  if (base === "people")
    return (
      <main className="diPage stack">
        <Heading
          title={"People in " + city}
          description="Only residents who opt in appear here."
        >
          <A href="/settings" className="btn">
            Edit visibility
          </A>
        </Heading>
        <input
          value={query}
          onChange={(e) => type(e.target.value)}
          placeholder="Search by name or interest"
          aria-label="Find people"
        />
        <div className="diBlock">
          {s.directory
            .filter((x) => match(x.name + " " + x.bio))
            .map(personRow)}
          {!s.directory.some((x) => match(x.name + " " + x.bio)) && (
            <Empty>No public profiles found.</Empty>
          )}
        </div>
        {p && (
          <>
            <h2>Following</h2>
            <div className="diBlock">
              {s.directory
                .filter((x) => p.following.includes(x.id))
                .map(personRow)}
              {!p.following.length && (
                <p>Follow a public profile to find it here.</p>
              )}
            </div>
          </>
        )}
      </main>
    );
  if (base === "messages" && p) {
    const messages = s.mail.filter((x) => [x.to, x.from].includes(id)),
      friends = s.directory.filter((x) => p.friends.includes(x.id));
    return (
      <main className="diPage stack">
        <Heading
          title="Messages"
          description="Both people must accept a connection before messaging."
        >
          <A className="btn" href="/people">
            <UserRoundPlus size={18} />
            Find people
          </A>
        </Heading>
        {!p.visible && (
          <A className="diBlock" href="/settings">
            Turn on a public profile in Settings to connect →
          </A>
        )}
        {p.requests.map((key) => (
          <div key={key} className="diBlock row wrap">
            <b>{s.directory.find((x) => x.id === key)?.name}</b> wants to
            connect.
            {[true, false].map((v) => (
              <button
                key={String(v)}
                className="btn line"
                onClick={() =>
                  run({ action: "replyRequest", id: key, accept: v })
                }
              >
                {v ? "Accept" : "Decline"}
              </button>
            ))}
          </div>
        ))}
        <div className="diPairs">
          <div className="diBlock stack">
            <h2>Connections</h2>
            {friends.map((x) => (
              <A key={x.id} className="diItem" href={"/messages/" + x.id}>
                <span className="diRound">
                  {x.picture ? (
                    <img className="headpic" alt="" src={x.picture} />
                  ) : (
                    initials(x.name)
                  )}
                </span>
                <b>{x.name}</b>
                <ArrowRight className="push" size={16} />
              </A>
            ))}
            {!friends.length && <p>No accepted connections yet.</p>}
          </div>
          {person && p.friends.includes(id) ? (
            <div className="diBlock stack">
              <A href={profileLink(id)}>
                <h2>{person.name} ↗</h2>
              </A>
              {messages.map((x) => (
                <div className="panel" key={x.id}>
                  <b>{x.from === p.id ? "You" : person.name}</b> ·{" "}
                  <small>{day(x.at)}</small>
                  <p>{x.text}</p>
                </div>
              ))}
              <textarea
                aria-label="Message"
                maxLength={800}
                value={message}
                onChange={(e) => set(e.target.value)}
                placeholder="Write a message without personal contact details"
              />
              <button
                className="btn"
                disabled={!message.trim() || busy}
                onClick={async () => {
                  if (await run({ action: "mail", id, text: message })) set("");
                }}
              >
                <Send size={16} />
                Send
              </button>
              <button
                className="textBtn"
                onClick={() => run({ action: "block", id })}
              >
                Block and disconnect
              </button>
            </div>
          ) : (
            <p>Choose a connection to view messages.</p>
          )}
        </div>
      </main>
    );
  }
  if (!who)
    return <Empty>This profile is private or unavailable in this city.</Empty>;
  const entries = s.entries.filter(
      (x) =>
        x.owner === who.id && x.state === "Verified" && (owner || x.shared),
    ),
    hours = entries.reduce((n, e) => n + e.hours, 0);
  return (
    <main className="diPage stack">
      <div className="diBlock stack">
        <div className="row wrap">
          <span className="diRound diAvatar avatar">
            {who.picture ? (
              <img className="headpic" alt="" src={who.picture} />
            ) : (
              initials(who.name)
            )}
          </span>
          <div>
            <h1>{who.name}</h1>
            <small>
              {city} · {tier(hours)} · {hours} verified hours
              {owner && !p?.visible ? " · Private" : ""}
            </small>
          </div>
          {(!owner || p?.visible) && <Share path={profileLink(who.id)} />}
        </div>
        <p>{who.bio}</p>
        <div className="row wrap">
          {Object.entries(who.links).map(([k, v]) => (
            <a
              key={k}
              className="btn line compact"
              href={v}
              target="_blank"
              rel="noopener noreferrer"
            >
              {k} ↗
            </a>
          ))}
        </div>
        {owner ? (
          <div className="row wrap">
            <A href="/settings" className="btn">
              Edit civic profile
            </A>
            <A href="/dashboard" className="btn line">
              Account dashboard
            </A>
            <A href="/volunteer/mine" className="btn line">
              Volunteer ID
            </A>
          </div>
        ) : !p?.visible ? (
          <A href="/settings" className="btn">
            Set up a public profile to connect
          </A>
        ) : p.blocked.includes(id) ? (
          <button className="btn" onClick={() => run({ action: "block", id })}>
            Unblock
          </button>
        ) : (
          <div className="row wrap">
            <button
              className="btn line"
              onClick={() => run({ action: "subscribe", id })}
            >
              {p.following.includes(id) ? "Unfollow" : "Follow"}
            </button>
            {p.friends.includes(id) ? (
              <>
                <A className="btn" href={"/messages/" + id}>
                  Message
                </A>
                <button onClick={() => run({ action: "disconnect", id })}>
                  Disconnect
                </button>
              </>
            ) : p.requests.includes(id) ? (
              <A className="btn" href="/messages">
                Review request
              </A>
            ) : (
              <button
                className="btn"
                onClick={async () => {
                  if (await run({ action: "connect", id }))
                    toast("Connection request sent");
                }}
              >
                Connect
              </button>
            )}
            <button
              className="textBtn"
              onClick={() => run({ action: "block", id })}
            >
              Block
            </button>
          </div>
        )}
      </div>
      <div className="diPairs">
        <div className="diBlock stack">
          <h2>Communities</h2>
          {who.teams.map((i) => (
            <A key={i} href={"/communities/" + i}>
              {groups[i].title} ↗
            </A>
          ))}
          {!who.teams.length && <A href="/communities">Browse groups →</A>}
        </div>
        <div className="diBlock stack">
          <h2>{d.demo ? "Practice certificates" : "Verified service"}</h2>
          {entries.map((e) => (
            <A href={"/verify/" + e.serial} key={e.id}>
              {s.events.find((x) => x.id === e.event)?.title} · {e.hours}h ↗
            </A>
          ))}
          {!entries.length && <p>No certificates to display.</p>}
        </div>
      </div>
    </main>
  );
}
function Settings({ p }: { p: Circle }) {
  const { d, run, busy, toast, go } = useApp(),
    [profile, change] = useState(p),
    [ids, set] = useState<any[]>([]);
  const cloud = d.backend === "supabase";
  async function sync() {
    if (!cloud) return;
    const r = await supa().auth.getUserIdentities();
    if (r.error) toast(r.error.message);
    else set(r.data.identities);
  }
  useEffect(() => {
    void sync();
  }, []);
  const providers: Record<string, string> = {
    google: "Google",
    apple: "Apple",
    azure: "Microsoft",
    linkedin_oidc: "LinkedIn",
    github: "GitHub",
  };
  async function link(provider: string, item: any) {
    const auth = supa().auth;
    if (item) {
      if (!confirm("Disconnect this sign-in method?")) return;
      const res = await auth.unlinkIdentity(item);
      if (res.error) toast(res.error.message);
      else await sync();
    } else {
      sessionStorage.returnTo = "/settings";
      const res = await auth.linkIdentity({
        provider: provider as any,
        options: {
          redirectTo: location.origin + "/auth/callback",
          ...(provider === "azure" ? { scopes: "email" } : {}),
        },
      });
      if (res.error) toast(res.error.message);
    }
  }
  return (
    <main className="diPage stack">
      <Heading
        title="Profile & accounts"
        description={
          cities[d.city].name + " · Choose what other residents can see."
        }
      >
        <A className="btn line" href="/dashboard/profile">
          Edit name and locality
        </A>
      </Heading>
      <div className="diPairs">
        <form
          className="diBlock stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              p.visible &&
              !profile.visible &&
              !confirm(
                "Going private will remove your connections and follows. Continue?",
              )
            )
              return;
            if (
              await run({
                action: "portfolio",
                bio: profile.bio,
                links: profile.links,
                visible: profile.visible,
                interests: profile.interests,
              })
            ) {
              toast("Civic profile saved");
              go("/portfolio");
            }
          }}
        >
          <h2>Civic profile</h2>
          <small>
            Your photo is visible to others only with a public profile.
            Uploading or removing the picture saves immediately.
          </small>
          <div className="row wrap">
            {p.picture && (
              <img
                alt="Your profile"
                width={64}
                height={64}
                className="portrait"
                src={p.picture}
              />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload profile photo"
              onChange={async (e) => {
                const f = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (f && (await run({ action: "portrait" }, [f])))
                  toast("Photo saved");
              }}
            />
            {p.picture && (
              <button
                type="button"
                className="textBtn"
                onClick={() => run({ action: "portrait", picture: null })}
              >
                Remove photo
              </button>
            )}
          </div>
          <label>
            About me
            <textarea
              value={profile.bio}
              maxLength={300}
              onChange={(e) => change({ ...profile, bio: e.target.value })}
            />
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={profile.visible}
              onChange={(e) =>
                change({ ...profile, visible: e.target.checked })
              }
            />
            Show my name, bio, groups and links publicly in this city
          </label>
          <small>
            Ballots stay private. You can publish each certificate separately.
          </small>
          {["LinkedIn", "GitHub", "Instagram"].map((k) => (
            <label key={k}>
              {k} profile URL
              <input
                type="url"
                placeholder="https://…"
                value={profile.links[k] || ""}
                onChange={(e) =>
                  change({
                    ...profile,
                    links: { ...profile.links, [k]: e.target.value },
                  })
                }
              />
            </label>
          ))}
          <small>Self-reported links do not verify your identity.</small>
          <h3>Volunteer interests</h3>
          {roles.map((r) => (
            <label className="row" key={r}>
              <input
                type="checkbox"
                checked={profile.interests.includes(r)}
                onChange={(e) =>
                  change({
                    ...profile,
                    interests: e.target.checked
                      ? [...profile.interests, r]
                      : profile.interests.filter((v) => v !== r),
                  })
                }
              />
              {r}
            </label>
          ))}
          <button className="btn" disabled={busy}>
            Save profile
          </button>
        </form>
        <div className="diBlock stack">
          <h2>Connected accounts</h2>
          <p>
            Link a sign-in method to this account. Keep at least one sign-in
            method connected.
          </p>
          {!cloud && (
            <small>
              Local demo · identity providers require Supabase and provider
              credentials.
            </small>
          )}
          {Object.entries(providers).map(([id, title]) => {
            const item = ids.find((x) => x.provider === id);
            return (
              <div key={id} className="diItem">
                <b>{title}</b>
                {cloud && (item || d.social.providers.includes(id)) ? (
                  <button
                    className="btn line compact push"
                    disabled={!!item && ids.length < 2}
                    onClick={() => link(id, item)}
                  >
                    {item ? "Disconnect" : "Connect"}
                  </button>
                ) : (
                  <small className="push">Not configured</small>
                )}
              </div>
            );
          })}
          <div className="diItem">
            <b>College email</b>
            <small className="push">
              {d.social.campus
                ? "Confirmed · " + d.social.campus
                : "No confirmed campus domain"}
            </small>
          </div>
          <small>
            Use a confirmed institutional email from an organiser-approved
            domain. This does not establish residency.
          </small>
          {d.social.whatsapp && (
            <a
              className="btn line"
              target="_blank"
              rel="noreferrer"
              href={
                "https://wa.me/" +
                d.social.whatsapp.slice(1) +
                "?text=" +
                encodeURIComponent(
                  "Please opt me in to project updates for " +
                    cities[d.city].name +
                    ".",
                )
              }
            >
              Request WhatsApp updates ↗
            </a>
          )}
          <A href="/dashboard/settings" className="btn line">
            Privacy & account data
          </A>
          <A href="/dashboard/verification" className="btn line">
            Residency verification
          </A>
        </div>
      </div>
    </main>
  );
}
