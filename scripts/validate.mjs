#!/usr/bin/env node
/**
 * Dependency-free repository gate. Runs locally and in CI.
 *
 * Checks:
 *  1. Required layout files exist.
 *  2. Every tracked `.json` file parses, and configs carry a semver `schemaVersion`.
 *  3. Config documents match the required top-level shape and kind enum.
 *  4. Markdown: balanced code fences, no heading-level jumps, relative links resolve.
 *
 * Usage: node scripts/validate.mjs
 * Exit code 0 = clean, 1 = violations (all printed).
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, extname, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "out", "coverage", ".next"]);

const errors = [];
const checked = { json: 0, markdown: 0, links: 0 };
const fail = (file, message) => errors.push(`${relative(ROOT, file) || file}: ${message}`);

const REQUIRED = [
  "AGENTS.md",
  "README.md",
  "docs/rules-and-rubric.md",
  "docs/gdd-template.md",
  "prompts/horizon-studio/PROMPT_TEMPLATE.md",
  "configs/README.md",
  "prototype/README.md",
  "qa/PLAYTEST_CHECKLIST.md",
  "scripts/validate.mjs",
  ".github/workflows/ci.yml",
];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith(".") && entry !== ".github") continue;
    const full = join(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      if (!SKIP_DIRS.has(entry)) walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

// --- 1. Layout ---------------------------------------------------------------
for (const rel of REQUIRED) {
  if (!existsSync(join(ROOT, rel))) errors.push(`${rel}: required file is missing`);
}

const files = walk(ROOT);

// --- 2 & 3. JSON -------------------------------------------------------------
for (const file of files.filter((f) => extname(f) === ".json")) {
  checked.json += 1;
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    fail(file, `invalid JSON — ${error.message}`);
    continue;
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    fail(file, "top level must be a JSON object");
    continue;
  }

  const isConfigDoc =
    file.includes(`${join(ROOT, "configs")}`) && !file.includes(`${join(ROOT, "configs", "schemas")}`);
  if (!isConfigDoc) continue;

  if (typeof data.schemaVersion !== "string" || !SEMVER.test(data.schemaVersion)) {
    fail(file, `missing or non-semver schemaVersion (got ${JSON.stringify(data.schemaVersion)})`);
  }
  if (!["balance", "economy"].includes(data.kind)) {
    fail(file, `"kind" must be "balance" or "economy" (got ${JSON.stringify(data.kind)})`);
  }
  if (!data.meta || typeof data.meta.name !== "string" || typeof data.meta.description !== "string") {
    fail(file, '"meta.name" and "meta.description" are required strings');
  }
  if (basename(file).endsWith(".schema.json")) continue;

  const walkValues = (node, path) => {
    if (Array.isArray(node)) {
      node.forEach((value, index) => walkValues(value, `${path}[${index}]`));
      return;
    }
    if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) walkValues(value, `${path}.${key}`);
      return;
    }
    if (typeof node === "number" && !Number.isFinite(node)) {
      fail(file, `${path} is not a finite number`);
    }
  };
  walkValues(data, "$");

  if (data.ui) {
    if (typeof data.ui.minTouchTargetPx === "number" && data.ui.minTouchTargetPx < 44) {
      fail(file, "ui.minTouchTargetPx must be >= 44");
    }
    if (typeof data.ui.minBodyFontPx === "number" && data.ui.minBodyFontPx < 14) {
      fail(file, "ui.minBodyFontPx must be >= 14");
    }
    if (data.ui.language && data.ui.language !== "en") {
      fail(file, 'ui.language must be "en" (English-only UI)');
    }
  }
  if (data.loop && typeof data.loop.restartMs === "number" && data.loop.restartMs > 2000) {
    fail(file, "loop.restartMs must be <= 2000");
  }
}

// --- 4. Markdown -------------------------------------------------------------
const markdownFiles = files.filter((f) => extname(f) === ".md");

for (const file of markdownFiles) {
  checked.markdown += 1;
  const text = readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);

  // Balanced fenced code blocks.
  const fences = lines.filter((line) => /^\s*```/.test(line)).length;
  if (fences % 2 !== 0) fail(file, `unbalanced code fences (${fences} fence lines)`);

  // Heading structure: no jumps deeper than one level, single H1.
  let inFence = false;
  let prevLevel = 0;
  let h1 = 0;
  lines.forEach((line, index) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    const match = /^(#{1,6})\s+(.*\S)\s*$/.exec(line);
    if (!match) return;
    const level = match[1].length;
    const title = match[2];
    if (level === 1) h1 += 1;
    if (prevLevel && level > prevLevel + 1) {
      fail(file, `line ${index + 1}: heading jumps h${prevLevel} -> h${level} ("${title}")`);
    }
    if (/^(#+)\s*$/.test(line)) fail(file, `line ${index + 1}: empty heading`);
    prevLevel = level;
  });
  if (h1 !== 1) fail(file, `expected exactly one H1, found ${h1}`);

  // Relative links must resolve.
  const stripped = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const linkPattern = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;
  while ((match = linkPattern.exec(stripped)) !== null) {
    const target = match[1];
    if (/^(https?:|mailto:|tel:|#)/i.test(target)) continue;
    checked.links += 1;
    const clean = target.split("#")[0].split("?")[0];
    if (!clean) continue;
    const resolved = clean.startsWith("/") ? join(ROOT, clean) : resolve(dirname(file), clean);
    if (!existsSync(resolved)) {
      fail(file, `broken relative link: ${target}`);
    }
  }
}

// --- Report ------------------------------------------------------------------
if (errors.length > 0) {
  console.error(`forge validation: ${errors.length} problem(s)\n`);
  for (const error of errors) console.error(`  ✗ ${error}`);
  console.error(`\nchecked ${checked.json} JSON, ${checked.markdown} Markdown, ${checked.links} relative links`);
  process.exit(1);
}

console.log(
  `forge validation passed — ${checked.json} JSON files, ${checked.markdown} Markdown files, ` +
    `${checked.links} relative links`,
);
