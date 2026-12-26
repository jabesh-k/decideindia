// Offline landing preview. Links into the civic workspace use the project's public site.
import fs from "node:fs";
import { build } from "esbuild";
const origin = "https://decideindia.itsjabesh.com";
const file = (name) => fs.readFileSync(name, "utf8");
function data(path, mime) {
  return (
    "data:" +
    mime +
    ";base64," +
    fs.readFileSync("public/" + path).toString("base64")
  );
}
const { outputFiles } = await build({
  stdin: {
    contents: `
    import {createRoot} from 'react-dom/client';
    import Landing from './app/Landing';
    const mount = document.getElementById('intro-root');
    // The live site is responsible for authentication and all project data.
    mount.addEventListener('click', e=>{
      const link=e.target.closest('a[href^="/"]');
      if(link)link.href='${origin}'+link.getAttribute('href');
    },true);
    createRoot(mount).render(<Landing demo={true}/>);
  `,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  jsx: "automatic",
  platform: "browser",
  write: false,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "preview-media",
      setup(b) {
        b.onLoad({ filter: /Landing\.tsx$/ }, ({ path }) => {
          let contents = file(path)
            .replace('import "./landing.css";', "")
            .replace('"/photos/" + id + ".jpg"', "window.photos[id]")
            .replace(
              /(src|srcSet)="\/(landing\/[^"]+|icon\.svg)"/g,
              (_, attr, url) => attr + '={window.media["' + url + '"]}',
            )
            .replace('"/photos/sources.txt"', "{window.credits}");
          return { contents, loader: "tsx" };
        });
      },
    },
  ],
});
const photos = {};
for (const id of [
  2, 103, 107, 111, 122, 201, 207, 213, 231, 302, 304, 322, 401, 405, 413,
  501, 503, 512,
]) {
  photos[id] = data("photos/" + id + ".jpg", "image/jpeg");
}
const media = { "icon.svg": data("icon.svg", "image/svg+xml") };
for (const f of ["mumbai", "mumbai-small"]) {
  media["landing/" + f + ".jpg"] = data("landing/" + f + ".jpg", "image/jpeg");
  media["landing/" + f + ".mp4"] = data("landing/" + f + ".mp4", "video/mp4");
}
const style = ["app/style.css", "app/india.css", "app/landing.css"]
  .map(file)
  .join("\n")
  .replace(
    /url\(\/(.*?\.ttf)\)/g,
    (_, f) => "url(" + data(f, "font/ttf") + ")",
  );
const js = outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Decide India · Landing preview</title><style>${style}</style></head><body><div id="intro-root"></div><script>
window.photos=${JSON.stringify(photos)};
window.media=${JSON.stringify(media)};
for (const key of Object.keys(window.media)) {
  if (!key.endsWith('.mp4')) continue;
  const buffer = atob(window.media[key].split(',')[1]);
  const bytes = new Uint8Array(buffer.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = buffer.charCodeAt(i);
  window.media[key] = URL.createObjectURL(new Blob([bytes], {type: 'video/mp4'}));
}
window.credits=URL.createObjectURL(new Blob([atob('${fs.readFileSync("public/photos/sources.txt").toString("base64")}')].map(s=>Uint8Array.from(s,c=>c.charCodeAt(0))),{type:"text/plain;charset=utf-8"}));
${js}
</script></body></html>`;
fs.writeFileSync(process.argv[2] || "Decide-India-Landing.html", html);
