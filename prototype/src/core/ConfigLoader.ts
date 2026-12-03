/**
 * Schema-versioned config loader with runtime validation and feature flags.
 *
 * Validation is hand-written to keep the harness dependency-free and to mirror
 * `configs/schemas/game-config.schema.json`. A document is rejected whole: either the
 * shape is understood or the build stops, so a bad retune can never ship silently.
 */
export const SUPPORTED_SCHEMA_MAJOR = 1;

const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

export interface ConfigMeta {
  name: string;
  description: string;
  updated?: string;
  notes?: string;
}

export interface PlayerConfig {
  moveSpeedPxPerSec?: number;
  maxHealth?: number;
  invulnerabilityMs?: number;
}

export interface LoopConfig {
  anticipationMs?: number;
  actionMs?: number;
  resolveMs?: number;
  rewardMs?: number;
  restartMs?: number;
}

export interface DifficultyConfig {
  startValue?: number;
  stepPerLoop?: number;
  maxValue?: number;
}

export interface EconomyEntry {
  id: string;
  amount?: number;
  cost?: number;
  label?: string;
}

export interface EconomyConfig {
  startingCurrency?: number;
  currencyName?: string;
  sources?: EconomyEntry[];
  sinks?: EconomyEntry[];
}

export interface UiConfig {
  minTouchTargetPx?: number;
  minBodyFontPx?: number;
  language?: "en";
}

export interface GameConfig {
  schemaVersion: string;
  kind: "balance" | "economy";
  meta: ConfigMeta;
  player?: PlayerConfig;
  loop?: LoopConfig;
  difficulty?: DifficultyConfig;
  economy?: EconomyConfig;
  ui?: UiConfig;
  flags?: Record<string, boolean>;
}

export interface LoadedConfig {
  readonly config: GameConfig;
  readonly flags: Readonly<Record<string, boolean>>;
  readonly source: string;
  flag(name: string, fallback?: boolean): boolean;
}

export class ConfigValidationError extends Error {
  readonly issues: readonly string[];
  readonly source: string;

  constructor(issues: readonly string[], source: string) {
    super(`Invalid config (${source}):\n- ${issues.join("\n- ")}`);
    this.name = "ConfigValidationError";
    this.issues = issues;
    this.source = source;
  }
}

export const DEFAULT_FLAGS: Readonly<Record<string, boolean>> = Object.freeze({
  debugOverlay: false,
  fastProgression: false,
  showHitboxes: false,
  infiniteResources: false,
});

const TOP_LEVEL_KEYS = [
  "schemaVersion",
  "kind",
  "meta",
  "player",
  "loop",
  "difficulty",
  "economy",
  "ui",
  "flags",
] as const;

const META_KEYS = ["name", "description", "updated", "notes"] as const;
const PLAYER_KEYS = ["moveSpeedPxPerSec", "maxHealth", "invulnerabilityMs"] as const;
const LOOP_KEYS = ["anticipationMs", "actionMs", "resolveMs", "rewardMs", "restartMs"] as const;
const DIFFICULTY_KEYS = ["startValue", "stepPerLoop", "maxValue"] as const;
const ECONOMY_KEYS = ["startingCurrency", "currencyName", "sources", "sinks"] as const;
const UI_KEYS = ["minTouchTargetPx", "minBodyFontPx", "language"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkKeys(
  value: Record<string, unknown>,
  path: string,
  allowed: readonly string[],
  issues: string[],
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) issues.push(`${path}.${key}: unknown field`);
  }
}

function numberField(
  value: unknown,
  path: string,
  issues: string[],
  min = 0,
  max = Number.POSITIVE_INFINITY,
): void {
  if (value === undefined) return;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    issues.push(`${path}: expected a finite number`);
    return;
  }
  if (value < min) issues.push(`${path}: must be >= ${min}`);
  if (value > max) issues.push(`${path}: must be <= ${max}`);
}

function integerField(
  value: unknown,
  path: string,
  issues: string[],
  min = 0,
  max = Number.POSITIVE_INFINITY,
): void {
  if (value === undefined) return;
  if (typeof value !== "number" || !Number.isInteger(value)) {
    issues.push(`${path}: expected an integer`);
    return;
  }
  numberField(value, path, issues, min, max);
}

function stringField(value: unknown, path: string, issues: string[]): void {
  if (value === undefined) return;
  if (typeof value !== "string" || value.trim().length === 0) {
    issues.push(`${path}: expected a non-empty string`);
  }
}

function subObject(
  value: unknown,
  path: string,
  keys: readonly string[],
  issues: string[],
): Record<string, unknown> | null {
  if (value === undefined) return null;
  if (!isRecord(value)) {
    issues.push(`${path}: expected an object`);
    return null;
  }
  checkKeys(value, path, keys, issues);
  return value;
}

function economyEntries(value: unknown, path: string, issues: string[], amountKey: string): void {
  if (value === undefined) return;
  if (!Array.isArray(value)) {
    issues.push(`${path}: expected an array`);
    return;
  }
  value.forEach((entry, index) => {
    const entryPath = `${path}[${index}]`;
    if (!isRecord(entry)) {
      issues.push(`${entryPath}: expected an object`);
      return;
    }
    checkKeys(entry, entryPath, ["id", "amount", "cost", "label"], issues);
    stringField(entry["id"], `${entryPath}.id`, issues);
    numberField(entry[amountKey], `${entryPath}.${amountKey}`, issues);
    stringField(entry["label"], `${entryPath}.label`, issues);
  });
}

export function validateConfig(input: unknown, supportedMajor: number = SUPPORTED_SCHEMA_MAJOR): string[] {
  const issues: string[] = [];
  if (!isRecord(input)) return ["$: config must be a JSON object"];

  checkKeys(input, "$", TOP_LEVEL_KEYS, issues);

  const version = input["schemaVersion"];
  if (typeof version !== "string" || !SEMVER_PATTERN.test(version)) {
    issues.push('schemaVersion: expected a semver string like "1.0.0"');
  } else {
    const major = Number.parseInt(version.split(".")[0] ?? "", 10);
    if (major !== supportedMajor) {
      issues.push(
        `schemaVersion: unsupported major ${major}; this harness understands ${supportedMajor}.x`,
      );
    }
  }

  const kind = input["kind"];
  if (kind !== "balance" && kind !== "economy") {
    issues.push('kind: expected "balance" or "economy"');
  }

  const meta = subObject(input["meta"], "meta", META_KEYS, issues);
  if (input["meta"] === undefined) issues.push("meta: required");
  if (meta) {
    stringField(meta["name"], "meta.name", issues);
    stringField(meta["description"], "meta.description", issues);
    stringField(meta["updated"], "meta.updated", issues);
    stringField(meta["notes"], "meta.notes", issues);
  }

  const player = subObject(input["player"], "player", PLAYER_KEYS, issues);
  if (player) {
    numberField(player["moveSpeedPxPerSec"], "player.moveSpeedPxPerSec", issues);
    numberField(player["maxHealth"], "player.maxHealth", issues, 1);
    integerField(player["invulnerabilityMs"], "player.invulnerabilityMs", issues);
  }

  const loop = subObject(input["loop"], "loop", LOOP_KEYS, issues);
  if (loop) {
    integerField(loop["anticipationMs"], "loop.anticipationMs", issues);
    integerField(loop["actionMs"], "loop.actionMs", issues);
    integerField(loop["resolveMs"], "loop.resolveMs", issues);
    integerField(loop["rewardMs"], "loop.rewardMs", issues);
    integerField(loop["restartMs"], "loop.restartMs", issues, 0, 2000);
  }

  const difficulty = subObject(input["difficulty"], "difficulty", DIFFICULTY_KEYS, issues);
  if (difficulty) {
    numberField(difficulty["startValue"], "difficulty.startValue", issues, 1);
    numberField(difficulty["stepPerLoop"], "difficulty.stepPerLoop", issues);
    numberField(difficulty["maxValue"], "difficulty.maxValue", issues);
  }

  const economy = subObject(input["economy"], "economy", ECONOMY_KEYS, issues);
  if (economy) {
    integerField(economy["startingCurrency"], "economy.startingCurrency", issues);
    stringField(economy["currencyName"], "economy.currencyName", issues);
    economyEntries(economy["sources"], "economy.sources", issues, "amount");
    economyEntries(economy["sinks"], "economy.sinks", issues, "cost");
  }

  const ui = subObject(input["ui"], "ui", UI_KEYS, issues);
  if (ui) {
    integerField(ui["minTouchTargetPx"], "ui.minTouchTargetPx", issues, 44);
    integerField(ui["minBodyFontPx"], "ui.minBodyFontPx", issues, 14);
    if (ui["language"] !== undefined && ui["language"] !== "en") {
      issues.push('ui.language: the build ships English-only UI ("en")');
    }
  }

  const flags = input["flags"];
  if (flags !== undefined) {
    if (!isRecord(flags)) {
      issues.push("flags: expected an object of boolean toggles");
    } else {
      for (const [name, value] of Object.entries(flags)) {
        if (typeof value !== "boolean") issues.push(`flags.${name}: expected a boolean`);
      }
    }
  }

  return issues;
}

export class ConfigLoader {
  readonly #supportedMajor: number;

  constructor(options: { supportedMajor?: number } = {}) {
    this.#supportedMajor = options.supportedMajor ?? SUPPORTED_SCHEMA_MAJOR;
  }

  get supportedMajor(): number {
    return this.#supportedMajor;
  }

  load(input: unknown, source = "inline"): LoadedConfig {
    const issues = validateConfig(input, this.#supportedMajor);
    if (issues.length > 0) throw new ConfigValidationError(issues, source);

    const config = input as GameConfig;
    const flags: Record<string, boolean> = { ...DEFAULT_FLAGS, ...(config.flags ?? {}) };
    return {
      config,
      flags: Object.freeze(flags),
      source,
      flag: (name: string, fallback = false) => flags[name] ?? fallback,
    };
  }

  async loadFromUrl(url: string, init?: RequestInit): Promise<LoadedConfig> {
    const response = await fetch(url, init);
    if (!response.ok) {
      throw new Error(`Failed to fetch config from ${url}: HTTP ${response.status}`);
    }
    const payload: unknown = await response.json();
    return this.load(payload, url);
  }
}
