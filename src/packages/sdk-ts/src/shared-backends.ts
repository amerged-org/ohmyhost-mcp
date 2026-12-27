import {
  executeRemoteOperation,
  remoteMcpToolDefinitions,
  type RemoteOperationInputs,
} from "./generated/mcp-remote.gen.js";
import type { Client } from "./generated/client/index.js";

/** The commands of Shared Backends. Each one is one authenticated operation of the public API. */
export const sharedBackendOperations = {
  list: "listSharedBackends",
  get: "getSharedBackend",
  create: "createSharedBackend",
  update: "updateSharedBackend",
  approve: "approveSharedBackend",
  revoke: "revokeSharedBackend",
  events: "listSharedBackendEvents",
  people: "listSharedBackendPeople",
  "roles-set": "setSharedBackendRoles",
  "person-set": "updateSharedBackendPerson",
  identity: "getSharedIdentity",
  "identity-set": "updateSharedIdentity",
} as const;
export type SharedBackendAction = keyof typeof sharedBackendOperations;
export type SharedBackendOperationId = (typeof sharedBackendOperations)[SharedBackendAction];
const operations: ReadonlySet<string> = new Set(Object.values(sharedBackendOperations));
export function isSharedBackendOperation(id: string): id is SharedBackendOperationId {
  return operations.has(id);
}
/** One definition of each tool for the remote server, the local server and the command line. */
export const sharedBackendTools = remoteMcpToolDefinitions.filter((definition) =>
  isSharedBackendOperation(definition.operationId),
);

export function executeSharedBackend(
  client: Client,
  operation: SharedBackendOperationId,
  input: Record<string, unknown>,
) {
  const contract = sharedBackendTools.find((tool) => tool.operationId === operation)?.inputSchema;
  const properties = contract?.["properties"],
    required = contract?.["required"];
  if (
    !properties ||
    typeof properties !== "object" ||
    !Array.isArray(required) ||
    Object.keys(input).some((name) => !Object.hasOwn(properties, name)) ||
    required.some((name) => typeof name !== "string" || !Object.hasOwn(input, name))
  )
    throw new TypeError("Invalid shared backend arguments");
  return executeRemoteOperation(
    operation,
    client,
    input as RemoteOperationInputs[SharedBackendOperationId],
  );
}
