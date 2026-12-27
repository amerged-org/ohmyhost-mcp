import type { DatabaseEnvironment } from "./database-access.js";
import { isSharedBackendSchema } from "./database-data-grants.js";

export const DATABASE_RESET_MAX_PRESERVE_SCHEMAS = 16;

const RESERVED_SCHEMAS = new Set(["ohmyhost", "pgcf", "information_schema"]);
const SCHEMA_IDENTIFIER = /^[a-z_][a-z0-9_]{0,62}$/u;
const REQUEST_KEYS = new Set([
  "environment",
  "confirm_environment",
  "allow_shared",
  "clear_migration_ledger",
  "revoke_access",
  "delete_webhooks",
  "delete_schedules",
  "preserve_schemas",
]);
const RESULT_KEYS = [
  "environment",
  "data_mode",
  "reset_at",
  "dropped_schemas",
  "dropped_public_objects",
  "dropped_watches",
  "cleared_migrations",
  "revoked_access_count",
  "deleted_webhooks",
  "deleted_schedules",
  "preserved_schemas",
] as const;

export interface ProjectDatabaseResetRequest {
  readonly environment: DatabaseEnvironment;
  readonly confirm_environment: DatabaseEnvironment;
  readonly allow_shared: boolean;
  readonly clear_migration_ledger: boolean;
  readonly revoke_access: boolean;
  readonly delete_webhooks: boolean;
  readonly delete_schedules: boolean;
  readonly preserve_schemas: readonly string[];
}

export interface ProjectDatabaseResetResult {
  readonly environment: DatabaseEnvironment;
  readonly data_mode: "shared" | "isolated";
  readonly reset_at: string;
  readonly dropped_schemas: readonly string[];
  readonly dropped_public_objects: number;
  readonly dropped_watches: number;
  readonly cleared_migrations: number;
  readonly revoked_access_count: number;
  readonly deleted_webhooks: number;
  readonly deleted_schedules: number;
  readonly preserved_schemas: readonly string[];
}

export function isValidDatabaseResetPreserveSchema(schema: unknown): schema is string {
  return (
    typeof schema === "string" &&
    SCHEMA_IDENTIFIER.test(schema) &&
    !RESERVED_SCHEMAS.has(schema) &&
    !schema.startsWith("pg_") &&
    !schema.startsWith("omh_auth_") &&
    !isSharedBackendSchema(schema)
  );
}

export function parseProjectDatabaseResetRequest(value: unknown): ProjectDatabaseResetRequest {
  if (!isRecord(value) || Object.keys(value).some((key) => !REQUEST_KEYS.has(key))) {
    throw new TypeError("Invalid database reset request");
  }
  const environment = value["environment"];
  const confirmEnvironment = value["confirm_environment"];
  if ((environment !== "dev" && environment !== "prod") || confirmEnvironment !== environment) {
    throw new TypeError("Invalid database reset request");
  }
  const allowShared = parseBooleanOption(value["allow_shared"], false, "allow_shared");
  const clearMigrationLedger = parseBooleanOption(
    value["clear_migration_ledger"],
    true,
    "clear_migration_ledger",
  );
  const revokeAccess = parseBooleanOption(value["revoke_access"], true, "revoke_access");
  const deleteWebhooks = parseBooleanOption(value["delete_webhooks"], false, "delete_webhooks");
  const deleteSchedules = parseBooleanOption(value["delete_schedules"], false, "delete_schedules");
  const rawPreserve = value["preserve_schemas"];
  let preserveSchemas: string[] = [];
  if (rawPreserve !== undefined) {
    if (
      !Array.isArray(rawPreserve) ||
      rawPreserve.length > DATABASE_RESET_MAX_PRESERVE_SCHEMAS ||
      !rawPreserve.every(isValidDatabaseResetPreserveSchema)
    ) {
      throw new TypeError("Invalid database reset preserve_schemas");
    }
    if (new Set(rawPreserve).size !== rawPreserve.length) {
      throw new TypeError("Duplicate database reset preserve_schemas");
    }
    preserveSchemas = [...rawPreserve];
  }
  return {
    environment,
    confirm_environment: environment,
    allow_shared: allowShared,
    clear_migration_ledger: clearMigrationLedger,
    revoke_access: revokeAccess,
    delete_webhooks: deleteWebhooks,
    delete_schedules: deleteSchedules,
    preserve_schemas: Object.freeze(preserveSchemas),
  };
}

export function assertProjectDatabaseResetResult(
  value: unknown,
): asserts value is ProjectDatabaseResetResult {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, RESULT_KEYS) ||
    (value["environment"] !== "dev" && value["environment"] !== "prod") ||
    (value["data_mode"] !== "shared" && value["data_mode"] !== "isolated") ||
    !isIsoTimestamp(value["reset_at"]) ||
    !isStringArray(value["dropped_schemas"]) ||
    !isNonNegativeInt(value["dropped_public_objects"]) ||
    !isNonNegativeInt(value["dropped_watches"]) ||
    !isNonNegativeInt(value["cleared_migrations"]) ||
    !isNonNegativeInt(value["revoked_access_count"]) ||
    !isNonNegativeInt(value["deleted_webhooks"]) ||
    !isNonNegativeInt(value["deleted_schedules"]) ||
    !isStringArray(value["preserved_schemas"])
  ) {
    throw new TypeError("Invalid database reset result");
  }
}

function parseBooleanOption(value: unknown, fallback: boolean, name: string): boolean {
  if (value === undefined) return fallback;
  if (typeof value !== "boolean") throw new TypeError(`Invalid database reset ${name}`);
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).sort().join(",") === [...keys].sort().join(",");
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function isIsoTimestamp(value: unknown): value is string {
  return typeof value === "string" && value.endsWith("Z") && Number.isFinite(Date.parse(value));
}
