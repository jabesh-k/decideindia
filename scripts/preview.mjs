// Builds a standalone demo from the same React screens. The production API is never bundled.
import * as esbuild from "esbuild";
import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8");
const data = (file, type) =>
  "data:" + type + ";base64," + fs.readFileSync(file).toString("base64");
const pics = {};
for (const f of fs.readdirSync("public/photos"))
  if (f.endsWith(".jpg"))
    pics[parseInt(f)] = data("public/photos/" + f, "image/jpeg");
let style = [
  "app/style.css",
  "app/india.css",
  "node_modules/leaflet/dist/leaflet.css",
]
  .map(read)
  .join("\n")
  .replace(
    /url\(\/(.*?\.ttf)\)/g,
    (_, f) => "url(" + data("public/" + f, "font/ttf") + ")",
  );
const build = await esbuild.build({
  entryPoints: ["scripts/demo.jsx"],
  bundle: true,
  platform: "browser",
  minify: true,
  write: false,
  jsx: "automatic",
  define: {
    "process.env": '{"NODE_ENV":"production"}',
    "process.env.NODE_ENV": '"production"',
    "process.cwd": "window.diBase",
  },
  plugins: [
    {
      name: "walkthrough",
      setup(build) {
        build.onResolve(
          { filter: /^(node:fs|node:crypto|next\/dynamic)$/ },
          (a) => ({ path: a.path, namespace: "standin" }),
        );
        build.onLoad({ filter: /.*/, namespace: "standin" }, (a) => ({
          contents:
            a.path === "node:fs"
              ? "export const readFileSync=()=>JSON.stringify(window.wards)"
              : a.path === "node:crypto"
                ? 'export function randomInt(){throw Error("No phone service in preview")}export const createHmac=()=>({update:s=>({digest:()=>"local:"+s})});export const createHash=()=>{throw Error("No verification in preview")};'
                : 'import {lazy,Suspense} from "react";export default f=>{let C=lazy(f);return props=><Suspense fallback="Loading…"><C {...props}/></Suspense>}',
          loader: "jsx",
          resolveDir: process.cwd(),
        }));
        build.onLoad({ filter: /[\\/]app[\\/].*\.tsx$/ }, (a) => {
          let src = read(a.path)
            .replace(
              /"\/photos\/"\s*\+\s*([^+]+?)\s*\+\s*"\.jpg"/g,
              "window.pics[$1]",
            )
            .replace('src="/icon.svg"', "src={window.diIcon}")
            .replace(/"\/api\/civic\?file="\s*\+\s*/g, "")
            .replaceAll("location.search", "window.diQuery")
            .replaceAll(
              "location.origin + urlFor",
              'location.href.split("#")[0]+"#" + urlFor',
            )
            .replaceAll(
              "href={urlFor(href, d.city)}",
              'href={"#"+urlFor(href,d.city)}',
            )
            .replaceAll('href="/photos/sources.txt"', "href={window.sources}")
            .replace('href="/Wards.geojson"', "href={window.boundary}")
            .replace('href="/Zones.geojson"', "href={window.zone}");
          if (a.path.endsWith("Account.tsx"))
            src = src.replace(
              "  const title = on",
              '  if(!d.signed&&page!=="logout")return <main className="auth diBlock stack"><h2>Interactive demo</h2><p>This preview includes a sample account only. Changes last until you reload. Install the source project to create real accounts.</p><button className="btn" onClick={async()=>{await window.diPreview(d.city,{action:"login"});await refresh();after()}}>Use sample profile</button></main>; const title = on',
            );
          return { contents: src, loader: "tsx" };
        });
      },
    },
  ],
});
const js = build.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Decide India · Interactive demo</title><style>' +
  style +
  '</style></head><body><div id="app"></div><script>window.diBase=()=>"";window.pics=' +
  JSON.stringify(pics) +
  ';window.diIcon="' +
  data("public/icon.svg", "image/svg+xml") +
  '";window.sources="' +
  data("public/photos/sources.txt", "text/plain") +
  '";window.wards=' +
  read("public/Wards.geojson") +
  ";window.zones=" +
  read("public/Zones.geojson") +
  ';window.boundary=URL.createObjectURL(new Blob([JSON.stringify(wards)]));window.zone=URL.createObjectURL(new Blob([JSON.stringify(zones)]));const net=window.fetch;window.fetch=(p,...args)=>p==="/Wards.geojson"?Promise.resolve(Response.json(wards)):p==="/Zones.geojson"?Promise.resolve(Response.json(zones)):net(p,...args);<\/script><script>' +
  js +
  "<\/script></body></html>";
fs.writeFileSync(process.argv[2] || "Decide-India-Preview.html", html);
