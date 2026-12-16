import { constants as fsConstants } from "node:fs";
import { open } from "node:fs/promises";
import {
  isTelemetryDataset,
  isTelemetrySinkName,
  normalizeTelemetryMonitorPath,
  TELEMETRY_AUTH_SCHEMES,
  TELEMETRY_AUTH_TOKEN_MAX_LENGTH,
  TELEMETRY_ENVIRONMENTS,
  TELEMETRY_EVENT_CATEGORIES,
  TELEMETRY_EVENT_LIMIT_DEFAULT,
  TELEMETRY_EVENT_LIMIT_MAX,
  TELEMETRY_EVENT_TYPES,
  TELEMETRY_FORMATS,
  TELEMETRY_MONITOR_INTERVALS,
  validatePublicTelemetryUrl,
  type TelemetryAuthScheme,
  type TelemetryEnvironment,
  type TelemetryEventCategory,
  type TelemetryEventType,
  type TelemetryFormat,
  type TelemetryMonitorIntervalMinutes,
} from "@ohmyhost/contracts/telemetry";
import type {
  TelemetryEventPage,
  TelemetryMonitor,
  TelemetrySinkDeleted,
  TelemetrySinkPage,
  TelemetrySinkPutRequest,
  TelemetrySinkPutResponse,
  TelemetrySinkTestResult,
} from "@ohmyhost/sdk-ts";

const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/u;
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._-]{1,128}$/u;

export type TelemetryCommandLabel =
  | "telemetry events"
  | "telemetry tail"
  | "telemetry sinks list"
  | "telemetry sinks set"
  | "telemetry sinks delete"
  | "telemetry sinks test"
  | "telemetry monitor get"
  | "telemetry monitor set";

export const TELEMETRY_HELP_USAGE = {
  "telemetry events":
    "ohmyhost telemetry events --project ULID [--environment dev|prod] [--type TYPE[,TYPE...]] [--cursor CURSOR] [--limit 1-100] --json",
  "telemetry tail":
    "ohmyhost telemetry tail --project ULID [--environment dev|prod] [--type TYPE[,TYPE...]] --json (streams matching telemetry events as NDJSON lines until interrupted)",
  "telemetry sinks list":
    "ohmyhost telemetry sinks list --project ULID [--environment dev|prod] --json",
  "telemetry sinks set":
    "ohmyhost telemetry sinks set NAME --project ULID --environment dev|prod --format webhook|otlp_http --url HTTPS_URL [--categories CAT[,CAT...]] [--auth-scheme none|bearer|basic|dd_api_key|honeycomb_team|x_api_key] [--auth-token-stdin | --auth-file PATH] [--dataset NAME] [--enabled true|false] --idempotency-key KEY --json (webhook returns whsec_ signing_secret once)",
  "telemetry sinks delete":
    "ohmyhost telemetry sinks delete NAME --project ULID --environment dev|prod --json",
  "telemetry sinks test":
    "ohmyhost telemetry sinks test NAME --project ULID --environment dev|prod --json",
  "telemetry monitor get": "ohmyhost telemetry monitor get --project ULID --json",
  "telemetry monitor set":
    "ohmyhost telemetry monitor set --project ULID --enabled true|false [--interval 1|5|15] [--path /...] --json",
} as const satisfies Readonly<Record<TelemetryCommandLabel, string>>;

export type TelemetryCliRequest =
  | {
      readonly label: "telemetry events";
      readonly action: "events";
      readonly projectId: string;
      readonly environment?: TelemetryEnvironment;
      readonly types?: readonly TelemetryEventType[];
      readonly cursor?: string;
      readonly limit: number;
    }
  | {
      readonly label: "telemetry tail";
      readonly action: "tail";
      readonly projectId: string;
      readonly environment?: TelemetryEnvironment;
      readonly types?: readonly TelemetryEventType[];
    }
  | {
      readonly label: "telemetry sinks list";
      readonly action: "sinks-list";
      readonly projectId: string;
      readonly environment?: TelemetryEnvironment;
    }
  | {
      readonly label: "telemetry sinks set";
      readonly action: "sinks-set";
      readonly projectId: string;
      readonly environment: TelemetryEnvironment;
      readonly name: string;
      readonly format: TelemetryFormat;
      readonly url: string;
      readonly eventCategories?: readonly TelemetryEventCategory[];
      readonly authScheme: TelemetryAuthScheme;
      readonly authTokenStdin: boolean;
      readonly authFile?: string;
      readonly dataset?: string;
      readonly enabled?: boolean;
      readonly idempotencyKey: string;
    }
  | {
      readonly label: "telemetry sinks delete";
      readonly action: "sinks-delete";
      readonly projectId: string;
      readonly environment: TelemetryEnvironment;
      readonly name: string;
    }
  | {
      readonly label: "telemetry sinks test";
      readonly action: "sinks-test";
      readonly projectId: string;
      readonly environment: TelemetryEnvironment;
      readonly name: string;
    }
  | {
      readonly label: "telemetry monitor get";
      readonly action: "monitor-get";
      readonly projectId: string;
    }
  | {
      readonly label: "telemetry monitor set";
      readonly action: "monitor-set";
      readonly projectId: string;
      readonly enabled: boolean;
      readonly intervalMinutes?: TelemetryMonitorIntervalMinutes;
      readonly path?: string;
    };

export interface TelemetryCliApi {
  listTelemetryEvents(input: {
    readonly projectId: string;
    readonly environment?: TelemetryEnvironment;
    readonly types?: readonly TelemetryEventType[];
    readonly cursor?: string;
    readonly limit?: number;
  }): Promise<TelemetryEventPage>;
  listTelemetrySinks(input: {
    readonly projectId: string;
    readonly environment?: TelemetryEnvironment;
  }): Promise<TelemetrySinkPage>;
  putTelemetrySink(input: {
    readonly projectId: string;
    readonly environment: TelemetryEnvironment;
    readonly name: string;
    readonly idempotencyKey: string;
    readonly request: TelemetrySinkPutRequest;
  }): Promise<TelemetrySinkPutResponse>;
  deleteTelemetrySink(input: {
    readonly projectId: string;
    readonly environment: TelemetryEnvironment;
    readonly name: string;
  }): Promise<TelemetrySinkDeleted>;
  testTelemetrySink(input: {
    readonly projectId: string;
    readonly environment: TelemetryEnvironment;
    readonly name: string;
  }): Promise<TelemetrySinkTestResult>;
  getTelemetryMonitor(input: { readonly projectId: string }): Promise<TelemetryMonitor>;
  putTelemetryMonitor(input: {
    readonly projectId: string;
    readonly enabled: boolean;
    readonly intervalMinutes?: TelemetryMonitorIntervalMinutes;
    readonly path?: string;
  }): Promise<TelemetryMonitor>;
}

export class TelemetryAuthInputError extends Error {
  public readonly code = "secret_input_invalid";
  public constructor(message: string) {
    super(message);
    this.name = "TelemetryAuthInputError";
  }
}

export function parseTelemetryCommandLabel(
  values: readonly string[],
): TelemetryCommandLabel | "unknown" {
  const first = values[0];
  if (first === "events") return "telemetry events";
  if (first === "tail") return "telemetry tail";
  if (first === "sinks") {
    const op = values[1];
    if (op === "list") return "telemetry sinks list";
    if (op === "set") return "telemetry sinks set";
    if (op === "delete") return "telemetry sinks delete";
    if (op === "test") return "telemetry sinks test";
  }
  if (first === "monitor") {
    const op = values[1];
    if (op === "get") return "telemetry monitor get";
    if (op === "set") return "telemetry monitor set";
  }
  return "unknown";
}

function parseOptions(
  values: readonly string[],
  allowed: readonly string[],
  invalid: (detail?: string) => Error,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (let index = 0; index < values.length; index += 2) {
    const flag = values[index];
    const value = values[index + 1];
    if (
      flag === undefined ||
      !allowed.includes(flag) ||
      value === undefined ||
      value.length === 0 ||
      value.startsWith("--") ||
      Object.hasOwn(result, flag)
    ) {
      throw invalid();
    }
    if (flag === "--idempotency-key" && !IDEMPOTENCY_KEY_PATTERN.test(value)) {
      throw invalid();
    }
    result[flag] = value;
  }
  return result;
}

function parseCsvEnum<T extends string>(
  raw: string | undefined,
  allowed: readonly T[],
  invalid: (detail?: string) => Error,
): readonly T[] | undefined {
  if (raw === undefined) return undefined;
  const parts = raw.split(",");
  const unique: T[] = [];
  for (const part of parts) {
    if (!(allowed as readonly string[]).includes(part)) throw invalid();
    if (!unique.includes(part as T)) unique.push(part as T);
  }
  return unique;
}

function parseOptionalEnv(
  raw: string | undefined,
  invalid: (detail?: string) => Error,
): TelemetryEnvironment | undefined {
  if (raw === undefined) return undefined;
  if (!(TELEMETRY_ENVIRONMENTS as readonly string[]).includes(raw)) throw invalid();
  return raw as TelemetryEnvironment;
}

export function parseTelemetryRequest(
  rawValues: readonly string[],
  flags: {
    readonly stdin: boolean;
    readonly yes: boolean;
    readonly wait: boolean;
    readonly follow: boolean;
    readonly dryRun: boolean;
    readonly revoke: boolean;
  },
  invalid: (detail?: string) => Error,
): TelemetryCliRequest {
  if (flags.yes || flags.wait || flags.follow || flags.dryRun || flags.revoke) {
    throw invalid();
  }
  const values = [...rawValues];
  const sub = values.shift();

  if (sub === "events" || sub === "tail") {
    if (flags.stdin) throw invalid();
    const opts = parseOptions(
      values,
      sub === "events"
        ? ["--project", "--environment", "--type", "--cursor", "--limit"]
        : ["--project", "--environment", "--type"],
      invalid,
    );
    const projectId = opts["--project"];
    if (projectId === undefined || !ULID_PATTERN.test(projectId)) throw invalid();
    const environment = parseOptionalEnv(opts["--environment"], invalid);
    const types = parseCsvEnum(opts["--type"], TELEMETRY_EVENT_TYPES, invalid);
    if (sub === "tail") {
      return {
        label: "telemetry tail",
        action: "tail",
        projectId,
        ...(environment === undefined ? {} : { environment }),
        ...(types === undefined ? {} : { types }),
      };
    }
    const cursor = opts["--cursor"];
    if (cursor !== undefined && cursor.length > 2048) throw invalid();
    let limit = TELEMETRY_EVENT_LIMIT_DEFAULT;
    if (opts["--limit"] !== undefined) {
      if (!/^\d+$/u.test(opts["--limit"])) throw invalid();
      limit = Number.parseInt(opts["--limit"], 10);
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > TELEMETRY_EVENT_LIMIT_MAX) {
        throw invalid();
      }
    }
    return {
      label: "telemetry events",
      action: "events",
      projectId,
      ...(environment === undefined ? {} : { environment }),
      ...(types === undefined ? {} : { types }),
      ...(cursor === undefined ? {} : { cursor }),
      limit,
    };
  }

  if (sub === "sinks") {
    const op = values.shift();
    if (op === "list") {
      if (flags.stdin) throw invalid();
      const opts = parseOptions(values, ["--project", "--environment"], invalid);
      const projectId = opts["--project"];
      if (projectId === undefined || !ULID_PATTERN.test(projectId)) throw invalid();
      const environment = parseOptionalEnv(opts["--environment"], invalid);
      return {
        label: "telemetry sinks list",
        action: "sinks-list",
        projectId,
        ...(environment === undefined ? {} : { environment }),
      };
    }
    if (op === "delete" || op === "test") {
      if (flags.stdin) throw invalid();
      const name = values.shift();
      if (!isTelemetrySinkName(name)) throw invalid();
      const opts = parseOptions(values, ["--project", "--environment"], invalid);
      const projectId = opts["--project"];
      const environment = parseOptionalEnv(opts["--environment"], invalid);
      if (projectId === undefined || !ULID_PATTERN.test(projectId) || environment === undefined) {
        throw invalid();
      }
      return op === "delete"
        ? { label: "telemetry sinks delete", action: "sinks-delete", projectId, environment, name }
        : { label: "telemetry sinks test", action: "sinks-test", projectId, environment, name };
    }
    if (op === "set") {
      if (values.includes("--auth-token") || values.some((v) => v.startsWith("--auth-token="))) {
        throw invalid(
          "Raw --auth-token arguments are not accepted; use --auth-token-stdin or --auth-file instead.",
        );
      }
      const name = values.shift();
      if (!isTelemetrySinkName(name)) throw invalid();
      const tokenStdinIndex = values.indexOf("--auth-token-stdin");
      let authTokenStdin = flags.stdin;
      if (tokenStdinIndex >= 0) {
        if (values.indexOf("--auth-token-stdin", tokenStdinIndex + 1) >= 0) throw invalid();
        values.splice(tokenStdinIndex, 1);
        authTokenStdin = true;
      }
      const opts = parseOptions(
        values,
        [
          "--project",
          "--environment",
          "--format",
          "--url",
          "--categories",
          "--auth-scheme",
          "--auth-file",
          "--dataset",
          "--enabled",
          "--idempotency-key",
        ],
        invalid,
      );
      const projectId = opts["--project"];
      const environment = parseOptionalEnv(opts["--environment"], invalid);
      const format = opts["--format"];
      const url = opts["--url"];
      const idempotencyKey = opts["--idempotency-key"];
      const authFile = opts["--auth-file"];
      if (
        projectId === undefined ||
        !ULID_PATTERN.test(projectId) ||
        environment === undefined ||
        format === undefined ||
        !(TELEMETRY_FORMATS as readonly string[]).includes(format) ||
        url === undefined ||
        idempotencyKey === undefined
      ) {
        throw invalid();
      }
      try {
        validatePublicTelemetryUrl(url);
      } catch {
        throw invalid();
      }
      if (authTokenStdin && authFile !== undefined) throw invalid();
      const authScheme = (opts["--auth-scheme"] ?? "none") as TelemetryAuthScheme;
      if (!(TELEMETRY_AUTH_SCHEMES as readonly string[]).includes(authScheme)) throw invalid();
      const hasTokenSource = authTokenStdin || authFile !== undefined;
      if (authScheme === "none" && hasTokenSource) throw invalid();
      if (authScheme !== "none" && !hasTokenSource) throw invalid();
      const eventCategories = parseCsvEnum(
        opts["--categories"],
        TELEMETRY_EVENT_CATEGORIES,
        invalid,
      );
      const dataset = opts["--dataset"];
      if (dataset !== undefined && !isTelemetryDataset(dataset)) throw invalid();
      const rawEnabled = opts["--enabled"];
      if (rawEnabled !== undefined && rawEnabled !== "true" && rawEnabled !== "false") {
        throw invalid();
      }
      return {
        label: "telemetry sinks set",
        action: "sinks-set",
        projectId,
        environment,
        name,
        format: format as TelemetryFormat,
        url,
        ...(eventCategories === undefined ? {} : { eventCategories }),
        authScheme,
        authTokenStdin,
        ...(authFile === undefined ? {} : { authFile }),
        ...(dataset === undefined ? {} : { dataset }),
        ...(rawEnabled === undefined ? {} : { enabled: rawEnabled === "true" }),
        idempotencyKey,
      };
    }
  }

  if (sub === "monitor") {
    if (flags.stdin) throw invalid();
    const op = values.shift();
    if (op === "get") {
      const opts = parseOptions(values, ["--project"], invalid);
      const projectId = opts["--project"];
      if (projectId === undefined || !ULID_PATTERN.test(projectId)) throw invalid();
      return { label: "telemetry monitor get", action: "monitor-get", projectId };
    }
    if (op === "set") {
      const opts = parseOptions(
        values,
        ["--project", "--enabled", "--interval", "--path"],
        invalid,
      );
      const projectId = opts["--project"];
      const rawEnabled = opts["--enabled"];
      if (
        projectId === undefined ||
        !ULID_PATTERN.test(projectId) ||
        (rawEnabled !== "true" && rawEnabled !== "false")
      ) {
        throw invalid();
      }
      let intervalMinutes: TelemetryMonitorIntervalMinutes | undefined;
      if (opts["--interval"] !== undefined) {
        if (!/^\d+$/u.test(opts["--interval"])) throw invalid();
        const parsed = Number.parseInt(opts["--interval"], 10);
        if (!(TELEMETRY_MONITOR_INTERVALS as readonly number[]).includes(parsed)) throw invalid();
        intervalMinutes = parsed as TelemetryMonitorIntervalMinutes;
      }
      let path: string | undefined;
      if (opts["--path"] !== undefined) {
        try {
          path = normalizeTelemetryMonitorPath(opts["--path"]);
        } catch {
          throw invalid();
        }
      }
      return {
        label: "telemetry monitor set",
        action: "monitor-set",
        projectId,
        enabled: rawEnabled === "true",
        ...(intervalMinutes === undefined ? {} : { intervalMinutes }),
        ...(path === undefined ? {} : { path }),
      };
    }
  }

  throw invalid();
}

async function readAuthTokenFile(filePath: string): Promise<string> {
  const noFollow = "O_NOFOLLOW" in fsConstants ? fsConstants.O_NOFOLLOW : 0;
  const handle = await open(filePath, fsConstants.O_RDONLY | noFollow);
  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      throw new TelemetryAuthInputError("Telemetry auth file must be a regular file.");
    }
    const raw = (await handle.readFile("utf8")).replace(/\r?\n$/u, "");
    const bytes = new TextEncoder().encode(raw);
    if (bytes.byteLength === 0 || bytes.byteLength > TELEMETRY_AUTH_TOKEN_MAX_LENGTH) {
      throw new TelemetryAuthInputError(
        `Telemetry auth token must be non-empty UTF-8 of at most ${TELEMETRY_AUTH_TOKEN_MAX_LENGTH} bytes.`,
      );
    }
    return raw;
  } finally {
    await handle.close();
  }
}

function isCursorExpiredError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { readonly code?: unknown }).code === "cursor_expired"
  );
}

export async function runTelemetryRequest(
  request: TelemetryCliRequest,
  api: TelemetryCliApi,
  deps: {
    readonly signal: AbortSignal;
    readonly readStdin: (signal: AbortSignal) => Promise<string>;
    readonly writeLine?: (line: string) => void;
    readonly pollIntervalMs?: number;
    readonly sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
  },
): Promise<Readonly<Record<string, unknown>>> {
  switch (request.action) {
    case "events": {
      const page = await api.listTelemetryEvents({
        projectId: request.projectId,
        ...(request.environment === undefined ? {} : { environment: request.environment }),
        ...(request.types === undefined ? {} : { types: request.types }),
        ...(request.cursor === undefined ? {} : { cursor: request.cursor }),
        limit: request.limit,
      });
      return {
        status: "listed",
        events: page.items,
        has_more: page.has_more,
        ...(page.next_cursor === undefined ? {} : { next_cursor: page.next_cursor }),
      };
    }
    case "tail": {
      const seen = new Set<string>();
      let cursor: string | undefined;
      let total = 0;
      const pollMs = deps.pollIntervalMs ?? 2_000;
      const sleep =
        deps.sleep ??
        ((ms: number, abort: AbortSignal) =>
          new Promise<void>((resolve) => {
            if (abort.aborted) {
              resolve();
              return;
            }
            const timer = setTimeout(() => {
              abort.removeEventListener("abort", onAbort);
              resolve();
            }, ms);
            const onAbort = () => {
              clearTimeout(timer);
              resolve();
            };
            abort.addEventListener("abort", onAbort, { once: true });
          }));
      while (!deps.signal.aborted) {
        let page: TelemetryEventPage;
        try {
          page = await api.listTelemetryEvents({
            projectId: request.projectId,
            ...(request.environment === undefined ? {} : { environment: request.environment }),
            ...(request.types === undefined ? {} : { types: request.types }),
            ...(cursor === undefined ? {} : { cursor }),
            limit: TELEMETRY_EVENT_LIMIT_MAX,
          });
        } catch (error) {
          if (isCursorExpiredError(error)) {
            cursor = undefined;
            continue;
          }
          throw error;
        }
        const ordered = cursor === undefined ? [...page.items].reverse() : page.items;
        for (const item of ordered) {
          if (seen.has(item.id)) continue;
          seen.add(item.id);
          deps.writeLine?.(`${JSON.stringify(item)}\n`);
          total += 1;
        }
        if (page.next_cursor !== undefined) cursor = page.next_cursor;
        if (deps.signal.aborted) break;
        if (!page.has_more) await sleep(pollMs, deps.signal);
      }
      return {
        status: "completed",
        event_count: total,
        followed: true,
        ...(cursor === undefined ? {} : { cursor }),
      };
    }
    case "sinks-list": {
      const page = await api.listTelemetrySinks({
        projectId: request.projectId,
        ...(request.environment === undefined ? {} : { environment: request.environment }),
      });
      return { status: "listed", sinks: page.items };
    }
    case "sinks-set": {
      let authToken: string | undefined;
      if (request.authScheme !== "none") {
        if (request.authTokenStdin) {
          const raw = (await deps.readStdin(deps.signal)).replace(/\r?\n$/u, "");
          const bytes = new TextEncoder().encode(raw);
          if (bytes.byteLength === 0 || bytes.byteLength > TELEMETRY_AUTH_TOKEN_MAX_LENGTH) {
            throw new TelemetryAuthInputError(
              `Telemetry auth token must be non-empty UTF-8 of at most ${TELEMETRY_AUTH_TOKEN_MAX_LENGTH} bytes.`,
            );
          }
          authToken = raw;
        } else if (request.authFile !== undefined) {
          authToken = await readAuthTokenFile(request.authFile);
        }
      }
      const response = await api.putTelemetrySink({
        projectId: request.projectId,
        environment: request.environment,
        name: request.name,
        idempotencyKey: request.idempotencyKey,
        request: {
          format: request.format,
          url: request.url,
          auth_scheme: request.authScheme,
          ...(request.eventCategories === undefined
            ? {}
            : { event_categories: [...request.eventCategories] }),
          ...(authToken === undefined ? {} : { auth_token: authToken }),
          ...(request.dataset === undefined ? {} : { dataset: request.dataset }),
          ...(request.enabled === undefined ? {} : { enabled: request.enabled }),
        },
      });
      return {
        status: "succeeded",
        sink: response.sink,
        ...(response.signing_secret === undefined
          ? {}
          : { signing_secret: response.signing_secret }),
      };
    }
    case "sinks-delete": {
      const deleted = await api.deleteTelemetrySink({
        projectId: request.projectId,
        environment: request.environment,
        name: request.name,
      });
      return { status: "succeeded", ...deleted };
    }
    case "sinks-test": {
      const result = await api.testTelemetrySink({
        projectId: request.projectId,
        environment: request.environment,
        name: request.name,
      });
      return { status: "succeeded", test: result };
    }
    case "monitor-get": {
      const monitor = await api.getTelemetryMonitor({ projectId: request.projectId });
      return { status: "read", monitor };
    }
    case "monitor-set": {
      const monitor = await api.putTelemetryMonitor({
        projectId: request.projectId,
        enabled: request.enabled,
        ...(request.intervalMinutes === undefined
          ? {}
          : { intervalMinutes: request.intervalMinutes }),
        ...(request.path === undefined ? {} : { path: request.path }),
      });
      return { status: "succeeded", monitor };
    }
  }
}
