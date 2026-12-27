import type { CompanyAccessCliPort } from "./product-api.js";

const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/u;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9._-]{0,79}$/u;

export type CompanyAccessCommandLabel =
  | "company-access provider get"
  | "company-access provider set"
  | "company-access matrix"
  | "company-access group create"
  | "company-access group delete"
  | "company-access group member-add"
  | "company-access group member-remove"
  | "company-access member upsert"
  | "company-access member revoke"
  | "company-access bundle create"
  | "company-access bundle delete"
  | "company-access project get"
  | "company-access project policy-set"
  | "company-access project grant-set"
  | "company-access project grant-delete"
  | "company-access sync-cloudflare"
  | "company-access webhook list"
  | "company-access webhook create"
  | "company-access webhook revoke"
  | "company-access onboarding-deliveries"
  | "portal session"
  | "portal apps"
  | "portal templates"
  | "database grant list"
  | "database grant create"
  | "database grant get"
  | "database grant update"
  | "database grant revoke"
  | "database grant schema"
  | "database grant binding"
  | "database grant bind"
  | "database grant unbind"
  | "database grant key-list"
  | "database grant key-create"
  | "database grant key-revoke"
  | "database grant query";

export const COMPANY_ACCESS_HELP_USAGE = {
  "company-access provider get": "ohmyhost company-access provider get --org ULID --json",
  "company-access provider set":
    "ohmyhost company-access provider set --org ULID --mode cloudflare_access|none [--team-domain SLUG_OR_URL] --json",
  "company-access matrix": "ohmyhost company-access matrix --org ULID --json",
  "company-access group create":
    "ohmyhost company-access group create --org ULID --slug SLUG --name NAME [--description TEXT] [--external-ref REF] --json",
  "company-access group delete":
    "ohmyhost company-access group delete --org ULID --group ULID --yes --json",
  "company-access group member-add":
    "ohmyhost company-access group member-add --org ULID --group ULID --member ULID --json",
  "company-access group member-remove":
    "ohmyhost company-access group member-remove --org ULID --group ULID --member ULID --json",
  "company-access member upsert":
    "ohmyhost company-access member upsert --org ULID --issuer URL --subject SUB [--type user|service_token] [--email EMAIL] [--name NAME] [--groups ULID[,ULID...]] --json",
  "company-access member revoke":
    "ohmyhost company-access member revoke --org ULID --member ULID --yes --json",
  "company-access bundle create":
    "ohmyhost company-access bundle create --org ULID --slug SLUG --name NAME --match all_active_members|group|manual [--match-group ULID] --items-json JSON --json",
  "company-access bundle delete":
    "ohmyhost company-access bundle delete --org ULID --bundle ULID --yes --json",
  "company-access project get":
    "ohmyhost company-access project get --project ULID --environment dev|prod --json",
  "company-access project policy-set":
    "ohmyhost company-access project policy-set --project ULID --environment dev|prod --mode public|cloudflare_access [--aud TAG] [--block-default-host true|false] [--allow-all-members true|false] [--public-paths PATH[,PATH...]] --json",
  "company-access project grant-set":
    "ohmyhost company-access project grant-set --project ULID --environment dev|prod --subject-kind group|member --subject-id ULID --role viewer|editor|admin --json",
  "company-access project grant-delete":
    "ohmyhost company-access project grant-delete --project ULID --environment dev|prod --grant ULID --yes --json",
  "company-access sync-cloudflare":
    "ohmyhost company-access sync-cloudflare --project ULID --environment dev|prod --account HEX32 --cf-token TOKEN --domain HOST --name NAME [--session-duration 24h] [--app-id ID] [--apply-policy true|false] --json",
  "company-access webhook list": "ohmyhost company-access webhook list --org ULID --json",
  "company-access webhook create":
    "ohmyhost company-access webhook create --org ULID --url HTTPS_URL [--events CSV] [--description TEXT] --json",
  "company-access webhook revoke":
    "ohmyhost company-access webhook revoke --org ULID --webhook ULID --yes --json",
  "company-access onboarding-deliveries":
    "ohmyhost company-access onboarding-deliveries --org ULID --json",
  "portal session": "ohmyhost portal session --org ULID --json",
  "portal apps": "ohmyhost portal apps --org ULID [--member ULID] [--email EMAIL] --json",
  "portal templates": "ohmyhost portal templates --org ULID [--category CATEGORY] --json",
  "database grant list":
    "ohmyhost database grant list --project ULID --environment dev|prod --json",
  "database grant create":
    "ohmyhost database grant create --project ULID --environment dev|prod --name NAME [--owned-schema SCHEMA] --policy-json JSON [--allow-direct-sql true|false] [--allow-sql-export true|false] --json",
  "database grant get":
    "ohmyhost database grant get --project ULID --environment dev|prod --grant ULID --json",
  "database grant update":
    "ohmyhost database grant update --project ULID --environment dev|prod --grant ULID [--policy-json JSON] [--allow-direct-sql true|false] [--allow-sql-export true|false] --json",
  "database grant revoke":
    "ohmyhost database grant revoke --project ULID --environment dev|prod --grant ULID --yes --json",
  "database grant schema":
    "ohmyhost database grant schema --project ULID --environment dev|prod --grant ULID [--include-synthetic true|false] --json",
  "database grant binding":
    "ohmyhost database grant binding --project ULID --environment dev|prod --json",
  "database grant bind":
    "ohmyhost database grant bind --project ULID --environment dev|prod --grant ULID --json",
  "database grant unbind":
    "ohmyhost database grant unbind --project ULID --environment dev|prod --yes --json",
  "database grant key-list":
    "ohmyhost database grant key-list --project ULID --environment dev|prod --grant ULID --json",
  "database grant key-create":
    "ohmyhost database grant key-create --project ULID --environment dev|prod --grant ULID --name NAME --expires-at ISO --json",
  "database grant key-revoke":
    "ohmyhost database grant key-revoke --project ULID --environment dev|prod --grant ULID --key ULID --yes --json",
  "database grant query":
    "ohmyhost database grant query --sql SQL [--mode query] [--grant-key-stdin] --json (the grant key comes from OHMYHOST_GRANT_KEY or standard input; no login is used)",
} as const satisfies Readonly<Record<CompanyAccessCommandLabel, string>>;

export type CompanyAccessCliRequest =
  | { readonly label: "company-access provider get"; readonly organizationId: string }
  | {
      readonly label: "company-access provider set";
      readonly organizationId: string;
      readonly mode: "none" | "cloudflare_access";
      readonly teamDomain?: string;
    }
  | { readonly label: "company-access matrix"; readonly organizationId: string }
  | {
      readonly label: "company-access group create";
      readonly organizationId: string;
      readonly slug: string;
      readonly name: string;
      readonly description?: string;
      readonly externalRef?: string;
    }
  | {
      readonly label: "company-access group delete";
      readonly organizationId: string;
      readonly groupId: string;
    }
  | {
      readonly label: "company-access group member-add";
      readonly organizationId: string;
      readonly groupId: string;
      readonly memberId: string;
    }
  | {
      readonly label: "company-access group member-remove";
      readonly organizationId: string;
      readonly groupId: string;
      readonly memberId: string;
    }
  | {
      readonly label: "company-access member upsert";
      readonly organizationId: string;
      readonly issuer: string;
      readonly subject: string;
      readonly principalType?: "user" | "service_token";
      readonly email?: string;
      readonly displayName?: string;
      readonly groupIds?: readonly string[];
    }
  | {
      readonly label: "company-access member revoke";
      readonly organizationId: string;
      readonly memberId: string;
    }
  | {
      readonly label: "company-access bundle create";
      readonly organizationId: string;
      readonly slug: string;
      readonly name: string;
      readonly matchRuleType: "all_active_members" | "group" | "manual";
      readonly matchGroupId?: string;
      readonly items: readonly {
        readonly project_id: string;
        readonly environment: "dev" | "prod";
        readonly role: "viewer" | "editor" | "admin";
      }[];
    }
  | {
      readonly label: "company-access bundle delete";
      readonly organizationId: string;
      readonly bundleId: string;
    }
  | {
      readonly label: "company-access project get";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
    }
  | {
      readonly label: "company-access project policy-set";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly mode: "public" | "cloudflare_access";
      readonly cfAccessAud?: string;
      readonly blockDefaultHost?: boolean;
      readonly allowAllWorkspaceMembers?: boolean;
      readonly publicPaths?: readonly string[];
    }
  | {
      readonly label: "company-access project grant-set";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly subjectKind: "group" | "member";
      readonly subjectId: string;
      readonly role: "viewer" | "editor" | "admin";
    }
  | {
      readonly label: "company-access project grant-delete";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
    }
  | {
      readonly label: "company-access sync-cloudflare";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly accountId: string;
      readonly cfToken: string;
      readonly domain: string;
      readonly appName: string;
      readonly sessionDuration?: string;
      readonly existingAppId?: string;
      readonly applyPolicy?: boolean;
    }
  | { readonly label: "company-access webhook list"; readonly organizationId: string }
  | {
      readonly label: "company-access webhook create";
      readonly organizationId: string;
      readonly url: string;
      readonly events?: readonly (
        | "workspace.member.provisioned"
        | "workspace.member.deprovisioned"
      )[];
      readonly description?: string;
    }
  | {
      readonly label: "company-access webhook revoke";
      readonly organizationId: string;
      readonly webhookId: string;
    }
  | { readonly label: "company-access onboarding-deliveries"; readonly organizationId: string }
  | { readonly label: "portal session"; readonly organizationId: string }
  | {
      readonly label: "portal apps";
      readonly organizationId: string;
      readonly memberId?: string;
      readonly email?: string;
    }
  | {
      readonly label: "portal templates";
      readonly organizationId: string;
      readonly category?: string;
    }
  | {
      readonly label: "database grant list";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
    }
  | {
      readonly label: "database grant create";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly name: string;
      readonly ownedSchema?: string;
      readonly policy: Record<string, unknown>;
      readonly allowDirectSql?: boolean;
      readonly allowSqlExport?: boolean;
    }
  | {
      readonly label: "database grant get";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
    }
  | {
      readonly label: "database grant update";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
      readonly policy?: Record<string, unknown>;
      readonly allowDirectSql?: boolean;
      readonly allowSqlExport?: boolean;
    }
  | {
      readonly label: "database grant revoke";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
    }
  | {
      readonly label: "database grant schema";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
      readonly includeSynthetic?: boolean;
    }
  | {
      readonly label: "database grant binding";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
    }
  | {
      readonly label: "database grant bind";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
    }
  | {
      readonly label: "database grant unbind";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
    }
  | {
      readonly label: "database grant key-list";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
    }
  | {
      readonly label: "database grant key-create";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
      readonly name: string;
      readonly expiresAt: string;
    }
  | {
      readonly label: "database grant key-revoke";
      readonly projectId: string;
      readonly environment: "dev" | "prod";
      readonly grantId: string;
      readonly keyId: string;
    }
  | {
      readonly label: "database grant query";
      readonly sql: string;
      readonly mode: "query";
      readonly grantKeyStdin: boolean;
    };

export function parseCompanyAccessCommandLabel(
  values: readonly string[],
  root: "company-access" | "portal" | "database" = "company-access",
): CompanyAccessCommandLabel | undefined {
  const [a, b, c] = values;
  if (root === "portal") {
    const candidate = a ? `portal ${a}` : "";
    return candidate in COMPANY_ACCESS_HELP_USAGE
      ? (candidate as CompanyAccessCommandLabel)
      : undefined;
  }
  if (root === "database") {
    const candidate = a === "grant" && b ? `database grant ${b}` : "";
    return candidate in COMPANY_ACCESS_HELP_USAGE
      ? (candidate as CompanyAccessCommandLabel)
      : undefined;
  }
  if (a === "matrix" || a === "sync-cloudflare" || a === "onboarding-deliveries") {
    return `company-access ${a}` as CompanyAccessCommandLabel;
  }
  const candidate = a && b ? `company-access ${a} ${b}` : "";
  void c;
  return candidate in COMPANY_ACCESS_HELP_USAGE
    ? (candidate as CompanyAccessCommandLabel)
    : undefined;
}

function parseFlags(
  tokens: string[],
  allowed: readonly string[],
  fail: (detail: string) => Error,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < tokens.length; i += 2) {
    const flag = tokens[i];
    const value = tokens[i + 1];
    if (!flag || !flag.startsWith("--") || value === undefined || value.startsWith("--")) {
      throw fail("Supply complete --flag value pairs.");
    }
    if (!allowed.includes(flag) || Object.hasOwn(result, flag)) {
      throw fail(`Unsupported or duplicate option: ${flag}`);
    }
    result[flag] = value;
  }
  return result;
}

function reqUlid(map: Record<string, string>, flag: string, fail: (d: string) => Error): string {
  const v = map[flag];
  if (!v || !ULID_PATTERN.test(v)) throw fail(`${flag} must be a valid ULID.`);
  return v;
}

function parseBool(v: string, flag: string, fail: (d: string) => Error): boolean {
  if (v === "true") return true;
  if (v === "false") return false;
  throw fail(`${flag} must be true or false.`);
}

function parseEnv(v: string | undefined, fail: (d: string) => Error): "dev" | "prod" {
  if (v !== "dev" && v !== "prod") throw fail("--environment must be dev or prod.");
  return v;
}

const DESTRUCTIVE_LABELS = new Set<CompanyAccessCommandLabel>([
  "company-access group delete",
  "company-access member revoke",
  "company-access bundle delete",
  "company-access project grant-delete",
  "company-access webhook revoke",
  "database grant revoke",
  "database grant unbind",
  "database grant key-revoke",
]);

export function parseCompanyAccessRequest(
  values: string[],
  flags: {
    readonly stdin: boolean;
    readonly yes: boolean;
    readonly wait: boolean;
    readonly follow: boolean;
    readonly dryRun: boolean;
    readonly revoke: boolean;
  },
  fail: (detail: string) => Error,
  root: "company-access" | "portal" | "database" = "company-access",
): CompanyAccessCliRequest {
  if (flags.stdin || flags.wait || flags.follow || flags.dryRun || flags.revoke) {
    throw fail(`Unsupported modifier for ${root} command.`);
  }
  const label = parseCompanyAccessCommandLabel(values, root);
  if (!label) throw fail(`Unknown ${root} subcommand.`);
  if (
    label === "company-access matrix" ||
    label === "company-access sync-cloudflare" ||
    label === "company-access onboarding-deliveries" ||
    root === "portal"
  ) {
    values.shift();
  } else {
    values.shift();
    values.shift();
  }

  const destructive = DESTRUCTIVE_LABELS.has(label);
  if (flags.yes !== destructive) {
    throw fail(destructive ? "Pass --yes for destructive actions." : "Unexpected --yes flag.");
  }

  switch (label) {
    case "company-access provider get": {
      const opts = parseFlags(values, ["--org"], fail);
      return { label, organizationId: reqUlid(opts, "--org", fail) };
    }
    case "company-access provider set": {
      const opts = parseFlags(values, ["--org", "--mode", "--team-domain"], fail);
      const mode = opts["--mode"];
      if (mode !== "none" && mode !== "cloudflare_access")
        throw fail("--mode must be none or cloudflare_access.");
      if (mode === "cloudflare_access" && !opts["--team-domain"]) {
        throw fail("--team-domain is required when mode is cloudflare_access.");
      }
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        mode,
        ...(opts["--team-domain"] ? { teamDomain: opts["--team-domain"] } : {}),
      };
    }
    case "company-access matrix": {
      const opts = parseFlags(values, ["--org"], fail);
      return { label, organizationId: reqUlid(opts, "--org", fail) };
    }
    case "company-access group create": {
      const opts = parseFlags(
        values,
        ["--org", "--slug", "--name", "--description", "--external-ref"],
        fail,
      );
      const slug = opts["--slug"];
      const name = opts["--name"];
      if (!slug || !SLUG_PATTERN.test(slug)) throw fail("--slug is invalid.");
      if (!name || name.trim().length < 1 || name.length > 120) throw fail("--name is invalid.");
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        slug,
        name: name.trim(),
        ...(opts["--description"] !== undefined ? { description: opts["--description"] } : {}),
        ...(opts["--external-ref"] !== undefined ? { externalRef: opts["--external-ref"] } : {}),
      };
    }
    case "company-access group delete": {
      const opts = parseFlags(values, ["--org", "--group"], fail);
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        groupId: reqUlid(opts, "--group", fail),
      };
    }
    case "company-access group member-add":
    case "company-access group member-remove": {
      const opts = parseFlags(values, ["--org", "--group", "--member"], fail);
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        groupId: reqUlid(opts, "--group", fail),
        memberId: reqUlid(opts, "--member", fail),
      };
    }
    case "company-access member upsert": {
      const opts = parseFlags(
        values,
        ["--org", "--issuer", "--subject", "--type", "--email", "--name", "--groups"],
        fail,
      );
      const issuer = opts["--issuer"]?.trim();
      const subject = opts["--subject"]?.trim();
      if (!issuer) throw fail("--issuer is required.");
      if (!subject) throw fail("--subject is required.");
      const rawType = opts["--type"];
      if (rawType !== undefined && rawType !== "user" && rawType !== "service_token") {
        throw fail("--type must be user or service_token.");
      }
      const groupIds = opts["--groups"]
        ? opts["--groups"]
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
      if (groupIds?.some((g) => !ULID_PATTERN.test(g))) {
        throw fail("--groups must contain valid ULIDs.");
      }
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        issuer,
        subject,
        ...(rawType ? { principalType: rawType } : {}),
        ...(opts["--email"] ? { email: opts["--email"] } : {}),
        ...(opts["--name"] ? { displayName: opts["--name"] } : {}),
        ...(groupIds ? { groupIds } : {}),
      };
    }
    case "company-access member revoke": {
      const opts = parseFlags(values, ["--org", "--member"], fail);
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        memberId: reqUlid(opts, "--member", fail),
      };
    }
    case "company-access bundle create": {
      const opts = parseFlags(
        values,
        ["--org", "--slug", "--name", "--match", "--match-group", "--items-json"],
        fail,
      );
      const slug = opts["--slug"];
      const name = opts["--name"];
      const match = opts["--match"];
      if (!slug || !SLUG_PATTERN.test(slug)) throw fail("--slug is invalid.");
      if (!name || name.trim().length < 1) throw fail("--name is required.");
      if (match !== "all_active_members" && match !== "group" && match !== "manual") {
        throw fail("--match must be all_active_members, group, or manual.");
      }
      if (match === "group" && !opts["--match-group"]) {
        throw fail("--match-group is required when --match is group.");
      }
      let items: unknown;
      try {
        items = JSON.parse(opts["--items-json"] ?? "[]");
      } catch {
        throw fail("--items-json must be valid JSON array.");
      }
      if (!Array.isArray(items)) throw fail("--items-json must be a JSON array.");
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        slug,
        name: name.trim(),
        matchRuleType: match,
        ...(opts["--match-group"] ? { matchGroupId: reqUlid(opts, "--match-group", fail) } : {}),
        items: items as {
          readonly project_id: string;
          readonly environment: "dev" | "prod";
          readonly role: "viewer" | "editor" | "admin";
        }[],
      };
    }
    case "company-access bundle delete": {
      const opts = parseFlags(values, ["--org", "--bundle"], fail);
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        bundleId: reqUlid(opts, "--bundle", fail),
      };
    }
    case "company-access project get": {
      const opts = parseFlags(values, ["--project", "--environment"], fail);
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
      };
    }
    case "company-access project policy-set": {
      const opts = parseFlags(
        values,
        [
          "--project",
          "--environment",
          "--mode",
          "--aud",
          "--block-default-host",
          "--allow-all-members",
          "--public-paths",
        ],
        fail,
      );
      const mode = opts["--mode"];
      if (mode !== "public" && mode !== "cloudflare_access") {
        throw fail("--mode must be public or cloudflare_access.");
      }
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        mode,
        ...(opts["--aud"] ? { cfAccessAud: opts["--aud"] } : {}),
        ...(opts["--block-default-host"]
          ? {
              blockDefaultHost: parseBool(
                opts["--block-default-host"],
                "--block-default-host",
                fail,
              ),
            }
          : {}),
        ...(opts["--allow-all-members"]
          ? {
              allowAllWorkspaceMembers: parseBool(
                opts["--allow-all-members"],
                "--allow-all-members",
                fail,
              ),
            }
          : {}),
        ...(opts["--public-paths"] !== undefined
          ? {
              publicPaths: opts["--public-paths"]
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : {}),
      };
    }
    case "company-access project grant-set": {
      const opts = parseFlags(
        values,
        ["--project", "--environment", "--subject-kind", "--subject-id", "--role"],
        fail,
      );
      const subjectKind = opts["--subject-kind"];
      const role = opts["--role"];
      if (subjectKind !== "group" && subjectKind !== "member") {
        throw fail("--subject-kind must be group or member.");
      }
      if (role !== "viewer" && role !== "editor" && role !== "admin") {
        throw fail("--role must be viewer, editor, or admin.");
      }
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        subjectKind,
        subjectId: reqUlid(opts, "--subject-id", fail),
        role,
      };
    }
    case "company-access project grant-delete": {
      const opts = parseFlags(values, ["--project", "--environment", "--grant"], fail);
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        grantId: reqUlid(opts, "--grant", fail),
      };
    }
    case "company-access sync-cloudflare": {
      const opts = parseFlags(
        values,
        [
          "--project",
          "--environment",
          "--account",
          "--cf-token",
          "--domain",
          "--name",
          "--session-duration",
          "--app-id",
          "--apply-policy",
        ],
        fail,
      );
      const accountId = opts["--account"] ?? "";
      const cfToken = opts["--cf-token"] ?? "";
      const domain = opts["--domain"] ?? "";
      const appName = opts["--name"] ?? "";
      if (!/^[a-f0-9]{32}$/u.test(accountId)) throw fail("--account must be 32 hex chars.");
      if (cfToken.length < 20) throw fail("--cf-token is required.");
      if (!domain.trim()) throw fail("--domain is required.");
      if (!appName.trim()) throw fail("--name is required.");
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        accountId,
        cfToken,
        domain: domain.trim(),
        appName: appName.trim(),
        ...(opts["--session-duration"] ? { sessionDuration: opts["--session-duration"] } : {}),
        ...(opts["--app-id"] ? { existingAppId: opts["--app-id"] } : {}),
        ...(opts["--apply-policy"]
          ? { applyPolicy: parseBool(opts["--apply-policy"], "--apply-policy", fail) }
          : {}),
      };
    }
    case "company-access webhook list":
    case "company-access onboarding-deliveries":
    case "portal session": {
      const opts = parseFlags(values, ["--org"], fail);
      return { label, organizationId: reqUlid(opts, "--org", fail) };
    }
    case "company-access webhook create": {
      const opts = parseFlags(values, ["--org", "--url", "--events", "--description"], fail);
      const url = opts["--url"] ?? "";
      if (!url.startsWith("https://")) throw fail("--url must start with https://.");
      const events = opts["--events"]
        ? (opts["--events"]
            .split(",")
            .map((e) => e.trim())
            .filter(Boolean) as (
            | "workspace.member.provisioned"
            | "workspace.member.deprovisioned"
          )[])
        : undefined;
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        url,
        ...(events ? { events } : {}),
        ...(opts["--description"] !== undefined ? { description: opts["--description"] } : {}),
      };
    }
    case "company-access webhook revoke": {
      const opts = parseFlags(values, ["--org", "--webhook"], fail);
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        webhookId: reqUlid(opts, "--webhook", fail),
      };
    }
    case "portal apps": {
      const opts = parseFlags(values, ["--org", "--member", "--email"], fail);
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        ...(opts["--member"] ? { memberId: reqUlid(opts, "--member", fail) } : {}),
        ...(opts["--email"] ? { email: opts["--email"] } : {}),
      };
    }
    case "portal templates": {
      const opts = parseFlags(values, ["--org", "--category"], fail);
      return {
        label,
        organizationId: reqUlid(opts, "--org", fail),
        ...(opts["--category"] ? { category: opts["--category"] } : {}),
      };
    }
    case "database grant list":
    case "database grant binding":
    case "database grant unbind": {
      const opts = parseFlags(values, ["--project", "--environment"], fail);
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
      };
    }
    case "database grant create": {
      const opts = parseFlags(
        values,
        [
          "--project",
          "--environment",
          "--name",
          "--owned-schema",
          "--policy-json",
          "--allow-direct-sql",
          "--allow-sql-export",
        ],
        fail,
      );
      const name = opts["--name"]?.trim();
      if (!name) throw fail("--name is required.");
      let policy: unknown;
      try {
        policy = JSON.parse(opts["--policy-json"] ?? "");
      } catch {
        throw fail("--policy-json must be valid JSON.");
      }
      if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
        throw fail("--policy-json must be a JSON object.");
      }
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        name,
        ...(opts["--owned-schema"] ? { ownedSchema: opts["--owned-schema"] } : {}),
        policy: policy as Record<string, unknown>,
        ...(opts["--allow-direct-sql"]
          ? { allowDirectSql: parseBool(opts["--allow-direct-sql"], "--allow-direct-sql", fail) }
          : {}),
        ...(opts["--allow-sql-export"]
          ? { allowSqlExport: parseBool(opts["--allow-sql-export"], "--allow-sql-export", fail) }
          : {}),
      };
    }
    case "database grant get":
    case "database grant revoke":
    case "database grant bind":
    case "database grant key-list": {
      const opts = parseFlags(values, ["--project", "--environment", "--grant"], fail);
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        grantId: reqUlid(opts, "--grant", fail),
      };
    }
    case "database grant schema": {
      const opts = parseFlags(
        values,
        ["--project", "--environment", "--grant", "--include-synthetic"],
        fail,
      );
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        grantId: reqUlid(opts, "--grant", fail),
        ...(opts["--include-synthetic"]
          ? {
              includeSynthetic: parseBool(opts["--include-synthetic"], "--include-synthetic", fail),
            }
          : {}),
      };
    }
    case "database grant update": {
      const opts = parseFlags(
        values,
        [
          "--project",
          "--environment",
          "--grant",
          "--policy-json",
          "--allow-direct-sql",
          "--allow-sql-export",
        ],
        fail,
      );
      let policy: Record<string, unknown> | undefined;
      if (opts["--policy-json"] !== undefined) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(opts["--policy-json"]);
        } catch {
          throw fail("--policy-json must be valid JSON.");
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw fail("--policy-json must be a JSON object.");
        }
        policy = parsed as Record<string, unknown>;
      }
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        grantId: reqUlid(opts, "--grant", fail),
        ...(policy !== undefined ? { policy } : {}),
        ...(opts["--allow-direct-sql"]
          ? { allowDirectSql: parseBool(opts["--allow-direct-sql"], "--allow-direct-sql", fail) }
          : {}),
        ...(opts["--allow-sql-export"]
          ? { allowSqlExport: parseBool(opts["--allow-sql-export"], "--allow-sql-export", fail) }
          : {}),
      };
    }
    case "database grant key-create": {
      const opts = parseFlags(
        values,
        ["--project", "--environment", "--grant", "--name", "--expires-at"],
        fail,
      );
      const name = opts["--name"]?.trim();
      const expiresAt = opts["--expires-at"]?.trim();
      if (!name) throw fail("--name is required.");
      if (!expiresAt) throw fail("--expires-at is required.");
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        grantId: reqUlid(opts, "--grant", fail),
        name,
        expiresAt,
      };
    }
    case "database grant key-revoke": {
      const opts = parseFlags(values, ["--project", "--environment", "--grant", "--key"], fail);
      return {
        label,
        projectId: reqUlid(opts, "--project", fail),
        environment: parseEnv(opts["--environment"], fail),
        grantId: reqUlid(opts, "--grant", fail),
        keyId: reqUlid(opts, "--key", fail),
      };
    }
    case "database grant query": {
      // A secret argument would stay in shell history and the process list.
      if (values.some((v) => v === "--grant-key" || v.startsWith("--grant-key=")))
        throw fail(
          "Raw --grant-key arguments are not accepted; set OHMYHOST_GRANT_KEY or use --grant-key-stdin instead.",
        );
      const stdinAt = values.indexOf("--grant-key-stdin");
      if (stdinAt >= 0) values.splice(stdinAt, 1);
      const opts = parseFlags(values, ["--sql", "--mode"], fail);
      const sql = opts["--sql"]?.trim();
      const mode = opts["--mode"] ?? "query";
      if (!sql) throw fail("--sql is required.");
      if (mode !== "query") throw fail("--mode must be query.");
      return { label, sql, mode, grantKeyStdin: stdinAt >= 0 };
    }
  }
}

export async function runCompanyAccessRequest(
  request: CompanyAccessCliRequest,
  api: CompanyAccessCliPort,
): Promise<Record<string, unknown>> {
  switch (request.label) {
    case "company-access provider get":
      return { status: "succeeded", provider: await api.getProvider(request.organizationId) };
    case "company-access provider set":
      return {
        status: "succeeded",
        provider: await api.putProvider(request.organizationId, {
          mode: request.mode,
          ...(request.teamDomain === undefined ? {} : { team_domain: request.teamDomain }),
        }),
      };
    case "company-access matrix":
      return { status: "succeeded", matrix: await api.getMatrix(request.organizationId) };
    case "company-access group create":
      return {
        status: "succeeded",
        group: await api.createGroup(request.organizationId, {
          slug: request.slug,
          name: request.name,
          ...(request.description === undefined ? {} : { description: request.description }),
          ...(request.externalRef === undefined ? {} : { external_ref: request.externalRef }),
        }),
      };
    case "company-access group delete":
      return {
        status: "succeeded",
        ...((await api.deleteGroup(request.organizationId, request.groupId)) as Record<
          string,
          unknown
        >),
      };
    case "company-access group member-add":
      return {
        status: "succeeded",
        ...((await api.addGroupMember(
          request.organizationId,
          request.groupId,
          request.memberId,
        )) as Record<string, unknown>),
      };
    case "company-access group member-remove":
      return {
        status: "succeeded",
        ...((await api.removeGroupMember(
          request.organizationId,
          request.groupId,
          request.memberId,
        )) as Record<string, unknown>),
      };
    case "company-access member upsert":
      return {
        status: "succeeded",
        member: await api.upsertMember(request.organizationId, {
          issuer: request.issuer,
          subject: request.subject,
          ...(request.principalType === undefined ? {} : { principal_type: request.principalType }),
          ...(request.email === undefined ? {} : { email: request.email }),
          ...(request.displayName === undefined ? {} : { display_name: request.displayName }),
          ...(request.groupIds === undefined ? {} : { group_ids: [...request.groupIds] }),
        }),
      };
    case "company-access member revoke":
      return {
        status: "succeeded",
        revoked: await api.revokeMember(request.organizationId, request.memberId),
      };
    case "company-access bundle create":
      return {
        status: "succeeded",
        bundle: await api.createBundle(request.organizationId, {
          slug: request.slug,
          name: request.name,
          match_rule_type: request.matchRuleType,
          ...(request.matchGroupId === undefined ? {} : { match_group_id: request.matchGroupId }),
          items: [...request.items],
        }),
      };
    case "company-access bundle delete":
      return {
        status: "succeeded",
        ...((await api.deleteBundle(request.organizationId, request.bundleId)) as Record<
          string,
          unknown
        >),
      };
    case "company-access project get":
      return {
        status: "succeeded",
        company_access: await api.getProject(request.projectId, request.environment),
      };
    case "company-access project policy-set":
      return {
        status: "succeeded",
        company_access: await api.putProjectPolicy(request.projectId, request.environment, {
          mode: request.mode,
          ...(request.cfAccessAud === undefined ? {} : { cf_access_aud: request.cfAccessAud }),
          ...(request.blockDefaultHost === undefined
            ? {}
            : { block_default_host: request.blockDefaultHost }),
          ...(request.allowAllWorkspaceMembers === undefined
            ? {}
            : { allow_all_workspace_members: request.allowAllWorkspaceMembers }),
          ...(request.publicPaths === undefined ? {} : { public_paths: [...request.publicPaths] }),
        }),
      };
    case "company-access project grant-set":
      return {
        status: "succeeded",
        grant: await api.putProjectGrant(request.projectId, request.environment, {
          subject_kind: request.subjectKind,
          subject_id: request.subjectId,
          role: request.role,
        }),
      };
    case "company-access project grant-delete":
      return {
        status: "succeeded",
        ...((await api.deleteProjectGrant(
          request.projectId,
          request.environment,
          request.grantId,
        )) as Record<string, unknown>),
      };
    case "company-access sync-cloudflare":
      return {
        ...((await api.syncCloudflare(request.projectId, request.environment, {
          cloudflare_account_id: request.accountId,
          cloudflare_api_token: request.cfToken,
          domain: request.domain,
          app_name: request.appName,
          ...(request.sessionDuration === undefined
            ? {}
            : { session_duration: request.sessionDuration }),
          ...(request.existingAppId === undefined
            ? {}
            : { existing_app_id: request.existingAppId }),
          ...(request.applyPolicy === undefined ? {} : { apply_policy: request.applyPolicy }),
        })) as Record<string, unknown>),
        status: "succeeded",
      };
    case "company-access webhook list":
      return {
        ...((await api.listWebhooks(request.organizationId)) as Record<string, unknown>),
        status: "succeeded",
      };
    case "company-access webhook create":
      return {
        status: "succeeded",
        webhook: await api.createWebhook(request.organizationId, {
          url: request.url,
          ...(request.events === undefined ? {} : { events: [...request.events] }),
          ...(request.description === undefined ? {} : { description: request.description }),
        }),
      };
    case "company-access webhook revoke":
      return {
        ...((await api.revokeWebhook(request.organizationId, request.webhookId)) as Record<
          string,
          unknown
        >),
        status: "succeeded",
      };
    case "company-access onboarding-deliveries":
      return {
        ...((await api.listOnboardingDeliveries(request.organizationId)) as Record<
          string,
          unknown
        >),
        status: "succeeded",
      };
    case "portal session":
      return {
        ...((await api.getPortalSession(request.organizationId)) as Record<string, unknown>),
        status: "succeeded",
      };
    case "portal apps":
      return {
        ...((await api.listPortalApps(request.organizationId, {
          ...(request.memberId === undefined ? {} : { member_id: request.memberId }),
          ...(request.email === undefined ? {} : { email: request.email }),
        })) as Record<string, unknown>),
        status: "succeeded",
      };
    case "portal templates":
      return {
        ...((await api.listPortalTemplates(request.organizationId, request.category)) as Record<
          string,
          unknown
        >),
        status: "succeeded",
      };
    case "database grant list":
      return {
        ...((await api.listDatabaseGrants(request.projectId, request.environment)) as Record<
          string,
          unknown
        >),
        status: "succeeded",
      };
    case "database grant create":
      return {
        status: "succeeded",
        grant: await api.createDatabaseGrant(request.projectId, request.environment, {
          name: request.name,
          ...(request.ownedSchema === undefined ? {} : { owned_schema: request.ownedSchema }),
          policy: request.policy as never,
          ...(request.allowDirectSql === undefined
            ? {}
            : { allow_direct_sql: request.allowDirectSql }),
          ...(request.allowSqlExport === undefined
            ? {}
            : { allow_sql_export: request.allowSqlExport }),
        }),
      };
    case "database grant get":
      return {
        status: "succeeded",
        grant: await api.getDatabaseGrant(request.projectId, request.environment, request.grantId),
      };
    case "database grant update":
      return {
        status: "succeeded",
        grant: await api.updateDatabaseGrant(
          request.projectId,
          request.environment,
          request.grantId,
          {
            ...(request.policy === undefined ? {} : { policy: request.policy as never }),
            ...(request.allowDirectSql === undefined
              ? {}
              : { allow_direct_sql: request.allowDirectSql }),
            ...(request.allowSqlExport === undefined
              ? {}
              : { allow_sql_export: request.allowSqlExport }),
          },
        ),
      };
    case "database grant revoke":
      return {
        status: "succeeded",
        grant: await api.revokeDatabaseGrant(
          request.projectId,
          request.environment,
          request.grantId,
        ),
      };
    case "database grant schema":
      return {
        status: "succeeded",
        schema: await api.introspectDatabaseGrantSchema(
          request.projectId,
          request.environment,
          request.grantId,
          request.includeSynthetic,
        ),
      };
    case "database grant binding":
      return {
        status: "succeeded",
        binding: await api.getDatabaseGrantBinding(request.projectId, request.environment),
      };
    case "database grant bind":
      return {
        status: "succeeded",
        binding: await api.bindDatabaseGrant(request.projectId, request.environment, {
          grant_id: request.grantId,
        }),
      };
    case "database grant unbind":
      return {
        status: "succeeded",
        ...((await api.unbindDatabaseGrant(request.projectId, request.environment)) as Record<
          string,
          unknown
        >),
      };
    case "database grant key-list":
      return {
        ...((await api.listDatabaseGrantApiKeys(
          request.projectId,
          request.environment,
          request.grantId,
        )) as Record<string, unknown>),
        status: "succeeded",
      };
    case "database grant key-create":
      return {
        status: "succeeded",
        api_key: await api.createDatabaseGrantApiKey(
          request.projectId,
          request.environment,
          request.grantId,
          {
            name: request.name,
            expires_at: request.expiresAt,
          },
        ),
      };
    case "database grant key-revoke":
      return {
        status: "succeeded",
        api_key: await api.revokeDatabaseGrantApiKey(
          request.projectId,
          request.environment,
          request.grantId,
          request.keyId,
        ),
      };
    case "database grant query":
      return {
        ...((await api.executeDatabaseGrantQuery({
          sql: request.sql,
          mode: request.mode,
        })) as Record<string, unknown>),
        status: "succeeded",
      };
  }
}
