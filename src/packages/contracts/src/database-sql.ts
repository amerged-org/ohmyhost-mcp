import type { DatabaseEnvironment, DatabaseJson } from "./database-access.js";
import { readMigrationSql } from "./database-migration-lexical.js";

export type DatabaseSqlMode = "read" | "write" | "admin";

export const DATABASE_SQL_MAX_BYTES = 256 * 1024;
export const DATABASE_SQL_MAX_PARAMS = 100;
export const DATABASE_SQL_MAX_PARAMS_BYTES = 65_536;
export const DATABASE_SQL_DEFAULT_MAX_ROWS = 200;
export const DATABASE_SQL_MAX_ROWS_LIMIT = 1_000;
export const DATABASE_SQL_MAX_RESPONSE_BYTES = 512 * 1024;

export interface ProjectDatabaseSqlRequest {
  readonly environment: DatabaseEnvironment;
  readonly mode: DatabaseSqlMode;
  readonly sql: string;
  readonly params: readonly DatabaseJson[];
  readonly transaction: boolean;
  readonly max_rows: number;
}

export interface ProjectDatabaseSqlStatementResult {
  readonly index: number;
  readonly command: string;
  readonly row_count: number | null;
  readonly columns: readonly string[];
  readonly rows: readonly Readonly<Record<string, unknown>>[];
  readonly truncated: boolean;
}

export interface ProjectDatabaseSqlResult {
  readonly environment: DatabaseEnvironment;
  readonly mode: DatabaseSqlMode;
  readonly transaction: boolean;
  readonly statements: readonly ProjectDatabaseSqlStatementResult[];
  readonly duration_ms: number;
}

export function parseProjectDatabaseSqlRequest(value: unknown): ProjectDatabaseSqlRequest {
  if (
    !isRecord(value) ||
    Object.keys(value).some(
      (key) => !["environment", "mode", "sql", "params", "transaction", "max_rows"].includes(key),
    ) ||
    !["dev", "prod"].includes(String(value["environment"])) ||
    (value["mode"] !== undefined && !["read", "write", "admin"].includes(String(value["mode"]))) ||
    typeof value["sql"] !== "string" ||
    value["sql"].length === 0 ||
    value["sql"].includes("\0") ||
    value["sql"].includes("\r") ||
    value["sql"].charCodeAt(0) === 0xfeff ||
    new TextEncoder().encode(value["sql"]).byteLength > DATABASE_SQL_MAX_BYTES
  ) {
    throw new TypeError("Invalid database SQL request");
  }
  const mode = (value["mode"] ?? "read") as DatabaseSqlMode;
  const transaction = value["transaction"] === undefined ? true : value["transaction"];
  if (typeof transaction !== "boolean") {
    throw new TypeError("Invalid database SQL transaction option");
  }
  if (mode === "read" && !transaction) {
    throw new TypeError("Read-only SQL execution requires a transaction");
  }
  const maxRows =
    value["max_rows"] === undefined ? DATABASE_SQL_DEFAULT_MAX_ROWS : value["max_rows"];
  if (
    !Number.isSafeInteger(maxRows) ||
    Number(maxRows) < 1 ||
    Number(maxRows) > DATABASE_SQL_MAX_ROWS_LIMIT
  ) {
    throw new TypeError("Invalid database SQL max_rows");
  }
  const params = value["params"] === undefined ? [] : value["params"];
  if (!Array.isArray(params) || params.length > DATABASE_SQL_MAX_PARAMS) {
    throw new TypeError("Invalid database SQL parameters");
  }
  const budget = { nodes: 0 };
  for (const parameter of params) validateJsonValue(parameter, 0, budget);
  if (new TextEncoder().encode(JSON.stringify(params)).byteLength > DATABASE_SQL_MAX_PARAMS_BYTES) {
    throw new TypeError("Invalid database SQL parameters");
  }
  if (params.length > 0 && readMigrationSql(value["sql"]).length !== 1) {
    throw new TypeError("Parameterized SQL must contain a single statement");
  }
  return {
    environment: value["environment"] as DatabaseEnvironment,
    mode,
    sql: value["sql"],
    params: params as DatabaseJson[],
    transaction,
    max_rows: Number(maxRows),
  };
}

export function assertProjectDatabaseSqlResult(
  value: unknown,
): asserts value is ProjectDatabaseSqlResult {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ["environment", "mode", "transaction", "statements", "duration_ms"]) ||
    !["dev", "prod"].includes(String(value["environment"])) ||
    !["read", "write", "admin"].includes(String(value["mode"])) ||
    typeof value["transaction"] !== "boolean" ||
    !Array.isArray(value["statements"]) ||
    !Number.isSafeInteger(value["duration_ms"]) ||
    Number(value["duration_ms"]) < 0
  ) {
    throw new TypeError("Invalid database SQL result");
  }
  for (let index = 0; index < value["statements"].length; index += 1) {
    const statement = value["statements"][index];
    if (
      !isRecord(statement) ||
      !hasExactKeys(statement, ["index", "command", "row_count", "columns", "rows", "truncated"]) ||
      statement["index"] !== index ||
      typeof statement["command"] !== "string" ||
      (statement["row_count"] !== null &&
        (!Number.isSafeInteger(statement["row_count"]) || Number(statement["row_count"]) < 0)) ||
      !Array.isArray(statement["columns"]) ||
      !statement["columns"].every((column) => typeof column === "string") ||
      !Array.isArray(statement["rows"]) ||
      !statement["rows"].every(isRecord) ||
      typeof statement["truncated"] !== "boolean"
    ) {
      throw new TypeError("Invalid database SQL statement result");
    }
  }
  if (
    new TextEncoder().encode(JSON.stringify(value)).byteLength > DATABASE_SQL_MAX_RESPONSE_BYTES
  ) {
    throw new TypeError("Database SQL result exceeds size limit");
  }
}

function validateJsonValue(value: unknown, depth: number, budget: { nodes: number }): void {
  if (++budget.nodes > 10_000 || depth > 8) throw new TypeError("Invalid database SQL parameter");
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number" && Number.isFinite(value)) return;
  if (Array.isArray(value)) {
    for (const entry of value) validateJsonValue(entry, depth + 1, budget);
    return;
  }
  if (isRecord(value)) {
    for (const entry of Object.values(value)) validateJsonValue(entry, depth + 1, budget);
    return;
  }
  throw new TypeError("Invalid database SQL parameter");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).sort().join(",") === [...keys].sort().join(",");
}
