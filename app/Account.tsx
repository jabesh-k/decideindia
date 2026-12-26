"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import {
  A,
  api,
  supa,
  Logo,
  useApp,
  Heading,
  Empty,
  ProjectCard,
  Popup,
} from "./ui";
import { cities, cityIds } from "@/lib/cities";
import { places, spent, day } from "@/lib/model";
import { CheckCircle } from "lucide-react";
export function AreaInput({
  value,
  set,
}: {
  value: string;
  set: (a: string) => void;
}) {
  const { t, d } = useApp();
  const areas = places(d.city);
  return (
    <label>
      {t("Neighbourhood", "பகுதி")}
      <input
        required
        value={value}
        maxLength={60}
        list="neighbourhoods"
        placeholder={Object.keys(areas)[0]}
        onChange={(e) => set(e.target.value)}
      />
      <datalist id="neighbourhoods">
        {Object.keys(areas)
          .sort()
          .map((a) => (
            <option key={a}>{a}</option>
          ))}
      </datalist>
    </label>
  );
}
export function Auth() {
  const { d, path, refresh, t, ta, go, toast, switchCity } = useApp(),
    l = useTranslations(),
    cloud = d.backend === "supabase";
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<any>();
  const [error, msg] = useState(""),
    [sms, code] = useState(false),
    [area, setArea] = useState(""),
    [show, set] = useState(false);
  const page = path.split("/")[2],
    on =
      path === "/onboarding" ||
      (d.signed &&
        !d.profile &&
        !["callback", "logout", "reset-password"].includes(page)),
    join = page === "register",
    verify = page === "verify",
    forgot = page === "forgot-password",
    reset = page === "reset-password";
  const after = () => {
    const dest = sessionStorage.getItem("returnTo") || "/dashboard";
    sessionStorage.removeItem("returnTo");
    go(dest);
  };
  useEffect(() => {
    if (!path.startsWith("/auth") && !on)
      sessionStorage.setItem("returnTo", path + location.search);
    async function work() {
      if (page === "logout") {
        if (cloud) await supa().auth.signOut();
        else await api("local", { action: "logout" });
        Object.keys(sessionStorage)
          .filter(
            (x) =>
              x.startsWith("ballot-") ||
              x.startsWith("dc-guest-") ||
              x === "returnTo",
          )
          .forEach((x) => sessionStorage.removeItem(x));
        await refresh();
        go("/");
      } else if (page === "callback") {
        if (cloud) {
          const { data } = await supa().auth.getSession();
          if (!data.session) {
            msg(l("sent"));
            return;
          }
        }
        const s = await refresh();
        if (s.profile) after();
        else go("/onboarding");
      } else if (d.profile && !reset && !page?.includes("forgot"))
        go("/dashboard");
    }
    work().catch((e) => msg(e.message));
  }, [path]);
  const submit = handleSubmit(async (b) => {
    msg("");
    try {
      if (!on) {
        if (cloud) {
          let res: any;
          const auth = supa().auth,
            redirectTo = location.origin + "/auth/callback";
          if (show) {
            if (!sms) {
              res = await auth.signInWithOtp({ phone: b.phone });
              if (!res.error) {
                code(true);
                return;
              }
            } else
              res = await auth.verifyOtp({
                phone: b.phone,
                token: b.code,
                type: "sms",
              });
          } else if (forgot)
            res = await auth.resetPasswordForEmail(b.email, {
              redirectTo: location.origin + "/auth/reset-password",
            });
          else if (reset) res = await auth.updateUser({ password: b.password });
          else if (join)
            res = await auth.signUp({
              email: b.email,
              password: b.password,
              options: {
                emailRedirectTo: redirectTo,
                data: { display_name: b.name, area },
              },
            });
          else
            res = await auth.signInWithPassword({
              email: b.email,
              password: b.password,
            });
          if (res.error) throw res.error;
          if (forgot || (join && !res.data.session)) {
            go("/auth/verify");
            return;
          }
          if (reset) {
            toast(t("Password changed", "மாற்றப்பட்டது"));
            go("/dashboard");
            return;
          }
        } else
          await api("local", { action: join ? "register" : "login", ...b });
      }
      let state = await refresh();
      if (!state.profile && (on || (join && !show))) {
        const result = await api(d.backend, {
          action: "profile",
          name: b.name,
          area,
          lang: ta ? "ta" : "en",
        });
        state = await refresh();
      }
      if (!state.profile) go("/onboarding");
      else after();
    } catch (e: any) {
      msg(e.message);
    }
  });
  const title = on
    ? l("onboard")
    : forgot || reset
      ? l("reset")
      : join
        ? l("join")
        : l("login");
  return (
    <main className="auth stack">
      <Logo />
      <form onSubmit={submit} className="box pad stack">
        {page === "callback" || page === "logout" ? (
          <p>{error || t("One moment…", "காத்திருக்கவும்")}</p>
        ) : verify ? (
          <>
            <CheckCircle className="green" />
            <p>{l("sent")}</p>
            <A className="btn" href="/auth/login">
              {l("login")}
            </A>
          </>
        ) : (
          <>
            <h1>{title}</h1>
            {!on && !forgot && !reset && !show && (
              <div className="info">
                {join
                  ? t(
                      "Create your account with your email and a password of at least 8 characters.",
                      "உங்கள் மின்னஞ்சல் மற்றும் குறைந்தது 8 எழுத்துகள் கொண்ட கடவுச்சொல்லுடன் கணக்கை உருவாக்கவும்.",
                    )
                  : t(
                      "Sign in with your email and password.",
                      "உங்கள் மின்னஞ்சல் மற்றும் கடவுச்சொல்லுடன் உள்நுழையவும்.",
                    )}
              </div>
            )}
            {(on || (join && !show)) && (
              <>
                <label>
                  {l("name")}
                  <input
                    required
                    minLength={2}
                    maxLength={48}
                    {...register("name")}
                  />
                </label>
                <label>
                  {t("City", "நகரம்")}
                  <select
                    className="select"
                    value={d.city}
                    onChange={(e) => switchCity(e.target.value as any)}
                  >
                    {cityIds.map((c) => (
                      <option key={c} value={c}>
                        {cities[c].name}
                      </option>
                    ))}
                  </select>
                </label>
                <AreaInput value={area} set={setArea} />
              </>
            )}
            {show ? (
              <>
                <label>
                  Phone
                  <input
                    required
                    type="tel"
                    placeholder="+91…"
                    {...register("phone")}
                  />
                </label>
                {sms && (
                  <label>
                    OTP
                    <input required {...register("code")} />
                  </label>
                )}
              </>
            ) : (
              !on && (
                <>
                  {!reset && (
                    <label>
                      {l("email")}
                      <input
                        required
                        type="email"
                        autoComplete="email"
                        {...register("email")}
                      />
                    </label>
                  )}
                  {!forgot && (
                    <label>
                      {l("password")}
                      <input
                        required
                        type="password"
                        minLength={8}
                        maxLength={128}
                        autoComplete={
                          join || reset ? "new-password" : "current-password"
                        }
                        {...register("password")}
                      />
                    </label>
                  )}
                  {cloud && !join && !forgot && !reset && (
                    <A className="textBtn" href="/auth/forgot-password">
                      {l("forgot")}
                    </A>
                  )}
                </>
              )
            )}
            {(join || on) && (
              <label className="row">
                <input type="checkbox" required />
                <span>
                  {t("I agree to the", "ஒப்புக்கொள்கிறேன்")}{" "}
                  <a
                    target="_blank"
                    href="/community-guidelines"
                    className="blue"
                  >
                    {t("community guidelines", "விதிகள்")}
                  </a>
                </span>
              </label>
            )}
            {error && (
              <p role="alert" className="red">
                {error}
              </p>
            )}
            {(forgot || reset) && !cloud ? (
              <p>
                {t(
                  "Email recovery requires Supabase. Local accounts use test credentials only.",
                  "மின்னஞ்சல் மீட்புக்கு Supabase தேவை.",
                )}
              </p>
            ) : (
              <button className="btn" disabled={isSubmitting}>
                {isSubmitting
                  ? "…"
                  : show
                    ? sms
                      ? "Verify OTP"
                      : "Send OTP"
                    : on
                      ? t("Save profile", "சேமி")
                      : title}
              </button>
            )}
            {cloud &&
              !on &&
              !reset &&
              !forgot &&
              d.social.providers.map((provider) => (
                <button
                  type="button"
                  className="btn line"
                  key={provider}
                  onClick={async () => {
                    const { error } = await supa().auth.signInWithOAuth({
                      provider: provider as any,
                      options: {
                        redirectTo: location.origin + "/auth/callback",
                        ...(provider === "azure" ? { scopes: "email" } : {}),
                      },
                    });
                    if (error) toast(error.message);
                  }}
                >
                  Continue with{" "}
                  {
                    (
                      {
                        google: "Google",
                        azure: "Microsoft",
                        apple: "Apple",
                        github: "GitHub",
                        linkedin_oidc: "LinkedIn",
                      } as any
                    )[provider]
                  }
                </button>
              ))}
            {cloud && d.phone && !on && (
              <button
                type="button"
                className="textBtn"
                onClick={() => set(!show)}
              >
                {show ? "Email" : "Mobile OTP"}
              </button>
            )}
            {!on ? (
              <A
                className="textBtn"
                href={
                  join || forgot || reset ? "/auth/login" : "/auth/register"
                }
              >
                {join || forgot || reset
                  ? l("login")
                  : t("New here? Create an account", "கணக்கு உருவாக்கு")}
              </A>
            ) : (
              <A className="textBtn" href="/auth/logout">
                {t("Sign out", "வெளியேறு")}
              </A>
            )}
          </>
        )}
      </form>
    </main>
  );
}
export function download(
  filename: string,
  data: any,
  type = "application/json",
) {
  const url = URL.createObjectURL(
    data instanceof Blob
      ? data
      : new Blob(
          [type === "application/json" ? JSON.stringify(data, null, 2) : data],
          { type },
        ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function Dashboard() {
  const { d, path, ta, t, run, go, toast } = useApp(),
    user = d.profile!,
    section = path.split("/")[2] || "";
  const [area, setArea] = useState(user.area),
    [name, setName] = useState(user.name),
    [mail, on] = useState(!!user.mail),
    [confirm, set] = useState(false);
  const items = [
    ["", "Overview", "முகப்பு"],
    ["proposals", "My proposals", "என் திட்டங்கள்"],
    ["drafts", "Drafts", "வரைவுகள்"],
    ["saved", "Saved", "சேமித்தவை"],
    ["following", "Following", "பின்தொடர்பவை"],
    ["wallet", "Voting wallet", "வாக்குப்பை"],
    ["ballots", "My ballot", "எனது வாக்கு"],
    ["discussions", "Discussions", "விவாதங்கள்"],
    ["notifications", "Notifications", "அறிவிப்புகள்"],
    ["profile", "Profile", "சுயவிவரம்"],
    ["settings", "Settings", "அமைப்புகள்"],
    ["verification", "Verification", "சரிபார்ப்பு"],
  ];
  const sub = items.find((x) => x[0] === section) || items[0];
  const mine =
    section === "saved"
      ? user.saved
      : section === "following"
        ? user.follow
        : d.own;
  const projects = d.projects.filter((p) => mine.includes(p.id));
  const threads = d.threads.filter(
    (x) =>
      mine.includes(x.id) ||
      (section === "discussions" &&
        d.comments.some((c) => c.topic === x.id && mine.includes(c.id))),
  );
  const messages = d.notices.map((x, i) => (
    <A href={x.link} key={i} className="lineRow">
      <span className={x.at > user.seen ? "blue" : ""}>{x.text}</span>
      <small className="push">{day(x.at, ta)}</small>
    </A>
  ));
  return (
    <main className="wrapPage dash">
      <aside className="side">
        <A href="/portfolio">Civic profile</A>
        <A href="/settings">Connected accounts</A>
        <A href="/volunteer/mine">My service</A>
        {items.map(([k, en, ta]) => (
          <A
            key={k}
            className={k === section ? "on" : ""}
            href={"/dashboard" + (k ? "/" + k : "")}
          >
            {t(en, ta)}
          </A>
        ))}
        {(d.admin || user.role !== "citizen") && (
          <A href="/admin">{t("Administration", "நிர்வாகம்")}</A>
        )}
        <A href="/auth/logout">{t("Sign out", "வெளியேறு")}</A>
      </aside>
      <section className="stack">
        <Heading
          title={
            section ? t(sub[1], sub[2]) : t("Welcome, ", "வணக்கம், ") + user.name
          }
          description={user.area + " · " + cities[d.city].name}
        />
        {!section && (
          <>
            <div className="grid3">
              {[
                [
                  100 - spent(d.votes),
                  t("Credits remaining", "மீதமுள்ள வாக்குப் புள்ளிகள்"),
                  "/voting",
                ],
                [
                  projects.length,
                  t("My proposals", "என் திட்டங்கள்"),
                  "/dashboard/proposals",
                ],
                [user.saved.length, t("Saved", "சேமித்தவை"), "/dashboard/saved"],
              ].map(([n, text, url]) => (
                <A key={url} href={String(url)} className="panel stack">
                  <strong className="big">{n}</strong>
                  {text}
                </A>
              ))}
            </div>
            <div className="row wrap">
              <A className="btn" href="/proposals/new">
                {t("Propose an idea", "யோசனை அளி")}
              </A>
              <A
                href={"/explore?area=" + encodeURIComponent(user.area)}
                className="btn line"
              >
                {t("Explore your area", "உங்கள் பகுதி")}
              </A>
            </div>
            <h2>{t("Activity", "செயல்பாடு")}</h2>
            {messages.slice(0, 4)}
            {!messages.length && (
              <Empty>
                {t(
                  "Follow a project to receive updates.",
                  "புதுப்பிப்புகளைப் பெற திட்டத்தைப் பின்தொடரவும்.",
                )}
              </Empty>
            )}
          </>
        )}
        {["proposals", "saved", "following", "discussions"].includes(
          section,
        ) && (
          <>
            {section !== "discussions" && (
              <div className="grid2">
                {projects.map((p) => (
                  <ProjectCard key={p.id} p={p} />
                ))}
              </div>
            )}
            {section !== "proposals" &&
              threads.map((x) => (
                <A className="lineRow" href={"/discussions/" + x.id} key={x.id}>
                  {x.title}
                </A>
              ))}
            {(!projects.length || section === "discussions") &&
              (!threads.length || section === "proposals") && (
                <Empty>
                  {t("Nothing here yet.", "இன்னும் எதுவும் இல்லை.")}{" "}
                  <A className="blue" href="/">
                    {t("Explore", "ஆராய்க")}
                  </A>
                </Empty>
              )}
          </>
        )}
        {section === "drafts" &&
          (d.draft ? (
            <div className="box pad stack">
              <h3>{d.draft.title || "Draft"}</h3>
              <p>{d.draft.plan}</p>
              <A href="/proposals/new" className="btn">
                {t("Resume draft", "தொடரவும்")}
              </A>
              <button onClick={() => run({ action: "discard" })}>
                {t("Discard", "நீக்கு")}
              </button>
            </div>
          ) : (
            <A className="btn" href="/proposals/new">
              {t("Start a proposal", "திட்டம் உருவாக்கு")}
            </A>
          ))}
        {["ballots", "wallet"].includes(section) && (
          <>
            <div className="panel stack">
              <h2>
                {100 - spent(d.votes)} / 100 {t("credits left", "புள்ளிகள் மீதம்")}
              </h2>
              {d.receipt && <small className="break">{d.receipt}</small>}
              {Object.entries(d.votes).map(([id, n]) => (
                <A className="lineRow" href={"/projects/" + id} key={id}>
                  {d.projects.find((p) => p.id === id)?.title}
                  <strong className="push">
                    {n}² = {n * n}
                  </strong>
                </A>
              ))}
            </div>
            <A href="/voting" className="btn">
              {t("Open wallet", "வாக்குப்பை")}
            </A>
          </>
        )}
        {section === "notifications" && (
          <>
            {messages.length ? (
              <button
                className="textBtn"
                onClick={() => run({ action: "seen" })}
              >
                {t("Mark all read", "அனைத்தும் படிக்கப்பட்டது")}
              </button>
            ) : (
              <Empty>{t("No notifications yet.", "அறிவிப்புகள் இல்லை.")}</Empty>
            )}
            {messages}
          </>
        )}
        {section === "verification" && (
          <div className="panel stack">
            <h3>
              {d.demo
                ? t("Simulated eligibility", "மாதிரி தகுதி")
                : user.eligible
                  ? t("Eligible to vote", "வாக்களிக்கலாம்")
                  : t("Awaiting resident verification", "சரிபார்ப்பு நிலுவை")}
            </h3>
            <p>
              {t(
                "The pilot organiser must verify residency outside the app before enabling live voting. Do not post identity documents here.",
                "அடையாள ஆவணங்களை இங்கே பதிவிட வேண்டாம்.",
              )}
            </p>
            <A className="textBtn" href="/contact">
              {t("Contact organiser", "தொடர்பு")}
            </A>
          </div>
        )}
        {["settings", "profile"].includes(section) && (
          <div className="box pad stack">
            <label>
              {t("Display name", "பெயர்")}
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <AreaInput value={area} set={setArea} />
            {d.backend === "supabase" && (
              <label className="row">
                <input
                  type="checkbox"
                  checked={mail}
                  onChange={(e) => on(e.target.checked)}
                />
                {t("Email confirmations when available", "மின்னஞ்சல் அறிவிப்புகள்")}
              </label>
            )}
            <button
              className="btn"
              onClick={async () => {
                if (
                  await run({
                    action: "profile",
                    name,
                    area,
                    mail,
                    lang: ta ? "ta" : "en",
                  })
                )
                  toast(t("Profile saved", "சேமிக்கப்பட்டது"));
              }}
            >
              {t("Save changes", "சேமி")}
            </button>
            {d.backend === "supabase" && (
              <A className="textBtn" href="/auth/reset-password">
                {t("Change password", "கடவுச்சொல் மாற்று")}
              </A>
            )}
            <button
              className="textBtn"
              onClick={() =>
                download("my-account.json", {
                  city: d.city,
                  profile: user,
                  civicProfile: d.social.me,
                  messages: d.social.mail,
                  volunteering: d.social.entries.filter(
                    (x) => x.owner === d.social.me?.id,
                  ),
                  reports: d.social.challenges.filter(
                    (x) => x.owner === d.social.me?.id,
                  ),
                  projects: d.projects.filter((p) => d.own.includes(p.id)),
                  threads: d.threads.filter((p) => d.own.includes(p.id)),
                  comments: d.comments.filter((c) => d.own.includes(c.id)),
                  votes: d.votes,
                  notices: d.notices,
                })
              }
            >
              {t("Export my city data", "என் தரவு")}
            </button>
            <button className="red" onClick={() => set(true)}>
              {t("Delete account", "கணக்கை நீக்கு")}
            </button>
            {confirm && (
              <Popup
                title={t("Delete account?", "நீக்கவா?")}
                close={() => set(false)}
              >
                <p>
                  {t(
                    "This removes your account, messages, volunteer records and profiles in all five cities. Public contributions, administrative history and submitted votes are retained. This cannot be undone.",
                    "சுயவிவரம் நீக்கப்படும். பொதுப் பதிவுகளும் வாக்குகளும் இருக்கும்.",
                  )}
                </p>
                <button
                  className="btn"
                  onClick={async () => {
                    if ((await run({ action: "delete" })) !== null)
                      go("/auth/logout");
                  }}
                >
                  {t("Permanently delete", "நிரந்தரமாக நீக்கு")}
                </button>
              </Popup>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
export function Info() {
  const { d, t, path, protect, run, toast } = useApp(),
    [text, set] = useState("");
  const steps = [
    [
      t("Propose an idea", "யோசனை அளி"),
      t(
        "Describe a need, pin the public location and add your costs. A basic check looks for incomplete information, suspicious text and nearby duplicates.",
        "தேவை, இடம் மற்றும் செலவை உள்ளிடவும். தகவல் மற்றும் நகல் பதிவுகள் சரிபார்க்கப்படும்.",
      ),
    ],
    [
      t("Discuss and review", "விவாதமும் ஆய்வும்"),
      t(
        "Passing proposals go live for discussion. Reviewers check costs and feasibility. Approved proposals enter the next round so that the current ballot stays fixed.",
        "திட்டங்கள் விவாதத்திற்கு வெளியிடப்படும். அங்கீகரிக்கப்பட்டவை அடுத்த சுற்றில் பங்கேற்கும்.",
      ),
    ],
    [
      t("Spend 100 credits", "100 புள்ளிகள்"),
      t(
        "Votes cost the square of the number you give a project. Four votes cost 16 credits. Five cost 25. You may vote on your own project and change a submitted ballot until the deadline.",
        "4 வாக்குகளுக்கு 16 புள்ளிகள். 5 வாக்குகளுக்கு 25. காலக்கெடுவரை உங்கள் வாக்கை மாற்றலாம்.",
      ),
    ],
    [
      t("See the results", "முடிவுகளைக் காண்க"),
      t(
        "Positive scores rank from highest to lowest. Ties favour lower cost, then ascending project ID. Projects that fit are funded in order. Those that exceed the remaining budget are skipped.",
        "அதிக வாக்கு, குறைந்த செலவு, திட்ட எண் என்ற வரிசையில் நிதி ஒதுக்கப்படும். மீதமுள்ள நிதிக்கு அதிகமானவை தவிர்க்கப்படும்.",
      ),
    ],
    [
      t("Track progress", "முன்னேற்றம்"),
      t(
        "Follow selected projects to see expenditure and public updates. Ranking may favour popular areas, so compare localities in the results.",
        "செலவுகள் மற்றும் முன்னேற்றத்தைக் காண திட்டங்களைப் பின்தொடரவும்.",
      ),
    ],
  ];
  const pages: Record<string, string[]> = {
    "/how-it-works": [
      t("How it works", "வழிகாட்டி"),
      t("Your City. Your Voice. Your Budget.", "நம்ம சென்னை. நம்ம முடிவு."),
    ],
    "/faq": [
      t("Common questions", "பொதுவான கேள்விகள்"),
      t("How do I take part?", "எப்படிப் பங்கேற்பது?"),
    ],
    "/about": [
      t("About Decide India", "எங்களைப் பற்றி"),
      t(
        "Decide India is an independent civic initiative in five metropolitan cities. This service has no municipal authority. Reference images are illustrative. Ward overlays come from Transparent Chennai via DataMeet and may be out of date.",
        "இது சென்னைக்கான சுயாதீன முயற்சி. மாநகராட்சி சேவை இல்லை. எல்லைகள் குறிப்புக்காக மட்டுமே.",
      ),
    ],
    "/terms": [
      t("Terms of participation", "பங்கேற்பு விதிகள்"),
      t(
        "Use one account. Contribute only material you have permission to share. A proposal or ballot does not guarantee funding, permission to build or ownership of a site. Organisers must announce rules before voting.",
        "ஒரே கணக்கைப் பயன்படுத்தவும். பகிர உரிமையுள்ளவற்றை மட்டும் பதிவிடவும். நிதிக்கு உத்தரவாதம் இல்லை.",
      ),
    ],
    "/privacy": [
      t("Privacy", "தனியுரிமை"),
      t(
        "Your name, public posts and attachments are visible. Public profiles, external links and service certificates are opt-in. Direct messages are available to participants and database operators. Moderators may send public comments to the configured AI service for summaries. Email and individual ballots are not shown publicly. Organisers with database access may access records. Map services receive map requests when opened. Location permission is optional. Manage your profile, export or delete it in Settings. Public contributions and ballot records remain after account deletion.",
        "பெயர், பதிவுகள், படங்கள் பொதுவில் தெரியும். தனிப்பட்ட வாக்குகள் வெளியிடப்படாது. கணக்கை அமைப்புகளில் நிர்வகிக்கவும்.",
      ),
    ],
    "/community-guidelines": [
      t("Community guidelines", "சமூக வழிகாட்டுதல்கள்"),
      t(
        "Discuss ideas respectfully. Avoid personal data, identity documents, advertising and threats. Explain costs and disclose conflicts. Use Report to flag issues or Appeal to contest a rejection. Criticism of public policy is welcome.",
        "மரியாதையுடன் பேசுங்கள். தனிப்பட்ட விவரங்கள், விளம்பரம், மிரட்டல்களைத் தவிர்க்கவும். நிராகரிப்பை எதிர்த்து முறையிடலாம்.",
      ),
    ],
    "/accessibility": [
      t("Accessibility", "அணுகல்"),
      t(
        "Browse the same projects in a searchable list or on the map. Use Tab and Enter for controls. Select English, Tamil or regional navigation with English fallback. Contact us to report a barrier.",
        "பட்டியல் அல்லது வரைபடத்தில் திட்டங்களைத் தேடலாம். தமிழ் அல்லது ஆங்கிலத்தைத் தேர்வு செய்யலாம்.",
      ),
    ],
    "/contact": [
      t("Contact the organisers", "நிர்வாகத் தொடர்பு"),
      t(
        "Send feedback privately to the moderation queue. Do not include personal information.",
        "தனிப்பட்ட விவரங்கள் இல்லாமல் கருத்து அனுப்பவும்.",
      ),
    ],
  };
  const [title, desc] = pages[path] || ["404", "Page unavailable"];
  return (
    <main className="narrow stack">
      <Heading title={title} description={desc} />
      {["/how-it-works", "/faq"].includes(path) &&
        steps.map(([a, b]) => (
          <div className="box pad stack" key={a}>
            <h3>{a}</h3>
            <p>{b}</p>
          </div>
        ))}
      {path === "/about" && (
        <>
          <a
            className="blue"
            href="https://github.com/datameet/Municipal_Spatial_Data/tree/master/Chennai"
          >
            DataMeet · CC BY-SA 2.5 India
          </a>
          <a className="blue" href="/photos/sources.txt">
            Unsplash · Photo sources
          </a>
        </>
      )}
      {path === "/contact" && (
        <>
          {d.contact && <a href={"mailto:" + d.contact}>{d.contact}</a>}
          <textarea
            aria-label="Feedback"
            value={text}
            onChange={(e) => set(e.target.value)}
          />
          <button
            className="btn"
            onClick={async () => {
              if (
                protect() &&
                (await run({ action: "report", id: "contact", text }))
              ) {
                set("");
                toast(t("Feedback sent", "அனுப்பப்பட்டது"));
              }
            }}
          >
            {t("Send feedback", "அனுப்பு")}
          </button>
        </>
      )}
      <A className="btn line" href="/">
        {t("Explore projects", "ஆராய்க")}
      </A>
    </main>
  );
}
