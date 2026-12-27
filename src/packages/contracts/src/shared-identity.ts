import { SHARED_ROLE_NAME, type SharedSubject } from "./shared-backends.js";

/**
 * Optional shared end-user identity of a Shared Backend. Both apps keep their own user realm. A person links the two
 * accounts by signing in to both and confirming on the owner app's origin; nothing is ever linked by email address.
 */
export const SHARED_IDENTITY_BINDING_NAME = "OHMYHOST_SHARED_AUTH" as const;
export const SHARED_IDENTITY_LINK_PATH = "/api/auth/v1/link-shared-identity" as const;
export const SHARED_IDENTITY_UNLINK_PATH = "/api/auth/v1/unlink-shared-identity" as const;
export const SHARED_IDENTITY_CONSENT_PATH = "/api/auth/v1/shared-identity-consent" as const;
export const SHARED_IDENTITY_CALLBACK_PATH = "/api/auth/v1/callback/shared-identity" as const;
/** Time a person has to sign in at the owner app and confirm. */
export const SHARED_IDENTITY_FLOW_TTL_MS = 600_000;
/** Time between the confirmation and its single redemption in the session that started the flow. */
export const SHARED_IDENTITY_CODE_TTL_MS = 60_000;
export const SHARED_IDENTITY_MAX_ROLES = 32;

/** Sorted, so equal sets of roles have one stored form. */
export function parseSharedIdentityRoles(value: unknown): readonly string[] {
  if (
    !Array.isArray(value) ||
    value.length > SHARED_IDENTITY_MAX_ROLES ||
    !value.every(
      (role): role is string => typeof role === "string" && SHARED_ROLE_NAME.test(role),
    ) ||
    new Set(value).size !== value.length
  )
    throw new TypeError("shared_identity_roles_invalid");
  return [...value].sort();
}

/** A role counts only while the member holds it, the share admits it and the owner still defines it. */
export function effectiveSharedRoles(input: {
  readonly member: readonly string[];
  readonly share: readonly string[];
  readonly catalogue: readonly string[];
}): readonly string[] {
  return input.member
    .filter((role) => input.share.includes(role) && input.catalogue.includes(role))
    .sort();
}

export type SharedIdentityLinkState = "active" | "unlinked" | "blocked";

/** The consumer server's read-only binding. Its scope is fixed in the binding; a call names only an alias. */
export interface SharedAuthBinding {
  /** `null` means no valid session in this app, or no link. An unavailable check throws. */
  getIdentity(input: Readonly<{ alias: string; cookie: string }>): Promise<SharedSubject | null>;
}
