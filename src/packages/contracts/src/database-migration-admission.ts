import { isDatabaseWatchTriggerName } from "./database-events.js";
import { DatabaseMigrationAdmissionError } from "./database-migration-errors.js";
import {
  readMigrationCaptureTrigger,
  type DatabaseMigrationCaptureTrigger,
} from "./database-migration-capture.js";
import {
  isSqlKeyword,
  readMigrationSql,
  rejectPlatformBoundarySql,
  type MigrationSqlToken,
} from "./database-migration-lexical.js";
import {
  readMigrationRlsTarget,
  type DatabaseMigrationRlsTarget,
} from "./database-migration-policies.js";

import {
  readMigrationReplacement,
  type DatabaseMigrationReplacement,
} from "./database-migration-replacements.js";

export {
  readMigrationSql,
  rejectPlatformBoundarySql,
  type PlatformBoundarySqlOptions,
} from "./database-migration-lexical.js";
export {
  readMigrationCreations,
  type DatabaseMigrationReplacement,
} from "./database-migration-replacements.js";
export { DatabaseMigrationAdmissionError } from "./database-migration-errors.js";
export type { DatabaseMigrationAdmissionReason } from "./database-migration-errors.js";
export type { DatabaseMigrationCaptureTrigger } from "./database-migration-capture.js";
export type { DatabaseMigrationRlsTarget } from "./database-migration-policies.js";

export const MAX_MIGRATION_COUNT = 128;
export const MAX_MIGRATION_BYTES = 256 * 1024;
export const MAX_MIGRATION_TOTAL_BYTES = 2 * 1024 * 1024;
const MIGRATION_PATH = /^(?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*\d{14}_[a-z0-9][a-z0-9_-]*\.sql$/u;

export interface DatabaseMigrationInput {
  readonly path: string;
  readonly body: Uint8Array;
}

export interface DatabaseMigrationAdmission {
  readonly files: readonly Readonly<{ path: string; statementCount: number }>[];
  readonly statementCount: number;
}

export function admitExpandOnlyMigrations(
  migrations: readonly DatabaseMigrationInput[],
): DatabaseMigrationAdmission {
  return admitMigrationsAfterAppliedPrefix(migrations, 0);
}

/**
 * Admits a bundle whose first `appliedCount` files are already proven applied by the immutable ledger. Every file keeps
 * the structural rules (count, ordered unique paths, sizes); only the pending files are parsed against the current SQL
 * policy. The caller must derive `appliedCount` from a ledger it has read under the migrations lock and matched
 * path-by-path and digest-by-digest against these files; the count itself proves nothing.
 */
export function admitMigrationsAfterAppliedPrefix(
  migrations: readonly DatabaseMigrationInput[],
  appliedCount: number,
): DatabaseMigrationAdmission {
  if (
    !Number.isSafeInteger(appliedCount) ||
    appliedCount < 0 ||
    (Array.isArray(migrations) && appliedCount > migrations.length)
  ) {
    throw new DatabaseMigrationAdmissionError("invalid");
  }
  if (
    !Array.isArray(migrations) ||
    migrations.length === 0 ||
    migrations.length > MAX_MIGRATION_COUNT
  ) {
    throw new DatabaseMigrationAdmissionError("invalid");
  }
  let previousPath = "";
  let totalBytes = 0;
  let statementCount = 0;
  const files = migrations.map((migration, index) => {
    if (
      typeof migration !== "object" ||
      migration === null ||
      !MIGRATION_PATH.test(migration.path) ||
      migration.path <= previousPath ||
      !(migration.body instanceof Uint8Array) ||
      migration.body.byteLength === 0 ||
      migration.body.byteLength > MAX_MIGRATION_BYTES
    ) {
      throw new DatabaseMigrationAdmissionError("invalid");
    }
    previousPath = migration.path;
    totalBytes += migration.body.byteLength;
    if (totalBytes > MAX_MIGRATION_TOTAL_BYTES || migration.body.includes(0)) {
      throw new DatabaseMigrationAdmissionError("invalid");
    }
    // Its bytes are the ones the ledger digest proved applied; today's SQL policy never ran against them again.
    if (index < appliedCount) return Object.freeze({ path: migration.path, statementCount: 0 });
    let sql: string;
    try {
      sql = new TextDecoder("utf-8", { fatal: true }).decode(migration.body);
    } catch {
      throw new DatabaseMigrationAdmissionError("invalid");
    }
    if (sql.length === 0 || sql.includes("\r") || sql.charCodeAt(0) === 0xfeff) {
      throw new DatabaseMigrationAdmissionError("invalid");
    }
    const statements = parseDatabaseMigrationStatements(sql);
    // The watch service alone creates capture triggers under its reserved names, so the watch count stays exact.
    for (const statement of statements) {
      if (
        statement.captureTrigger !== undefined &&
        isDatabaseWatchTriggerName(statement.captureTrigger.trigger)
      ) {
        throw new DatabaseMigrationAdmissionError("unsupported", "reserved watch trigger name");
      }
      const parsedTokens = readMigrationSql(statement.sql)[0]?.tokens;
      if (parsedTokens !== undefined) rejectPlatformBoundarySql(parsedTokens);
    }
    statementCount += statements.length;
    return Object.freeze({ path: migration.path, statementCount: statements.length });
  });
  return Object.freeze({ files: Object.freeze(files), statementCount });
}

export const MAX_MIGRATION_REPLACEMENT_NOTES = 32;
const CANDIDATE_NOTE = "Migration candidate ";
const REPLACEMENT_NOTE = "Migration candidate replaces";
const REFUSAL_NOTE = "Migration file ";
const MORE_REPLACEMENTS = "Review the saved migration files for any further replacement targets.";

export function isMigrationReplacementNote(risk: string): boolean {
  return (
    risk.startsWith(CANDIDATE_NOTE) ||
    (risk.startsWith(REFUSAL_NOTE) && risk.includes(" is refused by current admission (")) ||
    risk === MORE_REPLACEMENTS
  );
}

function describeDestructiveRisk(
  tokens: readonly MigrationSqlToken[],
  nextReplacement: DatabaseMigrationReplacement | undefined,
  replacement: DatabaseMigrationReplacement | undefined,
): string | undefined {
  if (
    replacement?.kind === "trigger" &&
    replacement.action === "drop" &&
    nextReplacement?.kind === "trigger" &&
    nextReplacement.action === "recreate"
  ) {
    return undefined;
  }
  const head = tokens[0]?.kind === "word" ? tokens[0].value : "";
  if (head === "drop") {
    const kind = tokens[1]?.kind === "word" ? tokens[1].value : "object";
    return `Migration candidate drops ${kind} definitions or objects.`;
  }
  if (head === "truncate") {
    return "Migration candidate truncates table data.";
  }
  if (head === "delete") {
    return "Migration candidate deletes existing table rows.";
  }
  if (head === "update") {
    return "Migration candidate updates existing table rows.";
  }
  if (
    head === "alter" &&
    isSqlKeyword(tokens[1], "table") &&
    !readAdditiveAlterTable(tokens) &&
    !tokens.some(
      (token, index) =>
        isSqlKeyword(token, "row") &&
        isSqlKeyword(tokens[index + 1], "level") &&
        isSqlKeyword(tokens[index + 2], "security"),
    )
  ) {
    return "Migration candidate alters an existing table definition.";
  }
  return undefined;
}

/** Source-only preview. PostgreSQL checks object ownership and ledger prefix on the target database. */
export function describeMigrationReplacements(
  migrations: readonly DatabaseMigrationInput[],
): readonly string[] {
  const notes = new Set<string>();
  const owner = "(must be created by an earlier migration)";
  const quote = (name: string) => (/^[a-z_][a-z0-9_]*$/u.test(name) ? name : JSON.stringify(name));
  for (const { path, body } of migrations) {
    const fileNotes: string[] = [];
    try {
      const sqlText = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(body);
      const parsed = parseDatabaseMigrationStatements(sqlText);
      const lexed = readMigrationSql(sqlText);
      for (let index = 0; index < parsed.length; index += 1) {
        const statement = parsed[index];
        if (!statement) continue;
        const replacement = statement.replacement;
        if (replacement?.kind === "function") {
          const note = `${REPLACEMENT_NOTE} function ${quote(replacement.schema)}.${quote(replacement.name)}(${replacement.signature}) ${owner}.`;
          fileNotes.push(
            note.length <= 512
              ? note
              : `${note.slice(0, 350)}… See statement ${index + 1} in ${path.slice(-100)}.`,
          );
        } else if (replacement?.kind === "trigger" && replacement.action !== "drop") {
          fileNotes.push(
            `${REPLACEMENT_NOTE} trigger ${quote(replacement.name)} on ${quote(replacement.schema)}.${quote(replacement.table)} ${owner}.`,
          );
        } else {
          const tokens = lexed[index]?.tokens ?? [];
          const riskNote = describeDestructiveRisk(
            tokens,
            parsed[index + 1]?.replacement,
            replacement,
          );
          if (riskNote !== undefined) fileNotes.push(riskNote);
        }
      }
    } catch (error) {
      if (!(error instanceof DatabaseMigrationAdmissionError) && !(error instanceof TypeError))
        throw error;
      const reason = error instanceof DatabaseMigrationAdmissionError ? error.reason : "invalid";
      const detail = error instanceof DatabaseMigrationAdmissionError ? error.detail : undefined;
      const file = path.length > 300 ? `${path.slice(0, 299)}…` : path;
      fileNotes.push(
        `${REFUSAL_NOTE}${file} is refused by current admission (${reason})${detail === undefined ? "." : `: ${detail}.`}`,
      );
    }
    for (const note of fileNotes) {
      if (!notes.has(note) && notes.size === MAX_MIGRATION_REPLACEMENT_NOTES)
        return [...notes, MORE_REPLACEMENTS];
      notes.add(note);
    }
  }
  return [...notes];
}

export interface DatabaseMigrationStatement {
  readonly sql: string;
  readonly rlsTarget?: DatabaseMigrationRlsTarget;
  readonly captureTrigger?: DatabaseMigrationCaptureTrigger;
  readonly replacement?: DatabaseMigrationReplacement;
}

function tryReadOptional<T>(reader: () => T | undefined): T | undefined {
  try {
    return reader();
  } catch (error) {
    if (error instanceof DatabaseMigrationAdmissionError) return undefined;
    throw error;
  }
}

export function parseDatabaseMigrationStatements(
  sql: string,
): readonly DatabaseMigrationStatement[] {
  if (
    sql.length === 0 ||
    sql.includes("\0") ||
    sql.includes("\r") ||
    sql.charCodeAt(0) === 0xfeff
  ) {
    throw new DatabaseMigrationAdmissionError("invalid");
  }
  const statements = readMigrationSql(sql);
  if (statements.length === 0) throw new DatabaseMigrationAdmissionError("invalid");
  let previous: DatabaseMigrationReplacement | undefined;
  const admitted = statements.map((statement) => {
    rejectPlatformBoundarySql(statement.tokens, { allowWatchTriggers: true });
    const replacement = tryReadOptional(() => readMigrationReplacement(statement.tokens, previous));
    previous = replacement;
    const capture = tryReadOptional(() => readMigrationCaptureTrigger(statement.tokens));
    const rlsTarget =
      capture === undefined
        ? tryReadOptional(() => readMigrationRlsTarget(statement.tokens))
        : undefined;
    return Object.freeze({
      sql: statement.sql,
      ...(replacement === undefined ? {} : { replacement: Object.freeze(replacement) }),
      ...(capture === undefined ? {} : { captureTrigger: capture.target }),
      ...(rlsTarget === undefined ? {} : { rlsTarget }),
    });
  });
  return Object.freeze(admitted);
}

/**
 * Recognises `ALTER TABLE [IF EXISTS] [ONLY] name ADD [COLUMN|CONSTRAINT] [IF NOT EXISTS] name ...` from the tokens, so a
 * quoted, punctuated or non-ASCII name is read as CREATE TABLE reads it. Only a top-level comma that starts another
 * action can change the statement, so every comma outside parentheses and brackets must be followed by ADD; a comma
 * inside them, such as the elements of ARRAY[...], belongs to an expression. Parentheses and brackets must nest, so a
 * stray, mismatched or unclosed one refuses the statement. The rest of the column definition is left to PostgreSQL,
 * as before.
 */
function readAdditiveAlterTable(tokens: readonly MigrationSqlToken[]): boolean {
  let index = 0;
  const take = (keyword: string): boolean => {
    if (!isSqlKeyword(tokens[index], keyword)) return false;
    index += 1;
    return true;
  };
  const takeName = (): boolean => {
    const token = tokens[index];
    if (token?.kind !== "word" && token?.kind !== "identifier") return false;
    index += 1;
    return true;
  };
  if (!take("alter") || !take("table")) return false;
  if (take("if") && !take("exists")) return false;
  take("only");
  if (!takeName()) return false;
  while (tokens[index]?.kind === "symbol" && tokens[index]?.value === ".") {
    index += 1;
    if (!takeName()) return false;
  }
  if (!take("add")) return false;
  if (!take("column")) take("constraint");
  if (take("if") && (!take("not") || !take("exists"))) return false;
  if (!takeName()) return false;
  const expectedClosers: string[] = [];
  for (; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token?.kind !== "symbol") continue;
    if (token.value === "(") expectedClosers.push(")");
    else if (token.value === "[") expectedClosers.push("]");
    else if (token.value === ")" || token.value === "]") {
      if (expectedClosers.pop() !== token.value) return false;
    } else if (
      token.value === "," &&
      expectedClosers.length === 0 &&
      !isSqlKeyword(tokens[index + 1], "add")
    ) {
      return false;
    }
  }
  return expectedClosers.length === 0;
}
