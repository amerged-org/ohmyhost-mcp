import {
  DatabaseMigrationAdmissionError,
  readMigrationSql,
  rejectPlatformBoundarySql,
  type DatabaseMigrationInput,
  type DatabaseMigrationAdmission,
} from "./database-migration-admission.js";
import type { MigrationSqlToken } from "./database-migration-lexical.js";

export const DATABASE_DATA_GRANT_TIERS = [
  "hidden",
  "schema_only",
  "read_filtered",
  "append_only",
  "write_scoped",
  "schema_owner",
] as const;

export type DatabaseDataGrantTier = (typeof DATABASE_DATA_GRANT_TIERS)[number];

export interface DatabaseDataGrantRule {
  readonly schema: string;
  readonly table: string | null;
  readonly tier: DatabaseDataGrantTier;
  readonly columns?: readonly string[];
  readonly row_filter_sql?: string | null;
  readonly view_name?: string | null;
  readonly allow_references?: boolean;
  readonly rpc_functions?: readonly string[];
}

export interface DatabaseDataGrantPolicy {
  readonly rules: readonly DatabaseDataGrantRule[];
}

export interface IntrospectedGrantColumn {
  readonly name: string;
  readonly data_type: string;
  readonly nullable: boolean;
  readonly is_primary_key: boolean;
  readonly references?: string | null;
  readonly enum_values?: readonly string[];
}

export interface IntrospectedGrantRpcParameter {
  readonly name: string;
  readonly data_type: string;
}

export interface IntrospectedGrantRpcFunction {
  readonly schema: string;
  readonly name: string;
  readonly returns: string;
  readonly parameters: readonly IntrospectedGrantRpcParameter[];
}

export interface IntrospectedGrantObject {
  readonly schema: string;
  readonly name: string;
  readonly kind: "table" | "view";
  readonly tier: Exclude<DatabaseDataGrantTier, "hidden">;
  readonly readable: boolean;
  readonly writable: boolean;
  readonly ddl: string;
  readonly columns: readonly IntrospectedGrantColumn[];
  readonly rpc_functions?: readonly IntrospectedGrantRpcFunction[];
  readonly synthetic_rows?: readonly Readonly<Record<string, unknown>>[];
}

// PostgreSQL keeps 63 bytes of a name, and `v_<8 characters of the grant>_` takes the first 11.
const GRANT_VIEW_NAME_MAX = 52;
const PG_IDENTIFIER = /^[a-z_][a-z0-9_]{0,62}$/u;
const RESERVED_SCHEMAS = new Set([
  "information_schema",
  "pgcf",
  "ohmyhost",
  "pg_catalog",
  "pg_toast",
]);
const FORBIDDEN_FILTER_WORDS = new Set([
  "select",
  "union",
  "intersect",
  "except",
  "from",
  "where",
  "join",
  "insert",
  "update",
  "delete",
  "merge",
  "copy",
  "set",
  "do",
  "call",
  "execute",
  "pg_sleep",
  "pg_statistic",
  "pg_stats",
]);

export function assertValidPgIdentifier(value: unknown, label = "identifier"): string {
  if (typeof value !== "string" || !PG_IDENTIFIER.test(value)) {
    throw new TypeError(`Invalid PostgreSQL ${label}`);
  }
  return value;
}

/** The proof keys of Shared Backends and the views of each share. They belong to the platform, not to the app. */
export function isSharedBackendSchema(schema: string): boolean {
  return schema === "omh_shared" || schema.startsWith("omh_share_");
}

export function assertNonReservedPgSchema(schema: unknown): string {
  const normalized = assertValidPgIdentifier(schema, "schema");
  if (
    normalized.startsWith("pg_") ||
    RESERVED_SCHEMAS.has(normalized) ||
    isSharedBackendSchema(normalized)
  ) {
    throw new TypeError(
      `Reserved PostgreSQL schema "${normalized}" cannot be governed by data grants`,
    );
  }
  return normalized;
}

/**
 * A schema a grant may open. The platform's sign-in tables and the shared view schema can only be
 * named by a `hidden` rule, which grants nothing.
 */
export function assertGrantablePgSchema(schema: unknown): string {
  const normalized = assertNonReservedPgSchema(schema);
  if (
    normalized === "auth" ||
    normalized === "omh_grant_views" ||
    normalized.startsWith("omh_auth_")
  ) {
    throw new TypeError(
      `Reserved platform schema "${normalized}" cannot be opened by a data grant`,
    );
  }
  return normalized;
}

export function assertSafeRowFilterSql(
  filterSql: unknown,
  allowedColumns: readonly string[],
): string {
  if (typeof filterSql !== "string") throw new TypeError("row_filter_sql must be a string");
  const trimmed = filterSql.trim();
  if (trimmed.length === 0 || trimmed.length > 512) {
    throw new TypeError("row_filter_sql must be between 1 and 512 characters");
  }
  if (/;|--|\/\*|\*\/|\\/u.test(trimmed) || trimmed.includes("\0") || trimmed.includes("$")) {
    throw new TypeError("row_filter_sql contains forbidden SQL control characters");
  }
  const statements = readMigrationSql(trimmed);
  if (statements.length !== 1) {
    throw new TypeError("row_filter_sql must be a single boolean expression");
  }
  const tokens = statements[0]?.tokens ?? [];
  if (tokens.length === 0) throw new TypeError("row_filter_sql cannot be empty");
  const allowedColSet = new Set(allowedColumns);
  const booleanWords = new Set(["and", "or", "not", "is", "null", "true", "false", "in"]);
  let depth = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok) continue;
    const prev = tokens[i - 1];
    const next = tokens[i + 1];
    if (tok.kind === "symbol") {
      if (tok.value === "(") {
        if (prev?.kind === "word" && !booleanWords.has(prev.value)) {
          throw new TypeError("Function calls are forbidden inside row_filter_sql");
        }
        depth += 1;
      } else if (tok.value === ")") {
        depth -= 1;
        if (depth < 0) throw new TypeError("Unbalanced parentheses in row_filter_sql");
      } else if (!["=", "<", ">", "!", ",", "."].includes(tok.value) && !/^\d+$/u.test(tok.value)) {
        throw new TypeError(`Unsupported symbol "${tok.value}" in row_filter_sql`);
      }
      continue;
    }
    if (tok.kind === "string") continue;
    if (tok.kind === "identifier") {
      throw new TypeError("Quoted identifiers are not permitted in row_filter_sql");
    }
    if (/^\d+(?:\.\d+)?$/u.test(tok.value)) continue;
    if (FORBIDDEN_FILTER_WORDS.has(tok.value)) {
      throw new TypeError(`Forbidden keyword "${tok.value}" in row_filter_sql`);
    }
    if (booleanWords.has(tok.value)) continue;
    if (next?.kind === "symbol" && next.value === "(") {
      throw new TypeError("Function calls are forbidden inside row_filter_sql");
    }
    if (allowedColSet.size > 0 && !allowedColSet.has(tok.value)) {
      throw new TypeError(`Column "${tok.value}" in row_filter_sql must belong to rule.columns`);
    }
    if (!PG_IDENTIFIER.test(tok.value)) {
      throw new TypeError(`Invalid identifier "${tok.value}" in row_filter_sql`);
    }
  }
  if (depth !== 0) throw new TypeError("Unbalanced parentheses in row_filter_sql");
  return trimmed;
}

function parseRuleColumns(raw: unknown): readonly string[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 100) {
    throw new TypeError("Rule columns must be a non-empty array of at most 100 identifiers");
  }
  const seen = new Set<string>();
  const cols: string[] = [];
  for (const col of raw) {
    const id = assertValidPgIdentifier(col, "column");
    if (seen.has(id)) throw new TypeError(`Duplicate column "${id}" in grant rule`);
    seen.add(id);
    cols.push(id);
  }
  return Object.freeze(cols);
}

function parseRpcFunctions(raw: unknown): readonly string[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length > 25) {
    throw new TypeError("rpc_functions must contain at most 25 entries");
  }
  const out: string[] = [];
  for (const fn of raw) {
    if (typeof fn !== "string") throw new TypeError("Invalid rpc_functions entry");
    const parts = fn.split(".");
    if (parts.length !== 2) {
      throw new TypeError("rpc_functions entries must use schema.function_name format");
    }
    const schema = assertGrantablePgSchema(parts[0]);
    const fnName = assertValidPgIdentifier(parts[1], "function");
    out.push(`${schema}.${fnName}`);
  }
  return Object.freeze([...new Set(out)]);
}

export function parseDatabaseDataGrantPolicy(
  value: unknown,
  ownedSchema?: string | null,
): DatabaseDataGrantPolicy {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("Grant policy must be an object");
  }
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj["rules"]) || obj["rules"].length === 0 || obj["rules"].length > 200) {
    throw new TypeError("Grant policy requires 1 to 200 rules");
  }
  const normalizedOwned =
    ownedSchema === undefined || ownedSchema === null ? null : assertGrantablePgSchema(ownedSchema);
  const seenTargets = new Set<string>();
  const seenViews = new Set<string>();
  const rules: DatabaseDataGrantRule[] = [];

  for (const rawRule of obj["rules"]) {
    if (typeof rawRule !== "object" || rawRule === null || Array.isArray(rawRule)) {
      throw new TypeError("Invalid grant rule");
    }
    const r = rawRule as Record<string, unknown>;
    const tier = r["tier"];
    if (
      typeof tier !== "string" ||
      !DATABASE_DATA_GRANT_TIERS.includes(tier as DatabaseDataGrantTier)
    ) {
      throw new TypeError("Invalid grant rule tier");
    }
    const schema =
      tier === "hidden"
        ? assertNonReservedPgSchema(r["schema"])
        : assertGrantablePgSchema(r["schema"]);
    const table =
      r["table"] === undefined || r["table"] === null
        ? null
        : assertValidPgIdentifier(r["table"], "table");
    if (table === null && tier !== "hidden" && tier !== "schema_owner") {
      throw new TypeError(`Tier "${tier}" requires a concrete table name`);
    }
    if (tier === "schema_owner" && table !== null) {
      throw new TypeError('Tier "schema_owner" applies at schema granularity (omit table)');
    }
    if (tier === "schema_owner" && normalizedOwned !== null && schema !== normalizedOwned) {
      throw new TypeError(`schema_owner rule must match owned_schema "${normalizedOwned}"`);
    }
    const targetKey = `${schema}.${table ?? "*"}`;
    if (seenTargets.has(targetKey)) {
      throw new TypeError(`Duplicate grant rule target "${targetKey}"`);
    }
    seenTargets.add(targetKey);

    const columns = parseRuleColumns(r["columns"]);
    if (tier === "read_filtered" && (!columns || columns.length === 0)) {
      throw new TypeError('Tier "read_filtered" requires explicit non-empty columns');
    }
    const viewName =
      r["view_name"] === undefined || r["view_name"] === null
        ? tier === "read_filtered"
          ? `${schema}_${table}_view`
          : null
        : assertValidPgIdentifier(r["view_name"], "view_name");
    if (tier === "read_filtered" && viewName !== null) {
      const stored = viewName.slice(0, GRANT_VIEW_NAME_MAX);
      if (seenViews.has(stored)) {
        throw new TypeError(
          `Rules for "${targetKey}" and another table would share the view "${stored}"; set a distinct view_name`,
        );
      }
      seenViews.add(stored);
    }
    const rowFilterSql =
      r["row_filter_sql"] === undefined || r["row_filter_sql"] === null
        ? null
        : assertSafeRowFilterSql(r["row_filter_sql"], columns ?? []);
    if (rowFilterSql !== null && tier !== "read_filtered") {
      throw new TypeError('row_filter_sql is only supported for "read_filtered" rules');
    }
    const allowReferences =
      r["allow_references"] === undefined ? false : Boolean(r["allow_references"]);
    const rpcFunctions = parseRpcFunctions(r["rpc_functions"]);
    if (
      rpcFunctions &&
      rpcFunctions.length > 0 &&
      tier !== "append_only" &&
      tier !== "write_scoped"
    ) {
      throw new TypeError(
        'rpc_functions are only supported on "append_only" or "write_scoped" rules',
      );
    }

    rules.push(
      Object.freeze({
        schema,
        table,
        tier: tier as DatabaseDataGrantTier,
        ...(columns ? { columns } : {}),
        ...(rowFilterSql !== null ? { row_filter_sql: rowFilterSql } : {}),
        ...(viewName !== null ? { view_name: viewName } : {}),
        ...(allowReferences ? { allow_references: true } : {}),
        ...(rpcFunctions ? { rpc_functions: rpcFunctions } : {}),
      }),
    );
  }
  return Object.freeze({ rules: Object.freeze(rules) });
}

function tokenName(token: MigrationSqlToken | undefined): string | null {
  if (!token) return null;
  if (token.kind !== "word" && token.kind !== "identifier") return null;
  return token.value;
}

function assertOwnedQualifiedTarget(
  tokens: readonly MigrationSqlToken[],
  startIndex: number,
  ownedSchema: string,
): void {
  let idx = startIndex;
  if (
    tokens[idx]?.value === "if" &&
    tokens[idx + 1]?.value === "not" &&
    tokens[idx + 2]?.value === "exists"
  ) {
    idx += 3;
  } else if (tokens[idx]?.value === "if" && tokens[idx + 1]?.value === "exists") {
    idx += 2;
  }
  const first = tokenName(tokens[idx]);
  const dot = tokens[idx + 1];
  const second = tokenName(tokens[idx + 2]);
  if (first === null || dot?.kind !== "symbol" || dot.value !== "." || second === null) {
    throw new DatabaseMigrationAdmissionError(
      "unsupported",
      `Connected-app migrations must explicitly qualify objects in schema "${ownedSchema}".`,
    );
  }
  if (first !== ownedSchema) {
    throw new DatabaseMigrationAdmissionError(
      "unsupported",
      `Connected-app migrations cannot modify schema "${first}" (only "${ownedSchema}").`,
    );
  }
}

/**
 * Validates SQL statements from a connected app holding only a scoped `ownedSchema` grant.
 * Blocks privilege escalation (`SET ROLE`, `SECURITY DEFINER`, `CREATE FUNCTION`), extensions,
 * system stats reads, and any DDL outside `ownedSchema.*`.
 */
export function admitScopedGrantMigrations(
  migrations: readonly DatabaseMigrationInput[],
  ownedSchemaInput: string,
  allowedReferenceTargets: ReadonlySet<string> = new Set(),
): DatabaseMigrationAdmission {
  const ownedSchema = assertNonReservedPgSchema(ownedSchemaInput);
  if (ownedSchema === "public") {
    throw new DatabaseMigrationAdmissionError(
      "unsupported",
      'Schema "public" cannot be used as owned_schema for scoped migrations',
    );
  }
  if (!Array.isArray(migrations) || migrations.length === 0 || migrations.length > 64) {
    throw new DatabaseMigrationAdmissionError("invalid");
  }
  const forbiddenKeywords = new Set([
    "definer",
    "select",
    "as",
    "values",
    "with",
    "into",
    "from",
    "using",
    "returning",
    "copy",
    "execute",
    "prepare",
    "do",
    "call",
    "like",
    "inherits",
    "inherit",
    "owner",
    "partition",
    "tablespace",
    "security",
    "function",
    "procedure",
    "trigger",
    "rule",
    "policy",
    "attach",
    "detach",
    "enable",
    "disable",
    "rename",
    "schema",
    "table_to_xml",
    "query_to_xml",
    "cursor_to_xml",
    "database_to_xml",
    "table_to_xml_and_xmlschema",
    "query_to_xml_and_xmlschema",
    "pg_read_file",
    "pg_read_binary_file",
    "pg_ls_dir",
    "pg_stat_file",
    "dblink",
    "lo_import",
    "lo_export",
  ]);
  const statsCatalogNames = new Set([
    "pg_statistic",
    "pg_stats",
    "pg_stats_ext",
    "pg_stats_ext_exprs",
  ]);
  let statementCount = 0;
  const files = migrations.map((migration) => {
    const sql = new TextDecoder("utf-8", { fatal: true }).decode(migration.body);
    const statements = readMigrationSql(sql);
    for (const statement of statements) {
      rejectPlatformBoundarySql(statement.tokens);
      const t = statement.tokens;
      for (let idx = 0; idx < t.length; idx += 1) {
        const tok = t[idx];
        if (!tok) continue;
        const lower =
          tok.kind === "word" || tok.kind === "identifier" ? tok.value.toLowerCase() : "";
        if (lower && statsCatalogNames.has(lower)) {
          throw new DatabaseMigrationAdmissionError(
            "unsupported",
            "pg_statistic access is forbidden",
          );
        }
        if (tok.kind === "word" && forbiddenKeywords.has(lower)) {
          throw new DatabaseMigrationAdmissionError(
            "unsupported",
            `${lower.toUpperCase()} is forbidden in scoped grant migrations`,
          );
        }
        const nextTok = t[idx + 1];
        if (
          (tok.kind === "word" || tok.kind === "identifier") &&
          nextTok?.kind === "symbol" &&
          nextTok.value === "(" &&
          t[idx - 1]?.value === "."
        ) {
          const schemaOwnerKeyword = t[idx - 3]?.value.toLowerCase() ?? "";
          const isDdlTargetParens =
            schemaOwnerKeyword === "table" ||
            schemaOwnerKeyword === "exists" ||
            schemaOwnerKeyword === "references" ||
            schemaOwnerKeyword === "on";
          if (!isDdlTargetParens) {
            throw new DatabaseMigrationAdmissionError(
              "unsupported",
              "Schema-qualified function calls are forbidden in scoped grant migrations",
            );
          }
        }
        if (
          tok.kind === "word" &&
          lower === "set" &&
          t[idx + 1]?.value.toLowerCase() !== "null" &&
          t[idx + 1]?.value.toLowerCase() !== "default"
        ) {
          throw new DatabaseMigrationAdmissionError(
            "unsupported",
            "SET clauses outside ON DELETE SET NULL/DEFAULT are forbidden in scoped grant migrations",
          );
        }
        if (tok.kind === "word" && lower === "references") {
          const refSchema = tokenName(t[idx + 1]);
          const dot = t[idx + 2];
          const refTable = tokenName(t[idx + 3]);
          if (refSchema === null || dot?.value !== "." || refTable === null) {
            throw new DatabaseMigrationAdmissionError(
              "unsupported",
              "REFERENCES target must be schema-qualified",
            );
          }
          if (refSchema !== ownedSchema) {
            assertNonReservedPgSchema(refSchema);
            if (!allowedReferenceTargets.has(`${refSchema}.${refTable}`)) {
              throw new DatabaseMigrationAdmissionError(
                "unsupported",
                `Foreign key reference to "${refSchema}.${refTable}" is not permitted by grant policy.`,
              );
            }
          }
        }
      }
      const head = t[0]?.value;
      const second = t[1]?.value;
      if (head === "create") {
        if (second === "table") {
          let targetIdx = 2;
          if (
            t[targetIdx]?.value === "if" &&
            t[targetIdx + 1]?.value === "not" &&
            t[targetIdx + 2]?.value === "exists"
          ) {
            targetIdx += 3;
          }
          assertOwnedQualifiedTarget(t, targetIdx, ownedSchema);
          const afterTarget = t[targetIdx + 3];
          if (afterTarget?.kind !== "symbol" || afterTarget.value !== "(") {
            throw new DatabaseMigrationAdmissionError(
              "unsupported",
              "CREATE TABLE in scoped grant migrations must declare column definitions directly in (...)",
            );
          }
          let depth = 0;
          let closeIdx = -1;
          for (let i = targetIdx + 3; i < t.length; i += 1) {
            const sym = t[i];
            if (sym?.kind === "symbol" && sym.value === "(") depth += 1;
            else if (sym?.kind === "symbol" && sym.value === ")") {
              depth -= 1;
              if (depth === 0) {
                closeIdx = i;
                break;
              }
            }
          }
          if (closeIdx !== t.length - 1) {
            throw new DatabaseMigrationAdmissionError(
              "unsupported",
              "CREATE TABLE in scoped grant migrations cannot include trailing clauses such as AS TABLE or INHERITS",
            );
          }
        } else if ((second === "unique" && t[2]?.value === "index") || second === "index") {
          const onIndex = t.findIndex((tok) => tok.kind === "word" && tok.value === "on");
          if (onIndex < 0) throw new DatabaseMigrationAdmissionError("unsupported");
          assertOwnedQualifiedTarget(t, onIndex + 1, ownedSchema);
        } else {
          throw new DatabaseMigrationAdmissionError(
            "unsupported",
            `CREATE ${second?.toUpperCase() ?? "STATEMENT"} is forbidden in scoped grant migrations`,
          );
        }
      } else if (head === "alter") {
        if (second !== "table") throw new DatabaseMigrationAdmissionError("unsupported");
        let targetIdx = 2;
        if (t[targetIdx]?.value === "if" && t[targetIdx + 1]?.value === "exists") {
          targetIdx += 2;
        }
        assertOwnedQualifiedTarget(t, targetIdx, ownedSchema);
        const verb = t[targetIdx + 3]?.value;
        if (verb !== "add" && verb !== "drop" && verb !== "alter") {
          throw new DatabaseMigrationAdmissionError(
            "unsupported",
            `ALTER TABLE ${verb?.toUpperCase() ?? ""} is forbidden in scoped grant migrations`,
          );
        }
      } else {
        throw new DatabaseMigrationAdmissionError("unsupported");
      }
      statementCount += 1;
    }
    return Object.freeze({ path: migration.path, statementCount: statements.length });
  });
  return Object.freeze({ files: Object.freeze(files), statementCount });
}

function syntheticValueForColumn(column: IntrospectedGrantColumn, rowIndex: number): unknown {
  if (column.enum_values && column.enum_values.length > 0) {
    return column.enum_values[(rowIndex - 1) % column.enum_values.length];
  }
  const type = column.data_type.toLowerCase();
  if (type === "uuid") return `00000000-0000-4000-8000-00000000000${rowIndex}`;
  if (type.includes("bool")) return rowIndex % 2 === 1;
  if (type.includes("int") || type.includes("serial")) return rowIndex * 10;
  if (
    type.includes("numeric") ||
    type.includes("decimal") ||
    type.includes("double") ||
    type.includes("real")
  ) {
    return Number((rowIndex * 12.5).toFixed(2));
  }
  if (type.includes("timestamp") || type === "date") {
    return type === "date" ? `2026-01-0${rowIndex}` : `2026-01-0${rowIndex}T00:00:00.000Z`;
  }
  if (type.includes("json")) return { sample: true, index: rowIndex };
  return `synthetic_${column.name}_${rowIndex}`;
}

/** Deterministic type-only mock row generator (zero DB access, safe for schema_only vibecoding). */
export function generateSyntheticSchemaFixtures(
  objects: readonly IntrospectedGrantObject[],
): readonly IntrospectedGrantObject[] {
  return objects.map((obj) => {
    const syntheticRows = [1, 2].map((rowIndex) => {
      const row: Record<string, unknown> = {};
      for (const col of obj.columns) {
        row[col.name] = syntheticValueForColumn(col, rowIndex);
      }
      return Object.freeze(row);
    });
    return Object.freeze({ ...obj, synthetic_rows: Object.freeze(syntheticRows) });
  });
}
