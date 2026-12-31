import * as esbuild from "esbuild";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const release = process.argv[3] === "--zip";
const app = new URL(process.argv[2] ?? "http://localhost:3000");
if (
  app.protocol !== "https:" &&
  (release ||
    app.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(app.hostname))
) {
  throw new Error(
    "Use HTTPS for releases. Local HTTP is for development only.",
  );
}

// Always package a fresh build. Leave the tracked local extension and any
// previously working ZIP untouched if the build or archiver fails.
let outdir = join(root, "dist");
const buildDir = join(root, "..", "build");
if (release) {
  mkdirSync(buildDir, { recursive: true });
  const staging = mkdtempSync(join(buildDir, "chrome-"));
  process.on("exit", () => rmSync(staging, { recursive: true, force: true }));
  outdir = staging;
}
mkdirSync(outdir, { recursive: true });
await esbuild.build({
  absWorkingDir: root,
  entryPoints: ["popup.js", "src/contentScript.ts", "src/background.js"],
  outdir,
  entryNames: "[name]",
  bundle: true,
  minify: true,
  platform: "browser",
  target: "chrome110",
  define: { API_BASE_URL: JSON.stringify(app.origin) },
  loader: { ".css": "text" },
});

const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
// Chrome host match patterns are independent of the dev server's port.
manifest.host_permissions = [app.protocol + "//" + app.hostname + "/*"];
if (app.protocol === "https:") manifest.homepage_url = app.origin + "/";
writeFileSync(
  join(outdir, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
for (const name of [
  "icons",
  "popup.html",
  "popup.css",
  "src/contentStyle.css",
  "../public/fonts",
]) {
  cpSync(join(root, name), join(outdir, name.split("/").at(-1)), {
    recursive: true,
  });
}
if (release) {
  const zip = "highlightclub-chrome.zip";
  execFileSync(
    "zip",
    [
      "-qX",
      zip,
      "manifest.json",
      "popup.html",
      "popup.css",
      "popup.js",
      "background.js",
      "contentScript.js",
      "contentStyle.css",
      "icons/icon16.png",
      "icons/icon48.png",
      "icons/icon128.png",
      "fonts/dm-sans.woff2",
      "fonts/dm-sans-OFL.txt",
      "fonts/newsreader.woff2",
      "fonts/newsreader-OFL.txt",
    ],
    { cwd: outdir },
  );
  renameSync(join(outdir, zip), join(buildDir, zip));
  console.log(
    "Packaged",
    manifest.version,
    "for",
    app.origin,
    "in build/" + zip,
  );
} else {
  console.log("Built extension/dist for", app.origin);
}
