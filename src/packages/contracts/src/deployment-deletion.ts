/** The most versions one request deletes. `keep_latest` starts with the oldest ones and is repeated for more. */
export const DEPLOYMENT_DELETE_LIMIT = 100;

/** Exact versions of the project, or everything of one environment except the running version and the newest others. */
export type DeploymentDeleteRequest =
  | { readonly deploymentIds: readonly string[] }
  | { readonly environment: "dev" | "prod"; readonly keepLatest: number };

/** The same selection as clients send it. */
export type DeploymentDeleteBody = { readonly confirm: true } & (
  | { readonly deployment_ids: string[] }
  | { readonly environment: "dev" | "prod"; readonly keep_latest: number }
);

/** Whether the Control API would accept these fields, so that a client refuses a mixed selection before sending it. */
export function isDeploymentDeleteBody(value: unknown): value is DeploymentDeleteBody {
  try {
    parseDeploymentDeleteRequest(value);
    return true;
  } catch {
    return false;
  }
}

/** Exactly one of the two selections, and `confirm` as the literal true. Anything else is not a request. */
export function parseDeploymentDeleteRequest(value: unknown): DeploymentDeleteRequest {
  const invalid = new TypeError("Invalid deployment deletion request");
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw invalid;
  const input = value as Record<string, unknown>,
    keys = Object.keys(input).sort().join(",");
  if (input["confirm"] !== true) throw invalid;
  if (keys === "confirm,deployment_ids") {
    const ids: unknown = input["deployment_ids"];
    if (
      !Array.isArray(ids) ||
      ids.length < 1 ||
      ids.length > DEPLOYMENT_DELETE_LIMIT ||
      new Set(ids).size !== ids.length ||
      !ids.every((id) => typeof id === "string" && /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/u.test(id))
    )
      throw invalid;
    return { deploymentIds: ids as string[] };
  }
  const { environment, keep_latest: keepLatest } = input;
  if (
    keys !== "confirm,environment,keep_latest" ||
    (environment !== "dev" && environment !== "prod") ||
    typeof keepLatest !== "number" ||
    !Number.isInteger(keepLatest) ||
    keepLatest < 0 ||
    keepLatest > 100
  )
    throw invalid;
  return { environment, keepLatest };
}
