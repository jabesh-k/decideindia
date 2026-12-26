// Local interactive walk-through only. No credentials are collected or stored.
import React from "react";
import { createRoot } from "react-dom/client";
import Client from "../app/Client";
import { world, readCity, writeCity } from "../lib/world";
import { cityOf, cityIds } from "../lib/cities";
import { hub, initPerson } from "../lib/network";
import { converse } from "../lib/phone";
const trial = world(true),
  resident = { id: "preview", admin: false },
  anon = { id: "", admin: false };
let actor = resident,
  rev = 0;
const people = [
  "Jabesh Inbaraj",
  "Meera S.",
  "Arun V.",
  "Nila K.",
  "Fathima A.",
  "Priya S.",
  "Karthik R.",
];
for (const city of cityIds) {
  const s = trial[city],
    h = hub(s);
  for (const [i, name] of people.entries()) {
    const a = i ? { id: "guest" + i, admin: false } : resident;
    writeCity(trial, city, a, { action: "profile", name, area: "Citywide" });
    const u = initPerson(s, a.id);
    Object.assign(u, {
      id: "sample" + i,
      visible: true,
      teams: i
        ? [i % 6, (i + 1) % 6, 0].filter((v, n, x) => x.indexOf(v) === n)
        : [0, 1, 2],
      bio: i
        ? "Interested in safer streets, public libraries and green space."
        : "I’m interested in civic technology and the environment.",
    });
  }
  const me = h.people.preview;
  me.friends = ["sample1"];
  h.people.guest1.friends = [me.id];
  me.requests = ["sample2"];
  h.mail.push({
    id: "sample",
    from: "sample1",
    to: me.id,
    at: Date.now(),
    text: "Would you like to help with the tree survey this weekend?",
  });
  s.users.preview.saved = s.projects.slice(1, 4).map((p) => p.id);
  if (city === "chennai") {
    h.events.push({
      ...h.events[0],
      id: "past",
      title: "Park access survey",
      hours: 6,
      at: Date.now() - 864e6,
    });
    h.entries.push({
      id: "sample",
      event: "past",
      owner: me.id,
      state: "Verified",
      serial: "sample",
      hours: 6,
      shared: false,
      skills: "Mapping",
      availability: "Full shift",
      at: Date.now() - 8 * 864e5,
    });
  }
}
function current(city) {
  return structuredClone(readCity(trial, city, actor, rev++));
}
window.diPreview = async (city, b, files) => {
  if (!b) return current(city);
  if (b.action === "logout") {
    actor = anon;
    return {};
  }
  if (b.action === "login" || b.action === "register") {
    actor = resident;
    return {};
  }
  if (b.action === "delete")
    throw Error("Reload to reset the preview. No real accounts exist here.");
  const attachments = [];
  for (const f of files || []) {
    if (
      f.size > 2800000 ||
      !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(
        f.type,
      )
    )
      throw Error("Use a JPG, PNG, WebP or PDF up to 2.8 MB.");
    attachments.push({
      kind: f.type === "application/pdf" ? "pdf" : "image",
      id: URL.createObjectURL(f),
    });
  }
  if (b.action === "portrait" && b.picture !== null) {
    const img = await createImageBitmap(files[0]);
    const size = Math.min(img.width, img.height),
      canvas = document.createElement("canvas");
    canvas.width = canvas.height = 144;
    canvas
      .getContext("2d")
      .drawImage(
        img,
        (img.width - size) / 2,
        (img.height - size) / 2,
        size,
        size,
        0,
        0,
        144,
        144,
      );
    b.picture = canvas.toDataURL("image/webp", 0.7);
    URL.revokeObjectURL(attachments[0].id);
  }
  const result =
    b.action === "phonePractice"
      ? JSON.stringify(
          converse(
            trial[city],
            {
              channel: "sms",
              input: b.input,
              event: crypto.randomUUID(),
              session: "preview",
              sender: "",
            },
            Date.now(),
            actor,
          ),
        )
      : writeCity(trial, city, actor, b, attachments);
  return { result, data: current(city) };
};
const url = () =>
  location.hash.startsWith("#/") ? location.hash.slice(1) : "/";
const sync = (path) => {
  window.diQuery = path.includes("?") ? "?" + path.split("?")[1] : "";
};
window.previewRoute = (u) => {
  sync(u);
  history.pushState({}, "", "#" + u);
};
window.onpopstate = () => {
  sync(url());
  window.previewNavigate(url());
};
sync(url());
const city = cityOf(new URLSearchParams(window.diQuery).get("city"));
createRoot(document.getElementById("app")).render(
  <Client initial={current(city)} path={url()} />,
);
