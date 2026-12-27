import {
  sharedBackendOperations,
  sharedBackendTools,
  type SharedBackendAction,
  type SharedBackendOperationId,
} from "@ohmyhost/sdk-ts";

export interface SharedBackendCommand {
  readonly kind: "shared-backend";
  readonly operation: SharedBackendOperationId;
  readonly input: Record<string, unknown>;
  readonly credentialStore: "native";
}

type Read = (value: string) => unknown;
const text: Read = (value) => value;
const flag: Read = (value) => (value === "true" ? true : value === "false" ? false : undefined);
const count: Read = (value) => (/^(?:0|[1-9]\d{0,9})$/u.test(value) ? Number(value) : undefined);
const list: Read = (value) => (value === "" ? [] : value.split(",").map((name) => name.trim()));
/** Each option names one field of the operation, so the operation's own contract decides where it belongs. */
const OPTIONS: Readonly<Record<string, readonly [field: string, read: Read]>> = {
  "--project": ["project_id", text],
  "--environment": ["environment", text],
  "--share": ["share_id", text],
  "--person": ["link_id", text],
  "--consumer": ["consumer_project_id", text],
  "--alias": ["alias", text],
  "--direction": ["direction", text],
  "--revision": ["expected_revision", count],
  "--digest": ["policy_digest", text],
  "--roles": ["roles", list],
  "--blocked": ["blocked", flag],
  "--enabled": ["enabled", flag],
};
const optionOf = (field: string) =>
  Object.keys(OPTIONS).find((option) => OPTIONS[option]?.[0] === field) ?? "--input";

export function parseSharedBackendCommand(
  values: readonly string[],
  yes: boolean,
  fail: (detail: string) => Error,
): SharedBackendCommand {
  const [action, ...rest] = values;
  if (action === undefined || !Object.hasOwn(sharedBackendOperations, action))
    throw fail(`Use one of: ${Object.keys(sharedBackendOperations).join(", ")}.`);
  const operation = sharedBackendOperations[action as SharedBackendAction];
  const contract = sharedBackendTools.find((tool) => tool.operationId === operation)?.inputSchema;
  const fields = contract?.["properties"] as Readonly<Record<string, unknown>>;
  const required = contract?.["required"] as readonly string[];
  const input: Record<string, unknown> = {};
  const add = (field: string, value: unknown, source: string) => {
    if (!Object.hasOwn(fields, field)) throw fail(`${action} does not take ${source}.`);
    if (value === undefined) throw fail(`${source} is invalid.`);
    if (Object.hasOwn(input, field)) throw fail(`${source} is given twice.`);
    input[field] = value;
  };
  for (let index = 0; index < rest.length; index += 2) {
    const option = rest[index] ?? "";
    const value = rest[index + 1];
    if (value === undefined) throw fail(`${option} needs a value.`);
    const known = OPTIONS[option];
    if (known) add(known[0], known[1](value), option);
    else if (option === "--input") {
      let body: unknown;
      try {
        body = JSON.parse(value);
      } catch {
        body = undefined;
      }
      if (typeof body !== "object" || body === null || Array.isArray(body))
        throw fail("--input must be a JSON object.");
      for (const [field, content] of Object.entries(body)) {
        // Which project, share or person is meant, and the confirmation, never hide inside a document.
        if (["project_id", "environment", "share_id", "link_id", "confirmed"].includes(field))
          throw fail(`--input cannot carry ${field}.`);
        add(field, content, `${field} in --input`);
      }
    } else throw fail(`${option} is not an option of shared-backends.`);
  }
  const confirmed = Object.hasOwn(fields, "confirmed");
  if (confirmed !== yes)
    throw fail(
      confirmed ? `${action} opens or ends access. Pass --yes to confirm it.` : "Unexpected --yes.",
    );
  if (confirmed) input["confirmed"] = true;
  const missing = required.filter((field) => !Object.hasOwn(input, field));
  if (missing.length > 0) throw fail(`${action} also needs ${missing.map(optionOf).join(", ")}.`);
  if (!["dev", "prod"].includes(String(input["environment"])))
    throw fail("--environment must be dev or prod.");
  return { kind: "shared-backend", operation, input, credentialStore: "native" };
}
