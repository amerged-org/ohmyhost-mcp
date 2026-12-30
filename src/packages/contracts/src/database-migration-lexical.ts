import { isDatabaseWatchTriggerName } from "./database-events.js";
import { DatabaseMigrationAdmissionError } from "./database-migration-errors.js";

export interface MigrationSqlToken {
  readonly kind: "word" | "identifier" | "string" | "symbol";
  readonly value: string;
  readonly text: string;
}

export interface MigrationSqlStatement {
  readonly sql: string;
  readonly tokens: readonly MigrationSqlToken[];
}

// PostgreSQL's scanner reads every non-ASCII code point as an identifier or dollar-tag byte (scan.l: ident_start,
// ident_cont, dolq_start, dolq_cont), so the lexer uses the same classes instead of Unicode letters.
const IDENTIFIER_START = /[A-Za-z_]|\P{ASCII}/u;
const IDENTIFIER_PART = /[A-Za-z0-9_$]|\P{ASCII}/u;
const DOLLAR_TAG = /^\$(?:(?:[A-Za-z_]|\P{ASCII})(?:[A-Za-z0-9_]|\P{ASCII})*)?\$/u;

/** SQL-aware boundaries only; PostgreSQL remains the expression parser. */
export function readMigrationSql(sql: string): readonly MigrationSqlStatement[] {
  const statements: MigrationSqlStatement[] = [];
  let tokens: MigrationSqlToken[] = [];
  let start = 0;
  let index = 0;
  while (index < sql.length) {
    const character = sql[index] ?? "";
    const next = sql[index + 1];
    // PostgreSQL's scanner whitespace is ASCII only: a no-break space is an identifier byte to it.
    if (/[ \t\n\r\f\v]/u.test(character)) {
      index += 1;
      continue;
    }
    if (character === "-" && next === "-") {
      const newline = sql.indexOf("\n", index + 2);
      index = newline < 0 ? sql.length : newline + 1;
      continue;
    }
    if (character === "/" && next === "*") {
      index = skipBlockComment(sql, index + 2);
      continue;
    }
    if (character === ";") {
      if (tokens.length > 0) {
        statements.push(Object.freeze({ sql: sql.slice(start, index + 1).trim(), tokens }));
      }
      tokens = [];
      start = ++index;
      continue;
    }
    const tokenStart = index;
    let kind: MigrationSqlToken["kind"] = "symbol";
    let value = character;
    if (/[uU]/u.test(character) && next === "&" && /['"]/u.test(sql[index + 2] ?? "")) {
      // Unicode escapes can conceal reserved schema identifiers.
      throw new DatabaseMigrationAdmissionError("unsupported");
    }
    if (character === "'" || character === '"' || (/[eE]/u.test(character) && next === "'")) {
      const escaped = character !== "'" && character !== '"';
      const quote = character === '"' ? '"' : "'";
      const quoteStart = index + (escaped ? 1 : 0);
      index = skipQuoted(sql, quoteStart + 1, quote, escaped);
      kind = quote === '"' ? "identifier" : "string";
      value = sql.slice(quoteStart + 1, index - 1).replace(/""/gu, '"');
      // PostgreSQL silently truncates a longer identifier to 63 bytes, so an over-long one cannot be admitted as written.
      if (kind === "identifier") assertIdentifierFits(value);
    } else if (character === "$" && DOLLAR_TAG.test(sql.slice(index))) {
      const delimiter = DOLLAR_TAG.exec(sql.slice(index))?.[0] ?? "";
      const end = sql.indexOf(delimiter, index + delimiter.length);
      if (end < 0) throw new DatabaseMigrationAdmissionError("invalid");
      index = end + delimiter.length;
      kind = "string";
      value = sql.slice(tokenStart, index);
    } else if (IDENTIFIER_START.test(character)) {
      index += 1;
      while (index < sql.length && IDENTIFIER_PART.test(sql[index] ?? "")) index += 1;
      kind = "word";
      value = sql.slice(tokenStart, index).toLowerCase();
      // PostgreSQL truncates an unquoted name to 63 bytes as well, so an over-long word cannot be admitted as written.
      assertIdentifierFits(sql.slice(tokenStart, index));
    } else {
      index += 1;
    }
    tokens.push(Object.freeze({ kind, value, text: sql.slice(tokenStart, index) }));
  }
  if (tokens.length > 0) statements.push(Object.freeze({ sql: sql.slice(start).trim(), tokens }));
  return Object.freeze(statements);
}

function assertIdentifierFits(name: string): void {
  if (new TextEncoder().encode(name).byteLength <= 63) return;
  const shown = name.length > 100 ? `${name.slice(0, 100)}…` : name;
  throw new DatabaseMigrationAdmissionError(
    "invalid",
    `identifier "${shown}" is longer than the 63 bytes PostgreSQL keeps; shorten it`,
  );
}

function skipBlockComment(sql: string, index: number): number {
  let depth = 1;
  while (index < sql.length) {
    if (sql[index] === "/" && sql[index + 1] === "*") {
      depth += 1;
      index += 2;
    } else if (sql[index] === "*" && sql[index + 1] === "/") {
      depth -= 1;
      index += 2;
      if (depth === 0) return index;
    } else {
      index += 1;
    }
  }
  throw new DatabaseMigrationAdmissionError("invalid");
}

function skipQuoted(sql: string, index: number, quote: string, escaped: boolean): number {
  while (index < sql.length) {
    if (escaped && sql[index] === "\\") {
      index += 2;
    } else if (sql[index] === quote) {
      if (sql[index + 1] === quote) {
        index += 2;
      } else {
        const continuation = quote === "'" ? continuedStringStart(sql, index + 1) : undefined;
        if (continuation === undefined) return index + 1;
        // Keep the initial E-string's escape semantics in every continuation.
        index = continuation;
      }
    } else {
      index += 1;
    }
  }
  throw new DatabaseMigrationAdmissionError("invalid");
}

function continuedStringStart(sql: string, index: number): number | undefined {
  // Match PostgreSQL scan.l quotecontinue with a linear scan: at least one
  // newline, with line comments as whitespace. Block comments end continuation.
  let newline = false;
  while (index < sql.length) {
    const character = sql[index] ?? "";
    if (/[ \t\f\v\n\r]/u.test(character)) {
      newline ||= character === "\n" || character === "\r";
      index += 1;
    } else if (character === "-" && sql[index + 1] === "-") {
      index += 2;
      while (index < sql.length && sql[index] !== "\n" && sql[index] !== "\r") index += 1;
    } else {
      return character === "'" && newline ? index + 1 : undefined;
    }
  }
  return undefined;
}

export function isSqlKeyword(token: MigrationSqlToken | undefined, value: string): boolean {
  return token?.kind === "word" && token.value === value;
}

export interface PlatformBoundarySqlOptions {
  readonly allowManualTransactions?: boolean;
  readonly allowWatchTriggers?: boolean;
}

const ROUTINE_KIND_KEYWORDS = new Set(["function", "procedure", "routine", "aggregate"]);
const DDL_PRIVILEGE_STARTERS = new Set(["drop", "alter", "comment", "grant", "revoke", "security"]);

/** Returns the trigger identifier when the statement creates, alters, or drops a trigger. */
export function readTriggerStatementName(tokens: readonly MigrationSqlToken[]): string | undefined {
  let index = 0;
  if (isSqlKeyword(tokens[0], "create")) {
    index = 1;
    if (isSqlKeyword(tokens[index], "or") && isSqlKeyword(tokens[index + 1], "replace")) {
      index += 2;
    }
    if (isSqlKeyword(tokens[index], "constraint")) {
      index += 1;
    }
  } else if (isSqlKeyword(tokens[0], "drop") || isSqlKeyword(tokens[0], "alter")) {
    index = 1;
  } else {
    return undefined;
  }
  if (!isSqlKeyword(tokens[index], "trigger")) return undefined;
  index += 1;
  if (
    isSqlKeyword(tokens[0], "drop") &&
    isSqlKeyword(tokens[index], "if") &&
    isSqlKeyword(tokens[index + 1], "exists")
  ) {
    index += 2;
  }
  const name = tokens[index];
  if (name?.kind !== "word" && name?.kind !== "identifier") return undefined;
  return name.kind === "word"
    ? name.text.replace(/[A-Z]/gu, (letter) => letter.toLowerCase())
    : name.value;
}

function isRoutineDdlStatement(tokens: readonly MigrationSqlToken[]): boolean {
  const first = tokens[0]?.kind === "word" ? tokens[0].value : "";
  if (!DDL_PRIVILEGE_STARTERS.has(first)) return false;
  for (let index = 1; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token?.kind !== "word") continue;
    if (token.value === "as" || token.value === "where" || token.value === "using") return false;
    if (ROUTINE_KIND_KEYWORDS.has(token.value) && !isSqlKeyword(tokens[index - 1], "execute")) {
      return true;
    }
  }
  return false;
}

function isCreateRoutineHeaderTarget(tokens: readonly MigrationSqlToken[], index: number): boolean {
  if (!isSqlKeyword(tokens[0], "create")) return false;
  const prev1 = tokens[index - 1];
  const prev2 = tokens[index - 2];
  if (
    prev1?.kind === "word" &&
    ROUTINE_KIND_KEYWORDS.has(prev1.value) &&
    !isSqlKeyword(prev2, "execute")
  ) {
    return true;
  }
  const prev3 = tokens[index - 3];
  const prev4 = tokens[index - 4];
  return (
    prev1?.kind === "symbol" &&
    prev1.value === "." &&
    (prev2?.kind === "word" || prev2?.kind === "identifier") &&
    prev3?.kind === "word" &&
    ROUTINE_KIND_KEYWORDS.has(prev3.value) &&
    !isSqlKeyword(prev4, "execute")
  );
}

function unquoteStringToken(token: MigrationSqlToken): string {
  const raw = token.text;
  if (raw.startsWith("$")) {
    const delimiter = DOLLAR_TAG.exec(raw)?.[0] ?? "";
    return delimiter.length > 0 ? raw.slice(delimiter.length, raw.length - delimiter.length) : raw;
  }
  const escaped = /^[eE]'/u.test(raw);
  const quoteStart = raw.indexOf("'");
  if (quoteStart < 0) return raw;
  let out = "";
  let index = quoteStart + 1;
  while (index < raw.length) {
    const ch = raw[index] ?? "";
    if (escaped && ch === "\\") {
      const next = raw[index + 1] ?? "";
      if (next === "n") {
        out += "\n";
        index += 2;
      } else if (next === "r") {
        out += "\r";
        index += 2;
      } else if (next === "t") {
        out += "\t";
        index += 2;
      } else if (next === "b") {
        out += "\b";
        index += 2;
      } else if (next === "f") {
        out += "\f";
        index += 2;
      } else if (next === "x") {
        const hex = /^[0-9a-fA-F]{1,2}/u.exec(raw.slice(index + 2))?.[0];
        if (hex) {
          out += String.fromCodePoint(Number.parseInt(hex, 16));
          index += 2 + hex.length;
        } else {
          out += "x";
          index += 2;
        }
      } else if (next === "u") {
        const hex = /^[0-9a-fA-F]{4}/u.exec(raw.slice(index + 2))?.[0];
        if (hex) {
          out += String.fromCodePoint(Number.parseInt(hex, 16));
          index += 6;
        } else {
          out += "u";
          index += 2;
        }
      } else if (next === "U") {
        const hex = /^[0-9a-fA-F]{8}/u.exec(raw.slice(index + 2))?.[0];
        if (hex) {
          const cp = Number.parseInt(hex, 16);
          out += cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
          index += 10;
        } else {
          out += "U";
          index += 2;
        }
      } else if (/^[0-7]{1,3}/u.test(raw.slice(index + 1))) {
        const oct = /^[0-7]{1,3}/u.exec(raw.slice(index + 1))?.[0] ?? "0";
        out += String.fromCodePoint(Number.parseInt(oct, 8) & 0xff);
        index += 1 + oct.length;
      } else {
        out += next;
        index += next ? 2 : 1;
      }
      continue;
    }
    if (ch === "'") {
      if (raw[index + 1] === "'") {
        out += "'";
        index += 2;
        continue;
      }
      const continuation = continuedStringStart(raw, index + 1);
      if (continuation !== undefined) {
        index = continuation;
        continue;
      }
      break;
    }
    out += ch;
    index += 1;
  }
  return out;
}

function isExecutableBodyStatement(tokens: readonly MigrationSqlToken[]): boolean {
  if (isSqlKeyword(tokens[0], "do")) return true;
  if (!isSqlKeyword(tokens[0], "create")) return false;
  for (let index = 1; index < tokens.length; index += 1) {
    if (isSqlKeyword(tokens[index], "function") || isSqlKeyword(tokens[index], "procedure")) {
      return true;
    }
  }
  return false;
}

function isManualTransactionControl(tokens: readonly MigrationSqlToken[]): boolean {
  return (
    isSqlKeyword(tokens[0], "begin") ||
    (isSqlKeyword(tokens[0], "start") && isSqlKeyword(tokens[1], "transaction")) ||
    isSqlKeyword(tokens[0], "commit") ||
    isSqlKeyword(tokens[0], "rollback") ||
    isSqlKeyword(tokens[0], "end") ||
    isSqlKeyword(tokens[0], "abort") ||
    (isSqlKeyword(tokens[0], "prepare") && isSqlKeyword(tokens[1], "transaction")) ||
    isSqlKeyword(tokens[0], "savepoint") ||
    isSqlKeyword(tokens[0], "release")
  );
}

function assertAllowedReservedCalls(tokens: readonly MigrationSqlToken[]): void {
  const routineDdl = isRoutineDdlStatement(tokens);
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token?.kind !== "word" && token?.kind !== "identifier") continue;
    const lower = token.value.toLowerCase();
    if (lower === "pgcf") {
      const exactSchema = token.kind === "word" || token.value === "pgcf";
      const member = tokens[index + 2];
      const exactMember =
        member !== undefined &&
        ((member.kind === "word" && (member.value === "emit" || member.value === "capture")) ||
          (member.kind === "identifier" &&
            (member.value === "emit" || member.value === "capture")));
      if (
        routineDdl ||
        isCreateRoutineHeaderTarget(tokens, index) ||
        !exactSchema ||
        tokens[index + 1]?.kind !== "symbol" ||
        tokens[index + 1]?.value !== "." ||
        !exactMember ||
        tokens[index + 3]?.kind !== "symbol" ||
        tokens[index + 3]?.value !== "("
      ) {
        throw new DatabaseMigrationAdmissionError("unsupported");
      }
      continue;
    }
    if (lower === "ohmyhost") {
      const exactSchema = token.kind === "word" || token.value === "ohmyhost";
      const member = tokens[index + 2];
      const exactMember =
        member !== undefined &&
        ((member.kind === "word" && (member.value === "user_id" || member.value === "claims")) ||
          (member.kind === "identifier" &&
            (member.value === "user_id" || member.value === "claims")));
      if (
        routineDdl ||
        isCreateRoutineHeaderTarget(tokens, index) ||
        !exactSchema ||
        tokens[index + 1]?.kind !== "symbol" ||
        tokens[index + 1]?.value !== "." ||
        !exactMember ||
        tokens[index + 3]?.kind !== "symbol" ||
        tokens[index + 3]?.value !== "(" ||
        tokens[index + 4]?.kind !== "symbol" ||
        tokens[index + 4]?.value !== ")"
      ) {
        throw new DatabaseMigrationAdmissionError("unsupported");
      }
    }
  }
}

function rejectFallbackBodyReferences(body: string): void {
  if (/\bu&['"]/iu.test(body)) {
    throw new DatabaseMigrationAdmissionError("unsupported");
  }
  const matcher = /(?:\b(?:ohmyhost|pgcf)\b|"ohmyhost"|"pgcf")/giu;
  for (const match of body.matchAll(matcher)) {
    const start = match.index ?? 0;
    const text = match[0];
    const rest = body.slice(start + text.length);
    if (text.toLowerCase().replaceAll('"', "") === "ohmyhost") {
      if (!/^\s*\.\s*(?:user_id|claims)\s*\(\s*\)/u.test(rest)) {
        throw new DatabaseMigrationAdmissionError("unsupported");
      }
    } else if (!/^\s*\.\s*(?:emit|capture)\s*\(/u.test(rest)) {
      throw new DatabaseMigrationAdmissionError("unsupported");
    }
  }
}

function inspectExecutableBodies(
  tokens: readonly MigrationSqlToken[],
  options: PlatformBoundarySqlOptions,
  insideBody = false,
): void {
  if (!insideBody && !isExecutableBodyStatement(tokens)) return;
  for (const token of tokens) {
    if (token.kind !== "string") continue;
    const body = unquoteStringToken(token);
    if (!/ohmyhost|pgcf|u&['"]/iu.test(body)) continue;
    if (/\bu&['"]/iu.test(body)) {
      throw new DatabaseMigrationAdmissionError("unsupported");
    }
    try {
      const inner = readMigrationSql(body);
      for (const statement of inner) {
        rejectPlatformBoundarySqlImpl(
          statement.tokens,
          {
            allowManualTransactions: true,
            ...(options.allowWatchTriggers === undefined
              ? {}
              : { allowWatchTriggers: options.allowWatchTriggers }),
          },
          true,
        );
      }
    } catch (error) {
      if (error instanceof DatabaseMigrationAdmissionError && error.reason !== "invalid") {
        throw error;
      }
      rejectFallbackBodyReferences(body);
    }
  }
}

function rejectPlatformBoundarySqlImpl(
  tokens: readonly MigrationSqlToken[],
  options: PlatformBoundarySqlOptions,
  insideBody: boolean,
): void {
  if (!options.allowManualTransactions && isManualTransactionControl(tokens)) {
    throw new DatabaseMigrationAdmissionError(
      "destructive",
      "manual transaction control is not allowed",
    );
  }
  if (!options.allowWatchTriggers) {
    const triggerName = readTriggerStatementName(tokens);
    const isPlainCreate =
      isSqlKeyword(tokens[0], "create") &&
      !(isSqlKeyword(tokens[1], "or") && isSqlKeyword(tokens[2], "replace"));
    const callsPgcfCapture =
      isPlainCreate &&
      tokens.some(
        (token, index) =>
          (token.kind === "word" || token.kind === "identifier") &&
          token.value.toLowerCase() === "pgcf" &&
          tokens[index + 1]?.kind === "symbol" &&
          tokens[index + 1]?.value === "." &&
          (tokens[index + 2]?.kind === "word" || tokens[index + 2]?.kind === "identifier") &&
          tokens[index + 2]?.value.toLowerCase() === "capture",
      );
    if (
      triggerName !== undefined &&
      (!isPlainCreate || callsPgcfCapture) &&
      tokens.some(
        (token) =>
          (token.kind === "word" || token.kind === "identifier") &&
          isDatabaseWatchTriggerName(
            token.kind === "word"
              ? token.text.replace(/[A-Z]/gu, (letter) => letter.toLowerCase())
              : token.value,
          ),
      )
    ) {
      throw new DatabaseMigrationAdmissionError("unsupported", "reserved watch trigger name");
    }
  }
  assertAllowedReservedCalls(tokens);
  inspectExecutableBodies(tokens, options, insideBody);
}

/**
 * Enforces only platform isolation boundaries: optional manual transaction control rejection,
 * reserved watch trigger name protection, and reserved ohmyhost/pgcf schema boundaries.
 */
export function rejectPlatformBoundarySql(
  tokens: readonly MigrationSqlToken[],
  options: PlatformBoundarySqlOptions = {},
): void {
  rejectPlatformBoundarySqlImpl(tokens, options, false);
}

export function rejectMigrationSqlReferences(
  tokens: readonly MigrationSqlToken[],
  _allowIdentityHelpers = false,
): void {
  void _allowIdentityHelpers;
  rejectPlatformBoundarySql(tokens, {
    allowManualTransactions: true,
    allowWatchTriggers: true,
  });
}
