import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const outputDirectory = resolve("dist");
const manifestPath = resolve(outputDirectory, "manifest.json");
const sourceManifest = JSON.parse(
  readFileSync(resolve("manifest.json"), "utf8"),
);

assert.ok(existsSync(manifestPath), "Build output must include manifest.json.");
assert.equal(
  sourceManifest.manifest_version,
  3,
  "Source must use Manifest V3.",
);
assert.equal(sourceManifest.action?.default_popup, "dist/index.html");
assert.ok(existsSync(resolve(sourceManifest.action.default_popup)));
assert.equal(sourceManifest.background?.service_worker, "dist/background.js");
assert.ok(existsSync(resolve(sourceManifest.background.service_worker)));
assert.ok(existsSync(resolve("dist/offscreen.html")));
assert.ok(existsSync(resolve("dist/offscreen.js")));

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
assert.equal(manifest.manifest_version, 3, "Extension must use Manifest V3.");
assert.equal(manifest.action?.default_popup, "index.html");
assert.ok(existsSync(resolve(outputDirectory, manifest.action.default_popup)));
assert.equal(manifest.background?.service_worker, "background.js");
assert.ok(
  existsSync(resolve(outputDirectory, manifest.background.service_worker)),
);

const popupHtml = readFileSync(
  resolve(outputDirectory, manifest.action.default_popup),
  "utf8",
);
assert.match(
  popupHtml,
  /src="\.\/assets\/.+\.js"/,
  "Popup must load compiled JavaScript.",
);
assert.doesNotMatch(
  popupHtml,
  /\.tsx?["']/i,
  "Popup must not load TypeScript source.",
);

console.log(
  "Verified Chrome Manifest V3 extension packages at repository root and dist/.",
);
