import { isPublicIpAddress } from "./telemetry.js";

export type SaasCnameTarget = "customers.omh.st" | "customers.ohmyho.st";

export function isSaasCnameTarget(value: unknown): value is SaasCnameTarget {
  return value === "customers.omh.st" || value === "customers.ohmyho.st";
}

/**
 * The fixed addresses offered for a main domain whose DNS provider refuses a CNAME: one or two different public IPv4
 * addresses.
 */
export function isApexAddressList(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= 2 &&
    new Set(value).size === value.length &&
    value.every(
      (address) =>
        typeof address === "string" && !address.includes(":") && isPublicIpAddress(address),
    )
  );
}

/** A reserved hostname may need its own TXT proof before it can have any routing or TLS records. */
export function validAwaitingDeploymentRecords(
  hostname: string,
  records: readonly Record<string, unknown>[],
): boolean {
  if (records.length === 0) return true;
  const [proof] = records;
  return (
    records.length === 1 &&
    proof?.["type"] === "TXT" &&
    proof["purpose"] === "ownership" &&
    proof["name"] === `_omh-project.${hostname}` &&
    proof["name"].length <= 253 &&
    typeof proof["content"] === "string" &&
    /^omh-domain-v1=[A-Za-z0-9_-]{43}$/u.test(proof["content"])
  );
}

export {
  classifyPlatformGatewayHostname,
  createPinnedStorageGatewayOrigin,
  parsePinnedStorageGatewayOrigin,
  type PinnedStorageGatewayOrigin,
  type StorageGatewayOriginScope,
} from "./storage-gateway-origin.js";

export const CLOUDFLARE_DNS_OAUTH_SCOPES = Object.freeze([
  "dns.write",
  "zone.read",
  "offline_access",
] as const);
export const CLOUDFLARE_DNS_CONFIRMATION_PATH = "/v1/cloudflare/oauth/authorize";
export const CLOUDFLARE_DNS_FORWARD_TOKEN =
  /^f1\.([0-7][0-9A-HJKMNP-TV-Z]{25})\.[A-Za-z0-9_-]{43}$/u;
export const CLOUDFLARE_DNS_CONFIRMATION_COOKIE = /^[A-Za-z0-9_-]{43}\.[a-f0-9]{64}$/u;

export function isCloudflareDnsConfirmationUrl(url: URL, authorizationId: string): boolean {
  return (
    (url.origin === "https://app.ohmyho.st" || url.origin === "https://dev.app.ohmyho.st") &&
    !url.username &&
    !url.password &&
    !url.hash &&
    url.pathname === CLOUDFLARE_DNS_CONFIRMATION_PATH &&
    url.searchParams.size === 1 &&
    CLOUDFLARE_DNS_FORWARD_TOKEN.exec(url.searchParams.get("request") ?? "")?.[1] ===
      authorizationId
  );
}

export function isCloudflareProviderAuthorizationUrl(url: URL): boolean {
  return (
    url.origin === "https://dash.cloudflare.com" &&
    !url.username &&
    !url.password &&
    !url.hash &&
    url.pathname === "/oauth2/auth" &&
    url.searchParams.getAll("client_id").length === 1 &&
    url.searchParams.getAll("state").length === 1
  );
}
