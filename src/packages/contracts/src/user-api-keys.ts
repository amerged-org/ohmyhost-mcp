export interface UserApiKey {
  id: string;
  organization_id: string;
  name: string;
  obfuscated_value: string;
  permissions: string[];
  expires_at: string | null;
  created_at: string;
  last_used_at: string | null;
}
export interface UserApiKeyCreation {
  request_id: string;
  replayed: boolean;
  key: UserApiKey;
  value: string | null;
}
export interface UserApiKeyPage {
  data: UserApiKey[];
  next_cursor: string | null;
}
export const USER_API_KEY_ID = /^api_key_[A-Za-z0-9_]{1,120}$/u;
/**
 * The closed product-permission set grantable to a user API token (`AUTHORIZATION_ACTIONS` without
 * `api-keys:manage`). Callers may omit `permissions` for this full default set or request any
 * non-empty unique subset to narrow a token (for example `["runtime:use"]` for local development).
 */
export const USER_API_KEY_PERMISSIONS: readonly string[] = Object.freeze([
  "feedback:create",
  "credits:read",
  "billing:manage",
  "projects:create",
  "projects:read",
  "projects:write",
  "projects:dev-access",
  "projects:rollback-plan",
  "projects:rollback",
  "projects:promote-plan",
  "projects:promote",
  "projects:delete-plan",
  "projects:delete",
  "sources:link",
  "sources:read",
  "deployments:plan",
  "deployments:create",
  "deployments:read",
  "operations:read",
  "operations:reconcile",
  "logs:read",
  "integrations:read",
  "integrations:manage",
  "auth:read",
  "auth:manage",
  "secrets:read",
  "secrets:write",
  "secrets:delete",
  "audit:read",
  "mail-domains:read",
  "mail-domains:use",
  "mail-domains:admin",
  "runtime:use",
]);
const USER_API_KEY_PERMISSION_SET = new Set(USER_API_KEY_PERMISSIONS);

export function normalizeRequestedUserApiKeyPermissions(
  value: unknown,
): readonly string[] | undefined {
  if (value === undefined) return undefined;
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > USER_API_KEY_PERMISSIONS.length
  ) {
    throw new TypeError("Invalid user key permissions");
  }
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string" || !USER_API_KEY_PERMISSION_SET.has(item) || seen.has(item)) {
      throw new TypeError("Invalid user key permissions");
    }
    seen.add(item);
  }
  return Object.freeze(USER_API_KEY_PERMISSIONS.filter((permission) => seen.has(permission)));
}
const EXPIRY_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(?:(Z)|([+-])(\d{2}):(\d{2}))$/u;

function utcInstant(year: number, month: number, day: number, ...time: number[]): number {
  // `Date.UTC` maps the years 0 to 99 to 1900 to 1999; the full-year setter does not.
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  date.setUTCHours(time[0] ?? 0, time[1] ?? 0, time[2] ?? 0, time[3] ?? 0);
  return date.getTime();
}

/**
 * Parses a requested user-key deadline: an RFC 3339 instant with an explicit `Z` or numeric UTC offset (a local
 * time without one is ambiguous and refused). Returns the same instant as a UTC ISO string with milliseconds,
 * the one form that is stored, compared and sent to the provider. Impossible calendar dates and instants that
 * a four-digit UTC year cannot represent are refused; whether the instant lies in the future is the caller's
 * decision, made against its own clock.
 */
export function parseUserApiKeyExpiry(value: unknown): string {
  const match = typeof value === "string" ? EXPIRY_PATTERN.exec(value) : null;
  if (!match) throw new TypeError("Invalid user key expiry");
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const offsetHours = Number(match[10] ?? 0),
    offsetMinutes = Number(match[11] ?? 0);
  const daysInMonth = new Date(utcInstant(year, month, 0)).getUTCDate();
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHours > 23 ||
    offsetMinutes > 59
  )
    throw new TypeError("Invalid user key expiry");
  const offset = (match[9] === "-" ? -1 : 1) * (offsetHours * 60 + offsetMinutes) * 60_000;
  const millis = Number((match[7] ?? "").padEnd(3, "0") || 0);
  const instant = utcInstant(year, month - 1, day, hour, minute, second, millis) - offset;
  const iso = Number.isFinite(instant) ? new Date(instant).toISOString() : "";
  // Years outside 0000 to 9999 print with a sign and six digits.
  if (!/^\d{4}-/u.test(iso)) throw new TypeError("Invalid user key expiry");
  return iso;
}

const ulid = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/u;

function object(value: unknown, fields: string): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).sort().join(",") !== fields.split(",").sort().join(",")
  )
    throw new TypeError("Invalid user key response");
  return value as Record<string, unknown>;
}
function date(value: unknown): boolean {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}
export function parseUserApiKey(value: unknown): UserApiKey {
  const v = object(
    value,
    "id,organization_id,name,obfuscated_value,permissions,expires_at,created_at,last_used_at",
  );
  if (
    typeof v["id"] !== "string" ||
    !USER_API_KEY_ID.test(v["id"]) ||
    typeof v["organization_id"] !== "string" ||
    !ulid.test(v["organization_id"]) ||
    typeof v["name"] !== "string" ||
    v["name"].trim() !== v["name"] ||
    v["name"].length < 1 ||
    v["name"].length > 128 ||
    /\p{Cc}/u.test(v["name"]) ||
    typeof v["obfuscated_value"] !== "string" ||
    !/^sk_(?:\.\.\.|…)[A-Za-z0-9_-]{1,12}$/u.test(v["obfuscated_value"]) ||
    !Array.isArray(v["permissions"]) ||
    v["permissions"].length > 100 ||
    new Set(v["permissions"]).size !== v["permissions"].length ||
    v["permissions"].some(
      (p: unknown) => typeof p !== "string" || !/^[A-Za-z0-9_.*:-]{1,128}$/u.test(p),
    ) ||
    !date(v["created_at"]) ||
    (v["expires_at"] !== null && !date(v["expires_at"])) ||
    (v["last_used_at"] !== null && !date(v["last_used_at"]))
  )
    throw new TypeError("Invalid user key metadata");
  return v as unknown as UserApiKey;
}
export function parseUserApiKeyCreation(value: unknown): UserApiKeyCreation {
  const v = object(value, "request_id,replayed,key,value");
  if (
    typeof v["request_id"] !== "string" ||
    !ulid.test(v["request_id"]) ||
    typeof v["replayed"] !== "boolean" ||
    (v["replayed"]
      ? v["value"] !== null
      : typeof v["value"] !== "string" || !/^sk_[A-Za-z0-9_-]{20,128}$/u.test(v["value"]))
  )
    throw new TypeError("Invalid user key creation");
  parseUserApiKey(v["key"]);
  return v as unknown as UserApiKeyCreation;
}
export function parseUserApiKeyPage(value: unknown): UserApiKeyPage {
  const v = object(value, "data,next_cursor");
  if (
    !Array.isArray(v["data"]) ||
    v["data"].length > 20 ||
    (v["next_cursor"] !== null &&
      (typeof v["next_cursor"] !== "string" || !USER_API_KEY_ID.test(v["next_cursor"])))
  )
    throw new TypeError("Invalid user key page");
  const keys = v["data"].map(parseUserApiKey);
  if (new Set(keys.map((key) => key.id)).size !== keys.length)
    throw new TypeError("Duplicate user keys");
  return v as unknown as UserApiKeyPage;
}
