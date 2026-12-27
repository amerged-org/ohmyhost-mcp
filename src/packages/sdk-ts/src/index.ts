import {
  createClient as createFetchClient,
  type Client,
  type Config,
} from "./generated/client/index.js";
export { createConfig, type Config as OhMyHostClientConfig } from "./generated/client/index.js";

type ClientConfig<ThrowOnError extends boolean> = Config & { throwOnError: ThrowOnError };

/** The error mode is fixed for this client. An individual request can override it. */
export interface OhMyHostClient<ThrowOnError extends boolean = true> extends Client {
  getConfig(): ClientConfig<ThrowOnError>;
  setConfig(config: Config): ClientConfig<ThrowOnError>;
}

/** Match the generated operations' throwing default, including for a custom base URL. */
export function createClient(config?: Config & { throwOnError?: true }): OhMyHostClient;
export function createClient(config: ClientConfig<false>): OhMyHostClient<false>;
export function createClient(config: Config): OhMyHostClient<boolean>;
export function createClient(config: Config = {}): OhMyHostClient<boolean> {
  const throwOnError = config.throwOnError ?? true;
  const client = createFetchClient({ ...config, throwOnError });
  const setConfig = client.setConfig;
  client.setConfig = (next) => {
    if (next.throwOnError !== undefined && next.throwOnError !== throwOnError)
      throw new TypeError("Override throwOnError on the request or create another client.");
    return setConfig({ ...next, throwOnError });
  };
  return client as OhMyHostClient<boolean>;
}

export * from "./generated/index.js";
export * from "./generated/mcp-remote.gen.js";
export * from "./managed-mail.js";
export * from "./managed-mail-attachment.js";

export * from "./shared-mail.js";
export * from "./container-jobs.js";
export * from "./shared-backends.js";
