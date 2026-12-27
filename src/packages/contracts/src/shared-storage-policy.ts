import {
  SHARED_ROLE_NAME,
  SHARED_STORAGE_OPERATIONS,
  type SharedStorageOperation,
  type SharedStoragePolicy,
  type SharedStoragePrefixRule,
  type SharedSubject,
  type SharedSubjectSource,
} from "./shared-backends.js";

/** Stands for the verified end user, as one whole path segment. */
export const SHARED_STORAGE_SUBJECT = "{subject}";
export const SHARED_STORAGE_MAX_RULES = 32;
const MAX_ROLES = 16;
const MAX_KEY_BYTES = 512;
/** The grammar of a customer file key. A leading `_` or `.` stays reserved for the platform. */
const SEGMENT = /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,126}[A-Za-z0-9])?$/u;
const ENCODED = "x-";

export type SharedStoragePolicyErrorCode =
  | "shared_storage_policy_invalid"
  | "shared_storage_prefix_invalid"
  | "shared_storage_operation_invalid"
  | "shared_storage_role_invalid"
  | "shared_storage_subject_unverified"
  | "shared_storage_policy_overlap";

export class SharedStoragePolicyError extends Error {
  public constructor(
    public readonly code: SharedStoragePolicyErrorCode,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = "SharedStoragePolicyError";
  }
}

/**
 * Reads an owner's policy into its one canonical form, so that equal rights have equal digests. A folder per user
 * (`{subject}`) and a role both need a user the host itself verified: a consumer's own claim about its user could
 * otherwise open the files of everybody else.
 */
export function parseSharedStoragePolicy(
  value: unknown,
  subjectSource: SharedSubjectSource,
): SharedStoragePolicy {
  const document = fields(value, ["prefixes"], []);
  const input = document["prefixes"];
  if (!Array.isArray(input) || input.length === 0 || input.length > SHARED_STORAGE_MAX_RULES)
    throw new SharedStoragePolicyError(
      "shared_storage_policy_invalid",
      `prefixes needs 1 to ${String(SHARED_STORAGE_MAX_RULES)} rules`,
    );
  const prefixes = input.map((rule) => parseRule(rule, subjectSource));
  for (const broad of prefixes) for (const narrow of prefixes) refuseVoidedLimit(broad, narrow);
  return Object.freeze({ prefixes: Object.freeze(prefixes) });
}

function parseRule(value: unknown, source: SharedSubjectSource): SharedStoragePrefixRule {
  const rule = fields(value, ["prefix", "operations"], ["required_roles"]);
  const prefix = rule["prefix"];
  if (typeof prefix !== "string" || !prefix.endsWith("/") || byteLength(prefix) >= MAX_KEY_BYTES)
    throw new SharedStoragePolicyError(
      "shared_storage_prefix_invalid",
      "a prefix is a whole folder path that ends in /",
    );
  const segments = prefix.slice(0, -1).split("/");
  const subjects = segments.filter((segment) => segment === SHARED_STORAGE_SUBJECT).length;
  if (
    subjects > 1 ||
    segments.some((segment) => segment !== SHARED_STORAGE_SUBJECT && !SEGMENT.test(segment))
  )
    throw new SharedStoragePolicyError(
      "shared_storage_prefix_invalid",
      "use letters, digits, '.', '_' and '-' in each folder name, and {subject} at most once as a whole name",
    );
  const operations = rule["operations"];
  if (
    !Array.isArray(operations) ||
    operations.length === 0 ||
    operations.some((name) => !(SHARED_STORAGE_OPERATIONS as readonly unknown[]).includes(name))
  )
    throw new SharedStoragePolicyError(
      "shared_storage_operation_invalid",
      `name at least one of ${SHARED_STORAGE_OPERATIONS.join(", ")}`,
    );
  const roles = rule["required_roles"];
  if (
    roles !== undefined &&
    (!Array.isArray(roles) ||
      roles.length === 0 ||
      roles.length > MAX_ROLES ||
      roles.some((role) => typeof role !== "string" || !SHARED_ROLE_NAME.test(role)))
  )
    throw new SharedStoragePolicyError(
      "shared_storage_role_invalid",
      "required_roles is omitted or names 1 to 16 roles",
    );
  if ((subjects > 0 || roles !== undefined) && source !== "shared_identity")
    throw new SharedStoragePolicyError(
      "shared_storage_subject_unverified",
      "{subject} and required_roles need the subject source shared_identity",
    );
  return Object.freeze({
    prefix,
    operations: Object.freeze(
      SHARED_STORAGE_OPERATIONS.filter((name) => operations.includes(name)),
    ),
    ...(roles === undefined
      ? {}
      : { required_roles: Object.freeze([...new Set(roles as string[])].sort()) }),
  });
}

/** A broad rule without the user or role limit of a narrower one would open what that limit protects. */
function refuseVoidedLimit(broad: SharedStoragePrefixRule, narrow: SharedStoragePrefixRule): void {
  if (
    broad === narrow ||
    broad.required_roles !== undefined ||
    !narrow.prefix.startsWith(broad.prefix) ||
    !broad.operations.some((operation) => narrow.operations.includes(operation))
  )
    return;
  const limitedByUser = needsSubject(narrow) && !needsSubject(broad);
  if (limitedByUser || narrow.required_roles !== undefined)
    throw new SharedStoragePolicyError(
      "shared_storage_policy_overlap",
      `${broad.prefix} would open ${narrow.prefix} without its user or role limit`,
    );
}

/**
 * The stored key of a request: every whole `{subject}` segment becomes the verified user's folder. Null when the key is
 * not a valid file key or names a user folder without a verified user.
 */
export function resolveSharedStorageKey(
  key: unknown,
  subject: SharedSubject | null,
): string | null {
  const resolved = substitute(key, subject);
  return resolved !== null &&
    byteLength(resolved) <= MAX_KEY_BYTES &&
    resolved.split("/").every((segment) => SEGMENT.test(segment))
    ? resolved
    : null;
}

/** Like a key, but the last segment may be empty or unfinished. */
export function resolveSharedStorageListPrefix(
  prefix: unknown,
  subject: SharedSubject | null,
): string | null {
  const resolved = substitute(prefix, subject);
  if (resolved === null || byteLength(resolved) > MAX_KEY_BYTES) return null;
  const segments = resolved.split("/");
  const last = segments.pop() ?? "";
  return segments.length > 0 &&
    segments.every((segment) => SEGMENT.test(segment)) &&
    /^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,127})?$/u.test(last)
    ? resolved
    : null;
}

/** Whether one rule names this operation for this exact stored key and this caller. */
export function sharedStorageAllows(
  policy: SharedStoragePolicy,
  operation: SharedStorageOperation,
  key: string,
  subject: SharedSubject | null,
): boolean {
  return policy.prefixes.some((rule) => {
    const prefix = grantedPrefix(rule, operation, subject);
    return prefix !== null && key.length > prefix.length && key.startsWith(prefix);
  });
}

/** A listing is answered only when all of it lies inside one granted folder. */
export function sharedStorageListAllowed(
  policy: SharedStoragePolicy,
  prefix: string,
  subject: SharedSubject | null,
): boolean {
  return policy.prefixes.some((rule) => {
    const granted = grantedPrefix(rule, "list", subject);
    return granted !== null && prefix.startsWith(granted);
  });
}

function grantedPrefix(
  rule: SharedStoragePrefixRule,
  operation: SharedStorageOperation,
  subject: SharedSubject | null,
): string | null {
  if (!rule.operations.includes(operation)) return null;
  const roles = rule.required_roles;
  if (
    roles !== undefined &&
    (subject?.verified !== true || !roles.some((role) => subject.roles.includes(role)))
  )
    return null;
  return substitute(rule.prefix, subject);
}

function substitute(value: unknown, subject: SharedSubject | null): string | null {
  if (typeof value !== "string") return null;
  if (!value.includes(SHARED_STORAGE_SUBJECT)) return value;
  const folder = subject?.verified === true ? subjectFolder(subject.subject) : null;
  return folder === null
    ? null
    : value
        .split("/")
        .map((segment) => (segment === SHARED_STORAGE_SUBJECT ? folder : segment))
        .join("/");
}

/**
 * One folder name per user ID. An ID that is already a plain name stays as it is; any other one is written as hex, and
 * so is an ID that looks like such a hex name, so two users never share a folder.
 */
function subjectFolder(subject: string): string | null {
  if (typeof subject !== "string" || subject === "" || !subject.isWellFormed()) return null;
  if (SEGMENT.test(subject) && !subject.startsWith(ENCODED)) return subject;
  const encoded = `${ENCODED}${Array.from(new TextEncoder().encode(subject), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")}`;
  return encoded.length <= 128 ? encoded : null;
}

const needsSubject = (rule: SharedStoragePrefixRule) =>
  rule.prefix.split("/").includes(SHARED_STORAGE_SUBJECT);

const byteLength = (value: string) => new TextEncoder().encode(value).byteLength;

function fields(
  value: unknown,
  required: readonly string[],
  optional: readonly string[],
): Record<string, unknown> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    required.some((name) => !Object.hasOwn(value, name)) ||
    Object.keys(value).some((name) => !required.includes(name) && !optional.includes(name))
  )
    throw new SharedStoragePolicyError(
      "shared_storage_policy_invalid",
      `expected ${required.join(", ")}${optional.length > 0 ? ` and optionally ${optional.join(", ")}` : ""}`,
    );
  return value as Record<string, unknown>;
}
