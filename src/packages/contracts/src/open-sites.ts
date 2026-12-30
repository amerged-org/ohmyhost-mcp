/**
 * The addresses that every visitor may open, as the Control API stores them once a minute outside Core. The gateway
 * serves them from here while Core does not answer (D684).
 */
export interface OpenSites {
  /** When Core was asked, in epoch milliseconds. */
  readonly readAt: number;
  /** By hostname: the route that Core gives the gateway, and whether the workspace has Paid access. */
  readonly sites: Readonly<Record<string, Readonly<{ target: object; paidAllowed: boolean }>>>;
}

export const OPEN_SITES_KEY = "sites";
/** How long a stored list may answer for Core. */
export const OPEN_SITES_LIFETIME_MS = 6 * 3_600_000;
