import { MCP_APP_RUNTIME_CSS, MCP_APP_RUNTIME_JS } from "./generated-view-assets.js";

export const MCP_APP_MIME_TYPE = "text/html;profile=mcp-app" as const;

export const MCP_APP_CSP = Object.freeze({
  connectDomains: Object.freeze([] as string[]),
  resourceDomains: Object.freeze([] as string[]),
});

export const OHMYHOST_UI_VIEW_IDS = Object.freeze([
  "workspace-overview",
  "project-cockpit",
  "deployment-pipeline",
  "database-explorer",
  "domains-and-mail",
  "native-auth",
  "secrets-and-connections",
] as const);

export type OhmyhostUiViewId = (typeof OHMYHOST_UI_VIEW_IDS)[number];

export interface OhmyhostUiResource {
  readonly id: OhmyhostUiViewId;
  readonly name: string;
  readonly uri: string;
  readonly title: string;
  readonly description: string;
  readonly mimeType: typeof MCP_APP_MIME_TYPE;
  readonly html: string;
  readonly meta: {
    readonly ui: {
      readonly csp: {
        readonly connectDomains: readonly string[];
        readonly resourceDomains: readonly string[];
      };
      readonly prefersBorder: true;
    };
    readonly "openai/widgetCSP"?: {
      readonly connect_domains: readonly string[];
      readonly resource_domains: readonly string[];
    };
    readonly "openai/widgetPrefersBorder"?: true;
  };
}

export interface OhmyhostToolUiMeta {
  readonly ui: {
    readonly resourceUri: string;
  };
  readonly "openai/outputTemplate"?: string;
}

interface ViewDefinition {
  readonly id: OhmyhostUiViewId;
  readonly title: string;
  readonly description: string;
  readonly tools: readonly string[];
}

const OHM_LOGO_SVG =
  '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 87 H14 L27 63 A31 31 0 1 1 73 63 L86 87 H70"/></svg>';

const VIEW_DEFINITIONS: readonly ViewDefinition[] = Object.freeze([
  {
    id: "workspace-overview",
    title: "Workspace & Credits",
    description: "Interactive workspace, organization credits, usage and project overview.",
    tools: [
      "identity_get",
      "project_list",
      "projects_list",
      "organization_account_get",
      "organization_credits_get",
      "organization_usage_get",
      "organization_list",
      "project_budget_get",
      "project_budget_set",
    ],
  },
  {
    id: "project-cockpit",
    title: "Project & Live Preview",
    description: "Interactive project environments, live preview links and shared context.",
    tools: [
      "project_get",
      "project_status",
      "project_context_get",
      "project_create",
      "project_development_add",
      "preview_get",
      "preview_open",
      "preview_stop",
      "preview_rotate",
      "preview_draft",
    ],
  },
  {
    id: "deployment-pipeline",
    title: "Deployments & Operations",
    description: "Interactive deployment pipeline status, operation progress and diagnostics.",
    tools: [
      "deployment_plan",
      "deployment_create",
      "deployment_list",
      "deployments_list",
      "deployment_get",
      "deployment_logs",
      "operation_get",
      "operation_logs",
      "operation_reconcile",
      "promotion_plan",
      "deployment_promote",
      "rollback_plan",
      "deployment_rollback",
    ],
  },
  {
    id: "database-explorer",
    title: "Database, Migrations & Compute",
    description: "Interactive SQL query grid, schema migrations and database compute status.",
    tools: [
      "database_query",
      "database_write",
      "database_migrate",
      "perform_database_schema_update",
      "database_compute_get",
      "database_compute_set",
      "database_table_create",
      "database_schedule_get",
      "database_schedule_list",
      "database_schedule_set",
      "database_watch_list",
      "database_webhook_list",
      "database_webhook_get",
      "database_access_list",
    ],
  },
  {
    id: "domains-and-mail",
    title: "Domains, DNS & Managed Mail",
    description: "Interactive domain verification, DNS records and managed mail status.",
    tools: [
      "domain_paid_plan",
      "domain_paid_status",
      "domain_paid_apply",
      "domain_cloudflare_status",
      "domain_cloudflare_authorize",
      "application_domain_identity_get",
      "application_domain_identity_declare",
      "application_domain_identity_verify",
      "application_domain_identity_authorization_status",
      "workspace_mail_domains_list",
      "workspace_mail_domain_get",
      "mail_domain_status",
      "mail_binding_get",
      "mail_messages_list",
      "mail_message_get",
      "mail_status",
      "project_domains_apply",
    ],
  },
  {
    id: "native-auth",
    title: "Native Auth & Users",
    description: "Interactive Native Auth configuration, providers and user directory.",
    tools: [
      "native_auth_config_get",
      "native_auth_config_set",
      "native_auth_provider_get",
      "native_auth_provider_set",
      "native_auth_users_list",
      "native_auth_user_get",
      "native_auth_user_create",
      "native_auth_user_invite",
      "native_auth_user_suspend",
      "native_auth_user_reactivate",
    ],
  },
  {
    id: "secrets-and-connections",
    title: "Secrets Metadata & Connections",
    description: "Interactive write-only secret metadata, connections, audits and jobs.",
    tools: [
      "secrets_list",
      "secret_input_request",
      "connection_status",
      "github_status",
      "integration_connection_list",
      "integration_connection_status",
      "workspace_connections_list",
      "audit_events_list",
      "function_runs_list",
      "container_job_get",
      "container_job_quote",
      "container_job_start",
    ],
  },
]);

const TOOL_TO_VIEW = new Map<string, OhmyhostUiViewId>();
for (const view of VIEW_DEFINITIONS) {
  for (const tool of view.tools) TOOL_TO_VIEW.set(tool, view.id);
}

function viewUri(id: OhmyhostUiViewId): string {
  return `ui://ohmyho.st/${id}.html`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeInlineScript(source: string): string {
  return source.replace(/<\/script/giu, "<\\/script");
}

function renderViewHtml(
  view: ViewDefinition,
  options: { readonly chatGpt: boolean; readonly version: string },
): string {
  const host = options.chatGpt ? "chatgpt" : "standard";
  const safeVersion = escapeHtmlAttr(options.version);
  const safeTitle = escapeHtmlAttr(view.title);
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<meta name="omh-view" data-view-id="${view.id}" data-host="${host}" data-version="${safeVersion}">`,
    `<title>ohmyho.st · ${safeTitle}</title>`,
    `<style>${MCP_APP_RUNTIME_CSS}</style>`,
    "</head>",
    "<body>",
    '<div class="shell">',
    '<header class="topbar">',
    `<div class="brand">${OHM_LOGO_SVG}<span>ohmyho<i>st</i></span></div>`,
    '<div class="top-meta"><span id="app-status" class="status">Loading...</span><div id="app-actions" class="btn-row"></div></div>',
    "</header>",
    '<main id="app-root"></main>',
    "</div>",
    `<script type="module">${escapeInlineScript(MCP_APP_RUNTIME_JS)}</script>`,
    "</body>",
    "</html>",
  ].join("");
}

export function listOhmyhostUiResources(options?: {
  readonly chatGpt?: boolean;
  readonly version?: string;
}): readonly OhmyhostUiResource[] {
  const chatGpt = options?.chatGpt === true;
  const version = options?.version ?? "0.1.0";
  return VIEW_DEFINITIONS.map((view) => ({
    id: view.id,
    name: `ui:${view.id}`,
    uri: viewUri(view.id),
    title: view.title,
    description: view.description,
    mimeType: MCP_APP_MIME_TYPE,
    html: renderViewHtml(view, { chatGpt, version }),
    meta: {
      ui: {
        csp: {
          connectDomains: [...MCP_APP_CSP.connectDomains],
          resourceDomains: [...MCP_APP_CSP.resourceDomains],
        },
        prefersBorder: true,
      },
      ...(chatGpt
        ? {
            "openai/widgetCSP": {
              connect_domains: [...MCP_APP_CSP.connectDomains],
              resource_domains: [...MCP_APP_CSP.resourceDomains],
            },
            "openai/widgetPrefersBorder": true as const,
          }
        : {}),
    },
  }));
}

export function hasOhmyhostToolUi(toolName: string): boolean {
  return TOOL_TO_VIEW.has(toolName);
}

export function resolveOhmyhostToolUiMeta(
  toolName: string,
  options?: { readonly chatGpt?: boolean },
): OhmyhostToolUiMeta | undefined {
  const id = TOOL_TO_VIEW.get(toolName);
  if (!id) return undefined;
  const resourceUri = viewUri(id);
  return options?.chatGpt
    ? { ui: { resourceUri }, "openai/outputTemplate": resourceUri }
    : { ui: { resourceUri } };
}

export function toStructuredToolContent(value: unknown): Record<string, unknown> {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return { data: value };
}
