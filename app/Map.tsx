"use client";
import { useEffect, useRef, useState } from "react";
import { A, Select, useApp, ProjectImage, Empty } from "./ui";
import {
  point,
  places as knownPlaces,
  type Point,
  type Project,
  validPoint,
  short,
  titleOf,
  wardFor,
} from "@/lib/model";
import layers from "@/public/layers.json";
import { LocateFixed, Plus, Undo, PanelLeft } from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
type Props = {
  projects: Project[];
  discover?: boolean;
  pos?: Point;
  onPoint?: (p: Point) => void;
  poly?: Point[];
  setPoly?: (p: Point[]) => void;
};
const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
  token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
let promise: Promise<void> | undefined;
function mapsReady() {
  if (!promise)
    promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const cb = "dcGoogleReady";
      (window as any)[cb] = () => resolve();
      script.src =
        "https://maps.googleapis.com/maps/api/js?key=" +
        encodeURIComponent(key!) +
        "&loading=async&libraries=places&callback=" +
        cb;
      script.onerror = reject;
      document.head.append(script);
      setTimeout(() => reject(new Error("timeout")), 9000);
    });
  return promise;
}
export default function MapPanel({
  projects: original,
  discover,
  pos,
  onPoint,
  poly,
  setPoly,
}: Props) {
  const { ta, t, go, toast, protect, d } = useApp(),
    node = useRef<HTMLDivElement>(null),
    places = useRef<HTMLDivElement>(null);
  const [layer, choose] = useState(""),
    [selected, select] = useState(""),
    [custom, pin] = useState<Point>(),
    [draw, change] = useState(false),
    [full, toggle] = useState(false),
    [fallback, fail] = useState(!key),
    [refOnly, offline] = useState(false),
    [wards, setData] = useState<any>(),
    [base, setBase] = useState(false);
  const [show, showLayer] = useState("all");
  const events = d.social.events.filter(
    (e) =>
      e.at > Date.now() &&
      e.kind === "Service" &&
      Object.hasOwn(knownPlaces(d.city), e.area),
  );
  const projects =
    show === "events"
      ? events.map(
          (e) =>
            ({
              id: "shift-" + e.id,
              title: e.title,
              area: e.area,
              files: [],
              cost: 0,
              photo: e.picture,
              cat: 6,
              ...point(e.area, d.city),
            }) as unknown as Project,
        )
      : original.filter(
          (p) =>
            show === "all" ||
            (show === "green" && p.cat === 0) ||
            (show === "access" &&
              /accessible|wheelchair|step.free|kerb|ramp/i.test(
                p.title + " " + p.need + " " + p.plan,
              )) ||
            (show === "problems" && p.phase === "discussion") ||
            (show === "finished" && p.progress === 100) ||
            (show === "cost" && p.phase === "selected") ||
            (show === "water" && p.cat === 1),
        );
  const label = (p: Project) =>
    show === "events"
      ? p.area + " · Volunteer"
      : p.area + " · " + short(show === "cost" ? p.spent : p.cost, ta);
  const targetUrl = (p: Project) =>
    p.id.startsWith("shift-")
      ? "/events/" + p.id.slice(6)
      : "/projects/" + p.id;
  const available = layers.filter((x) => x.city === d.city);
  const active = projects.find((p) => p.id === selected),
    focus =
      pos || custom || active || (projects.length === 1 ? projects[0] : null);
  const centre = focus || point("", d.city),
    coords = { lat: centre.lat, lng: centre.lng };
  const choosePoint = (p: Point) => {
    if (!validPoint(p, d.city)) {
      toast(
        t("Select a point within the active city.", "நகரில் தேர்வு செய்யவும்."),
      );
      return;
    }
    if (draw && setPoly) setPoly([...(poly || []), p]);
    else if (onPoint) onPoint(p);
    else if (discover) {
      pin(p);
      select("");
    }
  };
  const onClick = useRef(choosePoint);
  onClick.current = choosePoint;
  const source = available.find((l) => l.file === layer) || available[0];
  const ward = wards && focus ? wardFor(centre, wards) : null;
  const polygon =
    poly ||
    active?.polygon ||
    (projects.length === 1 && projects[0].polygon) ||
    [];
  useEffect(() => {
    if (d.city !== "chennai") return;
    fetch("/Wards.geojson")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);
  useEffect(() => {
    let dead = false,
      leaf: LeafletMap | undefined,
      cleanup = () => {};
    const el = node.current!;
    const onProject = (p: Project) => {
      select(p.id);
      pin(undefined);
    };
    const click = (p: Point) => onClick.current({ lat: p.lat, lng: p.lng });
    const boundary = layer || (refOnly && d.city === "chennai" && "Wards");
    const shapes = boundary
      ? fetch("/" + boundary + ".geojson").then((r) => r.json())
      : null;
    async function init() {
      if (!fallback) {
        try {
          (window as any).gm_authFailure = () => {
            if (!dead) fail(true);
          };
          await mapsReady();
          if (dead) return;
          const map = new google.maps.Map(el, {
            center: coords,
            zoom: focus ? 15 : 11,
            streetViewControl: true,
            fullscreenControl: true,
            mapTypeControl: true,
            clickableIcons: false,
            mapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || undefined,
          });
          map.addListener("click", (e: google.maps.MapMouseEvent) => {
            if (e.latLng) click(e.latLng.toJSON());
          });
          const { MarkerClusterer } =
            await import("@googlemaps/markerclusterer");
          if (dead) return;
          const markers = projects.map((p) => {
            const marker = new google.maps.Marker({
              position: { lat: p.lat, lng: p.lng },
              title: p.title,
            });
            marker.addListener("click", () => onProject(p));
            return marker;
          });
          const group = new MarkerClusterer({ map, markers });
          if (pos || custom) {
            const marker = new google.maps.Marker({
              map,
              position: coords,
              draggable: !!onPoint,
            });
            marker.addListener("dragend", () =>
              click(marker.getPosition()!.toJSON()),
            );
          }
          if (polygon.length)
            new google.maps.Polygon({
              map,
              paths: polygon,
              strokeColor: "#175bdd",
              fillColor: "#4285ff",
            });
          if (shapes) {
            map.data.addGeoJson(await shapes);
            map.data.setStyle({
              clickable: false,
              strokeColor: "#395fe0",
              strokeWeight: 1.5,
              fillOpacity: 0.05,
            });
          }
          if (dead) return;
          if (places.current && google.maps.places?.PlaceAutocompleteElement) {
            const input = new google.maps.places.PlaceAutocompleteElement({
              includedRegionCodes: ["in"],
              locationBias: { center: coords, radius: 25000 },
            });
            places.current.replaceChildren(input);
            input.addEventListener("gmp-select", async (e: any) => {
              try {
                const place = e.placePrediction.toPlace();
                await place.fetchFields({ fields: ["location"] });
                click(place.location.toJSON());
              } catch {
                toast("Place search unavailable");
              }
            });
          }
          cleanup = () => {
            group.clearMarkers();
            google.maps.event.clearInstanceListeners(map);
          };
          return;
        } catch {
          if (!dead) fail(true);
          return;
        }
      }
      const L = await import("leaflet");
      if (dead) return;
      const map = L.map(el, {
        attributionControl: true,
        scrollWheelZoom: true,
      }).setView(coords, focus ? 15 : 11);
      leaf = map;
      map.attributionControl.setPrefix(false);
      if (!refOnly) {
        const tiles = L.tileLayer(
          token && base
            ? "https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}?access_token=" +
                token
            : "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 19,
            attribution:
              (base
                ? '© <a href="https://www.mapbox.com/about/maps/">Mapbox</a> · '
                : "") +
              '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          },
        );
        let errors = 0,
          loads = 0;
        tiles
          .on("tileload", () => loads++)
          .on("tileerror", () => {
            if (!dead && !loads && ++errors > 4) offline(true);
          });
        tiles.addTo(map);
      }
      if (refOnly)
        for (const [name, [lat, lng]] of Object.entries(knownPlaces(d.city))) {
          const node = document.createElement("span");
          node.textContent = name;
          L.marker([lat, lng], {
            interactive: false,
            icon: L.divIcon({
              className: "localLabel",
              html: node,
              iconAnchor: [0, -12],
            }),
          }).addTo(map);
        }
      for (const p of projects) {
        L.circleMarker([p.lat, p.lng], {
          color: "white",
          weight: 2.6,
          fillColor:
            p.id === selected
              ? "#fa5127"
              : p.phase === "selected"
                ? "#138055"
                : "#155ce4",
          radius: p.id === selected ? 12 : 9,
          fillOpacity: 1,
          bubblingMouseEvents: false,
        })
          .addTo(map)
          .on("click", () => onProject(p))
          .bindTooltip(
            Object.assign(document.createElement("span"), {
              textContent: titleOf(p, ta),
            }),
          );
      }
      if (pos || custom)
        L.marker(coords, {
          draggable: !!onPoint,
          icon: L.divIcon({ className: "pin", iconSize: [26, 26] }),
        })
          .on("dragend", (e: any) => click(e.target.getLatLng()))
          .addTo(map);
      if (polygon.length)
        L.polygon(
          polygon.map(({ lat, lng }) => [lat, lng] as [number, number]),
        ).addTo(map);
      map.on("click", (e) => click({ lat: e.latlng.lat, lng: e.latlng.lng }));
      if (shapes) {
        const data = await shapes;
        if (!dead)
          L.geoJSON(data, {
            interactive: false,
            pointToLayer: (feature, ll) =>
              L.circleMarker(ll, { radius: 5, color: "#0a7d6b", weight: 2 }),
            style: { color: "#668acf", weight: 1, fillOpacity: 0.045 },
          }).addTo(map);
      }
    }
    init().catch(() => {
      if (!dead) toast("Map layer unavailable");
    });
    return () => {
      dead = true;
      leaf?.remove();
      cleanup();
      if (places.current) places.current.replaceChildren();
    };
  }, [
    fallback,
    layer,
    coords.lat,
    coords.lng,
    projects.map((p) => p.id).join(),
    JSON.stringify(polygon),
    full,
    refOnly,
    base,
    ta,
  ]);
  const target = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => choosePoint({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => toast(t("Location unavailable", "இடம் கிடைக்கவில்லை")),
    );
  return (
    <div className="stack">
      <div className="row wrap maptools">
        {discover && (
          <button
            className="icon"
            aria-label="Toggle project list"
            onClick={() => toggle(!full)}
          >
            <PanelLeft size={19} />
          </button>
        )}
        <button type="button" className="btn line compact" onClick={target}>
          <LocateFixed size={16} />
          {t("Locate me", "என் இடம்")}
        </button>
        {discover && (
          <Select
            label="Show on map"
            value={show}
            onChange={(x) => {
              showLayer(x);
              select("");
              pin(undefined);
            }}
          >
            {Object.entries({
              all: "Public projects",
              problems: "Issues under discussion",
              water: "Water projects",
              green: "Parks & nature",
              access: "Accessibility",
              events: "Volunteer shifts",
              finished: "Completed projects",
              cost: "Public spending",
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        )}
        {!!available.length && (
          <Select label="Layers" value={layer} onChange={choose}>
            <option value="">{t("Map layers", "வரைபடம்")}</option>
            {available.map((x) => (
              <option value={x.file} key={x.file}>
                {ta ? x.ta : x.name}
              </option>
            ))}
          </Select>
        )}
        {fallback && token && (
          <button
            type="button"
            className="textBtn"
            onClick={() => {
              offline(false);
              setBase(!base);
            }}
          >
            {base ? "OSM" : "Mapbox"}
          </button>
        )}
        {setPoly && (
          <>
            <button
              type="button"
              className="btn tint compact"
              onClick={() => change(!draw)}
            >
              {draw ? t("Finish drawing", "முடி") : t("Draw area", "எல்லை வரை")}
            </button>
            {!!poly?.length && (
              <button
                type="button"
                className="icon"
                aria-label="Undo point"
                onClick={() => setPoly(poly.slice(0, -1))}
              >
                <Undo size={17} />
              </button>
            )}
          </>
        )}
        {(custom || active) && (
          <button
            type="button"
            className="textBtn"
            onClick={() => {
              pin(undefined);
              select("");
            }}
          >
            {t("City view", "நகரக் காட்சி")}
          </button>
        )}
        {ward?.ward && (
          <small>
            Ward {ward.ward} · {ward.zone}
          </small>
        )}
      </div>
      {show === "events" && (
        <small>
          Approximate neighbourhood pins. Only shifts with a known locality are
          shown. <A href="/volunteer">See all shifts →</A>
        </small>
      )}
      {!fallback && <div ref={places} />}
      {draw && (
        <small>
          {t("Tap at least three corners on the map.", "மூன்று புள்ளிகள் இடவும்.")}
        </small>
      )}
      {refOnly && (
        <div className="info">
          {t(
            "Base tiles unavailable. Showing project pins only.",
            "எல்லைகள் மட்டும் காட்டப்படுகின்றன.",
          )}
        </div>
      )}
      <div
        className={
          "mapGroup " + (discover ? "bigMap " : "") + (full ? "fullMap" : "")
        }
      >
        {discover && !full && (
          <div className="listMap">
            {projects.map((p) => (
              <button
                type="button"
                key={p.id}
                className={"row left " + (active === p ? "panel" : "")}
                onClick={() => {
                  select(p.id);
                  pin(undefined);
                }}
              >
                <span className="tinyImg">
                  <ProjectImage p={p} />
                </span>
                <span>
                  {titleOf(p, ta)}
                  <small>{label(p)}</small>
                </span>
              </button>
            ))}
            {!projects.length && (
              <Empty>{t("No matching projects", "திட்டங்கள் இல்லை")}</Empty>
            )}
          </div>
        )}
        <div className="mapWrap">
          <div ref={node} className="mapNode" />
          {discover && (
            <div className="mapFloat row wrap">
              {active ? (
                <A href={targetUrl(active)} className="blue">
                  <b>{titleOf(active, ta)}</b> ·{" "}
                  {show === "events" ? "View shift" : t("View project", "பார்")}
                </A>
              ) : custom ? (
                <button
                  type="button"
                  className="btn compact"
                  onClick={() => {
                    const path =
                      "/proposals/new?lat=" + custom.lat + "&lng=" + custom.lng;
                    if (protect(path)) go(path);
                  }}
                >
                  <Plus size={16} />
                  {t("Propose here", "இங்கே பரிந்துரைக்கவும்")}
                </button>
              ) : (
                <span>
                  {t(
                    "Choose a marker or tap the map to propose here",
                    "திட்டம் அல்லது இடத்தைத் தேர்ந்தெடுக்கவும்",
                  )}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      {discover && (
        <details>
          <summary>
            {t("Site suitability and public data", "இடம் மற்றும் பொது தரவு")}
          </summary>
          <p>
            {t(
              "Pins and boundaries are for discovery only. Verify ownership, flood exposure, permissions and site conditions with the responsible authority before including a location in a plan.",
              "நில உரிமை, வெள்ள அபாயம் மற்றும் அனுமதிகளைச் சரிபார்க்கவும்.",
            )}
          </p>
          <div className="row wrap">
            {d.city === "chennai" && (
              <>
                <a
                  className="textBtn"
                  href="https://chennaicorporation.gov.in/"
                  target="_blank"
                >
                  Greater Chennai Corporation
                </a>
                <a
                  className="textBtn"
                  href="https://tngis.tn.gov.in/"
                  target="_blank"
                >
                  TNGIS
                </a>
              </>
            )}
            <a
              className="textBtn"
              href="https://data.opencity.in/"
              target="_blank"
            >
              OpenCity
            </a>
          </div>
        </details>
      )}
      <small>
        {key && fallback ? "Google Maps unavailable · " : ""}
        {source && (
          <>
            {t("Reference boundaries only", "எல்லைகள் குறிப்புக்கு மட்டும்")} ·{" "}
            <a className="blue" target="_blank" href={source.url}>
              {source.source} · {source.license} · {source.date}
            </a>
          </>
        )}
      </small>
    </div>
  );
}
