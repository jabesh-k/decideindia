"use client";
import { Home, Top } from "./Home";
import { Participation } from "./Participation";
import { Network } from "./Network";
import { urlFor, cityOf, type City } from "@/lib/cities";
import { languages, translate } from "@/lib/languages";
import { useState, useEffect, useCallback } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { X } from "lucide-react";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import Snackbar from "@mui/material/Snackbar";
import type { View } from "@/lib/model";
import { App, A, Logo, api, useWallet } from "./ui";
import { Explore } from "./Explore";
import { Auth, Dashboard, Info } from "./Account";
import { Propose, ProjectPage, Discussion } from "./Community";
import { Voting, Budget, Admin } from "./Money";
import en from "@/locales/en.json";
import tamil from "@/locales/ta.json";
const theme = createTheme({
  typography: { fontFamily: "DM, Tamil, system-ui, sans-serif" },
  palette: { primary: { main: "#131416" } },
  shape: { borderRadius: 16 },
});
type Props = { path: string; initial: View | null };
export default function Client(props: Props) {
  const [qc] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={qc}>
      <ThemeProvider theme={theme}>
        <Root {...props} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
function Root({ path: initialPath, initial }: Props) {
  const cache = useQueryClient(),
    backend =
      initial?.backend ||
      (process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        ? "supabase"
        : "local");
  const [city, setCity] = useState<City>(initial?.city || "chennai");
  const { data: d, error } = useQuery<View>({
    queryKey: ["city", city],
    queryFn: () => api(backend, undefined, undefined, city),
    initialData: initial?.city === city ? initial : undefined,
    refetchInterval: 30000,
    retry: 1,
  });
  const [url, setUrl] = useState(initialPath),
    [language, setLanguage] = useState("en"),
    ta = language === "ta",
    [note, toast] = useState(""),
    [busy, working] = useState(false),
    [ready, init] = useState(false);
  const wallet = useWallet();
  const path = url.split("?")[0];
  useEffect(() => {
    if (
      d?.city === city &&
      d.profile === null &&
      !d.signed &&
      ready &&
      path === "/dashboard"
    )
      sessionStorage.returnTo = "/dashboard";
  }, [city, d?.signed, path, ready]);
  const go = useCallback(
    (url: string) => {
      if (!/^\/(?![\/\\])/.test(url)) url = "/";
      if (!(window as any).diPreview)
        history.pushState({}, "", urlFor(url, city));
      else (window as any).previewRoute(urlFor(url, city));

      setUrl(url);
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [city],
  );
  function switchCity(c: City) {
    if (c === city) return;
    localStorage.diCity = c;
    const target =
      path.startsWith("/auth/") || path === "/onboarding" ? path : "/";
    if ((window as any).diPreview)
      (window as any).previewRoute(urlFor(target, c));
    else history.pushState({}, "", urlFor(target, c));
    setUrl(target);
    setCity(c);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const refresh = async () => {
    const res = await api(backend, undefined, undefined, city);
    cache.removeQueries({ type: "inactive" });
    cache.setQueryData(["city", city], res);
    return res;
  };
  useEffect(() => {
    init(true);
    setLanguage(
      Object.hasOwn(languages, localStorage.lang) ? localStorage.lang : "en",
    );
    document.documentElement.classList.toggle(
      "night",
      localStorage.theme === "dark",
    );
    const nav = () => {
      const c = cityOf(
        new URLSearchParams(location.search).get("city") || localStorage.diCity,
      );
      setCity(c);
      localStorage.diCity = c;
      setUrl(location.pathname + location.search);
    };
    if ((window as any).diPreview) {
      (window as any).previewNavigate = (u: string) => {
        setCity(cityOf(new URLSearchParams(u.split("?")[1]).get("city")));
        setUrl(u);
        window.scrollTo({ top: 0, behavior: "instant" });
      };
      return;
    }
    nav();
    window.addEventListener("popstate", nav);
    return () => window.removeEventListener("popstate", nav);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    if (d?.profile?.lang && !localStorage.lang) setLanguage(d.profile.lang);
  }, [d?.uid]);
  useEffect(() => {
    if (!d) return;
    const k = "ballot-" + city + "-" + d.uid + "-" + d.stamp;
    const guestKey = "dc-guest-" + city + "-" + d.stamp;
    if (d.uid && sessionStorage.getItem(guestKey)) {
      sessionStorage.setItem(k, sessionStorage.getItem(guestKey)!);
      sessionStorage.removeItem(guestKey);
    }
    try {
      wallet.set(
        d.uid
          ? JSON.parse(sessionStorage.getItem(k) || "null")
          : JSON.parse(sessionStorage.getItem(guestKey) || "null"),
      );
    } catch {
      wallet.set(null);
    }
    return useWallet.subscribe((state) => {
      if (state.v && d.uid) sessionStorage.setItem(k, JSON.stringify(state.v));
      else sessionStorage.removeItem(k);
      if (!d.uid && state.v)
        sessionStorage.setItem(guestKey, JSON.stringify(state.v));
      if (!d.uid && !state.v) sessionStorage.removeItem(guestKey);
    });
  }, [city, d?.uid, d?.stamp]);
  const t = (a: string, b: string) => (ta ? b : translate(language, a));
  if (!d)
    return (
      <div className="empty">
        <h2>Decide India</h2>
        <p>{error?.message || "Loading community projects…"}</p>
        {error && (
          <button className="btn" onClick={() => location.reload()}>
            Retry
          </button>
        )}
      </div>
    );
  function protect(dest?: string) {
    if (!d?.profile) {
      sessionStorage.setItem("returnTo", dest || url);
      go(d?.signed ? "/onboarding" : "/auth/login");
      return false;
    }
    return true;
  }
  async function run(b: any, files?: File[]) {
    working(true);
    try {
      const out = await api(backend, { ...b, ta }, files, city);
      if (out.data) {
        cache.setQueryData(["city", city], out.data);
        if (b.action === "delete") cache.removeQueries({ type: "inactive" });
      }
      return out.result ?? "";
    } catch (e: any) {
      toast(e.message);
      return null;
    } finally {
      working(false);
    }
  }
  const screen = () => {
    const [_, base, sub, extra] = path.split("/");
    if (!base) return <Home />;
    if (
      ["explore", "map", "wards", "categories"].includes(base) ||
      (base === "projects" && !sub)
    )
      return <Explore />;
    if (!ready) return <div className="empty">…</div>;
    if (base === "auth" || base === "onboarding") return <Auth />;
    if (["admin", "dashboard", "proposals"].includes(base) && !d.profile)
      return <Auth />;
    if (
      [
        "volunteer",
        "events",
        "challenges",
        "impact",
        "verify",
        "phone",
        "actions",
        "tracker",
      ].includes(base)
    )
      return <Participation />;
    if (
      [
        "communities",
        "people",
        "u",
        "settings",
        "messages",
        "portfolio",
      ].includes(base)
    )
      return <Network />;
    if (base === "dashboard") return <Dashboard />;
    if (base === "proposals")
      return <Propose editId={extra === "edit" ? sub : ""} />;
    if (base === "projects") return <ProjectPage id={sub} />;
    if (base === "discussions") return <Discussion id={sub} />;
    if (base === "voting") return <Voting />;
    if (["budget", "results", "implementation", "transparency"].includes(base))
      return <Budget />;
    if (base === "admin") return <Admin />;
    return <Info />;
  };
  return (
    <NextIntlClientProvider
      locale={language}
      messages={
        ta
          ? tamil
          : Object.fromEntries(
              Object.entries(en).map(([key, value]) => [
                key,
                translate(language, value),
              ]),
            )
      }
      timeZone="Asia/Kolkata"
    >
      <App.Provider
        value={{
          ta,
          d,
          t,
          path,
          go,
          protect,
          run,
          toast,
          refresh,
          busy,
          language,
          switchCity,
          lang: (v = "en") => {
            localStorage.lang = v;
            setLanguage(v);
          },
        }}
      >
        <a className="skip" href="#main">
          {t("Skip to content", "உள்ளடக்கம்")}
        </a>
        <Top />
        {path !== "/" && !path.startsWith("/auth") && (
          <div className="modeBadge">
            {d.demo
              ? t(
                  "Demo · sample projects and funding",
                  "மாதிரி திட்டங்களும் நிதியும்",
                )
              : t("Community consultation · advisory", "மக்கள் ஆலோசனை")}
          </div>
        )}
        {error && (
          <div className="notice">
            {error.message}{" "}
            <button onClick={() => location.reload()}>
              {t("Retry", "மீண்டும்")}
            </button>
          </div>
        )}
        {d.announcement && <div className="notice">{d.announcement}</div>}
        <div className="main" id="main" key={city + url}>
          {screen()}
        </div>
        <footer>
          <div className="wrapPage">
            <div className="row between wrap">
              <Logo />
              <div className="row wrap small">
                {[
                  ["about", "About", "பற்றி"],
                  ["faq", "FAQ", "கேள்விகள்"],
                  ["contact", "Contact", "தொடர்பு"],
                  ["community-guidelines", "Guidelines", "வழிகாட்டுதல்கள்"],
                  ["privacy", "Privacy", "தனியுரிமை"],
                  ["terms", "Terms", "விதிகள்"],
                  ["accessibility", "Accessibility", "அணுகல்"],
                ].map((x) => (
                  <A key={x[0]} href={"/" + x[0]}>
                    {t(x[1], x[2])}
                  </A>
                ))}
              </div>
            </div>
            <p className="small">
              Decide India ·{" "}
              {t("Independent civic initiative.", "சுயாதீன மக்கள் முயற்சி.")}{" "}
              {d.demo &&
                t(
                  "Demo projects, sample photos and simulated funding. No municipal funds are committed.",
                  "மாதிரி திட்டங்கள் மற்றும் நிதி. மாநகராட்சி நிதி வழங்கப்படவில்லை.",
                )}
            </p>
          </div>
        </footer>
        <Snackbar
          open={!!note}
          autoHideDuration={4400}
          key={note}
          onClose={() => toast("")}
          message={note}
          action={
            <button
              className="icon"
              aria-label="Close"
              onClick={() => toast("")}
            >
              <X size={16} />
            </button>
          }
        />
      </App.Provider>
    </NextIntlClientProvider>
  );
}
