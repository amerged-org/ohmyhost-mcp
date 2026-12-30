import {
  assertGrantablePgSchema,
  assertSafeRowFilterSql,
  assertValidPgIdentifier,
} from "./database-data-grants.js";
import {
  SHARED_DATABASE_OPERATIONS,
  SHARED_ROLE_NAME,
  type SharedDatabaseOperation,
  type SharedDatabasePolicy,
  type SharedDatabaseTableRule,
  type SharedSubjectSource,
} from "./shared-backends.js";

const TABLE_KEYS = new Set([
  "schema",
  "table",
  "operations",
  "columns",
  "row_filter_sql",
  "row_rule",
  "required_roles",
]);

function plain(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new TypeError(`${label} must be an object`);
  return value as Record<string, unknown>;
}

function names(value: unknown, label: string, max: number): readonly string[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > max)
    throw new TypeError(`${label} must name 1 to ${max} entries`);
  if (new Set(value).size !== value.length) throw new TypeError(`${label} has a duplicate entry`);
  return value as readonly string[];
}

/** Only the host can vouch for a role, so a rule with roles needs an identity the host verified. */
export function parseSharedRoles(
  value: unknown,
  subjectSource: SharedSubjectSource,
): readonly string[] {
  if (value === undefined) return [];
  if (subjectSource !== "shared_identity")
    throw new TypeError("Roles need the subject source shared_identity");
  const roles = names(value, "Roles", 20);
  for (const role of roles)
    if (typeof role !== "string" || !SHARED_ROLE_NAME.test(role))
      throw new TypeError("Invalid role name");
  return Object.freeze([...roles]);
}

/**
 * PostgreSQL applies a view's condition to the rows an update finds, but not to the row an
 * `INSERT ... ON CONFLICT DO UPDATE` meets. Every shared view has such a condition: row rules, roles, and the check
 * that closes a table with row-level security. With both rights a consumer could read past all of them.
 */
export function assertRowsStayHidden(
  rule: Pick<SharedDatabaseTableRule, "table" | "operations">,
): void {
  if (rule.operations.includes("insert") && rule.operations.includes("update"))
    throw new TypeError(
      `Table "${rule.table}": one share allows insert or update, not both. For both, make two shares with different aliases`,
    );
}

/** Deny by default: a table, a column or an operation that is not named here does not exist for the consumer. */
export function parseSharedDatabasePolicy(
  value: unknown,
  subjectSource: SharedSubjectSource,
): SharedDatabasePolicy {
  const policy = plain(value, "Database policy");
  if (Object.keys(policy).join() !== "tables")
    throw new TypeError("Database policy names tables only");
  const seen = new Set<string>();
  const tables = names(policy["tables"], "tables", 100).map((raw): SharedDatabaseTableRule => {
    const rule = plain(raw, "Table rule");
    for (const key of Object.keys(rule))
      if (!TABLE_KEYS.has(key)) throw new TypeError(`Unknown table rule field "${key}"`);
    const schema = assertGrantablePgSchema(rule["schema"]);
    const table = assertValidPgIdentifier(rule["table"], "table");
    // The consumer sees every table under its own name in one schema.
    if (seen.has(table)) throw new TypeError(`Table name "${table}" is shared twice`);
    seen.add(table);
    const operations = names(rule["operations"], "operations", 4);
    for (const operation of operations)
      if (!SHARED_DATABASE_OPERATIONS.includes(operation as SharedDatabaseOperation))
        throw new TypeError("Invalid table operation");
    const columns = names(rule["columns"], "columns", 100).map((column) =>
      assertValidPgIdentifier(column, "column"),
    );
    const filter = rule["row_filter_sql"] ?? null;
    const rowFilter = filter === null ? null : assertSafeRowFilterSql(filter, columns);
    let rowRule: SharedDatabaseTableRule["row_rule"] = null;
    if (rule["row_rule"] !== undefined && rule["row_rule"] !== null) {
      // A subject named by the consumer's own server is a claim, never proof of who is asking.
      if (subjectSource !== "shared_identity")
        throw new TypeError("A row rule needs the subject source shared_identity");
      const own = plain(rule["row_rule"], "row_rule");
      for (const key of Object.keys(own))
        if (key !== "column" && key !== "bypass_roles")
          throw new TypeError(`Unknown row_rule field "${key}"`);
      const column = assertValidPgIdentifier(own["column"], "column");
      if (!columns.includes(column)) throw new TypeError("The row_rule column must be in columns");
      const bypass = parseSharedRoles(own["bypass_roles"], subjectSource);
      rowRule = Object.freeze({ column, ...(bypass.length > 0 ? { bypass_roles: bypass } : {}) });
    }
    const required = parseSharedRoles(rule["required_roles"], subjectSource);
    const parsed: SharedDatabaseTableRule = Object.freeze({
      schema,
      table,
      operations: Object.freeze(
        SHARED_DATABASE_OPERATIONS.filter((operation) => operations.includes(operation)),
      ),
      columns: Object.freeze(columns),
      ...(rowFilter === null ? {} : { row_filter_sql: rowFilter }),
      ...(rowRule === null ? {} : { row_rule: rowRule }),
      ...(required.length > 0 ? { required_roles: required } : {}),
    });
    assertRowsStayHidden(parsed);
    return parsed;
  });
  return Object.freeze({ tables: Object.freeze(tables) });
}
