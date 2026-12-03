#!/usr/bin/env node
// Validates Memory Manor deck JSON files against the deck schema.
// Used by the Kiro PostFileSave hook (.kiro/hooks/quality.json) and runnable
// manually: node scripts/validate-decks.mjs [file ...]
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOMS = ["lobby", "library", "kitchen", "tower", "greenhouse", "crypt"];

function validateDeck(data, label) {
  const errors = [];
  if (!Array.isArray(data)) return [`${label}: deck must be a JSON array`];
  const seen = new Set();
  data.forEach((fact, i) => {
    const at = `${label}[${i}]`;
    if (typeof fact !== "object" || fact === null) {
      errors.push(`${at}: fact must be an object`);
      return;
    }
    for (const field of ["prompt", "answer", "room"]) {
      if (typeof fact[field] !== "string" || fact[field].trim() === "") {
        errors.push(`${at}: "${field}" must be a non-empty string`);
      }
    }
    if (typeof fact.room === "string" && !ROOMS.includes(fact.room)) {
      errors.push(`${at}: room "${fact.room}" is not one of ${ROOMS.join(", ")}`);
    }
    if (typeof fact.prompt === "string") {
      const key = fact.prompt.trim().toLowerCase();
      if (seen.has(key)) errors.push(`${at}: duplicate prompt "${fact.prompt}"`);
      seen.add(key);
    }
  });
  return errors;
}

const args = process.argv.slice(2);
let files = args;
if (files.length === 0) {
  if (existsSync("decks")) {
    files = readdirSync("decks")
      .filter((f) => f.endsWith(".json"))
      .map((f) => join("decks", f));
  }
  if (existsSync(join("src", "lib", "decks.json"))) {
    files.push(join("src", "lib", "decks.json"));
  }
}

if (files.length === 0) {
  console.log("validate-decks: no deck files found, nothing to validate.");
  process.exit(0);
}

let failed = false;
for (const file of files) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    console.error(`validate-decks: ${file}: invalid JSON (${err.message})`);
    failed = true;
    continue;
  }
  const errors = validateDeck(data, file);
  if (errors.length > 0) {
    failed = true;
    for (const e of errors) console.error(`validate-decks: ${e}`);
  } else {
    console.log(`validate-decks: ${file} OK (${data.length} facts)`);
  }
}
process.exit(failed ? 1 : 0);
