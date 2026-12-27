/**
 * Shared Backends: one project's PostgreSQL data and private files, opened to another project of the same
 * workspace through an explicit, revocable grant. Every type here is host-side: nothing in it is a credential
 * and nothing in it may be read from customer input without the parser of its owning module.
 */
export type SharedBackendRegion = "us" | "eu";
export type SharedBackendEnvironment = "dev" | "prod";
export type SharedBackendResource = "database" | "storage" | "identity";
/** One grammar for a role wherever it is named: a policy must not ask for a role nobody could ever define. */
export const SHARED_ROLE_NAME = /^[a-z][a-z0-9_-]{0,31}$/u;

export const SHARED_DATABASE_OPERATIONS = ["select", "insert", "update", "delete"] as const;
export type SharedDatabaseOperation = (typeof SHARED_DATABASE_OPERATIONS)[number];

export const SHARED_STORAGE_OPERATIONS = ["list", "get", "create", "replace", "delete"] as const;
export type SharedStorageOperation = (typeof SHARED_STORAGE_OPERATIONS)[number];
/** Never implied by another operation: the owner has to name them. */
export const SHARED_STORAGE_OPT_IN_OPERATIONS = ["replace", "delete"] as const;

/**
 * Who vouches for the end user of a call.
 * `none`: no end user, only rules without a subject may be used.
 * `consumer_app`: the consumer's server names the subject. The host marks it as unverified, and no row, folder or
 * role rule may rest on it: the consumer sees everything the share names and has to protect its own users.
 * `shared_identity`: the host resolves the subject itself from the owner's user realm.
 */
export const SHARED_SUBJECT_SOURCES = ["none", "consumer_app", "shared_identity"] as const;
export type SharedSubjectSource = (typeof SHARED_SUBJECT_SOURCES)[number];

/** Rows are visible and writable only where `column` equals the subject, or the caller holds a role. */
export interface SharedRowRule {
  readonly column: string;
  /** Roles of the owner project that see every row of this table. Only with `shared_identity`. */
  readonly bypass_roles?: readonly string[];
}

export interface SharedDatabaseTableRule {
  readonly schema: string;
  readonly table: string;
  readonly operations: readonly SharedDatabaseOperation[];
  readonly columns: readonly string[];
  /** Static owner-defined condition, same grammar as a data grant's `row_filter_sql`. */
  readonly row_filter_sql?: string | null;
  readonly row_rule?: SharedRowRule | null;
  /** The call is refused unless a verified subject holds one of these roles. */
  readonly required_roles?: readonly string[];
}

export interface SharedDatabasePolicy {
  readonly tables: readonly SharedDatabaseTableRule[];
}

export interface SharedStoragePrefixRule {
  /** Ends in `/`. `{subject}` may stand for exactly one whole path segment. */
  readonly prefix: string;
  readonly operations: readonly SharedStorageOperation[];
  readonly required_roles?: readonly string[];
}

export interface SharedStoragePolicy {
  readonly prefixes: readonly SharedStoragePrefixRule[];
}

/** Immutable service-binding props of a deployed consumer. They name the caller, never a target or a right. */
export interface SharedBackendConsumerScope {
  readonly organizationId: string;
  readonly projectId: string;
  readonly environmentId: string;
  /** The deployment that carries the binding; the identity check binds a session to it. */
  readonly deploymentId: string;
  readonly region: SharedBackendRegion;
}

/** Core's answer for one use. It is read again for every call and never cached across calls. */
export interface SharedBackendDecision {
  readonly shareId: string;
  readonly alias: string;
  /** Rises with every change of the policy or the state. */
  readonly revision: number;
  readonly organizationId: string;
  readonly environment: SharedBackendEnvironment;
  readonly region: SharedBackendRegion;
  readonly owner: Readonly<{
    projectId: string;
    environmentId: string;
    /** The physical data environment behind the owner's environment. */
    dataEnvironmentId: string;
  }>;
  readonly consumer: Readonly<{ projectId: string; environmentId: string }>;
  readonly subjectSource: SharedSubjectSource;
  readonly database: SharedDatabasePolicy | null;
  readonly storage: SharedStoragePolicy | null;
}

export interface SharedBackendAuthorizeInput {
  readonly consumer: SharedBackendConsumerScope;
  readonly alias: string;
  readonly resource: SharedBackendResource;
}

/** Private Core capability of the database, storage and identity Workers. `null` always means refuse. */
export interface SharedBackendAuthority {
  authorize(input: SharedBackendAuthorizeInput): Promise<SharedBackendDecision | null>;
  /** Aggregated per share, resource, operation, outcome and hour. Carries no key, SQL, path or subject. */
  recordUse(input: {
    readonly organizationId: string;
    readonly shareId: string;
    readonly resource: SharedBackendResource;
    readonly operation: string;
    readonly outcome: "allowed" | "denied";
  }): Promise<void>;
}

/** What a consumer's server passes for an end user. A subject inside it is ignored for `shared_identity`. */
export type SharedCallIdentity =
  | null
  | Readonly<{ subject: string }>
  | Readonly<{ cookie: string }>;

/** Result of the host's own check. `verified` is true only for `shared_identity`. */
export interface SharedSubject {
  readonly subject: string;
  readonly verified: boolean;
  readonly roles: readonly string[];
}

/**
 * Private entrypoint of the Native Auth runtime. `null` means no valid session or no accepted link to the
 * owner's realm; an unavailable check throws. Both refuse the call.
 */
export interface SharedIdentityResolver {
  resolveSubject(input: {
    readonly consumer: SharedBackendConsumerScope;
    readonly shareId: string;
    readonly revision: number;
    readonly owner: SharedBackendDecision["owner"];
    readonly cookie: string;
  }): Promise<SharedSubject | null>;
}
