import { MCP_APP_RUNTIME_CSS, MCP_APP_RUNTIME_JS } from "./generated-view-assets.js";

export const MCP_APP_MIME_TYPE = "text/html;profile=mcp-app" as const;

export const MCP_APP_CSP = Object.freeze({
  connectDomains: Object.freeze([] as string[]),
  resourceDomains: Object.freeze([] as string[]),
});

export const OHMYHOST_UI_VIEW_IDS = Object.freeze([
  "app-card",
  "my-apps",
  "publish-status",
  "data-table",
  "action-handoff",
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

const VIEW_DEFINITIONS: readonly ViewDefinition[] = Object.freeze([
  {
    id: "app-card",
    title: "App Overview & Preview",
    description: "Clean app status card with preview/live links and interactive next-step actions.",
    tools: [
      "project_get",
      "project_status",
      "project_create",
      "preview_open",
      "preview_get",
      "preview_draft",
      "preview_rotate",
    ],
  },
  {
    id: "my-apps",
    title: "My Apps & Credits",
    description: "Human-readable app switcher, regional status, and workspace credits meter.",
    tools: ["project_list", "projects_list", "organization_credits_get", "organization_usage_get"],
  },
  {
    id: "publish-status",
    title: "Publishing & Status",
    description:
      "3-step deployment progress, plain-language error summaries, and live site launch.",
    tools: [
      "deployment_plan",
      "deployment_create",
      "promotion_plan",
      "deployment_promote",
      "rollback_plan",
      "deployment_rollback",
      "deployment_list",
      "deployments_list",
      "deployment_get",
      "deployment_logs",
      "operation_get",
      "operation_logs",
      "operation_reconcile",
    ],
  },
  {
    id: "data-table",
    title: "Data & Users",
    description: "Searchable data table for SQL query rows, users, and recent messages.",
    tools: ["database_query", "native_auth_users_list", "mail_messages_list"],
  },
  {
    id: "action-handoff",
    title: "Next Step",
    description: "Guided security form, GitHub/Cloudflare connection, or copyable DNS setup.",
    tools: [
      "secret_input_request",
      "native_auth_provider_secret_input_request",
      "github_connect",
      "github_status",
      "domain_paid_plan",
      "domain_paid_status",
      "domain_paid_apply",
      "domain_cloudflare_authorize",
      "domain_cloudflare_status",
      "application_domain_identity_get",
      "application_domain_identity_declare",
      "application_domain_identity_verify",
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
    '<div class="shell"><main id="app-root"></main></div>',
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
