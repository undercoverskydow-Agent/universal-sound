import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const outputDirectory = resolve("dist");
const manifestPath = resolve(outputDirectory, "manifest.json");

assert.ok(existsSync(manifestPath), "Build output must include manifest.json.");

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
assert.equal(manifest.manifest_version, 3, "Extension must use Manifest V3.");
assert.equal(manifest.action?.default_popup, "index.html");
assert.ok(existsSync(resolve(outputDirectory, manifest.action.default_popup)));

console.log("Verified Chrome Manifest V3 extension package in dist/.");
