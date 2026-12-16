/**
 * Shared outbound telemetry contracts, validation rules, and opaque pull-cursor helpers.
 */

export const TELEMETRY_ENVIRONMENTS = ["dev", "prod"] as const;
export type TelemetryEnvironment = (typeof TELEMETRY_ENVIRONMENTS)[number];

export const TELEMETRY_FORMATS = ["webhook", "otlp_http"] as const;
export type TelemetryFormat = (typeof TELEMETRY_FORMATS)[number];

export const TELEMETRY_EVENT_CATEGORIES = [
  "diagnostics",
  "deployments",
  "operations",
  "availability",
] as const;
export type TelemetryEventCategory = (typeof TELEMETRY_EVENT_CATEGORIES)[number];

export const TELEMETRY_EVENT_TYPES = [
  "diagnostic.recorded",
  "deployment.live",
  "deployment.failed",
  "deployment.rolled_back",
  "operation.failed",
  "service.down",
  "service.degraded",
  "service.recovered",
] as const;
export type TelemetryEventType = (typeof TELEMETRY_EVENT_TYPES)[number];

export const TELEMETRY_AUTH_SCHEMES = [
  "none",
  "bearer",
  "basic",
  "dd_api_key",
  "honeycomb_team",
  "x_api_key",
] as const;
export type TelemetryAuthScheme = (typeof TELEMETRY_AUTH_SCHEMES)[number];

export const TELEMETRY_MONITOR_STATES = ["unknown", "healthy", "degraded", "down"] as const;
export type TelemetryMonitorState = (typeof TELEMETRY_MONITOR_STATES)[number];

export const TELEMETRY_MONITOR_INTERVALS = [1, 5, 15] as const;
export type TelemetryMonitorIntervalMinutes = (typeof TELEMETRY_MONITOR_INTERVALS)[number];

export const TELEMETRY_SINK_LIMIT = 3;
export const TELEMETRY_EVENT_LIMIT_DEFAULT = 50;
export const TELEMETRY_EVENT_LIMIT_MAX = 100;
export const TELEMETRY_URL_MAX_LENGTH = 2048;
export const TELEMETRY_AUTH_TOKEN_MAX_LENGTH = 4096;
export const TELEMETRY_MONITOR_PATH_MAX_LENGTH = 256;
export const TELEMETRY_MONITOR_DEGRADED_THRESHOLD_MS = 2000;

export const TELEMETRY_SINK_NAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/u;
export const TELEMETRY_DATASET_PATTERN = /^[A-Za-z0-9._-]{1,128}$/u;
export const TELEMETRY_EXCEPTION_CLASS_PATTERN = /^[A-Za-z0-9_.$]{1,128}$/u;

export const TELEMETRY_AUTH_HEADER_FOR_SCHEME: Readonly<
  Record<Exclude<TelemetryAuthScheme, "none">, { header: string; prefix: string }>
> = {
  bearer: { header: "authorization", prefix: "Bearer " },
  basic: { header: "authorization", prefix: "Basic " },
  dd_api_key: { header: "dd-api-key", prefix: "" },
  honeycomb_team: { header: "x-honeycomb-team", prefix: "" },
  x_api_key: { header: "x-api-key", prefix: "" },
};

const RESERVED_OR_PLATFORM_SUFFIX =
  /(?:^|\.)(?:local|internal|localhost|test|invalid|home\.arpa|workers\.dev|pages\.dev|ohmyho\.st|omh\.st)$/u;
const DNS_HOST_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;

/** Parse strict dotted-quad IPv4 (no leading zeros, no hex). */
export function parseIpv4Octets(value: string): readonly [number, number, number, number] | null {
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^(?:0|[1-9][0-9]{0,2})$/u.test(part)) return null;
    const n = Number(part);
    if (!Number.isSafeInteger(n) || n < 0 || n > 255) return null;
    octets.push(n);
  }
  return octets as unknown as readonly [number, number, number, number];
}

/** Parse IPv6 address (including :: compression and embedded IPv4) into 8 16-bit hextets. */
export function parseIpv6Hextets(value: string): readonly number[] | null {
  if (value.length === 0 || value.includes("%") || value.includes("[") || value.includes("]")) {
    return null;
  }
  const doubleColonParts = value.split("::");
  if (doubleColonParts.length > 2) return null;

  const parseSide = (side: string): number[] | null => {
    if (side === "") return [];
    const tokens = side.split(":");
    const hextets: number[] = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i] as string;
      if (token.includes(".")) {
        if (i !== tokens.length - 1) return null;
        const v4 = parseIpv4Octets(token);
        if (v4 === null) return null;
        hextets.push((v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/iu.test(token)) return null;
        hextets.push(Number.parseInt(token, 16));
      }
    }
    return hextets;
  };

  if (doubleColonParts.length === 1) {
    const groups = parseSide(doubleColonParts[0] as string);
    return groups !== null && groups.length === 8 ? groups : null;
  }
  const left = parseSide(doubleColonParts[0] as string);
  const right = parseSide(doubleColonParts[1] as string);
  if (left === null || right === null) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;
  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

/** Returns true only when `address` is a globally routable public IPv4 or IPv6 unicast address. */
export function isPublicIpAddress(address: string): boolean {
  const v4 = parseIpv4Octets(address);
  if (v4 !== null) {
    const [a, b, c] = v4;
    if (
      a === 0 ||
      a === 10 ||
      (a === 100 && b >= 64 && b <= 127) ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) ||
      (a === 192 && b === 88 && c === 99) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 198 && b === 51 && c === 100) ||
      (a === 203 && b === 0 && c === 113) ||
      a >= 224
    ) {
      return false;
    }
    return true;
  }

  const v6 = parseIpv6Hextets(address);
  if (v6 === null) return false;
  const [h0, h1, h2] = v6 as [number, number, number, ...number[]];
  // Only global unicast 2000::/3, excluding Teredo, BMWG, ORCHID(v2), 6to4, and documentation prefixes.
  if ((h0 & 0xe000) !== 0x2000) return false;
  if (h0 === 0x2001) {
    if (h1 === 0x0000) return false;
    if (h1 === 0x0002 && h2 === 0x0000) return false;
    if ((h1 & 0xfff0) === 0x0010 || (h1 & 0xfff0) === 0x0020) return false;
    if (h1 === 0x0db8) return false;
  }
  if (h0 === 0x2002) return false;
  if (h0 === 0x3fff && (h1 & 0xf000) === 0x0000) return false;
  return true;
}

/** Validate a public HTTPS outbound telemetry destination URL (port 443, no IP literal, no reserved/platform hosts). */
export function validatePublicTelemetryUrl(value: unknown): URL {
  if (typeof value !== "string" || value.length === 0 || value.length > TELEMETRY_URL_MAX_LENGTH) {
    throw new TypeError("Invalid telemetry destination URL");
  }
  if (!/^https:\/\/[^/?#\\\s@]+(?=[/?#]|$)/iu.test(value)) {
    throw new TypeError("Invalid telemetry destination URL");
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError("Invalid telemetry destination URL");
  }
  const host = url.hostname.toLowerCase();
  if (
    url.protocol !== "https:" ||
    url.port !== "" ||
    url.username !== "" ||
    url.password !== "" ||
    url.hash !== "" ||
    host.endsWith(".") ||
    host.length > 253 ||
    host.startsWith("[") ||
    parseIpv4Octets(host) !== null ||
    parseIpv6Hextets(host) !== null ||
    !DNS_HOST_PATTERN.test(host) ||
    RESERVED_OR_PLATFORM_SUFFIX.test(host)
  ) {
    throw new TypeError("Invalid telemetry destination URL");
  }
  return url;
}

/** Validate and normalize a monitor health-check relative path (e.g. `/` or `/health`). */
export function normalizeTelemetryMonitorPath(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > TELEMETRY_MONITOR_PATH_MAX_LENGTH ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\s\\#\p{Cc}]/u.test(value)
  ) {
    throw new TypeError("Invalid telemetry monitor path");
  }
  const pathOnly = value.split("?")[0] ?? value;
  if (pathOnly.split("/").some((segment) => segment === ".." || segment === ".")) {
    throw new TypeError("Invalid telemetry monitor path");
  }
  const url = new URL(value, "https://example.invalid");
  if (url.origin !== "https://example.invalid" || url.username !== "" || url.password !== "") {
    throw new TypeError("Invalid telemetry monitor path");
  }
  return `${url.pathname}${url.search}`;
}

export function isTelemetrySinkName(value: unknown): value is string {
  return typeof value === "string" && TELEMETRY_SINK_NAME_PATTERN.test(value);
}

export function isTelemetryDataset(value: unknown): value is string {
  return typeof value === "string" && TELEMETRY_DATASET_PATTERN.test(value);
}

export function telemetryCategoryOfEventType(type: TelemetryEventType): TelemetryEventCategory {
  if (type === "diagnostic.recorded") return "diagnostics";
  if (
    type === "deployment.live" ||
    type === "deployment.failed" ||
    type === "deployment.rolled_back"
  ) {
    return "deployments";
  }
  if (type === "operation.failed") return "operations";
  return "availability";
}

export interface TelemetryEventRecord {
  readonly id: string;
  readonly type: TelemetryEventType;
  readonly category: TelemetryEventCategory;
  readonly timestamp: string;
  readonly project_id: string;
  readonly environment: TelemetryEnvironment;
  readonly deployment_id?: string;
  readonly incident_id?: string;
  readonly data: Readonly<Record<string, unknown>>;
}

export interface TelemetrySinkSummary {
  readonly id: string;
  readonly name: string;
  readonly environment: TelemetryEnvironment;
  readonly format: TelemetryFormat;
  readonly url: string;
  readonly event_categories: readonly TelemetryEventCategory[];
  readonly auth_scheme: TelemetryAuthScheme;
  readonly dataset?: string;
  readonly enabled: boolean;
  readonly generation: number;
  readonly paused_reason?: string;
  readonly consecutive_failures: number;
  readonly last_delivered_at?: string;
  readonly last_status_code?: number;
  readonly last_error_code?: string;
  readonly dropped_count: number;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface TelemetryMonitorSummary {
  readonly environment: "prod";
  readonly enabled: boolean;
  readonly interval_minutes: TelemetryMonitorIntervalMinutes;
  readonly path: string;
  readonly state: TelemetryMonitorState;
  readonly incident_id?: string;
  readonly consecutive_failures: number;
  readonly consecutive_slow: number;
  readonly last_checked_at?: string;
  readonly last_status_code?: number;
  readonly last_latency_ms?: number;
  readonly last_reason?: string;
  readonly updated_at: string;
}

/** Deterministic non-secret filter fingerprint bound to opaque pull cursors. */
export function telemetryCursorFilterHash(input: {
  readonly projectId: string;
  readonly environment?: TelemetryEnvironment;
  readonly types?: readonly TelemetryEventType[];
}): string {
  const canonical = `${input.projectId}|${input.environment ?? "*"}|${[...(input.types ?? [])].sort().join(",")}`;
  let hash = 2166136261;
  for (let i = 0; i < canonical.length; i += 1) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

/** Encode an opaque pull cursor so callers cannot inspect global platform sequence numbers. */
export function encodeTelemetryCursor(seq: number, filterHash: string): string {
  const raw = JSON.stringify({ v: 1, s: seq, h: filterHash });
  const bytes = new TextEncoder().encode(raw);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
}

/** Decode and verify an opaque pull cursor against the active query filter hash. */
export function decodeTelemetryCursor(cursor: string, expectedFilterHash: string): number | null {
  if (typeof cursor !== "string" || cursor.length === 0 || cursor.length > 256) return null;
  if (!/^[A-Za-z0-9_-]+$/u.test(cursor)) return null;
  try {
    const padded = cursor
      .replaceAll("-", "+")
      .replaceAll("_", "/")
      .padEnd(cursor.length + ((4 - (cursor.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as {
      v?: unknown;
      s?: unknown;
      h?: unknown;
    };
    if (
      parsed.v !== 1 ||
      typeof parsed.s !== "number" ||
      !Number.isSafeInteger(parsed.s) ||
      parsed.s < 0 ||
      parsed.h !== expectedFilterHash
    ) {
      return null;
    }
    return parsed.s;
  } catch {
    return null;
  }
}
