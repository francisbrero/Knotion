import * as esbuild from "esbuild";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const outdir = join(root, "dist");
const app = new URL(process.argv[2] ?? "http://localhost:3000");
if (
  app.protocol !== "https:" &&
  !(
    app.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(app.hostname)
  )
) {
  throw new Error("Use an HTTPS Knotion URL or a local development server.");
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
console.log("Built extension/dist for", app.origin);
