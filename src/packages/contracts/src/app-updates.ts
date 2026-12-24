import { RELEASE_LOG } from "./release-log.js";

/** What a live version is known to use, read from its deployment plan. */
export interface AppFacts {
  readonly environment: "dev" | "prod";
  readonly adapter: string;
  readonly runtime: string;
  readonly authProvider: string | null;
  readonly authVersion: string | null;
  readonly database: boolean;
  /** When this version passed the platform's checks. Promotions and rollbacks keep it. */
  readonly plannedAt: string;
}

/** Every named condition must hold; a rule without conditions fits every deployed app. */
export interface AppUpdateCondition {
  readonly adapters?: readonly string[];
  readonly runtimes?: readonly string[];
  readonly auth?: string;
  /** Only for exact recorded versions. An unknown version never matches. */
  readonly authVersionBelow?: string;
  readonly database?: true;
  /** Date from which every new plan has passed the check, for a version that is not recorded. */
  readonly plannedBefore?: string;
}

export interface AppUpdateRule {
  readonly id: string;
  /**
   * `required`: the platform refuses the app's next deployment without it.
   * `useful`: an option that may suit the app.
   */
  readonly type: "required" | "useful";
  readonly appliesTo: AppUpdateCondition;
  /** What the agent has to find in the app first, where the recorded facts are not enough. */
  readonly appliesWhen?: string;
  readonly nextStep: string;
  readonly sayToUser: string;
  /** Path below https://docs.ohmyho.st/. */
  readonly docs: string;
}

export interface AppUpdate {
  readonly id: string;
  readonly type: "required" | "useful";
  readonly published_on: string;
  readonly environments: readonly ("dev" | "prod")[];
  readonly title: string;
  readonly applies_when?: string;
  readonly next_step: string;
  readonly say_to_user: string;
  readonly docs_url: string;
}

export const APP_UPDATE_LIMIT = 8;
/** A useful update that nobody took up within this time is not news any more. */
const USEFUL_DAYS = 90;
const DOCS_ORIGIN = "https://docs.ohmyho.st/";

function versionParts(value: string): readonly number[] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/u.exec(value);
  return match === null ? null : match.slice(1).map(Number);
}

function versionBelow(value: string | null, limit: string): boolean {
  const left = value === null ? null : versionParts(value);
  const right = versionParts(limit);
  if (left === null || right === null) return false;
  for (const [index, part] of right.entries()) {
    const difference = (left[index] ?? 0) - part;
    if (difference !== 0) return difference < 0;
  }
  return false;
}

function applies(rule: AppUpdateCondition, facts: AppFacts): boolean {
  return (
    (rule.adapters === undefined || rule.adapters.includes(facts.adapter)) &&
    (rule.runtimes === undefined || rule.runtimes.includes(facts.runtime)) &&
    (rule.auth === undefined || rule.auth === facts.authProvider) &&
    (rule.authVersionBelow === undefined ||
      versionBelow(facts.authVersion, rule.authVersionBelow)) &&
    (rule.database === undefined || facts.database) &&
    (rule.plannedBefore === undefined || facts.plannedAt < rule.plannedBefore)
  );
}

/** Required updates first, then useful ones, each newest first. */
export function matchAppUpdates(facts: readonly AppFacts[], now: Date): readonly AppUpdate[] {
  const oldestUseful = new Date(now.getTime() - USEFUL_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const updates = RELEASE_LOG.flatMap((release) =>
    release.changes.flatMap(({ title, update: rule }): AppUpdate[] => {
      if (rule === undefined || (rule.type === "useful" && release.date < oldestUseful)) return [];
      const environments = facts
        .filter((app) => applies(rule.appliesTo, app))
        .map((app) => app.environment);
      if (environments.length === 0) return [];
      return [
        {
          id: rule.id,
          type: rule.type,
          published_on: release.date,
          environments,
          title,
          ...(rule.appliesWhen === undefined ? {} : { applies_when: rule.appliesWhen }),
          next_step: rule.nextStep,
          say_to_user: rule.sayToUser,
          docs_url: `${DOCS_ORIGIN}${rule.docs}`,
        },
      ];
    }),
  );
  return [
    ...updates.filter((update) => update.type === "required"),
    ...updates.filter((update) => update.type === "useful"),
  ].slice(0, APP_UPDATE_LIMIT);
}

const APP_UPDATE_KEYS = [
  "id",
  "type",
  "published_on",
  "environments",
  "title",
  "next_step",
  "say_to_user",
  "docs_url",
];
const text = (value: unknown, maximum: number): value is string =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= maximum &&
  !/\p{Cc}/u.test(value);

/** Shared by the API and its clients, so a malformed answer never reaches an agent as guidance. */
export function isAppUpdates(value: unknown): value is readonly AppUpdate[] {
  return (
    Array.isArray(value) &&
    value.length <= APP_UPDATE_LIMIT &&
    new Set(value.map((item: unknown) => (item as AppUpdate | null)?.id)).size === value.length &&
    value.every((item: unknown) => {
      if (typeof item !== "object" || item === null || Array.isArray(item)) return false;
      const update = item as Record<string, unknown>;
      const environments = update["environments"];
      const keys = Object.keys(update);
      return (
        APP_UPDATE_KEYS.every((key) => keys.includes(key)) &&
        keys.every((key) => key === "applies_when" || APP_UPDATE_KEYS.includes(key)) &&
        text(update["id"], 64) &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(update["id"]) &&
        (update["type"] === "required" || update["type"] === "useful") &&
        typeof update["published_on"] === "string" &&
        /^\d{4}-\d{2}-\d{2}$/u.test(update["published_on"]) &&
        Array.isArray(environments) &&
        environments.length > 0 &&
        environments.length <= 2 &&
        new Set(environments).size === environments.length &&
        environments.every((name) => name === "dev" || name === "prod") &&
        text(update["title"], 128) &&
        (update["applies_when"] === undefined || text(update["applies_when"], 512)) &&
        text(update["next_step"], 512) &&
        text(update["say_to_user"], 512) &&
        text(update["docs_url"], 256) &&
        update["docs_url"].startsWith(DOCS_ORIGIN)
      );
    })
  );
}
