import {
  executeContainerJob,
  executeSharedBackend,
  type ContainerJobOperationId,
  type SharedBackendOperationId,
} from "@ohmyhost/sdk-ts";
import { parseConnectionResponse } from "@ohmyhost/contracts/connection-management";
import {
  beginConnection,
  importConnection,
  listConnections,
  getConnectionRequest,
  discoverConnection,
  disconnectConnection,
  createMakeCredentialRequest,
  getMakeCredentialRequest,
} from "@ohmyhost/sdk-ts";
import type { ProductCliCommand } from "./command.js";
import { randomUUID } from "node:crypto";
import { parsePreviewView } from "@ohmyhost/contracts";
import {
  executeManagedMail,
  executeSharedMail,
  type ManagedMailCommand,
  type SharedMailCommand,
} from "@ohmyhost/sdk-ts";
import { executeNativeAuth, type NativeAuthCommand } from "./native-auth.js";
import type {
  ProjectDataChangeKind,
  ProjectDataChangePlan,
} from "@ohmyhost/contracts/project-data-changes";
import {
  assertProjectDatabaseAccess,
  assertProjectDatabaseAccessCredential,
  assertProjectDatabaseAccessPage,
  type DatabaseAccessMode,
  type ProjectDatabaseAccess,
  type ProjectDatabaseAccessCredential,
  type ProjectDatabaseAccessPage,
  type ProjectDatabaseWriteRequest,
  type ProjectDatabaseWriteReceipt,
} from "@ohmyhost/contracts/database-access";
import {
  assertProjectDatabaseSqlResult,
  type ProjectDatabaseSqlRequest,
  type ProjectDatabaseSqlResult,
} from "@ohmyhost/contracts/database-sql";
import {
  assertProjectDatabaseResetResult,
  type ProjectDatabaseResetRequest,
  type ProjectDatabaseResetResult,
} from "@ohmyhost/contracts/database-reset";
import {
  assertDatabaseComputeRead,
  type DatabaseComputeRead,
} from "@ohmyhost/contracts/database-compute";
import {
  DATABASE_TABLE_COLUMN_TYPES,
  DATABASE_TABLE_DEFAULTS,
  isDatabaseTableIdentifier,
  type DatabaseTableColumnType,
  type DatabaseTableDefault,
} from "@ohmyhost/contracts/database-tables";
import {
  assertDatabaseExecutionUsagePage,
  assertDatabaseSchedule,
  assertDatabaseScheduleRead,
  assertDatabaseSchedulePage,
  assertDatabaseScheduleDeleted,
  assertDatabaseScheduleRunAccepted,
  assertDatabaseScheduleRunPage,
  assertDatabaseWebhook,
  assertDatabaseWebhookCreated,
  assertDatabaseWebhookDeleted,
  assertDatabaseWebhookDeliveryPage,
  assertDatabaseWebhookPage,
  assertDatabaseWebhookReplayAccepted,
  assertDatabaseWatch,
  assertDatabaseWatchDeleted,
  assertDatabaseWatchPage,
  assertDatabaseWebhookTest,
  assertDatabaseWebhookSubscription,
  assertDatabaseWebhookSubscriptionActivation,
  type DatabaseExecutionUsagePage,
  type DatabaseSchedule,
  type DatabaseScheduleRead,
  type DatabaseScheduleDeleted,
  type DatabaseSchedulePage,
  type DatabaseScheduleRunAccepted,
  type DatabaseScheduleRunPage,
  type DatabaseScheduleSetRequest,
  type DatabaseWebhook,
  type DatabaseWebhookCreated,
  type DatabaseWebhookDeleted,
  type DatabaseWebhookDeliveryPage,
  type DatabaseWatch,
  type DatabaseWatchDeleted,
  type DatabaseWatchPage,
  type DatabaseWatchRequest,
  type DatabaseWebhookEventPattern,
  type DatabaseWebhookPage,
  type DatabaseWebhookReplayAccepted,
  type DatabaseWebhookTestResult,
  type DatabaseWebhookCreateRequest,
  type DatabaseWebhookSubscription,
  type DatabaseWebhookSubscriptionActivation,
} from "@ohmyhost/contracts/database-events";
import type { DatabaseComputeSelection } from "@ohmyhost/contracts/database-sizes";
import type { DeploymentDeleteBody } from "@ohmyhost/contracts/deployment-deletion";
import {
  assertProjectContext,
  assertProjectNotesReceipt,
  type ProjectContext,
  type ProjectNotesReceipt,
} from "@ohmyhost/contracts/project-context";
import {
  assertProjectExport,
  assertProjectExportDownloadLink,
  type ProjectExport,
  type ProjectExportDownloadLink,
} from "@ohmyhost/contracts/project-exports";
import {
  parseUserApiKey,
  parseUserApiKeyCreation,
  parseUserApiKeyPage,
  type UserApiKey,
  type UserApiKeyCreation,
  type UserApiKeyPage,
} from "@ohmyhost/contracts/user-api-keys";
import { parseFeedbackReceipt, parseFeedbackStatus } from "@ohmyhost/contracts/feedback";
import {
  getProjectContext,
  setProjectNotes,
  getDatabaseCompute,
  changeDatabaseCompute,
  deleteDeployments,
  migrateDatabase,
  createClient,
  createProjectExport,
  getProjectExport,
  createProjectExportDownloadLink,
  createUserApiKey,
  listUserApiKeys,
  revokeUserApiKey,
  expireUserApiKey,
  createBillingCheckout,
  getBillingCheckout,
  createBillingPortal,
  getBillingRecharge,
  configureBillingRecharge,
  type BillingCheckout,
  type BillingPortal,
  getOrganizationCredits,
  getOrganizationAccount,
  getOrganizationReferral,
  type OrganizationAccount,
  getOrganizationCreditUsage,
  type OrganizationCreditUsage,
  getProjectCreditBudget,
  setProjectCreditBudget,
  type OrganizationCredits,
  type ProjectCreditBudget,
  applyPaidProjectDomain,
  configureProjectDomains,
  configureProjectSourceAutoDeploy,
  createCloudflareDnsAuthorization,
  createProjectDevAccessTicket,
  ensureProjectDevShareLink,
  rotateProjectDevShareLink,
  revokeProjectDevShareLink,
  setProjectDevAccessMode,
  createProjectProdAccessTicket,
  ensureProjectProdShareLink,
  rotateProjectProdShareLink,
  revokeProjectProdShareLink,
  setProjectProdAccessMode,
  createProjectPreviewAccessTicket,
  ensureProjectPreviewShareLink,
  rotateProjectPreviewShareLink,
  revokeProjectPreviewShareLink,
  setProjectPreviewAccessMode,
  getProjectPreview,
  openProjectPreview,
  stopProjectPreview,
  rotateProjectPreviewToken,
  getProjectPoweredByFlag,
  setProjectPoweredByFlag,
  createDeployment,
  createProject,
  addProjectDevelopmentEnvironment,
  planProjectDataChange,
  createProjectDataChange,
  submitFeedback,
  getFeedback,
  createOrganization,
  type Organization,
  type GithubConnectionAuthorization,
  type GithubOrganizationConnectionStatus,
  type OrganizationMcpConnectionList,
  type OrganizationMcpConnectionRevocation,
  connectGithubOrganization,
  getGithubOrganizationConnection,
  disconnectGithubOrganization,
  listOrganizationMcpConnections,
  revokeOrganizationMcpConnection,
  createSecretInputRequest,
  deleteEnvironmentSecret,
  deleteProject,
  deletePaidProjectDomain,
  getOperation,
  getCloudflareDnsAuthorizationStatus,
  getAccountProfile,
  getCurrentIdentity,
  getDeployment,
  listDeployments,
  getProjectSourceAutoDeploy,
  getProjectStatus,
  getSecretInputRequest,
  getPaidProjectDomain,
  getDeploymentLogs,
  linkProjectSource,
  listEnvironmentSecrets,
  listFunctionRuns,
  listProjects,
  changeProjectHandle,
  getProjectHandleAvailability,
  planDeployment,
  planPaidProjectDomain,
  planDeploymentRollback,
  planDeploymentPromotion,
  promoteDeployment,
  planProjectDeletion,
  rollbackDeployment,
  putEnvironmentSecret,
  queryProjectDatabase,
  executeProjectDatabaseSql,
  resetProjectDatabase,
  writeProjectDatabase,
  createProjectDatabaseAccess,
  listProjectDatabaseAccess,
  revokeProjectDatabaseAccess,
  createProjectDatabaseWebhook,
  activateDatabaseWebhookSubscription,
  deactivateDatabaseWebhookSubscription,
  getDatabaseWebhookSubscription,
  listProjectDatabaseWebhooks,
  getProjectDatabaseWebhook,
  deleteProjectDatabaseWebhook,
  testProjectDatabaseWebhook,
  createProjectDatabaseWatch,
  listProjectDatabaseWatches,
  deleteProjectDatabaseWatch,
  createProjectDatabaseTable,
  listProjectDatabaseWebhookDeliveries,
  replayProjectDatabaseWebhookDelivery,
  setProjectDatabaseSchedule,
  listProjectDatabaseSchedules,
  getProjectDatabaseSchedule,
  deleteProjectDatabaseSchedule,
  listProjectDatabaseScheduleRuns,
  runProjectDatabaseSchedule,
  getProjectDatabaseExecutionUsage,
  reconcileOperation,
  streamOperationEvents,
  getProjectMailReputation,
  listTelemetryEvents,
  listTelemetrySinks,
  putTelemetrySink,
  deleteTelemetrySink,
  testTelemetrySink,
  getTelemetryMonitor,
  putTelemetryMonitor,
  getCompanyAccessProvider,
  putCompanyAccessProvider,
  getCompanyAccessMatrix,
  createCompanyAccessGroup,
  deleteCompanyAccessGroup,
  addCompanyAccessGroupMember,
  removeCompanyAccessGroupMember,
  upsertCompanyAccessMember,
  revokeCompanyAccessMember,
  createCompanyAccessBundle,
  deleteCompanyAccessBundle,
  getProjectCompanyAccess,
  putProjectCompanyAccessPolicy,
  putProjectCompanyAccessGrant,
  deleteProjectCompanyAccessGrant,
  syncProjectCompanyAccessCloudflare,
  listCompanyAccessWebhooks,
  createCompanyAccessWebhook,
  revokeCompanyAccessWebhook,
  listCompanyAccessOnboardingDeliveries,
  getOrganizationPortalSession,
  listOrganizationPortalApps,
  listOrganizationPortalTemplates,
  listProjectDatabaseGrants,
  createProjectDatabaseGrant,
  getProjectDatabaseGrant,
  updateProjectDatabaseGrant,
  revokeProjectDatabaseGrant,
  introspectProjectDatabaseGrantSchema,
  getProjectDatabaseGrantBinding,
  bindProjectDatabaseGrant,
  unbindProjectDatabaseGrant,
  listDatabaseGrantApiKeys,
  createDatabaseGrantApiKey,
  revokeDatabaseGrantApiKey,
  executeDatabaseGrantQuery,
  type CompanyAccessBundleCreateRequest,
  type CompanyAccessCloudflareSyncRequest,
  type CompanyAccessGroupCreateRequest,
  type CompanyAccessGrantPutRequest,
  type CompanyAccessMemberUpsertRequest,
  type CompanyAccessPolicyPutRequest,
  type CompanyAccessProviderPutRequest,
  type CompanyAccessWebhookCreateRequest,
  type DatabaseDataGrantApiKeyCreateRequest,
  type DatabaseDataGrantBindRequest,
  type DatabaseDataGrantCreateRequest,
  type DatabaseDataGrantQueryRequest,
  type DatabaseDataGrantUpdateRequest,
  type DeploymentPlan,
  type CloudflareDnsAuthorization,
  type CloudflareDnsAuthorizationStatus,
  type GuardedActionPlan,
  type Operation,
  type OperationEvent,
  type ProjectCreateOperation,
  type EnvironmentSecret,
  type EnvironmentSecretPage,
  type FunctionRunPage,
  type DeleteEnvironmentSecretResult,
  type SecretInputRequest,
  type SecretInputRequestStatus,
  type OhMyHostClient,
  type ProviderReconciliationAttempt,
  type CurrentIdentity,
  type DevAccessTicket,
  type ProdAccessState,
  type ProdAccessTicket,
  type PreviewAccessState,
  type PreviewAccessTicket,
  type ProjectPage,
  type ProjectHandleAvailability,
  type ProjectStatus,
  type PaidDomain,
  type PaidDomainPlan,
  type ProjectDatabaseQueryResult,
  type DeploymentDiagnosticPage,
  type DeploymentPage,
  type Deployment,
  type SourceAutoDeploy,
} from "@ohmyhost/sdk-ts";
import {
  parseAccountProfile,
  parseProjectDataChangePlan,
  parseOperation,
  type PublicAccount,
} from "./runtime-contract.js";
import { GeneratedSdkManagedSourceApi } from "./source-managed-client.js";
import type { ManagedSourceApi } from "./source-publisher.js";

export interface ProjectCreateInput {
  readonly organizationId?: string;
  readonly name?: string;
  readonly handle?: string;
  readonly dataMode?: "shared" | "isolated";
  readonly devAccessMode?: "protected" | "public";
  readonly includeDevelopmentEnvironment?: boolean;
  readonly region?: "us" | "eu";
  readonly idempotencyKey?: string;
}

interface WebhookSubscriptionScope {
  readonly projectId: string;
  readonly environment: "dev" | "prod";
  readonly subscriptionId: string;
}

/** One column of a table to create; nullable, identity and default are optional as the REST body allows. */
export interface DatabaseTableColumnInput {
  readonly name: string;
  readonly type: DatabaseTableColumnType;
  readonly nullable?: boolean;
  readonly identity?: boolean;
  readonly default?: DatabaseTableDefault;
}

export interface DatabaseTableCreateInput {
  readonly table: string;
  readonly columns: readonly DatabaseTableColumnInput[];
  readonly primaryKey: readonly string[];
}

/** The created or identical existing table, every column with its concrete nullability and default. */
export interface DatabaseTableAnswer {
  readonly table: {
    readonly environment: "dev" | "prod";
    readonly schema: "public";
    readonly table: string;
    readonly columns: readonly {
      readonly name: string;
      readonly type: DatabaseTableColumnType;
      readonly nullable: boolean;
      readonly identity: boolean;
      readonly default: DatabaseTableDefault | null;
    }[];
    readonly primary_key: readonly string[];
    readonly created: boolean;
  };
}

export type ConnectionCommand = Extract<
  ProductCliCommand,
  {
    kind:
      | "connection-begin"
      | "connection-list"
      | "connection-status"
      | "connection-discover"
      | "connection-disconnect"
      | "connection-credential-request-create"
      | "connection-credential-request-status"
      | "connection-import";
  }
>;
export interface ProductApi {
  containerJob?(
    operation: ContainerJobOperationId,
    input: Record<string, unknown>,
  ): Promise<unknown>;
  sharedBackend?(
    operation: SharedBackendOperationId,
    input: Record<string, unknown>,
  ): Promise<unknown>;
  connection?(command: ConnectionCommand): Promise<unknown>;
  preview?(
    action: "get" | "open" | "stop" | "rotate",
    input: { projectId: string; environment: "dev" | "prod"; idempotencyKey?: string },
  ): Promise<import("@ohmyhost/sdk-ts").Preview>;
  nativeAuth?(input: NativeAuthCommand): Promise<unknown>;
  readonly managedSource?: ManagedSourceApi;
  planProjectDataChange(input: {
    projectId: string;
    change: ProjectDataChangeKind;
  }): Promise<ProjectDataChangePlan>;
  createProjectDataChange(input: {
    projectId: string;
    change: ProjectDataChangeKind;
    ifMatch: string;
    confirmationToken: string;
    idempotencyKey: string;
  }): Promise<Operation>;
  changeDatabaseCompute(
    input: {
      projectId: string;
      environment: "dev" | "prod";
      idempotencyKey: string;
    } & DatabaseComputeSelection,
  ): Promise<import("@ohmyhost/sdk-ts").Operation>;
  getDatabaseCompute(input: {
    projectId: string;
    environment: "dev" | "prod";
  }): Promise<DatabaseComputeRead>;
  migrateDatabase(input: {
    projectId: string;
    environment: "dev" | "prod";
    commitSha: string;
    idempotencyKey: string;
  }): Promise<import("@ohmyhost/sdk-ts").Operation>;
  deleteDeployments(input: {
    projectId: string;
    body: DeploymentDeleteBody;
    idempotencyKey: string;
  }): Promise<import("@ohmyhost/sdk-ts").Operation>;
  getProjectContext(projectId: string): Promise<ProjectContext>;
  setProjectNotes(input: {
    projectId: string;
    markdown: string;
    expectedVersion: number;
    idempotencyKey: string;
  }): Promise<ProjectNotesReceipt>;
  createProjectExport(input: {
    projectId: string;
    password: string;
    idempotencyKey: string;
  }): Promise<Operation>;
  getProjectExport(input: { projectId: string; exportId: string }): Promise<ProjectExport>;
  createProjectExportDownloadLink(input: {
    projectId: string;
    exportId: string;
  }): Promise<ProjectExportDownloadLink>;
  createUserApiKey(input: {
    organizationId: string;
    name: string;
    idempotencyKey: string;
    permissions?: readonly string[];
    expiresAt?: string;
  }): Promise<UserApiKeyCreation>;
  listUserApiKeys(input: { organizationId: string; after?: string }): Promise<UserApiKeyPage>;
  revokeUserApiKey(input: { organizationId: string; keyId: string }): Promise<void>;
  expireUserApiKey(input: {
    organizationId: string;
    keyId: string;
    expiresAt: string;
  }): Promise<UserApiKey>;
  createBillingCheckout(input: {
    organizationId: string;
    offer: "topup" | "paid";
    packs: number;
    idempotencyKey: string;
  }): Promise<BillingCheckout>;
  getBillingCheckout(input: {
    organizationId: string;
    checkoutId: string;
  }): Promise<BillingCheckout>;
  getBillingRecharge(organizationId: string): Promise<import("@ohmyhost/sdk-ts").BillingRecharge>;
  configureBillingRecharge(input: {
    organizationId: string;
    enabled: boolean;
    monthlyLimitMinor: number;
    consent: "off_session_v1" | null;
    revision: number;
    idempotencyKey: string;
  }): Promise<import("@ohmyhost/sdk-ts").BillingRecharge>;
  createBillingPortal(organizationId: string): Promise<BillingPortal>;
  getOrganizationAccount(organizationId: string): Promise<OrganizationAccount>;
  getOrganizationReferral(
    organizationId: string,
  ): Promise<import("@ohmyhost/sdk-ts").OrganizationReferral>;
  getOrganizationCredits(organizationId: string): Promise<OrganizationCredits>;
  getOrganizationCreditUsage(organizationId: string): Promise<OrganizationCreditUsage>;
  getProjectCreditBudget(projectId: string): Promise<ProjectCreditBudget>;
  setProjectCreditBudget(input: {
    projectId: string;
    amountMicros: string | null;
    mode: "continue" | "stop";
    idempotencyKey: string;
  }): Promise<ProjectCreditBudget>;
  createOrganization(input: {
    readonly name: string;
    readonly signupSource?: string;
    readonly idempotencyKey: string;
  }): Promise<Organization>;
  getCurrentIdentity(): Promise<CurrentIdentity>;
  /** The signed-in user and its workspaces; an interactive session is required for this route. */
  getAccountProfile(): Promise<PublicAccount>;
  listProjects(input: { readonly cursor?: string; readonly limit: number }): Promise<ProjectPage>;
  checkProjectHandle(input: { readonly handle: string }): Promise<ProjectHandleAvailability>;
  changeProjectHandle(input: {
    readonly projectId: string;
    readonly handle: string;
    readonly ifMatch: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  getProjectStatus(projectId: string): Promise<ProjectStatus>;
  writeProjectDatabase(
    input: ProjectDatabaseWriteRequest & { projectId: string; idempotencyKey: string },
  ): Promise<ProjectDatabaseWriteReceipt>;
  queryProjectDatabase(input: {
    readonly environment: "dev" | "prod";
    readonly projectId: string;
    readonly statement: string;
    readonly parameters: readonly (string | number | boolean | null)[];
  }): Promise<ProjectDatabaseQueryResult>;
  executeProjectDatabaseSql(
    input: ProjectDatabaseSqlRequest & { readonly projectId: string },
  ): Promise<ProjectDatabaseSqlResult>;
  resetProjectDatabase(
    input: ProjectDatabaseResetRequest & { readonly projectId: string },
  ): Promise<ProjectDatabaseResetResult>;
  createProjectDatabaseAccess(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly mode: DatabaseAccessMode;
    readonly ttlSeconds: number;
    readonly label: string | null;
  }): Promise<ProjectDatabaseAccessCredential>;
  listProjectDatabaseAccess(input: {
    readonly projectId: string;
    readonly environment?: "dev" | "prod";
  }): Promise<ProjectDatabaseAccessPage>;
  revokeProjectDatabaseAccess(input: {
    readonly projectId: string;
    readonly accessId: string;
  }): Promise<ProjectDatabaseAccess>;
  createProjectDatabaseWebhook(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly idempotencyKey: string;
    readonly url: string;
    readonly eventTypes: readonly DatabaseWebhookEventPattern[];
    readonly headers: Readonly<Record<string, string>>;
  }): Promise<DatabaseWebhookCreated>;
  getDatabaseWebhookSubscription(
    input: WebhookSubscriptionScope,
  ): Promise<DatabaseWebhookSubscription>;
  activateDatabaseWebhookSubscription(
    input: WebhookSubscriptionScope & {
      readonly generation: number;
      readonly idempotencyKey: string;
      readonly request: DatabaseWebhookCreateRequest;
    },
  ): Promise<DatabaseWebhookSubscriptionActivation>;
  deactivateDatabaseWebhookSubscription(
    input: WebhookSubscriptionScope & {
      readonly generation: number;
      readonly idempotencyKey: string;
    },
  ): Promise<DatabaseWebhookSubscription>;
  listProjectDatabaseWebhooks(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
  }): Promise<DatabaseWebhookPage>;
  getProjectDatabaseWebhook(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly webhookId: string;
  }): Promise<DatabaseWebhook>;
  deleteProjectDatabaseWebhook(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly webhookId: string;
    /** One new key per call when absent; the same key retries the same request and gets its stored answer. */
    readonly idempotencyKey?: string;
  }): Promise<DatabaseWebhookDeleted>;
  testProjectDatabaseWebhook(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly webhookId: string;
    readonly idempotencyKey?: string;
  }): Promise<DatabaseWebhookTestResult>;
  createProjectDatabaseWatch(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly idempotencyKey: string;
    readonly request: DatabaseWatchRequest;
  }): Promise<DatabaseWatch>;
  listProjectDatabaseWatches(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
  }): Promise<DatabaseWatchPage>;
  deleteProjectDatabaseWatch(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly idempotencyKey: string;
    readonly watchId: string;
  }): Promise<DatabaseWatchDeleted>;
  createProjectDatabaseTable(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly idempotencyKey: string;
    readonly request: DatabaseTableCreateInput;
  }): Promise<DatabaseTableAnswer>;
  listProjectDatabaseWebhookDeliveries(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly webhookId?: string;
    readonly limit?: number;
    readonly cursor?: string;
  }): Promise<DatabaseWebhookDeliveryPage>;
  replayProjectDatabaseWebhookDelivery(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly deliveryId: string;
    readonly idempotencyKey?: string;
  }): Promise<DatabaseWebhookReplayAccepted>;
  setProjectDatabaseSchedule(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly name: string;
    readonly request: DatabaseScheduleSetRequest;
  }): Promise<DatabaseSchedule>;
  listProjectDatabaseSchedules(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
  }): Promise<DatabaseSchedulePage>;
  getProjectDatabaseSchedule(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly name: string;
  }): Promise<DatabaseScheduleRead>;
  deleteProjectDatabaseSchedule(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly name: string;
  }): Promise<DatabaseScheduleDeleted>;
  listProjectDatabaseScheduleRuns(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly name: string;
    readonly limit?: number;
  }): Promise<DatabaseScheduleRunPage>;
  runProjectDatabaseSchedule(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly name: string;
    readonly idempotencyKey?: string;
  }): Promise<DatabaseScheduleRunAccepted>;
  getProjectDatabaseExecutionUsage(input: {
    readonly projectId: string;
    readonly environment: "dev" | "prod";
    readonly from: string;
    readonly to: string;
    readonly granularity: "hour" | "day";
    readonly limit?: number;
    readonly cursor?: string;
  }): Promise<DatabaseExecutionUsagePage>;
  planPaidDomain(input: {
    readonly projectId: string;
    readonly hostname: string;
  }): Promise<PaidDomainPlan>;
  applyPaidDomain(input: {
    readonly projectId: string;
    readonly hostname: string;
    readonly idempotencyKey: string;
  }): Promise<PaidDomain>;
  getPaidDomain(projectId: string): Promise<PaidDomain>;
  deletePaidDomain(input: {
    readonly projectId: string;
    readonly hostname: string;
    readonly idempotencyKey: string;
  }): Promise<PaidDomain>;
  createDevAccessTicket(projectId: string): Promise<DevAccessTicket>;
  ensureDevShareLink(projectId: string): Promise<import("@ohmyhost/sdk-ts").DevAccessState>;
  rotateDevShareLink(
    projectId: string,
    idempotencyKey: string,
  ): Promise<import("@ohmyhost/sdk-ts").DevAccessState>;
  revokeDevShareLink(
    projectId: string,
    idempotencyKey: string,
  ): Promise<import("@ohmyhost/sdk-ts").DevAccessState>;
  setDevAccessMode(
    projectId: string,
    mode: "protected" | "public",
    idempotencyKey: string,
  ): Promise<import("@ohmyhost/sdk-ts").DevAccessState>;
  createProdAccessTicket?(projectId: string): Promise<ProdAccessTicket>;
  ensureProdShareLink?(projectId: string): Promise<ProdAccessState>;
  rotateProdShareLink?(projectId: string, idempotencyKey: string): Promise<ProdAccessState>;
  revokeProdShareLink?(projectId: string, idempotencyKey: string): Promise<ProdAccessState>;
  setProdAccessMode?(
    projectId: string,
    mode: "protected" | "public",
    idempotencyKey: string,
  ): Promise<ProdAccessState>;
  createPreviewAccessTicket?(
    projectId: string,
    environment: "dev" | "prod",
  ): Promise<PreviewAccessTicket>;
  ensurePreviewShareLink?(
    projectId: string,
    environment: "dev" | "prod",
  ): Promise<PreviewAccessState>;
  rotatePreviewShareLink?(
    projectId: string,
    environment: "dev" | "prod",
    idempotencyKey: string,
  ): Promise<PreviewAccessState>;
  revokePreviewShareLink?(
    projectId: string,
    environment: "dev" | "prod",
    idempotencyKey: string,
  ): Promise<PreviewAccessState>;
  setPreviewAccessMode?(
    projectId: string,
    environment: "dev" | "prod",
    mode: "protected" | "public",
    idempotencyKey: string,
  ): Promise<PreviewAccessState>;
  getPoweredByFlag(projectId: string): Promise<import("@ohmyhost/sdk-ts").PoweredByFlag>;
  setPoweredByFlag(
    projectId: string,
    enabled: boolean,
    idempotencyKey: string,
  ): Promise<import("@ohmyhost/sdk-ts").PoweredByFlag>;
  submitFeedback(input: {
    report: import("@ohmyhost/sdk-ts").FeedbackSubmission;
    idempotencyKey: string;
  }): Promise<import("@ohmyhost/sdk-ts").FeedbackReceipt>;
  getFeedback(
    feedbackId: string,
    cursor?: string,
  ): Promise<import("@ohmyhost/sdk-ts").FeedbackStatus>;
  createProject(input: ProjectCreateInput): Promise<ProjectCreateOperation>;
  addProjectDevelopmentEnvironment(input: {
    readonly projectId: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  getOperation(operationId: string): Promise<Operation>;
  reconcileOperation(input: {
    readonly operationId: string;
    readonly idempotencyKey: string;
  }): Promise<ProviderReconciliationAttempt>;
  connectGithub(input: {
    readonly organizationId: string;
    readonly idempotencyKey: string;
  }): Promise<GithubConnectionAuthorization>;
  getGithubConnection(organizationId: string): Promise<GithubOrganizationConnectionStatus>;
  disconnectGithub(organizationId: string): Promise<GithubOrganizationConnectionStatus>;
  listOrganizationMcpConnections(organizationId: string): Promise<OrganizationMcpConnectionList>;
  revokeOrganizationMcpConnection(input: {
    readonly organizationId: string;
    readonly connectionId: string;
  }): Promise<OrganizationMcpConnectionRevocation>;
  linkSource(input: {
    readonly projectId: string;
    readonly repositoryOwner: string;
    readonly repositoryName: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  configureAutoDeploy(input: {
    readonly projectId: string;
    readonly branch: string;
    readonly enabled: boolean;
    readonly idempotencyKey: string;
  }): Promise<SourceAutoDeploy>;
  getAutoDeploy(projectId: string): Promise<SourceAutoDeploy>;
  authorizeCloudflareDns(input: {
    readonly projectId: string;
    readonly zone: string;
    readonly idempotencyKey: string;
  }): Promise<CloudflareDnsAuthorization>;
  getCloudflareDnsStatus(projectId: string): Promise<CloudflareDnsAuthorizationStatus>;
  applyProjectDomains(input: {
    readonly projectId: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  planDeployment(input: {
    readonly projectId: string;
    readonly commitSha: string;
    readonly environment?: "dev" | "prod";
  }): Promise<DeploymentPlan>;
  createDeployment(input: {
    readonly projectId: string;
    readonly planId: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  getDeployment(input: {
    readonly projectId: string;
    readonly deploymentId: string;
  }): Promise<Deployment>;
  listDeployments(input: {
    readonly projectId: string;
    readonly cursor?: string;
    readonly limit?: number;
  }): Promise<DeploymentPage>;
  /**
   * One connection to the operation's events, resumed after `lastEventId` when given. It ends,
   * without retrying, when the server closes it or refuses it; the caller decides what follows.
   */
  streamOperationEvents(
    operationId: string,
    signal: AbortSignal,
    lastEventId?: string,
  ): Promise<AsyncIterable<OperationEvent>>;
  getDeploymentLogs(input: {
    readonly projectId: string;
    readonly deploymentId: string;
    readonly cursor?: string;
    readonly limit: number;
  }): Promise<DeploymentDiagnosticPage>;
  planRollback(input: {
    readonly projectId: string;
    readonly deploymentId: string;
  }): Promise<GuardedActionPlan>;
  rollback(input: {
    readonly projectId: string;
    readonly deploymentId: string;
    readonly ifMatch: string;
    readonly confirmationToken: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  planPromotion(input: {
    readonly projectId: string;
    readonly sourceDeploymentId: string;
  }): Promise<GuardedActionPlan>;
  promote(input: {
    readonly projectId: string;
    readonly sourceDeploymentId: string;
    readonly ifMatch: string;
    readonly confirmationToken: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  planDelete(projectId: string): Promise<GuardedActionPlan>;
  deleteProject(input: {
    readonly projectId: string;
    readonly ifMatch: string;
    readonly confirmationToken: string;
    readonly idempotencyKey: string;
  }): Promise<Operation>;
  listEnvironmentSecrets(input: {
    readonly projectId: string;
    readonly environmentId: string;
  }): Promise<EnvironmentSecretPage>;
  listFunctionRuns(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly limit: number;
  }): Promise<FunctionRunPage>;
  putEnvironmentSecret(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly name: string;
    readonly value: string;
    readonly idempotencyKey: string;
  }): Promise<EnvironmentSecret>;
  deleteEnvironmentSecret(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly name: string;
    readonly idempotencyKey: string;
  }): Promise<DeleteEnvironmentSecretResult>;
  /** The link is a capability for the person who types the values; the values never reach this client. */
  createSecretInputRequest(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly names: readonly string[];
  }): Promise<SecretInputRequest>;
  getSecretInputRequest(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly requestId: string;
  }): Promise<SecretInputRequestStatus>;
  sharedMail?(input: SharedMailCommand): Promise<unknown>;
  managedMail?(input: ManagedMailCommand): Promise<unknown>;
  getProjectMailReputation?(
    projectId: string,
  ): Promise<import("@ohmyhost/sdk-ts").ProjectMailReputation>;
  readonly telemetry?: import("./telemetry.js").TelemetryCliApi;
  readonly companyAccess?: CompanyAccessCliPort;
}

export interface CompanyAccessCliPort {
  getProvider(organizationId: string): Promise<unknown>;
  putProvider(organizationId: string, body: CompanyAccessProviderPutRequest): Promise<unknown>;
  getMatrix(organizationId: string): Promise<unknown>;
  createGroup(organizationId: string, body: CompanyAccessGroupCreateRequest): Promise<unknown>;
  deleteGroup(organizationId: string, groupId: string): Promise<unknown>;
  addGroupMember(organizationId: string, groupId: string, memberId: string): Promise<unknown>;
  removeGroupMember(organizationId: string, groupId: string, memberId: string): Promise<unknown>;
  upsertMember(organizationId: string, body: CompanyAccessMemberUpsertRequest): Promise<unknown>;
  revokeMember(organizationId: string, memberId: string): Promise<unknown>;
  createBundle(organizationId: string, body: CompanyAccessBundleCreateRequest): Promise<unknown>;
  deleteBundle(organizationId: string, bundleId: string): Promise<unknown>;
  getProject(projectId: string, environment: "dev" | "prod"): Promise<unknown>;
  putProjectPolicy(
    projectId: string,
    environment: "dev" | "prod",
    body: CompanyAccessPolicyPutRequest,
  ): Promise<unknown>;
  putProjectGrant(
    projectId: string,
    environment: "dev" | "prod",
    body: CompanyAccessGrantPutRequest,
  ): Promise<unknown>;
  deleteProjectGrant(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
  ): Promise<unknown>;
  syncCloudflare(
    projectId: string,
    environment: "dev" | "prod",
    body: CompanyAccessCloudflareSyncRequest,
  ): Promise<unknown>;
  listWebhooks(organizationId: string): Promise<unknown>;
  createWebhook(organizationId: string, body: CompanyAccessWebhookCreateRequest): Promise<unknown>;
  revokeWebhook(organizationId: string, webhookId: string): Promise<unknown>;
  listOnboardingDeliveries(organizationId: string): Promise<unknown>;
  getPortalSession(organizationId: string): Promise<unknown>;
  listPortalApps(
    organizationId: string,
    query?: { readonly member_id?: string; readonly email?: string },
  ): Promise<unknown>;
  listPortalTemplates(organizationId: string, category?: string): Promise<unknown>;
  listDatabaseGrants(projectId: string, environment: "dev" | "prod"): Promise<unknown>;
  createDatabaseGrant(
    projectId: string,
    environment: "dev" | "prod",
    body: DatabaseDataGrantCreateRequest,
  ): Promise<unknown>;
  getDatabaseGrant(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
  ): Promise<unknown>;
  updateDatabaseGrant(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
    body: DatabaseDataGrantUpdateRequest,
  ): Promise<unknown>;
  revokeDatabaseGrant(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
  ): Promise<unknown>;
  introspectDatabaseGrantSchema(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
    includeSynthetic?: boolean,
  ): Promise<unknown>;
  getDatabaseGrantBinding(projectId: string, environment: "dev" | "prod"): Promise<unknown>;
  bindDatabaseGrant(
    projectId: string,
    environment: "dev" | "prod",
    body: DatabaseDataGrantBindRequest,
  ): Promise<unknown>;
  unbindDatabaseGrant(projectId: string, environment: "dev" | "prod"): Promise<unknown>;
  listDatabaseGrantApiKeys(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
  ): Promise<unknown>;
  createDatabaseGrantApiKey(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
    body: DatabaseDataGrantApiKeyCreateRequest,
  ): Promise<unknown>;
  revokeDatabaseGrantApiKey(
    projectId: string,
    environment: "dev" | "prod",
    grantId: string,
    keyId: string,
  ): Promise<unknown>;
  /** Needs a client whose token is the grant key itself. */
  executeDatabaseGrantQuery(body: DatabaseDataGrantQueryRequest): Promise<unknown>;
}

/** A webhook answer that names another environment, webhook or delivery than the request did. */
const WEBHOOK_SCOPE_MISMATCH = "Webhook response scope mismatch";
const WATCH_SCOPE_MISMATCH = "Watch response scope mismatch";
const TABLE_SCOPE_MISMATCH = "Table response scope mismatch";
/** A schedule answer that names another environment or schedule than the request did. */
const SCHEDULE_SCOPE_MISMATCH = "Schedule response scope mismatch";

/** The REST answer read exactly: no extra keys, closed column types and defaults, keys among the columns. */
export function assertDatabaseTableAnswer(value: unknown): asserts value is DatabaseTableAnswer {
  const table = isRecordValue(value) ? value["table"] : undefined;
  const columns = isRecordValue(table) ? table["columns"] : undefined;
  const primaryKey = isRecordValue(table) ? table["primary_key"] : undefined;
  if (
    !isRecordValue(table) ||
    !hasExactKeys(table, ["environment", "schema", "table", "columns", "primary_key", "created"]) ||
    (table["environment"] !== "dev" && table["environment"] !== "prod") ||
    table["schema"] !== "public" ||
    !isDatabaseTableIdentifier(table["table"]) ||
    typeof table["created"] !== "boolean" ||
    !Array.isArray(columns) ||
    columns.length < 1 ||
    !columns.every(isDatabaseTableAnswerColumn) ||
    !Array.isArray(primaryKey) ||
    !primaryKey.every((name: unknown) =>
      columns.some((column: Record<string, unknown>) => column["name"] === name),
    )
  )
    throw new TypeError("Invalid database table answer");
}

function isDatabaseTableAnswerColumn(value: unknown): boolean {
  return (
    isRecordValue(value) &&
    hasExactKeys(value, ["name", "type", "nullable", "identity", "default"]) &&
    isDatabaseTableIdentifier(value["name"]) &&
    (DATABASE_TABLE_COLUMN_TYPES as readonly unknown[]).includes(value["type"]) &&
    typeof value["nullable"] === "boolean" &&
    typeof value["identity"] === "boolean" &&
    (value["default"] === null ||
      (DATABASE_TABLE_DEFAULTS as readonly unknown[]).includes(value["default"]))
  );
}

function isRecordValue(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).sort().join(",") === [...keys].sort().join(",");
}

export async function executeConnectionCommand(
  client: OhMyHostClient,
  origin: string,
  command: ConnectionCommand,
): Promise<unknown> {
  const organization_id = command.organizationId;
  if (
    (command.kind === "connection-begin" || command.kind === "connection-discover") &&
    (command.projectId === undefined) !== (command.environmentId === undefined)
  )
    throw new TypeError("Invalid connection scope");
  let result: unknown;
  switch (command.kind) {
    case "connection-begin":
      result = await beginConnection(
        {
          organization_id,
          "Idempotency-Key": command.idempotencyKey,
          connectionBegin: {
            provider: "make",
            ...(command.projectId
              ? { project_id: command.projectId, environment_id: command.environmentId }
              : {}),
          },
        },
        { client: client },
      );
      break;
    case "connection-list":
      result = await listConnections({ organization_id, scope: "workspace" }, { client: client });
      break;
    case "connection-status":
      result = await getConnectionRequest(
        { organization_id, request_id: command.requestId },
        { client: client },
      );
      break;
    case "connection-discover":
      result = await discoverConnection(
        {
          organization_id,
          grant_id: command.grantId,
          ...(command.projectId
            ? { project_id: command.projectId, environment_id: command.environmentId }
            : {}),
          ...(command.providerOrganizationId === undefined
            ? {}
            : { provider_organization_id: command.providerOrganizationId }),
          ...(command.teamId === undefined ? {} : { team_id: command.teamId }),
        },
        { client: client },
      );
      break;
    case "connection-import":
      result = await importConnection(
        {
          organization_id,
          grant_id: command.grantId,
          "Idempotency-Key": command.idempotencyKey,
          connectionImportRequest: {
            project_id: command.projectId,
            environment_id: command.environmentId,
            provider_organization_id: command.providerOrganizationId,
            team_id: command.teamId,
            connection_id: command.connectionId,
          },
        },
        { client },
      );
      break;
    case "connection-disconnect":
      result = await disconnectConnection(
        { organization_id, grant_id: command.grantId, "Idempotency-Key": command.idempotencyKey },
        { client: client },
      );
      break;
    case "connection-credential-request-create":
      result = await createMakeCredentialRequest(
        {
          organization_id,
          grant_id: command.grantId,
          "Idempotency-Key": command.idempotencyKey,
          makeCredentialRequestCreate: {
            provider_organization_id: command.providerOrganizationId,
            team_id: command.teamId,
            selections: command.selections,
          },
        },
        { client },
      );
      break;
    case "connection-credential-request-status":
      result = await getMakeCredentialRequest(
        { organization_id, grant_id: command.grantId, request_id: command.requestId },
        { client },
      );
      break;
  }
  return parseConnectionResponse(command.kind, result, origin);
}

export class GeneratedSdkProductApi implements ProductApi {
  readonly #client: OhMyHostClient;
  readonly #connectionOrigin: string;
  public readonly managedSource: ManagedSourceApi;

  public constructor(
    baseUrl: string,
    accessToken: string | (() => Promise<string>),
    fetch: typeof globalThis.fetch,
  ) {
    this.#connectionOrigin = new URL(baseUrl).origin;
    this.#client = createClient({ auth: accessToken, baseUrl, fetch, throwOnError: true });
    this.managedSource = new GeneratedSdkManagedSourceApi(() => this.#client);
  }

  public async connection(command: ConnectionCommand): Promise<unknown> {
    return executeConnectionCommand(this.#client, this.#connectionOrigin, command);
  }

  public async migrateDatabase(input: {
    projectId: string;
    environment: "dev" | "prod";
    commitSha: string;
    idempotencyKey: string;
  }) {
    return migrateDatabase(
      {
        project_id: input.projectId,
        environment: input.environment,
        commit_sha: input.commitSha,
        confirm: true,
        "Idempotency-Key": input.idempotencyKey,
      },
      { client: this.#client },
    );
  }

  public async deleteDeployments(input: {
    projectId: string;
    body: DeploymentDeleteBody;
    idempotencyKey: string;
  }) {
    return deleteDeployments(
      {
        project_id: input.projectId,
        body: input.body,
        "Idempotency-Key": input.idempotencyKey,
      },
      { client: this.#client },
    );
  }

  public async changeDatabaseCompute(
    input: {
      projectId: string;
      environment: "dev" | "prod";
      idempotencyKey: string;
    } & DatabaseComputeSelection,
  ) {
    return changeDatabaseCompute(
      {
        project_id: input.projectId,
        body: {
          environment: input.environment,
          ...(input.memoryMiB === undefined
            ? { profile: input.profile }
            : { memory_mib: input.memoryMiB }),
          confirm: true,
        },
        "Idempotency-Key": input.idempotencyKey,
      },
      { client: this.#client },
    );
  }
  public async getDatabaseCompute(input: { projectId: string; environment: "dev" | "prod" }) {
    const value = await getDatabaseCompute(
      { project_id: input.projectId, environment: input.environment },
      { client: this.#client },
    );
    assertDatabaseComputeRead(value);
    if (
      "project_id" in value &&
      (value.project_id !== input.projectId || value.environment !== input.environment)
    )
      throw new TypeError("Compute response scope mismatch");
    return value;
  }
  public async getProjectContext(projectId: string) {
    const result = await getProjectContext({ project_id: projectId }, { client: this.#client });
    assertProjectContext(result);
    if (result.project_id !== projectId) throw new TypeError("Project context scope mismatch");
    return result;
  }
  public async setProjectNotes(input: {
    projectId: string;
    markdown: string;
    expectedVersion: number;
    idempotencyKey: string;
  }) {
    const result = await setProjectNotes(
      {
        project_id: input.projectId,
        markdown: input.markdown,
        expected_version: input.expectedVersion,
        "Idempotency-Key": input.idempotencyKey,
      },
      { client: this.#client },
    );
    assertProjectNotesReceipt(result);
    return result;
  }
  public createProjectExport(input: Parameters<ProductApi["createProjectExport"]>[0]) {
    return createProjectExport(
      {
        project_id: input.projectId,
        password: input.password,
        "Idempotency-Key": input.idempotencyKey,
      },
      { client: this.#client },
    );
  }
  public async getProjectExport(input: Parameters<ProductApi["getProjectExport"]>[0]) {
    const result = await getProjectExport(
      { project_id: input.projectId, export_id: input.exportId },
      { client: this.#client },
    );
    assertProjectExport(result);
    return result;
  }
  public async createProjectExportDownloadLink(
    input: Parameters<ProductApi["createProjectExportDownloadLink"]>[0],
  ) {
    const result = await createProjectExportDownloadLink(
      { project_id: input.projectId, export_id: input.exportId },
      { client: this.#client },
    );
    assertProjectExportDownloadLink(result);
    return result;
  }
  public async getCurrentIdentity(): Promise<CurrentIdentity> {
    return getCurrentIdentity({}, { client: this.#client });
  }

  public async getAccountProfile(): Promise<PublicAccount> {
    return parseAccountProfile(await getAccountProfile({ client: this.#client }));
  }

  public getOrganizationReferral(organizationId: string) {
    return getOrganizationReferral({ organization_id: organizationId }, { client: this.#client });
  }
  public getOrganizationAccount(organizationId: string) {
    return getOrganizationAccount({ organization_id: organizationId }, { client: this.#client });
  }
  public getOrganizationCredits(organizationId: string) {
    return getOrganizationCredits({ organization_id: organizationId }, { client: this.#client });
  }
  public async createUserApiKey(input: Parameters<ProductApi["createUserApiKey"]>[0]) {
    return parseUserApiKeyCreation(
      await createUserApiKey(
        {
          organization_id: input.organizationId,
          name: input.name,
          ...(input.permissions === undefined
            ? {}
            : {
                permissions: [...input.permissions] as NonNullable<
                  Parameters<typeof createUserApiKey>[0]["permissions"]
                >,
              }),
          ...(input.expiresAt === undefined ? {} : { expires_at: input.expiresAt }),
          "Idempotency-Key": input.idempotencyKey,
        },
        { client: this.#client },
      ),
    );
  }
  public async listUserApiKeys(input: Parameters<ProductApi["listUserApiKeys"]>[0]) {
    return parseUserApiKeyPage(
      await listUserApiKeys(
        { organization_id: input.organizationId, ...(input.after ? { after: input.after } : {}) },
        { client: this.#client },
      ),
    );
  }
  public async revokeUserApiKey(input: Parameters<ProductApi["revokeUserApiKey"]>[0]) {
    await revokeUserApiKey(
      { organization_id: input.organizationId, key_id: input.keyId },
      { client: this.#client },
    );
  }
  public async expireUserApiKey(input: Parameters<ProductApi["expireUserApiKey"]>[0]) {
    return parseUserApiKey(
      await expireUserApiKey(
        { organization_id: input.organizationId, key_id: input.keyId, expires_at: input.expiresAt },
        { client: this.#client },
      ),
    );
  }
  public createBillingCheckout(input: Parameters<ProductApi["createBillingCheckout"]>[0]) {
    return createBillingCheckout(
      {
        organization_id: input.organizationId,
        offer: input.offer,
        packs: input.packs,
        "Idempotency-Key": input.idempotencyKey,
      },
      { client: this.#client },
    );
  }
  public getBillingCheckout(input: Parameters<ProductApi["getBillingCheckout"]>[0]) {
    return getBillingCheckout(
      { organization_id: input.organizationId, checkout_id: input.checkoutId },
      { client: this.#client },
    );
  }
  public getBillingRecharge(organizationId: string) {
    return getBillingRecharge({ organization_id: organizationId }, { client: this.#client });
  }
  public configureBillingRecharge(input: Parameters<ProductApi["configureBillingRecharge"]>[0]) {
    return configureBillingRecharge(
      {
        organization_id: input.organizationId,
        "Idempotency-Key": input.idempotencyKey,
        enabled: input.enabled,
        monthly_limit_minor: input.monthlyLimitMinor,
        consent: input.consent,
        revision: input.revision,
      },
      { client: this.#client },
    );
  }
  public createBillingPortal(organizationId: string) {
    return createBillingPortal(
      { organization_id: organizationId, body: {} },
      { client: this.#client },
    );
  }
  public getOrganizationCreditUsage(organizationId: string) {
    return getOrganizationCreditUsage(
      { organization_id: organizationId },
      { client: this.#client },
    );
  }
  public getProjectCreditBudget(projectId: string) {
    return getProjectCreditBudget({ project_id: projectId }, { client: this.#client });
  }
  public setProjectCreditBudget(input: Parameters<ProductApi["setProjectCreditBudget"]>[0]) {
    return setProjectCreditBudget(
      {
        project_id: input.projectId,
        "Idempotency-Key": input.idempotencyKey,
        setProjectCreditBudgetRequest: { amount_micros: input.amountMicros, mode: input.mode },
      },
      { client: this.#client },
    );
  }

  public createOrganization(input: {
    readonly name: string;
    readonly signupSource?: string;
    readonly idempotencyKey: string;
  }): Promise<Organization> {
    return createOrganization(
      {
        "Idempotency-Key": input.idempotencyKey,
        createOrganizationRequest: {
          name: input.name,
          ...(input.signupSource === undefined ? {} : { signup_source: input.signupSource }),
        },
      },
      { client: this.#client },
    );
  }

  public async listProjects(input: {
    readonly cursor?: string;
    readonly limit: number;
  }): Promise<ProjectPage> {
    return listProjects(input, { client: this.#client });
  }

  public async changeProjectHandle(input: {
    readonly projectId: string;
    readonly handle: string;
    readonly ifMatch: string;
    readonly idempotencyKey: string;
  }): Promise<Operation> {
    return changeProjectHandle(
      {
        project_id: input.projectId,
        "Idempotency-Key": input.idempotencyKey,
        "If-Match": input.ifMatch,
        handle: input.handle,
      },
      { client: this.#client },
    );
  }

  public async checkProjectHandle(input: {
    readonly handle: string;
  }): Promise<ProjectHandleAvailability> {
    return getProjectHandleAvailability({ handle: input.handle }, { client: this.#client });
  }

  public async getProjectStatus(projectId: string): Promise<ProjectStatus> {
    return getProjectStatus(
      { project_id: projectId, include_updates: true },
      { client: this.#client },
    );
  }

  public async writeProjectDatabase(
    input: ProjectDatabaseWriteRequest & { projectId: string; idempotencyKey: string },
  ): Promise<ProjectDatabaseWriteReceipt> {
    return writeProjectDatabase(
      {
        project_id: input.projectId,
        "Idempotency-Key": input.idempotencyKey,
        projectDatabaseWriteRequest: {
          environment: input.environment,
          statement: input.statement,
          parameters: [...input.parameters],
        },
      },
      { client: this.#client },
    );
  }
  public async queryProjectDatabase(input: {
    readonly environment: "dev" | "prod";
    readonly projectId: string;
    readonly statement: string;
    readonly parameters: readonly (string | number | boolean | null)[];
  }): Promise<ProjectDatabaseQueryResult> {
    return queryProjectDatabase(
      {
        project_id: input.projectId,
        projectDatabaseQueryRequest: {
          environment: input.environment,
          statement: input.statement,
          parameters: [...input.parameters],
        },
      },
      { client: this.#client },
    );
  }

  public async executeProjectDatabaseSql(
    input: ProjectDatabaseSqlRequest & { readonly projectId: string },
  ): Promise<ProjectDatabaseSqlResult> {
    const value = await executeProjectDatabaseSql(
      {
        project_id: input.projectId,
        projectDatabaseSqlRequest: {
          environment: input.environment,
          mode: input.mode,
          sql: input.sql,
          params: [...input.params] as Array<
            string | number | boolean | null | Array<unknown> | Record<string, unknown>
          >,
          transaction: input.transaction,
          max_rows: input.max_rows,
        },
      },
      { client: this.#client },
    );
    assertProjectDatabaseSqlResult(value);
    return value;
  }

  public async resetProjectDatabase(
    input: ProjectDatabaseResetRequest & { readonly projectId: string },
  ): Promise<ProjectDatabaseResetResult> {
    const value = await resetProjectDatabase(
      {
        project_id: input.projectId,
        projectDatabaseResetRequest: {
          environment: input.environment,
          confirm_environment: input.confirm_environment,
          allow_shared: input.allow_shared,
          clear_migration_ledger: input.clear_migration_ledger,
          revoke_access: input.revoke_access,
          delete_webhooks: input.delete_webhooks,
          delete_schedules: input.delete_schedules,
          preserve_schemas: [...input.preserve_schemas],
        },
      },
      { client: this.#client },
    );
    assertProjectDatabaseResetResult(value);
    return value;
  }

  /** The connection URI exists only in this response; nothing in the CLI persists it. */
  public async createProjectDatabaseAccess(
    input: Parameters<ProductApi["createProjectDatabaseAccess"]>[0],
  ): Promise<ProjectDatabaseAccessCredential> {
    const value = await createProjectDatabaseAccess(
      {
        project_id: input.projectId,
        projectDatabaseAccessRequest: {
          environment: input.environment,
          mode: input.mode,
          ttl_seconds: input.ttlSeconds,
          label: input.label,
        },
      },
      { client: this.#client },
    );
    assertProjectDatabaseAccessCredential(value);
    return value;
  }

  public async listProjectDatabaseAccess(
    input: Parameters<ProductApi["listProjectDatabaseAccess"]>[0],
  ): Promise<ProjectDatabaseAccessPage> {
    const value = await listProjectDatabaseAccess(
      {
        project_id: input.projectId,
        ...(input.environment === undefined ? {} : { environment: input.environment }),
      },
      { client: this.#client },
    );
    assertProjectDatabaseAccessPage(value);
    return value;
  }

  public async revokeProjectDatabaseAccess(
    input: Parameters<ProductApi["revokeProjectDatabaseAccess"]>[0],
  ): Promise<ProjectDatabaseAccess> {
    const value = await revokeProjectDatabaseAccess(
      { project_id: input.projectId, access_id: input.accessId },
      { client: this.#client },
    );
    assertProjectDatabaseAccess(value);
    return value;
  }

  public async createProjectDatabaseWatch(
    input: Parameters<ProductApi["createProjectDatabaseWatch"]>[0],
  ): Promise<DatabaseWatch> {
    const value = await createProjectDatabaseWatch(
      {
        project_id: input.projectId,
        "Idempotency-Key": input.idempotencyKey,
        databaseWatchCreateRequest: {
          environment: input.environment,
          schema: input.request.schema,
          table: input.request.table,
          columns: [...input.request.columns],
          operations: [...input.request.operations],
        },
      },
      { client: this.#client },
    );
    assertDatabaseWatch(value);
    if (
      value.environment !== input.environment ||
      value.schema !== input.request.schema ||
      value.table !== input.request.table
    )
      throw new TypeError(WATCH_SCOPE_MISMATCH);
    return value;
  }

  public async listProjectDatabaseWatches(
    input: Parameters<ProductApi["listProjectDatabaseWatches"]>[0],
  ): Promise<DatabaseWatchPage> {
    const value = await listProjectDatabaseWatches(
      { project_id: input.projectId, environment: input.environment },
      { client: this.#client },
    );
    assertDatabaseWatchPage(value);
    if (value.items.some((item) => item.environment !== input.environment))
      throw new TypeError(WATCH_SCOPE_MISMATCH);
    return value;
  }

  public async deleteProjectDatabaseWatch(
    input: Parameters<ProductApi["deleteProjectDatabaseWatch"]>[0],
  ): Promise<DatabaseWatchDeleted> {
    const value = await deleteProjectDatabaseWatch(
      {
        project_id: input.projectId,
        environment: input.environment,
        "Idempotency-Key": input.idempotencyKey,
        watch_id: input.watchId,
      },
      { client: this.#client },
    );
    assertDatabaseWatchDeleted(value);
    if (value.id !== input.watchId) throw new TypeError(WATCH_SCOPE_MISMATCH);
    return value;
  }

  public async createProjectDatabaseTable(
    input: Parameters<ProductApi["createProjectDatabaseTable"]>[0],
  ): Promise<DatabaseTableAnswer> {
    const value = await createProjectDatabaseTable(
      {
        project_id: input.projectId,
        "Idempotency-Key": input.idempotencyKey,
        databaseTableCreateRequest: {
          environment: input.environment,
          table: input.request.table,
          columns: [...input.request.columns],
          ...(input.request.primaryKey.length === 0
            ? {}
            : { primary_key: [...input.request.primaryKey] }),
        },
      },
      { client: this.#client },
    );
    assertDatabaseTableAnswer(value);
    if (value.table.environment !== input.environment || value.table.table !== input.request.table)
      throw new TypeError(TABLE_SCOPE_MISMATCH);
    return value;
  }

  /** The signing secret exists only in this answer; the CLI prints it once and stores nothing. */
  public async createProjectDatabaseWebhook(
    input: Parameters<ProductApi["createProjectDatabaseWebhook"]>[0],
  ): Promise<DatabaseWebhookCreated> {
    const value = await createProjectDatabaseWebhook(
      {
        project_id: input.projectId,
        environment: input.environment,
        "Idempotency-Key": input.idempotencyKey,
        databaseWebhookCreateRequest: {
          url: input.url,
          event_types: [...input.eventTypes],
          headers: { ...input.headers },
        },
      },
      { client: this.#client },
    );
    assertDatabaseWebhookCreated(value);
    if (value.environment !== input.environment) throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }

  public async getDatabaseWebhookSubscription(
    input: WebhookSubscriptionScope,
  ): Promise<DatabaseWebhookSubscription> {
    const value = await getDatabaseWebhookSubscription(
      {
        project_id: input.projectId,
        environment: input.environment,
        subscription_id: input.subscriptionId,
      },
      { client: this.#client },
    );
    assertDatabaseWebhookSubscription(value);
    if (value.id !== input.subscriptionId || value.environment !== input.environment)
      throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }
  public async activateDatabaseWebhookSubscription(
    input: WebhookSubscriptionScope & {
      generation: number;
      idempotencyKey: string;
      request: DatabaseWebhookCreateRequest;
    },
  ): Promise<DatabaseWebhookSubscriptionActivation> {
    const value = await activateDatabaseWebhookSubscription(
      {
        project_id: input.projectId,
        environment: input.environment,
        subscription_id: input.subscriptionId,
        generation: input.generation,
        "Idempotency-Key": input.idempotencyKey,
        databaseWebhookCreateRequest: {
          ...input.request,
          event_types: [...input.request.event_types],
          headers: { ...input.request.headers },
        },
      },
      { client: this.#client },
    );
    assertDatabaseWebhookSubscriptionActivation(value);
    if (
      value.id !== input.subscriptionId ||
      value.environment !== input.environment ||
      value.generation !== input.generation
    )
      throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }
  public async deactivateDatabaseWebhookSubscription(
    input: WebhookSubscriptionScope & { generation: number; idempotencyKey: string },
  ): Promise<DatabaseWebhookSubscription> {
    const value = await deactivateDatabaseWebhookSubscription(
      {
        project_id: input.projectId,
        environment: input.environment,
        subscription_id: input.subscriptionId,
        generation: input.generation,
        "Idempotency-Key": input.idempotencyKey,
      },
      { client: this.#client },
    );
    assertDatabaseWebhookSubscription(value);
    if (
      value.id !== input.subscriptionId ||
      value.environment !== input.environment ||
      value.generation !== input.generation ||
      value.state !== "inactive"
    )
      throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }

  public async listProjectDatabaseWebhooks(
    input: Parameters<ProductApi["listProjectDatabaseWebhooks"]>[0],
  ): Promise<DatabaseWebhookPage> {
    const value = await listProjectDatabaseWebhooks(
      { project_id: input.projectId, environment: input.environment },
      { client: this.#client },
    );
    assertDatabaseWebhookPage(value);
    if (value.items.some((item) => item.environment !== input.environment))
      throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }

  public async getProjectDatabaseWebhook(
    input: Parameters<ProductApi["getProjectDatabaseWebhook"]>[0],
  ): Promise<DatabaseWebhook> {
    const value = await getProjectDatabaseWebhook(
      {
        project_id: input.projectId,
        environment: input.environment,
        webhook_id: input.webhookId,
      },
      { client: this.#client },
    );
    assertDatabaseWebhook(value);
    if (value.id !== input.webhookId || value.environment !== input.environment)
      throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }

  public async deleteProjectDatabaseWebhook(
    input: Parameters<ProductApi["deleteProjectDatabaseWebhook"]>[0],
  ): Promise<DatabaseWebhookDeleted> {
    const value = await deleteProjectDatabaseWebhook(
      {
        "Idempotency-Key": input.idempotencyKey ?? randomUUID(),
        project_id: input.projectId,
        environment: input.environment,
        webhook_id: input.webhookId,
      },
      { client: this.#client },
    );
    assertDatabaseWebhookDeleted(value);
    if (value.id !== input.webhookId) throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }

  public async testProjectDatabaseWebhook(
    input: Parameters<ProductApi["testProjectDatabaseWebhook"]>[0],
  ): Promise<DatabaseWebhookTestResult> {
    const value = await testProjectDatabaseWebhook(
      {
        "Idempotency-Key": input.idempotencyKey ?? randomUUID(),
        project_id: input.projectId,
        environment: input.environment,
        webhook_id: input.webhookId,
      },
      { client: this.#client },
    );
    assertDatabaseWebhookTest(value);
    return value;
  }

  public async listProjectDatabaseWebhookDeliveries(
    input: Parameters<ProductApi["listProjectDatabaseWebhookDeliveries"]>[0],
  ): Promise<DatabaseWebhookDeliveryPage> {
    const value = await listProjectDatabaseWebhookDeliveries(
      {
        project_id: input.projectId,
        environment: input.environment,
        ...(input.webhookId === undefined ? {} : { webhook_id: input.webhookId }),
        ...(input.limit === undefined ? {} : { limit: input.limit }),
        ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
      },
      { client: this.#client },
    );
    assertDatabaseWebhookDeliveryPage(value);
    if (
      input.webhookId !== undefined &&
      value.items.some((item) => item.webhook_id !== input.webhookId)
    )
      throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }

  public async replayProjectDatabaseWebhookDelivery(
    input: Parameters<ProductApi["replayProjectDatabaseWebhookDelivery"]>[0],
  ): Promise<DatabaseWebhookReplayAccepted> {
    const value = await replayProjectDatabaseWebhookDelivery(
      {
        "Idempotency-Key": input.idempotencyKey ?? randomUUID(),
        project_id: input.projectId,
        environment: input.environment,
        delivery_id: input.deliveryId,
      },
      { client: this.#client },
    );
    assertDatabaseWebhookReplayAccepted(value);
    if (value.delivery_id !== input.deliveryId) throw new TypeError(WEBHOOK_SCOPE_MISMATCH);
    return value;
  }

  /** A schedule runs the statements as the application's runtime role; the request confirms it. */
  public async setProjectDatabaseSchedule(
    input: Parameters<ProductApi["setProjectDatabaseSchedule"]>[0],
  ): Promise<DatabaseSchedule> {
    const request = input.request;
    const value = await setProjectDatabaseSchedule(
      {
        project_id: input.projectId,
        environment: input.environment,
        name: input.name,
        databaseScheduleSetRequest: {
          ...(request.cron === null ? {} : { cron: request.cron }),
          ...(request.every_seconds === null ? {} : { every_seconds: request.every_seconds }),
          statements: [...request.statements],
          timeout_ms: request.timeout_ms,
          enabled: request.enabled,
          confirm: true,
        },
      },
      { client: this.#client },
    );
    assertDatabaseSchedule(value);
    if (value.name !== input.name || value.environment !== input.environment)
      throw new TypeError(SCHEDULE_SCOPE_MISMATCH);
    return value;
  }

  public async listProjectDatabaseSchedules(
    input: Parameters<ProductApi["listProjectDatabaseSchedules"]>[0],
  ): Promise<DatabaseSchedulePage> {
    const value = await listProjectDatabaseSchedules(
      { project_id: input.projectId, environment: input.environment },
      { client: this.#client },
    );
    assertDatabaseSchedulePage(value);
    if (value.items.some((item) => item.environment !== input.environment))
      throw new TypeError(SCHEDULE_SCOPE_MISMATCH);
    return value;
  }

  public async getProjectDatabaseSchedule(
    input: Parameters<ProductApi["getProjectDatabaseSchedule"]>[0],
  ): Promise<DatabaseScheduleRead> {
    const value = await getProjectDatabaseSchedule(
      { project_id: input.projectId, environment: input.environment, name: input.name },
      { client: this.#client },
    );
    assertDatabaseScheduleRead(value);
    if ("name" in value && (value.name !== input.name || value.environment !== input.environment))
      throw new TypeError(SCHEDULE_SCOPE_MISMATCH);
    return value;
  }

  public async deleteProjectDatabaseSchedule(
    input: Parameters<ProductApi["deleteProjectDatabaseSchedule"]>[0],
  ): Promise<DatabaseScheduleDeleted> {
    const value = await deleteProjectDatabaseSchedule(
      { project_id: input.projectId, environment: input.environment, name: input.name },
      { client: this.#client },
    );
    assertDatabaseScheduleDeleted(value);
    if (value.name !== input.name) throw new TypeError(SCHEDULE_SCOPE_MISMATCH);
    return value;
  }

  public async listProjectDatabaseScheduleRuns(
    input: Parameters<ProductApi["listProjectDatabaseScheduleRuns"]>[0],
  ): Promise<DatabaseScheduleRunPage> {
    const value = await listProjectDatabaseScheduleRuns(
      {
        project_id: input.projectId,
        environment: input.environment,
        name: input.name,
        ...(input.limit === undefined ? {} : { limit: input.limit }),
      },
      { client: this.#client },
    );
    assertDatabaseScheduleRunPage(value);
    if (value.items.some((item) => item.schedule !== input.name))
      throw new TypeError(SCHEDULE_SCOPE_MISMATCH);
    return value;
  }

  public async runProjectDatabaseSchedule(
    input: Parameters<ProductApi["runProjectDatabaseSchedule"]>[0],
  ): Promise<DatabaseScheduleRunAccepted> {
    const value = await runProjectDatabaseSchedule(
      {
        "Idempotency-Key": input.idempotencyKey ?? randomUUID(),
        project_id: input.projectId,
        environment: input.environment,
        name: input.name,
      },
      { client: this.#client },
    );
    assertDatabaseScheduleRunAccepted(value);
    if (value.schedule !== input.name) throw new TypeError(SCHEDULE_SCOPE_MISMATCH);
    return value;
  }

  public async getProjectDatabaseExecutionUsage(
    input: Parameters<ProductApi["getProjectDatabaseExecutionUsage"]>[0],
  ): Promise<DatabaseExecutionUsagePage> {
    const value = await getProjectDatabaseExecutionUsage(
      {
        project_id: input.projectId,
        environment: input.environment,
        from: input.from,
        to: input.to,
        granularity: input.granularity,
        ...(input.limit === undefined ? {} : { limit: input.limit }),
        ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
      },
      { client: this.#client },
    );
    assertDatabaseExecutionUsagePage(value);
    return value;
  }

  public async planPaidDomain(input: {
    readonly projectId: string;
    readonly hostname: string;
  }): Promise<PaidDomainPlan> {
    return planPaidProjectDomain(
      { project_id: input.projectId, paidDomainRequest: { hostname: input.hostname } },
      { client: this.#client },
    );
  }

  public async applyPaidDomain(input: {
    readonly projectId: string;
    readonly hostname: string;
    readonly idempotencyKey: string;
  }): Promise<PaidDomain> {
    return applyPaidProjectDomain(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        paidDomainRequest: { hostname: input.hostname },
      },
      { client: this.#client },
    );
  }

  public async getPaidDomain(projectId: string): Promise<PaidDomain> {
    return getPaidProjectDomain({ project_id: projectId }, { client: this.#client });
  }

  public async deletePaidDomain(input: {
    readonly projectId: string;
    readonly hostname: string;
    readonly idempotencyKey: string;
  }): Promise<PaidDomain> {
    return deletePaidProjectDomain(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        paidDomainRequest: { hostname: input.hostname },
      },
      { client: this.#client },
    );
  }

  public async ensureDevShareLink(projectId: string) {
    return ensureProjectDevShareLink({ project_id: projectId }, { client: this.#client });
  }
  public async preview(
    action: "get" | "open" | "stop" | "rotate",
    input: { projectId: string; environment?: "dev" | "prod"; idempotencyKey?: string },
  ) {
    const args = {
      project_id: input.projectId,
      ...(input.environment === undefined ? {} : { environment: input.environment }),
    };
    let result: unknown;
    if (action === "get") {
      result = await getProjectPreview(args, { client: this.#client });
    } else if (action === "open") {
      result = await openProjectPreview(args, { client: this.#client });
    } else {
      if (input.environment === undefined) throw new TypeError("Preview environment is required");
      if (input.idempotencyKey === undefined)
        throw new TypeError("Preview idempotency key is required");
      result =
        action === "stop"
          ? await stopProjectPreview(
              {
                project_id: input.projectId,
                environment: input.environment,
                "Idempotency-Key": input.idempotencyKey,
              },
              { client: this.#client },
            )
          : await rotateProjectPreviewToken(
              {
                project_id: input.projectId,
                environment: input.environment,
                "Idempotency-Key": input.idempotencyKey,
              },
              { client: this.#client },
            );
    }
    return parsePreviewView(result, input);
  }
  public async rotateDevShareLink(projectId: string, idempotencyKey: string) {
    return rotateProjectDevShareLink(
      { project_id: projectId, "Idempotency-Key": idempotencyKey },
      { client: this.#client },
    );
  }
  public async revokeDevShareLink(projectId: string, idempotencyKey: string) {
    return revokeProjectDevShareLink(
      { project_id: projectId, "Idempotency-Key": idempotencyKey },
      { client: this.#client },
    );
  }
  public async setDevAccessMode(
    projectId: string,
    mode: "protected" | "public",
    idempotencyKey: string,
  ) {
    return setProjectDevAccessMode(
      {
        project_id: projectId,
        "Idempotency-Key": idempotencyKey,
        setDevAccessModeRequest: { mode },
      },
      { client: this.#client },
    );
  }
  public async getPoweredByFlag(projectId: string) {
    return getProjectPoweredByFlag({ project_id: projectId }, { client: this.#client });
  }
  public async setPoweredByFlag(projectId: string, enabled: boolean, idempotencyKey: string) {
    return setProjectPoweredByFlag(
      {
        project_id: projectId,
        "Idempotency-Key": idempotencyKey,
        setPoweredByFlagRequest: { enabled },
      },
      { client: this.#client },
    );
  }
  public async createDevAccessTicket(projectId: string): Promise<DevAccessTicket> {
    return createProjectDevAccessTicket({ project_id: projectId }, { client: this.#client });
  }
  public async ensureProdShareLink(projectId: string): Promise<ProdAccessState> {
    return ensureProjectProdShareLink({ project_id: projectId }, { client: this.#client });
  }
  public async rotateProdShareLink(
    projectId: string,
    idempotencyKey: string,
  ): Promise<ProdAccessState> {
    return rotateProjectProdShareLink(
      { project_id: projectId, "Idempotency-Key": idempotencyKey },
      { client: this.#client },
    );
  }
  public async revokeProdShareLink(
    projectId: string,
    idempotencyKey: string,
  ): Promise<ProdAccessState> {
    return revokeProjectProdShareLink(
      { project_id: projectId, "Idempotency-Key": idempotencyKey },
      { client: this.#client },
    );
  }
  public async setProdAccessMode(
    projectId: string,
    mode: "protected" | "public",
    idempotencyKey: string,
  ): Promise<ProdAccessState> {
    return setProjectProdAccessMode(
      {
        project_id: projectId,
        "Idempotency-Key": idempotencyKey,
        setDevAccessModeRequest: { mode },
      },
      { client: this.#client },
    );
  }
  public async createProdAccessTicket(projectId: string): Promise<ProdAccessTicket> {
    return createProjectProdAccessTicket({ project_id: projectId }, { client: this.#client });
  }
  public async ensurePreviewShareLink(
    projectId: string,
    environment: "dev" | "prod",
  ): Promise<PreviewAccessState> {
    return ensureProjectPreviewShareLink(
      { project_id: projectId, environment },
      { client: this.#client },
    );
  }
  public async rotatePreviewShareLink(
    projectId: string,
    environment: "dev" | "prod",
    idempotencyKey: string,
  ): Promise<PreviewAccessState> {
    return rotateProjectPreviewShareLink(
      { project_id: projectId, environment, "Idempotency-Key": idempotencyKey },
      { client: this.#client },
    );
  }
  public async revokePreviewShareLink(
    projectId: string,
    environment: "dev" | "prod",
    idempotencyKey: string,
  ): Promise<PreviewAccessState> {
    return revokeProjectPreviewShareLink(
      { project_id: projectId, environment, "Idempotency-Key": idempotencyKey },
      { client: this.#client },
    );
  }
  public async setPreviewAccessMode(
    projectId: string,
    environment: "dev" | "prod",
    mode: "protected" | "public",
    idempotencyKey: string,
  ): Promise<PreviewAccessState> {
    return setProjectPreviewAccessMode(
      {
        project_id: projectId,
        environment,
        "Idempotency-Key": idempotencyKey,
        setDevAccessModeRequest: { mode },
      },
      { client: this.#client },
    );
  }
  public async createPreviewAccessTicket(
    projectId: string,
    environment: "dev" | "prod",
  ): Promise<PreviewAccessTicket> {
    return createProjectPreviewAccessTicket(
      { project_id: projectId, environment },
      { client: this.#client },
    );
  }

  public async submitFeedback(input: {
    report: import("@ohmyhost/sdk-ts").FeedbackSubmission;
    idempotencyKey: string;
  }): Promise<import("@ohmyhost/sdk-ts").FeedbackReceipt> {
    return parseFeedbackReceipt(
      await submitFeedback(
        { "Idempotency-Key": input.idempotencyKey, feedbackSubmission: input.report },
        { client: this.#client },
      ),
    );
  }

  public async getFeedback(
    feedbackId: string,
    cursor?: string,
  ): Promise<import("@ohmyhost/sdk-ts").FeedbackStatus> {
    return parseFeedbackStatus(
      await getFeedback(
        { feedback_id: feedbackId, ...(cursor === undefined ? {} : { cursor }) },
        { client: this.#client },
      ),
    ) as import("@ohmyhost/sdk-ts").FeedbackStatus;
  }

  public async planProjectDataChange(
    input: Parameters<ProductApi["planProjectDataChange"]>[0],
  ): Promise<ProjectDataChangePlan> {
    return parseProjectDataChangePlan(
      await planProjectDataChange(
        { project_id: input.projectId, projectDataChangeRequest: { change: input.change } },
        { client: this.#client },
      ),
    );
  }
  public async createProjectDataChange(
    input: Parameters<ProductApi["createProjectDataChange"]>[0],
  ): Promise<Operation> {
    return parseOperation(
      await createProjectDataChange(
        {
          project_id: input.projectId,
          projectDataChangeRequest: { change: input.change },
          "If-Match": input.ifMatch,
          "X-Confirmation-Token": input.confirmationToken,
          "Idempotency-Key": input.idempotencyKey,
        },
        { client: this.#client },
      ),
    );
  }
  public async createProject(input: ProjectCreateInput): Promise<ProjectCreateOperation> {
    return createProject(
      {
        ...(input.idempotencyKey === undefined ? {} : { "Idempotency-Key": input.idempotencyKey }),
        createProjectRequest: {
          ...(input.organizationId === undefined ? {} : { organization_id: input.organizationId }),
          ...(input.name === undefined ? {} : { name: input.name }),
          ...(input.handle === undefined ? {} : { handle: input.handle }),
          ...(input.dataMode === undefined ? {} : { data_mode: input.dataMode }),
          ...(input.devAccessMode === undefined ? {} : { dev_access_mode: input.devAccessMode }),
          ...(input.includeDevelopmentEnvironment === undefined
            ? {}
            : { include_development_environment: input.includeDevelopmentEnvironment }),
          ...(input.region === undefined ? {} : { region: input.region }),
        },
      },
      { client: this.#client },
    );
  }

  public async addProjectDevelopmentEnvironment(input: {
    projectId: string;
    idempotencyKey: string;
  }): Promise<Operation> {
    return addProjectDevelopmentEnvironment(
      { project_id: input.projectId, "Idempotency-Key": input.idempotencyKey, body: {} },
      { client: this.#client },
    );
  }

  public async getOperation(operationId: string): Promise<Operation> {
    return getOperation({ operation_id: operationId }, { client: this.#client });
  }

  public async reconcileOperation(input: {
    readonly operationId: string;
    readonly idempotencyKey: string;
  }): Promise<ProviderReconciliationAttempt> {
    return reconcileOperation(
      {
        "Idempotency-Key": input.idempotencyKey,
        operation_id: input.operationId,
      },
      { client: this.#client },
    );
  }

  public async connectGithub(input: {
    readonly organizationId: string;
    readonly idempotencyKey: string;
  }): Promise<GithubConnectionAuthorization> {
    return connectGithubOrganization(
      {
        organization_id: input.organizationId,
        "Idempotency-Key": input.idempotencyKey,
        connectGithubOrganizationRequest: {},
      },
      { client: this.#client },
    );
  }

  public async getGithubConnection(
    organizationId: string,
  ): Promise<GithubOrganizationConnectionStatus> {
    return getGithubOrganizationConnection(
      { organization_id: organizationId },
      { client: this.#client },
    );
  }

  public async disconnectGithub(
    organizationId: string,
  ): Promise<GithubOrganizationConnectionStatus> {
    return disconnectGithubOrganization(
      { organization_id: organizationId },
      { client: this.#client },
    );
  }

  public async listOrganizationMcpConnections(
    organizationId: string,
  ): Promise<OrganizationMcpConnectionList> {
    return listOrganizationMcpConnections(
      { organization_id: organizationId },
      { client: this.#client },
    );
  }

  public async revokeOrganizationMcpConnection(input: {
    readonly organizationId: string;
    readonly connectionId: string;
  }): Promise<OrganizationMcpConnectionRevocation> {
    return revokeOrganizationMcpConnection(
      { organization_id: input.organizationId, connection_id: input.connectionId },
      { client: this.#client },
    );
  }

  public async linkSource(input: {
    readonly projectId: string;
    readonly repositoryOwner: string;
    readonly repositoryName: string;
    readonly idempotencyKey: string;
  }): Promise<Operation> {
    return linkProjectSource(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        linkProjectSourceRequest: {
          repository_owner: input.repositoryOwner,
          repository_name: input.repositoryName,
        },
      },
      { client: this.#client },
    );
  }

  public async configureAutoDeploy(input: {
    readonly projectId: string;
    readonly branch: string;
    readonly enabled: boolean;
    readonly idempotencyKey: string;
  }): Promise<SourceAutoDeploy> {
    return configureProjectSourceAutoDeploy(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        configureSourceAutoDeployRequest: { branch: input.branch, enabled: input.enabled },
      },
      { client: this.#client },
    );
  }

  public async getAutoDeploy(projectId: string): Promise<SourceAutoDeploy> {
    return getProjectSourceAutoDeploy({ project_id: projectId }, { client: this.#client });
  }

  public async authorizeCloudflareDns(input: {
    readonly projectId: string;
    readonly zone: string;
    readonly idempotencyKey: string;
  }): Promise<CloudflareDnsAuthorization> {
    return createCloudflareDnsAuthorization(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        createCloudflareDnsAuthorizationRequest: { zone: input.zone },
      },
      { client: this.#client },
    );
  }

  public async getCloudflareDnsStatus(
    projectId: string,
  ): Promise<CloudflareDnsAuthorizationStatus> {
    return getCloudflareDnsAuthorizationStatus({ project_id: projectId }, { client: this.#client });
  }

  public async applyProjectDomains(input: {
    readonly projectId: string;
    readonly idempotencyKey: string;
  }): Promise<Operation> {
    return configureProjectDomains(
      { "Idempotency-Key": input.idempotencyKey, project_id: input.projectId },
      { client: this.#client },
    );
  }

  public async planDeployment(input: {
    readonly projectId: string;
    readonly commitSha: string;
    readonly environment?: "dev" | "prod";
  }): Promise<DeploymentPlan> {
    return planDeployment(
      {
        project_id: input.projectId,
        planDeploymentRequest: {
          commit_sha: input.commitSha,
          ...(input.environment === undefined ? {} : { environment: input.environment }),
        },
      },
      { client: this.#client },
    );
  }

  public async createDeployment(input: {
    readonly projectId: string;
    readonly planId: string;
    readonly idempotencyKey: string;
  }): Promise<Operation> {
    return createDeployment(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        createDeploymentRequest: { plan_id: input.planId },
      },
      { client: this.#client },
    );
  }

  public async getDeployment(input: {
    readonly projectId: string;
    readonly deploymentId: string;
  }): Promise<Deployment> {
    return getDeployment(
      { project_id: input.projectId, deployment_id: input.deploymentId },
      { client: this.#client },
    );
  }

  public async streamOperationEvents(
    operationId: string,
    signal: AbortSignal,
    lastEventId?: string,
  ): Promise<AsyncIterable<OperationEvent>> {
    return (
      await streamOperationEvents(
        { operation_id: operationId },
        {
          client: this.#client,
          signal,
          // The generated client would otherwise retry a refused stream, such as a 404, forever.
          sseMaxRetryAttempts: 1,
          headers: {
            Accept: "text/event-stream",
            ...(lastEventId === undefined ? {} : { "Last-Event-ID": lastEventId }),
          },
        },
      )
    ).stream;
  }
  public async listDeployments(input: {
    readonly projectId: string;
    readonly cursor?: string;
    readonly limit?: number;
  }): Promise<DeploymentPage> {
    return listDeployments(
      {
        project_id: input.projectId,
        ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
        ...(input.limit === undefined ? {} : { limit: input.limit }),
      },
      { client: this.#client },
    );
  }

  public async getDeploymentLogs(input: {
    readonly projectId: string;
    readonly deploymentId: string;
    readonly cursor?: string;
    readonly limit: number;
  }): Promise<DeploymentDiagnosticPage> {
    return getDeploymentLogs(
      {
        project_id: input.projectId,
        deployment_id: input.deploymentId,
        limit: input.limit,
        ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
      },
      { client: this.#client },
    );
  }

  public async planRollback(input: {
    readonly projectId: string;
    readonly deploymentId: string;
  }): Promise<GuardedActionPlan> {
    return planDeploymentRollback(
      { project_id: input.projectId, target_deployment_id: input.deploymentId },
      { client: this.#client },
    );
  }

  public async rollback(input: {
    readonly projectId: string;
    readonly deploymentId: string;
    readonly ifMatch: string;
    readonly confirmationToken: string;
    readonly idempotencyKey: string;
  }): Promise<Operation> {
    return rollbackDeployment(
      {
        "Idempotency-Key": input.idempotencyKey,
        "If-Match": input.ifMatch,
        "X-Confirmation-Token": input.confirmationToken,
        project_id: input.projectId,
        target_deployment_id: input.deploymentId,
      },
      { client: this.#client },
    );
  }

  public async planPromotion(input: {
    readonly projectId: string;
    readonly sourceDeploymentId: string;
  }): Promise<GuardedActionPlan> {
    return planDeploymentPromotion(
      { project_id: input.projectId, source_deployment_id: input.sourceDeploymentId },
      { client: this.#client },
    );
  }

  public async promote(input: {
    readonly projectId: string;
    readonly sourceDeploymentId: string;
    readonly ifMatch: string;
    readonly confirmationToken: string;
    readonly idempotencyKey: string;
  }): Promise<Operation> {
    return promoteDeployment(
      {
        "Idempotency-Key": input.idempotencyKey,
        "If-Match": input.ifMatch,
        "X-Confirmation-Token": input.confirmationToken,
        project_id: input.projectId,
        source_deployment_id: input.sourceDeploymentId,
      },
      { client: this.#client },
    );
  }

  public async planDelete(projectId: string): Promise<GuardedActionPlan> {
    return planProjectDeletion({ project_id: projectId }, { client: this.#client });
  }

  public async deleteProject(input: {
    readonly projectId: string;
    readonly ifMatch: string;
    readonly confirmationToken: string;
    readonly idempotencyKey: string;
  }): Promise<Operation> {
    return deleteProject(
      {
        "Idempotency-Key": input.idempotencyKey,
        "If-Match": input.ifMatch,
        "X-Confirmation-Token": input.confirmationToken,
        project_id: input.projectId,
      },
      { client: this.#client },
    );
  }

  public async listEnvironmentSecrets(input: {
    readonly projectId: string;
    readonly environmentId: string;
  }): Promise<EnvironmentSecretPage> {
    return listEnvironmentSecrets(
      { project_id: input.projectId, environment_id: input.environmentId },
      { client: this.#client },
    );
  }

  public async listFunctionRuns(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly limit: number;
  }): Promise<FunctionRunPage> {
    return listFunctionRuns(
      { project_id: input.projectId, environment_id: input.environmentId, limit: input.limit },
      { client: this.#client },
    );
  }

  public async putEnvironmentSecret(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly name: string;
    readonly value: string;
    readonly idempotencyKey: string;
  }): Promise<EnvironmentSecret> {
    return putEnvironmentSecret(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        environment_id: input.environmentId,
        secret_name: input.name,
        putEnvironmentSecretRequest: { value: input.value },
      },
      { client: this.#client },
    );
  }

  public async deleteEnvironmentSecret(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly name: string;
    readonly idempotencyKey: string;
  }): Promise<DeleteEnvironmentSecretResult> {
    return deleteEnvironmentSecret(
      {
        "Idempotency-Key": input.idempotencyKey,
        project_id: input.projectId,
        environment_id: input.environmentId,
        secret_name: input.name,
      },
      { client: this.#client },
    );
  }

  public async createSecretInputRequest(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly names: readonly string[];
  }): Promise<SecretInputRequest> {
    return createSecretInputRequest(
      {
        project_id: input.projectId,
        environment_id: input.environmentId,
        createSecretInputRequest: { names: [...input.names] },
      },
      { client: this.#client },
    );
  }

  public async getSecretInputRequest(input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly requestId: string;
  }): Promise<SecretInputRequestStatus> {
    return getSecretInputRequest(
      {
        project_id: input.projectId,
        environment_id: input.environmentId,
        request_id: input.requestId,
      },
      { client: this.#client },
    );
  }

  public sharedMail(input: SharedMailCommand) {
    return executeSharedMail(this.#client, input);
  }

  public managedMail(input: ManagedMailCommand) {
    return executeManagedMail(this.#client, input);
  }

  public getProjectMailReputation(projectId: string) {
    return getProjectMailReputation({ project_id: projectId }, { client: this.#client });
  }

  public containerJob(operation: ContainerJobOperationId, input: Record<string, unknown>) {
    return executeContainerJob(this.#client, operation, input);
  }
  public sharedBackend(operation: SharedBackendOperationId, input: Record<string, unknown>) {
    return executeSharedBackend(this.#client, operation, input);
  }

  public nativeAuth(input: NativeAuthCommand) {
    return executeNativeAuth(this.#client, input);
  }

  public readonly telemetry: import("./telemetry.js").TelemetryCliApi = {
    listTelemetryEvents: (input) =>
      listTelemetryEvents(
        {
          project_id: input.projectId,
          ...(input.environment === undefined ? {} : { environment: input.environment }),
          ...(input.types === undefined ? {} : { type: [...input.types] }),
          ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
          ...(input.limit === undefined ? {} : { limit: input.limit }),
        },
        { client: this.#client },
      ),
    listTelemetrySinks: (input) =>
      listTelemetrySinks(
        {
          project_id: input.projectId,
          ...(input.environment === undefined ? {} : { environment: input.environment }),
        },
        { client: this.#client },
      ),
    putTelemetrySink: (input) =>
      putTelemetrySink(
        {
          project_id: input.projectId,
          name: input.name,
          environment: input.environment,
          "Idempotency-Key": input.idempotencyKey,
          telemetrySinkPutRequest: input.request,
        },
        { client: this.#client },
      ),
    deleteTelemetrySink: (input) =>
      deleteTelemetrySink(
        {
          project_id: input.projectId,
          name: input.name,
          environment: input.environment,
        },
        { client: this.#client },
      ),
    testTelemetrySink: (input) =>
      testTelemetrySink(
        {
          project_id: input.projectId,
          name: input.name,
          environment: input.environment,
        },
        { client: this.#client },
      ),
    getTelemetryMonitor: (input) =>
      getTelemetryMonitor({ project_id: input.projectId }, { client: this.#client }),
    putTelemetryMonitor: (input) =>
      putTelemetryMonitor(
        {
          project_id: input.projectId,
          telemetryMonitorPutRequest: {
            enabled: input.enabled,
            ...(input.intervalMinutes === undefined
              ? {}
              : { interval_minutes: input.intervalMinutes }),
            ...(input.path === undefined ? {} : { path: input.path }),
          },
        },
        { client: this.#client },
      ),
  };

  public readonly companyAccess: CompanyAccessCliPort = {
    getProvider: (organizationId) =>
      getCompanyAccessProvider({ organization_id: organizationId }, { client: this.#client }),
    putProvider: (organizationId, companyAccessProviderPutRequest) =>
      putCompanyAccessProvider(
        { organization_id: organizationId, companyAccessProviderPutRequest },
        { client: this.#client },
      ),
    getMatrix: (organizationId) =>
      getCompanyAccessMatrix({ organization_id: organizationId }, { client: this.#client }),
    createGroup: (organizationId, companyAccessGroupCreateRequest) =>
      createCompanyAccessGroup(
        { organization_id: organizationId, companyAccessGroupCreateRequest },
        { client: this.#client },
      ),
    deleteGroup: (organizationId, group_id) =>
      deleteCompanyAccessGroup(
        { organization_id: organizationId, group_id },
        { client: this.#client },
      ),
    addGroupMember: (organizationId, group_id, member_id) =>
      addCompanyAccessGroupMember(
        { organization_id: organizationId, group_id, member_id },
        { client: this.#client },
      ),
    removeGroupMember: (organizationId, group_id, member_id) =>
      removeCompanyAccessGroupMember(
        { organization_id: organizationId, group_id, member_id },
        { client: this.#client },
      ),
    upsertMember: (organizationId, companyAccessMemberUpsertRequest) =>
      upsertCompanyAccessMember(
        { organization_id: organizationId, companyAccessMemberUpsertRequest },
        { client: this.#client },
      ),
    revokeMember: (organizationId, member_id) =>
      revokeCompanyAccessMember(
        { organization_id: organizationId, member_id },
        { client: this.#client },
      ),
    createBundle: (organizationId, companyAccessBundleCreateRequest) =>
      createCompanyAccessBundle(
        { organization_id: organizationId, companyAccessBundleCreateRequest },
        { client: this.#client },
      ),
    deleteBundle: (organizationId, bundle_id) =>
      deleteCompanyAccessBundle(
        { organization_id: organizationId, bundle_id },
        { client: this.#client },
      ),
    getProject: (project_id, environment) =>
      getProjectCompanyAccess({ project_id, environment }, { client: this.#client }),
    putProjectPolicy: (project_id, environment, companyAccessPolicyPutRequest) =>
      putProjectCompanyAccessPolicy(
        { project_id, environment, companyAccessPolicyPutRequest },
        { client: this.#client },
      ),
    putProjectGrant: (project_id, environment, companyAccessGrantPutRequest) =>
      putProjectCompanyAccessGrant(
        { project_id, environment, companyAccessGrantPutRequest },
        { client: this.#client },
      ),
    deleteProjectGrant: (project_id, environment, grant_id) =>
      deleteProjectCompanyAccessGrant(
        { project_id, environment, grant_id },
        { client: this.#client },
      ),
    syncCloudflare: (project_id, environment, companyAccessCloudflareSyncRequest) =>
      syncProjectCompanyAccessCloudflare(
        { project_id, environment, companyAccessCloudflareSyncRequest },
        { client: this.#client },
      ),
    listWebhooks: (organization_id) =>
      listCompanyAccessWebhooks({ organization_id }, { client: this.#client }),
    createWebhook: (organization_id, companyAccessWebhookCreateRequest) =>
      createCompanyAccessWebhook(
        { organization_id, companyAccessWebhookCreateRequest },
        { client: this.#client },
      ),
    revokeWebhook: (organization_id, webhook_id) =>
      revokeCompanyAccessWebhook({ organization_id, webhook_id }, { client: this.#client }),
    listOnboardingDeliveries: (organization_id) =>
      listCompanyAccessOnboardingDeliveries({ organization_id }, { client: this.#client }),
    getPortalSession: (organization_id) =>
      getOrganizationPortalSession({ organization_id }, { client: this.#client }),
    listPortalApps: (organization_id, query) =>
      listOrganizationPortalApps({ organization_id, ...(query ?? {}) }, { client: this.#client }),
    listPortalTemplates: (organization_id, category) =>
      listOrganizationPortalTemplates(
        {
          organization_id,
          ...(category === undefined
            ? {}
            : {
                category: category as
                  | "collaboration"
                  | "crm_sales"
                  | "finance_legal"
                  | "ops_support"
                  | "marketing_growth"
                  | "security_utilities",
              }),
        },
        { client: this.#client },
      ),
    listDatabaseGrants: (project_id, environment) =>
      listProjectDatabaseGrants({ project_id, environment }, { client: this.#client }),
    createDatabaseGrant: (project_id, environment, databaseDataGrantCreateRequest) =>
      createProjectDatabaseGrant(
        { project_id, environment, databaseDataGrantCreateRequest },
        { client: this.#client },
      ),
    getDatabaseGrant: (project_id, environment, grant_id) =>
      getProjectDatabaseGrant({ project_id, environment, grant_id }, { client: this.#client }),
    updateDatabaseGrant: (project_id, environment, grant_id, databaseDataGrantUpdateRequest) =>
      updateProjectDatabaseGrant(
        { project_id, environment, grant_id, databaseDataGrantUpdateRequest },
        { client: this.#client },
      ),
    revokeDatabaseGrant: (project_id, environment, grant_id) =>
      revokeProjectDatabaseGrant({ project_id, environment, grant_id }, { client: this.#client }),
    introspectDatabaseGrantSchema: (project_id, environment, grant_id, includeSynthetic) =>
      introspectProjectDatabaseGrantSchema(
        {
          project_id,
          environment,
          grant_id,
          ...(includeSynthetic === undefined
            ? {}
            : { include_synthetic: includeSynthetic ? "true" : "false" }),
        },
        { client: this.#client },
      ),
    getDatabaseGrantBinding: (project_id, environment) =>
      getProjectDatabaseGrantBinding({ project_id, environment }, { client: this.#client }),
    bindDatabaseGrant: (project_id, environment, databaseDataGrantBindRequest) =>
      bindProjectDatabaseGrant(
        { project_id, environment, databaseDataGrantBindRequest },
        { client: this.#client },
      ),
    unbindDatabaseGrant: (project_id, environment) =>
      unbindProjectDatabaseGrant({ project_id, environment }, { client: this.#client }),
    listDatabaseGrantApiKeys: (project_id, environment, grant_id) =>
      listDatabaseGrantApiKeys({ project_id, environment, grant_id }, { client: this.#client }),
    createDatabaseGrantApiKey: (
      project_id,
      environment,
      grant_id,
      databaseDataGrantApiKeyCreateRequest,
    ) =>
      createDatabaseGrantApiKey(
        { project_id, environment, grant_id, databaseDataGrantApiKeyCreateRequest },
        { client: this.#client },
      ),
    revokeDatabaseGrantApiKey: (project_id, environment, grant_id, key_id) =>
      revokeDatabaseGrantApiKey(
        { project_id, environment, grant_id, key_id },
        { client: this.#client },
      ),
    executeDatabaseGrantQuery: (databaseDataGrantQueryRequest) =>
      executeDatabaseGrantQuery({ databaseDataGrantQueryRequest }, { client: this.#client }),
  };
}
