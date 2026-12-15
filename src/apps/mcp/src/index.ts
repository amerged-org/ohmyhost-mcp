import mcpPackage from "../package.json" with { type: "json" };
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { listOhmyhostSkillResources } from "@ohmyhost/agent-skills";
import { listOhmyhostUiResources } from "@ohmyhost/mcp-apps";

export function createOhmyhostMcpServer(name = "ohmyhost", instructions?: string) {
  const server = new McpServer(
    { name, version: mcpPackage.version },
    instructions === undefined ? undefined : { instructions },
  );
  for (const resource of listOhmyhostSkillResources()) {
    server.registerResource(
      `${resource.skillName}:${resource.relativePath}`,
      resource.uri,
      {
        title: resource.title,
        description: resource.description,
        mimeType: resource.mimeType,
        _meta: { version: resource.version },
      },
      async (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: resource.mimeType,
            text: resource.text,
            _meta: { version: resource.version },
          },
        ],
      }),
    );
  }
  for (const resource of listOhmyhostUiResources({
    version: mcpPackage.version,
    local: name === "ohmyhost-local",
  })) {
    server.registerResource(
      resource.name,
      resource.uri,
      {
        title: resource.title,
        description: resource.description,
        mimeType: resource.mimeType,
        _meta: resource.meta,
      },
      async (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: resource.mimeType,
            text: resource.html,
            _meta: resource.meta,
          },
        ],
      }),
    );
  }
  return server;
}

export const ohmyhostMcpHandler = createMcpHandler(() => createOhmyhostMcpServer());
