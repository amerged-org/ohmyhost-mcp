/**
 * Closed catalog and pure validation/precedence helpers for D678:
 * Core D1 Central Customer Management & Sparse Override Control Plane.
 */

export const CUSTOMER_POLICY_SCOPES = ["organization", "project", "environment", "domain"] as const;

export type CustomerPolicyScopeType = (typeof CUSTOMER_POLICY_SCOPES)[number];

export const CUSTOMER_POLICY_CONTROL_KINDS = [
  "feature_toggle",
  "quota_limit",
  "suspension",
  "capability_tier",
  "ttl_exception",
] as const;

export type CustomerPolicyControlKind = (typeof CUSTOMER_POLICY_CONTROL_KINDS)[number];

export const CUSTOMER_POLICY_ACTIONS = ["set", "update", "clear", "reinstate", "expire"] as const;

export type CustomerPolicyAction = (typeof CUSTOMER_POLICY_ACTIONS)[number];

export type CustomerPolicyValue = boolean | number | string;

export interface CustomerPolicyFeatureSpec {
  readonly key: string;
  readonly controlKind: CustomerPolicyControlKind;
  readonly valueType: "bool" | "int" | "text";
  readonly allowedScopes: readonly CustomerPolicyScopeType[];
  readonly defaultValue: CustomerPolicyValue;
  readonly min?: number;
  readonly max?: number;
  readonly allowedValues?: readonly string[];
  readonly requiresExpiry?: boolean;
  readonly description: string;
}

const defineFeature = (spec: CustomerPolicyFeatureSpec): CustomerPolicyFeatureSpec =>
  Object.freeze({
    ...spec,
    allowedScopes: Object.freeze([...spec.allowedScopes]),
    ...(spec.allowedValues ? { allowedValues: Object.freeze([...spec.allowedValues]) } : {}),
  });

export const CUSTOMER_POLICY_FEATURES: Readonly<Record<string, CustomerPolicyFeatureSpec>> =
  Object.freeze({
    "mail.sending": defineFeature({
      key: "mail.sending",
      controlKind: "feature_toggle",
      valueType: "bool",
      allowedScopes: ["organization", "project", "domain"],
      defaultValue: true,
      description: "Enable or emergency-disable outbound transactional mail sending.",
    }),
    "mail.hard_bounce_threshold_pct": defineFeature({
      key: "mail.hard_bounce_threshold_pct",
      controlKind: "quota_limit",
      valueType: "int",
      allowedScopes: ["organization", "project", "domain"],
      defaultValue: 15,
      min: 1,
      max: 50,
      description: "Rolling 30-day hard-bounce suspension threshold percentage (1-50%).",
    }),
    "mail.reputation_state": defineFeature({
      key: "mail.reputation_state",
      controlKind: "suspension",
      valueType: "text",
      allowedScopes: ["organization", "project", "domain"],
      defaultValue: "active",
      allowedValues: ["active", "suspended", "quarantined"],
      description: "Operator mail reputation state override or atomic reinstatement ('active').",
    }),
    "runtime.subrequests_max": defineFeature({
      key: "runtime.subrequests_max",
      controlKind: "quota_limit",
      valueType: "int",
      allowedScopes: ["organization", "project", "environment"],
      defaultValue: 50,
      min: 1,
      max: 250,
      description: "Override Shared Gateway HTTP dispatch subrequest ceiling.",
    }),
    "database.webhooks_max": defineFeature({
      key: "database.webhooks_max",
      controlKind: "quota_limit",
      valueType: "int",
      allowedScopes: ["organization", "project"],
      defaultValue: 20,
      min: 1,
      max: 500,
      description: "Override maximum PGCF database webhooks per project.",
    }),
    "database.connections_max": defineFeature({
      key: "database.connections_max",
      controlKind: "quota_limit",
      valueType: "int",
      allowedScopes: ["organization", "project", "environment"],
      defaultValue: 10,
      min: 1,
      max: 200,
      description: "Override per-environment PostgreSQL runtime connection cap.",
    }),
    "storage.egress_enabled": defineFeature({
      key: "storage.egress_enabled",
      controlKind: "feature_toggle",
      valueType: "bool",
      allowedScopes: ["organization", "project", "environment"],
      defaultValue: true,
      description: "Kill-switch for customer R2 storage gateway egress.",
    }),
    "ai.gateway_enabled": defineFeature({
      key: "ai.gateway_enabled",
      controlKind: "feature_toggle",
      valueType: "bool",
      allowedScopes: ["organization", "project", "environment"],
      defaultValue: true,
      description: "Kill-switch for customer AI Gateway invocations.",
    }),
    "browser_pdf.enabled": defineFeature({
      key: "browser_pdf.enabled",
      controlKind: "feature_toggle",
      valueType: "bool",
      allowedScopes: ["organization", "project"],
      defaultValue: true,
      description: "Kill-switch for Browser PDF Gateway rendering.",
    }),
    "jobs.enabled": defineFeature({
      key: "jobs.enabled",
      controlKind: "feature_toggle",
      valueType: "bool",
      allowedScopes: ["organization", "project"],
      defaultValue: true,
      description: "Kill-switch for customer container jobs.",
    }),
    "jobs.concurrency_max": defineFeature({
      key: "jobs.concurrency_max",
      controlKind: "quota_limit",
      valueType: "int",
      allowedScopes: ["organization", "project"],
      defaultValue: 5,
      min: 1,
      max: 100,
      description: "Override concurrent container jobs allowed for a tenant.",
    }),
    "telemetry.sinks_max": defineFeature({
      key: "telemetry.sinks_max",
      controlKind: "quota_limit",
      valueType: "int",
      allowedScopes: ["organization", "project", "environment"],
      defaultValue: 3,
      min: 1,
      max: 25,
      description: "Override maximum configured outbound telemetry sinks.",
    }),
    "team_access.enabled": defineFeature({
      key: "team_access.enabled",
      controlKind: "feature_toggle",
      valueType: "bool",
      allowedScopes: ["organization", "project", "environment"],
      defaultValue: true,
      description: "Emergency disable or quarantine lock for Team Company Login.",
    }),
    "billing.hard_stop_override": defineFeature({
      key: "billing.hard_stop_override",
      controlKind: "ttl_exception",
      valueType: "bool",
      allowedScopes: ["organization", "project"],
      defaultValue: false,
      requiresExpiry: true,
      description: "Time-boxed grace period exemption for billing hard stops (TTL required).",
    }),
  });

export const CUSTOMER_POLICY_FEATURE_KEYS = Object.freeze(
  Object.keys(CUSTOMER_POLICY_FEATURES),
) as readonly string[];

const SCOPE_PRECEDENCE: Readonly<Record<CustomerPolicyScopeType, number>> = {
  organization: 1,
  project: 2,
  environment: 3,
  domain: 4,
};

export interface NormalizedCustomerPolicyOverride {
  readonly feature: CustomerPolicyFeatureSpec;
  readonly controlKind: CustomerPolicyControlKind;
  readonly boolValue: 0 | 1 | null;
  readonly intValue: number | null;
  readonly textValue: string | null;
  readonly value: CustomerPolicyValue;
  readonly isDefaultState: boolean;
}

export interface StoredCustomerPolicyRow {
  readonly scope_type: CustomerPolicyScopeType;
  readonly scope_id: string;
  readonly feature_key: string;
  readonly control_kind: CustomerPolicyControlKind;
  readonly bool_value: 0 | 1 | null;
  readonly int_value: number | null;
  readonly text_value: string | null;
  readonly expires_at: string | null;
  readonly revision: number;
}

export interface ResolvedCustomerPolicyOverride {
  readonly featureKey: string;
  readonly scopeType: CustomerPolicyScopeType;
  readonly scopeId: string;
  readonly controlKind: CustomerPolicyControlKind;
  readonly value: CustomerPolicyValue;
  readonly expiresAt: string | null;
  readonly revision: number;
}

/** Looks up one registered D678 feature contract or throws a clear error. */
export function getCustomerPolicyFeature(featureKey: string): CustomerPolicyFeatureSpec {
  const spec = CUSTOMER_POLICY_FEATURES[featureKey];
  if (spec === undefined || !Object.hasOwn(CUSTOMER_POLICY_FEATURES, featureKey)) {
    throw new TypeError(`Unknown customer policy feature key: ${featureKey}`);
  }
  return spec;
}

/** Validates and normalizes an operator override value against the closed D678 feature catalog. */
export function validateCustomerPolicyOverrideInput(input: {
  featureKey: string;
  scopeType: CustomerPolicyScopeType;
  value: unknown;
  expiresAt?: string | null;
  now?: string;
}): NormalizedCustomerPolicyOverride {
  const spec = getCustomerPolicyFeature(input.featureKey);
  if (!spec.allowedScopes.includes(input.scopeType)) {
    throw new TypeError(
      `Scope '${input.scopeType}' is not allowed for customer policy '${spec.key}'`,
    );
  }
  if (input.expiresAt !== undefined && input.expiresAt !== null && input.now !== undefined) {
    if (input.expiresAt <= input.now) {
      throw new TypeError(`Override expiresAt must be later than now for '${spec.key}'`);
    }
  }
  if (spec.requiresExpiry && !input.expiresAt && input.value !== spec.defaultValue) {
    throw new TypeError(`Override '${spec.key}' requires an explicit expires_at timestamp`);
  }

  if (spec.valueType === "bool") {
    if (typeof input.value !== "boolean") {
      throw new TypeError(`Override '${spec.key}' requires a boolean value`);
    }
    return {
      feature: spec,
      controlKind: spec.controlKind,
      boolValue: input.value ? 1 : 0,
      intValue: null,
      textValue: null,
      value: input.value,
      isDefaultState: input.value === spec.defaultValue,
    };
  }

  if (spec.valueType === "int") {
    if (
      typeof input.value !== "number" ||
      !Number.isSafeInteger(input.value) ||
      (spec.min !== undefined && input.value < spec.min) ||
      (spec.max !== undefined && input.value > spec.max)
    ) {
      throw new TypeError(
        `Override '${spec.key}' requires an integer in [${spec.min ?? "-inf"}, ${spec.max ?? "inf"}]`,
      );
    }
    return {
      feature: spec,
      controlKind: spec.controlKind,
      boolValue: null,
      intValue: input.value,
      textValue: null,
      value: input.value,
      isDefaultState: input.value === spec.defaultValue,
    };
  }

  if (
    typeof input.value !== "string" ||
    (spec.allowedValues !== undefined && !spec.allowedValues.includes(input.value))
  ) {
    throw new TypeError(`Override '${spec.key}' value is outside the allowed enum`);
  }
  return {
    feature: spec,
    controlKind: spec.controlKind,
    boolValue: null,
    intValue: null,
    textValue: input.value,
    value: input.value,
    isDefaultState: input.value === spec.defaultValue,
  };
}

/** Resolves effective overrides per feature key using domain > environment > project > organization precedence. */
export function resolveEffectiveCustomerPolicies(
  rows: readonly StoredCustomerPolicyRow[],
  now?: string,
): Readonly<Record<string, ResolvedCustomerPolicyOverride>> {
  const best = new Map<string, ResolvedCustomerPolicyOverride>();
  for (const row of rows) {
    if (now !== undefined && row.expires_at !== null && row.expires_at <= now) continue;
    const value: CustomerPolicyValue | null =
      row.bool_value !== null
        ? row.bool_value === 1
        : row.int_value !== null
          ? row.int_value
          : row.text_value;
    if (value === null) continue;
    const existing = best.get(row.feature_key);
    if (
      existing !== undefined &&
      SCOPE_PRECEDENCE[existing.scopeType] >= SCOPE_PRECEDENCE[row.scope_type]
    ) {
      continue;
    }
    best.set(row.feature_key, {
      featureKey: row.feature_key,
      scopeType: row.scope_type,
      scopeId: row.scope_id,
      controlKind: row.control_kind,
      value,
      expiresAt: row.expires_at,
      revision: row.revision,
    });
  }
  return Object.fromEntries(best);
}
