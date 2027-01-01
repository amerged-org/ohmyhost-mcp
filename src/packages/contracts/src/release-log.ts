import type { AppUpdateRule } from "./app-updates.js";

/** One customer-visible change. `text` is Markdown; links to the documentation start with `/`. */
export interface ReleaseChange {
  readonly title: string;
  readonly text: string;
  /** Present only when the change matters to a specific app; the agent of that app then reads it. */
  readonly update?: AppUpdateRule;
}

export interface Release {
  readonly date: `${number}-${number}-${number}`;
  /** The client release, absent for a change of the platform alone. */
  readonly version?: `0.${number}.${number}`;
  readonly changes: readonly ReleaseChange[];
}

/**
 * The only release log, newest first. It produces the documentation and website changelogs, the
 * Skill's version list and the updates each app receives. Write for the customer: what changed and
 * what to do. Leave out internal work; a client release without a customer change keeps an entry
 * with no changes.
 */
export const RELEASE_LOG: readonly Release[] = [
  {
    date: "2027-01-01",
    version: "0.1.134",
    changes: [
      {
        title: "Check a local app before its first deployment",
        text: "Your local agent now checks Node.js, sign-in, the workspace and your app configuration before creating the project or uploading the first version. To [run the check yourself](/cli#check-a-first-deployment), use `ohmyhost doctor --first-deploy --json` in the repository. It tells you what to fix and leaves your files alone.",
      },
    ],
  },
  {
    date: "2026-12-31",
    version: "0.1.133",
    changes: [
      {
        title: "Saving files on Windows",
        text: "Some versions of Node.js on Windows can make unchanged files look like they changed during a save. The CLI and local MCP server now recognize this problem and explain how to fix it. [Check which Node.js version your agent uses](/cli#saving-files-on-windows), update it to a current LTS release and restart the agent before saving again.",
      },
    ],
  },
  {
    date: "2026-12-31",
    version: "0.1.132",
    changes: [
      {
        title: "When your previous host still holds your domain",
        text: "Some hosts run on Cloudflare as we do, Lovable for example. They keep your domain until you remove it there. With A records, ALIAS or ANAME your domain then stayed `pending`, and nothing said why. The status now shows `in_use_elsewhere`, and the plan, the Skills and the guide say what to do: change your DNS records first, then remove the domain at your previous host and apply it again at once. [Domains](/domains#your-previous-host-still-holds-the-domain).",
      },
    ],
  },
  {
    date: "2026-12-31",
    version: "0.1.131",
    changes: [
      {
        title: "Before your main domain moves",
        text: "The plan for a main domain, the Skills and the guide now name what else depends on the record at `@`: a CNAME such as `www` or `mail` that points to the main domain, mail records, SPF and CAA records. They also say how to go back to your previous host. The advice on the record itself is safer: use a CNAME at `@` only with DNS at Cloudflare, elsewhere ALIAS, ANAME or the A records, because a plain CNAME there can stop your mail. [Domains](/domains#before-you-change-the-record).",
      },
      {
        title: "A deleted domain lists no DNS records",
        text: "The answer to a domain deletion no longer repeats the DNS records of the removed connection. A new connection gets new values. [Domains](/domains).",
      },
    ],
  },
  {
    date: "2026-12-31",
    version: "0.1.130",
    changes: [
      {
        title: "Clear steps for a main domain with A records",
        text: "We connected a real main domain with A records and wrote the steps down as they work. You visit your DNS editor twice: first for the `_omh-project` TXT, then for the `_cf-custom-hostname` TXT and the A records together. Apply the domain after each visit; the second apply starts the check at once. The guide now also says what visitors see during the switch and what to check when a domain stays pending. The Skills, the MCP tools and the domain card explain the same steps. [Domains](/domains#connect-your-main-domain).",
      },
      {
        title: "Your published TXT record is found at once",
        text: "The first request for a domain no longer looks up a TXT record that cannot exist yet. Before, the DNS lookup could remember that it was missing, and the next requests refused your published record for some minutes. You do not need to do anything. [Domains](/domains).",
      },
      {
        title: "`http://` leads to `https://`",
        text: "Whoever opens an `http://` address of your app, on your own domain or on `check.omh.st`, is now sent to the same address with `https://`. Before, that address answered 404. You do not need to do anything. [Domains](/domains#check-readiness).",
      },
      {
        title: "Corrected WebSocket library in the CLI",
        text: "The CLI and the local MCP server now contain `ws` 8.23.4, which corrects two weaknesses that were published on 30 December. The library is used by `ohmyhost database psql`, which only connects to ohmyho.st. Update your CLI or local MCP server.",
      },
    ],
  },
  {
    date: "2026-12-30",
    version: "0.1.129",
    changes: [
      {
        title: "Saving many files takes seconds",
        text: "`ohmyhost source publish` and the local MCP server now send the files of a save together. Before, each file was a call of its own, and more than 100 files took several minutes. Update your CLI or local MCP server. Your own client can use `PUT /v1/projects/{project_id}/source/uploads/{operation_id}/files:batch`. [Managed source](/sources).",
      },
      {
        title: "A deployment waits while another app saves",
        text: "Planning a deployment could be refused with `service_unavailable` when another app saved its source at the same moment, and one cancelled request could block others for minutes. The plan now waits for its turn. You do not need to do anything.",
      },
      {
        title: "The CLI names the refused migration file",
        text: "When a deployment refuses a database change, the error of `ohmyhost` now carries the file and the reason under `migration`. [Schema changes](/migrations).",
      },
    ],
  },
  {
    date: "2026-12-30",
    version: "0.1.128",
    changes: [
      {
        title: "Connect a main domain with an A record",
        text: "Some DNS providers refuse a CNAME at the main domain such as `example.com`. The domain plan and status now also return `apex_addresses`: create an A record at `@` for each address instead, plus the `_cf-custom-hostname` TXT that the status shows once the `_omh-project` TXT is verified and the domain is applied again. ALIAS and ANAME records need that TXT too, a plain CNAME does not. The CNAME (or ALIAS/ANAME) stays the first choice, and a subdomain such as `www` always uses it. Cloudflare can change these addresses; then you have to update an A record yourself. Update your CLI or local MCP server, older ones cannot read the answer for a main domain. [Domains](/domains).",
      },
      {
        title: "Applying a domain again checks it again",
        text: "If a domain no longer points to ohmyho.st, its status says `moved`. Correct the DNS record, apply the same hostname again, then publish the TXT value that the status shows now: the old one is no longer valid.",
      },
      {
        title: "A fifth build waits instead of being refused",
        text: "A workspace builds at most four versions at once. One more deployment now waits up to 30 minutes for a free place and then starts by itself. [Limits](/limits).",
      },
      {
        title: "A deployment always ends with a result",
        text: "An app that never answers its start test now ends the deployment with status 504 and a reason, after tries of 5, 5, 5 and 15 seconds. A deployment also no longer hangs when a confirmation gets lost inside the platform, and the next one takes over a database whose creation gave up before. [Diagnose a deployment](/troubleshooting).",
      },
      {
        title: "Your build can call its package manager",
        text: "A script that runs during the build can now call the app's own `pnpm`, `yarn` or `bun` by name. Before, such a build could stop with `pnpm: not found`. A source above 8 MiB is refused with its size and the limit. [Managed source](/sources).",
      },
      {
        title: "Saving right after creating a project",
        text: "While a project is still being created, saving source now answers `project_operation_in_progress`: wait a few seconds and save again. Before, the project could stay blocked for further saves. [Managed source](/sources).",
      },
      {
        title: "Static pages can load their own files",
        text: "A static page can now `fetch` files from its own address, such as a JSON file. Every other address still needs a declaration in `ohmyhost.yaml`. You do not need to deploy again. [Browser origins](/browser-security).",
      },
      {
        title: "Mails sent at the same moment are accepted",
        text: "Several mails sent at the same moment could be refused with `503`. They are now accepted up to your daily limit and your budget. [Email](/email).",
      },
      {
        title: "A preview whose stop failed ends by itself",
        text: "When stopping a live preview failed once, ohmyho.st went on setting credits aside for it. The stop is now repeated until it succeeds, and you pay only until the preview has stopped. [Previews](/previews).",
      },
      {
        title: "The check before a deployment names a too long name",
        text: "PostgreSQL keeps only the first 63 bytes of a table or column name, so a migration with a longer name is refused. `ohmyhost init --dry-run` now names the table or column, and the answer of a refused deployment names the file. [Schema changes](/migrations).",
      },
      {
        title: "The app templates are our own examples",
        text: "The template list of the Workspace Portal called its apps verified replacements for known products. They are example apps built by ohmyho.st, and the vendors of those products have not checked them. Three of them now have a neutral name. [Company login](/company-login).",
      },
    ],
  },
  {
    date: "2026-12-30",
    version: "0.1.127",
    changes: [
      {
        title: "Delete old versions",
        text: "Every version that goes live stays stored, so that you can roll back to it, and each one costs about 6.57 credits a month. You can now delete the ones you no longer need: name them, or keep only the newest of Dev or Prod. The version that is running always stays. Free and Paid. [Stored versions](/stored-versions).",
      },
      {
        title: "Sharing the preview of Prod needs write access",
        text: "Opening the live preview of Prod to others, its private link and its one-time tickets need a token with `projects:write`, like the live site. A token that may only open the Dev site still manages the preview of Dev. [Previews](/previews).",
      },
      {
        title: "The answer of a query with a grant key is described correctly",
        text: "The API reference and the SDK named fields that the answer does not have. They now show what you get: `statements` with columns and rows, the database role and the duration. The answer itself has not changed. [Scoped database grants](/database-grants).",
      },
    ],
  },
  {
    date: "2026-12-30",
    version: "0.1.126",
    changes: [
      {
        title: "20% lower price per credit on top-ups of $100 or more",
        text: "Buy at least ten $10 packs in one checkout and every pack gives you 1,250 credits. A $100 top-up adds 12,500 credits and an $800 top-up adds 100,000. Smaller purchases still give 1,000 credits per pack. The threshold is before tax. [Top-ups](/billing).",
      },
      {
        title: "Opening the live site to others needs write access",
        text: "Changing the company login of an app, its Cloudflare setup or its grants needs a token with `projects:write`. So does opening or sharing a protected live site. A token that may only open the Dev site can still read the company login settings. [Company login](/company-login).",
      },
      {
        title: "A shared table allows adding or changing",
        text: "One share allows `insert` or `update` on a table, not both, because an insert that meets an existing row could read past the limits of the share. If an app needs both, make two shares of the table with different names. [Shared Backends](/shared-backends).",
      },
      {
        title: "Hidden tables stay hidden behind views",
        text: "A scoped database grant no longer reaches a hidden or filtered table through a view. Existing grants change the next time you save their rules. If an app still needs such a view, add a `read_filtered` rule for the view and read it under its new name in `omh_grant_views`. [Scoped database grants](/database-grants).",
      },
      {
        title: "Leave only exact paths open next to company login",
        text: "Our guide for MCP servers behind company login named `/.well-known/*` as a public path. That opens everything below it to everyone. If you followed it, list only the paths your MCP client reads and keep your other settings when you save. [Host an MCP server](/mcp-hosting).",
      },
      {
        title: "Guest previews are removed completely",
        text: "The database of a guest preview that nobody saved is now deleted with it. Until now it could remain with us after the preview had ended.",
      },
    ],
  },
  {
    date: "2026-12-29",
    changes: [
      {
        title: "Live sites stay online when ohmyho.st has a problem",
        text: "If the system that manages projects and deployments is unavailable, live sites that are open to everyone now keep answering for up to six hours, on their `check.omh.st` address and on your own domain. Before, they answered `503` after about half a minute. Protected sites, Dev sites and pages behind company login stay closed until the system is back. You do not need to do anything. [What keeps working](/status#when-the-platform-is-unavailable).",
      },
    ],
  },
  {
    date: "2026-12-27",
    version: "0.1.125",
    changes: [
      {
        title: "Several apps can share one backend",
        text: "One project can open chosen tables and private folders to other projects of the same workspace. Each app keeps its own build, domain and users. You choose the tables, columns, operations and folders, approve them once and can end access at any time. No key is copied into the other app. Deploy the app that uses the data once after you created the share. Available on Free and Paid. [Shared Backends](/shared-backends).",
      },
      {
        title: "Roles for people across two apps",
        text: "Projects with Omh Native Auth can also let a person link their accounts of two apps and give them roles, so that everybody sees only their own rows and files. It is off until you turn it on, and accounts are never linked by email address. [Shared Backends](/shared-backends#people-and-roles).",
      },
    ],
  },
  {
    date: "2026-12-27",
    version: "0.1.124",
    changes: [
      {
        title: "Saving a guest preview keeps all of its data",
        text: "Saving a preview that was built without an account could fail when its database used the managed login or tables outside the `public` schema, or when you had changed rows that came with the app. This is fixed. If saving failed for you, open the same claim link again. [Live previews](/previews#loginless-preview-drafts).",
      },
      {
        title: "Scoped database grants are stricter",
        text: "A grant can no longer create triggers in its own schema or open the login tables, and a rule for one table now always wins over access to its whole schema. Creating, changing and revoking grants and their keys needs a token with `projects:write`. [Scoped database grants](/database-grants).",
      },
      {
        title: "Site checks work with company login",
        text: "The availability check reported a site behind company login as down, because the check cannot sign in. It now needs an address that company login leaves open. Add a public path such as `/health` to the company login settings of the app and set the check to that path. [Company login](/company-login).",
      },
      {
        title: "Grant keys stay out of the command line",
        text: "`ohmyhost database grant query` reads the grant key from `OHMYHOST_GRANT_KEY` or, with `--grant-key-stdin`, from standard input. The option `--grant-key` is gone, because other programs on the computer and the shell history could read the key. [Scoped database grants](/database-grants).",
      },
      {
        title: "Your agent asks before more changes",
        text: "The local MCP server now marks more tools that remove or replace something, such as restoring an earlier version, changing company login or deleting a group. Your agent can then ask you first.",
      },
      {
        title: "Company login on Dev keeps the Dev address open",
        text: "Turning on company login for Dev without naming `block_default_host` no longer blocks the only address a Dev site has. On Prod it still blocks the `check.omh.st` address. [Company login](/company-login).",
      },
    ],
  },
  {
    date: "2026-12-26",
    changes: [
      {
        title: "A visitor who leaves no longer holds up the next ones",
        text: "When a visitor left a live site at the wrong moment, the next visitors on its ohmyho.st address could wait without an answer. The same could happen to AI calls after an app had cancelled many of them. Both are fixed. You do not need to do anything.",
      },
      {
        title: "Company login accepts your members",
        text: "An app behind company login answered members with a valid sign-in with `503`. This is fixed. Ask members who saw the error to open the app again. [Company login](/company-login).",
      },
      {
        title: "Telemetry keeps events for the next try",
        text: "If the address of a destination cannot be found for a moment, its events are now sent later instead of being dropped. A slow destination no longer delays the others.",
      },
      {
        title: "A job says when its maximum charge is too low",
        text: "Starting a job from your app with a maximum charge below the price of the run now answers `409` instead of `503`. Get a new quote and accept its maximum. Repeating the same call does not help. [Jobs](/container-jobs).",
      },
    ],
  },
  {
    date: "2026-12-26",
    changes: [
      {
        title: "Uploads in the chat say how to finish them",
        text: "A prepared source upload, for example when moving a project from GitHub to managed source, looked like it was still running although it was waiting for its last step. Your agent now sees that the upload is waiting, which files it still has to send and how to finish it. If an earlier upload expired, ask your agent to start it again.",
      },
    ],
  },
  {
    date: "2026-12-25",
    changes: [
      {
        title: "Live previews of larger apps start reliably",
        text: "The first start of a live preview could stop with `backup_recovery` when installing the app's packages took longer. This is fixed. Open the preview again if yours stopped this way.",
      },
    ],
  },
  {
    date: "2026-12-24",
    changes: [
      {
        title: "Delete a project whose first deployment failed",
        text: "Deleting a project could get stuck if its first deployment never finished. This is fixed. If a project still shows that it is being deleted, delete it once more. [Delete a project](/environments#delete-a-project).",
      },
    ],
  },
  {
    date: "2026-12-24",
    changes: [
      {
        title: "Host an MCP server with sign-in",
        text: "A Vite app can now answer the OAuth discovery addresses under `/.well-known/` from its server code, and discovery files are served as JSON. MCP clients can then find out how to sign in. Publish a new build of your app to use it. [Host an MCP server](/mcp-hosting).",
      },
    ],
  },
  {
    date: "2026-12-24",
    version: "0.1.123",
    changes: [
      {
        title: "Your agent sees the updates for your app",
        text: "`ohmyhost project status` and the connected chat now list the changes that affect this app, based on what its live version uses. Your agent tells you about a required change before the next one it makes. [Updates for your app](/app-updates).",
      },
      {
        title: "All DNS records for your domain at once",
        text: "When you set up a domain by hand, your agent now gives you the ownership record and the record that brings visitors to your app in one list, with the host name to type at your DNS provider. It also tells you when a provider cannot connect a root domain such as `example.com`. [Other DNS providers](/domains#other-dns-providers).",
      },
    ],
  },
  {
    date: "2026-12-23",
    version: "0.1.121",
    changes: [
      {
        title: "Managed login needs Better Auth 1.7.31",
        text: "Apps with `auth.provider: better-auth` need `better-auth` at exactly `1.7.31` before their next deployment, live preview or database migration. Running sites, accounts, passwords and sessions stay as they are. [Three update steps](/application-auth#update-an-app-from-better-auth-1-7-7).",
        update: {
          id: "better-auth-1-7-31",
          type: "required",
          appliesTo: { auth: "better-auth", authVersionBelow: "1.7.31" },
          nextStep:
            "Set better-auth to exactly 1.7.31 in package.json, run the package manager's install command, save the updated lockfile and deploy. No database migration is needed. If Dev already runs 1.7.31, publishing it to Prod is enough.",
          sayToUser:
            "Your app's login needs a version update before the next deployment. Your users stay signed in. Shall I do it?",
          docs: "application-auth#update-an-app-from-better-auth-1-7-7",
        },
      },
    ],
  },
  {
    date: "2026-12-21",
    version: "0.1.120",
    changes: [
      {
        title: "Find out why an app is slow",
        text: "Your agent can now tell a slow first start after idle time from a database that is too small. The guide lists the CPU limit of every size. [Database sizes](/database#database-sizes).",
      },
    ],
  },
  {
    date: "2026-12-19",
    version: "0.1.119",
    changes: [
      {
        title: "Prove a domain before you deploy",
        text: "The ownership TXT record is available before the first deployment. Publish it, then repeat the same command to verify it. [Domains](/domains).",
      },
      {
        title: "Safer preview claims",
        text: "Claiming a guest preview now checks that all rows arrived. A preview also says when it uses the live database. [Live previews](/previews).",
      },
      {
        title: "SDK clients throw on errors",
        text: "A custom SDK client throws on errors by default. Set `throwOnError: false` if you want to check for a missing result yourself. [SDK](/sdk).",
      },
    ],
  },
  {
    date: "2026-12-18",
    version: "0.1.118",
    changes: [
      {
        title: "Ask visitors for their location",
        text: "Apps can use the browser's location on their own address after you turn on `runtime.browser.geolocation`. The browser still asks each visitor. [Browser geolocation](/browser-security#browser-geolocation).",
        update: {
          id: "browser-location",
          type: "useful",
          appliesTo: { runtimes: ["static", "edge"] },
          appliesWhen:
            "The app shows a map, nearby places or distances, or its code already calls navigator.geolocation.",
          nextStep:
            "Turn on runtime.browser.geolocation in ohmyhost.yaml as the guide shows, save and deploy.",
          sayToUser: "Your app can now ask visitors for their location. Shall I turn that on?",
          docs: "browser-security#browser-geolocation",
        },
      },
      {
        title: "Saving several files at once works again",
        text: "Batch saves of managed source from a connected chat no longer fail. [Managed source](/sources).",
      },
    ],
  },
  {
    date: "2026-12-17",
    version: "0.1.117",
    changes: [
      {
        title: "Mail problems you can read",
        text: "Your agent can read why messages bounced. Sending now stops at 15% hard bounces within 30 days instead of 5%, with a clear error. [Mail reputation](/email#inspect-mail-reputation-and-request-reactivation).",
      },
      {
        title: "Company login",
        text: "Paid workspaces can put their internal apps behind the company's own Cloudflare Zero Trust login, with groups and roles. [Company login](/company-login).",
      },
      {
        title: "Limited database access",
        text: "Give another app, a team or an agent access to selected tables, columns or rows of a database only. [Scoped database grants](/database-grants).",
      },
    ],
  },
  {
    date: "2026-12-16",
    version: "0.1.116",
    changes: [
      {
        title: "One stream of what happens in your app",
        text: "Read errors, deployments and availability changes with `ohmyhost telemetry events` or follow them with `ohmyhost telemetry tail`. Paid workspaces can send them to a webhook or an OpenTelemetry service and have the live site checked regularly.",
      },
    ],
  },
  {
    date: "2026-12-16",
    version: "0.1.115",
    changes: [
      {
        title: "Up to 50 databases",
        text: "A Paid workspace can have 50 live databases. [Limits](/limits).",
      },
    ],
  },
  {
    date: "2026-12-15",
    version: "0.1.114",
    changes: [
      {
        title: "API tokens with an end date",
        text: "Set an expiry when you create a token. You can move it earlier later, never further out. [Login and API tokens](/login-tokens).",
      },
    ],
  },
  {
    date: "2026-12-14",
    version: "0.1.113",
    changes: [
      {
        title: "More outgoing requests per visit",
        text: "An app can make 50 outgoing requests while it answers one visit, up from 10. Set `runtime.subrequests` for up to 250. Going over the limit now returns an error that says so. [Limits](/limits).",
        update: {
          id: "more-subrequests",
          type: "useful",
          appliesTo: { runtimes: ["edge", "functions"] },
          appliesWhen:
            "One request of the app makes many database or service calls, or its logs show RUNTIME_RESOURCE_LIMIT_EXCEEDED, database_subrequest_limit_exceeded or gateway_subrequest_limit_exceeded.",
          nextStep:
            "Combine calls where possible. If the app still needs more than 50 per request, set runtime.subrequests (1 to 250) in ohmyhost.yaml, save and deploy. Database calls stay limited to 32 per request.",
          sayToUser:
            "Your app may now make more outgoing requests per visit. Shall I raise its limit?",
          docs: "limits",
        },
      },
    ],
  },
  {
    date: "2026-12-14",
    version: "0.1.112",
    changes: [
      {
        title: "Tell visitors that the database is waking up",
        text: "Database calls accept `reportRestoring: true`. Your app then learns that an archived database is still starting and when to try again, instead of a general error. [Postgres](/database).",
        update: {
          id: "database-waking-message",
          type: "useful",
          appliesTo: { database: true },
          appliesWhen:
            "Visitors see a database error on the first visit after a long quiet period, or the app has no message for that moment.",
          nextStep:
            "Pass reportRestoring: true to the OHMYHOST_DATABASE query or transaction, and show a short waiting message on the error code database_restoring before retrying after retryAfterSeconds.",
          sayToUser:
            "Your app can show a short waiting message while its database starts after a quiet period, instead of an error. Shall I add that?",
          docs: "database",
        },
      },
      {
        title: "Check your setup with one command",
        text: "`ohmyhost doctor --json` checks the client version, login, linked folder and project without changing anything. [CLI](/cli).",
      },
    ],
  },
  {
    date: "2026-12-13",
    version: "0.1.111",
    changes: [
      {
        title: "Column types in query results",
        text: "Pass `includeFields: true` to a database call to receive the name and type of each column. [Postgres](/database).",
      },
    ],
  },
  {
    date: "2026-12-10",
    version: "0.1.107",
    changes: [
      {
        title: "Outdated agent instructions are noticed",
        text: "Skills carry their release number, so your agent sees when its copy is old and how to refresh it. [Skills](/skills).",
      },
    ],
  },
  {
    date: "2026-12-09",
    version: "0.1.106",
    changes: [
      {
        title: "Top-ups on Free",
        text: "Free workspaces can buy one-time credits too. [Billing](/billing).",
      },
    ],
  },
  {
    date: "2026-12-07",
    version: "0.1.102",
    changes: [
      {
        title: "Protect your live address and previews",
        text: "You can put the `check.omh.st` address and live previews behind a share link. Your own domain stays public.",
      },
    ],
  },
  {
    date: "2026-12-07",
    version: "0.1.101",
    changes: [
      {
        title: "Projects name themselves",
        text: "A new project gets a friendly two-word name when you don't give one. Cards in the chat show the name of your app instead of internal numbers.",
      },
    ],
  },
  {
    date: "2026-12-06",
    version: "0.1.100",
    changes: [
      {
        title: "Full SQL on Dev and Prod",
        text: "Run any PostgreSQL statement against either environment with `ohmyhost database sql` or from the connected chat. [Run full PostgreSQL SQL](/database#run-full-postgresql-sql).",
      },
      {
        title: "Migrations can change and remove",
        text: "Migration files may now use `DROP`, `TRUNCATE`, extensions and data changes. Earlier only additions were allowed. [Migrations](/migrations).",
      },
      {
        title: "Reset one database",
        text: "Empty Dev or Prod on its own, without touching files, secrets, deployments or the other environment. [Reset Dev or Prod](/environments#reset-dev-or-prod-independently).",
      },
    ],
  },
  {
    date: "2026-12-06",
    version: "0.1.99",
    changes: [
      {
        title: "Clear cards in the chat",
        text: "ChatGPT, Claude and other hosts that support it show your app, projects, publishing progress and data as cards. [Connect your agent](/agents/mcp).",
      },
    ],
  },
  {
    date: "2026-12-05",
    version: "0.1.97",
    changes: [
      {
        title: "Secrets after a transfer",
        text: "A project that moved to another workspace receives its secrets again on the next deployment. [Runtime secrets](/secrets).",
      },
    ],
  },
  {
    date: "2026-12-04",
    changes: [
      {
        title: "Post-quantum connections",
        text: "Websites, API and database connections use TLS 1.3 with a hybrid post-quantum key exchange when the visitor's software supports it. [Post-quantum security](/post-quantum-security).",
      },
      {
        title: "Stricter database webhook addresses",
        text: "Webhooks need `https://` on port 443. Private addresses and addresses of ohmyho.st itself are refused. [Database webhooks](/database#webhooks-schedules-and-executions).",
      },
    ],
  },
  {
    date: "2026-12-01",
    changes: [
      {
        title: "No more occasional 503 on custom domains",
        text: "One visitor leaving early no longer breaks other visitors' requests.",
      },
    ],
  },
  {
    date: "2026-12-01",
    version: "0.1.93",
    changes: [
      {
        title: "Errors with their log lines",
        text: "Deployment logs show failed requests with route, status and the first three error or warning lines, for every framework. Deploy once to pick this up. [Read deployment logs](/troubleshooting#read-diagnostic-pages).",
      },
    ],
  },
  {
    date: "2026-12-01",
    version: "0.1.92",
    changes: [
      {
        title: "Fewer steps to the first app",
        text: "Every new account gets a workspace automatically, and the agent opens a preview first. Free projects deploy straight to their public address. [Quickstart](/quickstart).",
      },
    ],
  },
  {
    date: "2026-11-29",
    version: "0.1.91",
    changes: [
      {
        title: "Clearer errors before a deployment",
        text: "Checks name the exact setting, file or SQL statement to fix, and ignore test files and everything in `.gitignore`. Database errors name the limit that was exceeded. [Troubleshooting](/troubleshooting).",
      },
      {
        title: "Tokens with fewer rights",
        text: "Create an API token that can only do what you list, for example `--permissions runtime:use` for local development. [Login and API tokens](/login-tokens).",
      },
      {
        title: "CommonJS and tsx",
        text: "The runtime, auth and SDK packages also load with `require()`. [Local development](/local-development).",
      },
    ],
  },
  {
    date: "2026-11-29",
    version: "0.1.90",
    changes: [
      {
        title: "Secret links last 24 hours",
        text: "A private link for entering a secret works for 24 hours instead of one, until its first save. [Runtime secrets](/secrets).",
      },
    ],
  },
  {
    date: "2026-11-29",
    version: "0.1.89",
    changes: [
      {
        title: "Larger server files",
        text: "A single server file can be up to 1 MiB, up from 256 KiB. The error names the file when it is larger. [Limits](/limits).",
      },
      {
        title: "Audio and video play without setup",
        text: "Media from your own address works by default. The microphone stays off until you allow it. [Media and microphone](/browser-security#media-and-microphone).",
      },
    ],
  },
  {
    date: "2026-11-28",
    version: "0.1.87",
    changes: [
      {
        title: "Develop on your computer with the hosted services",
        text: "Your local app can use the project's database, files, mail, AI and jobs. `ohmyhost dev` sets it up. [Local development](/local-development).",
      },
    ],
  },
  {
    date: "2026-11-27",
    version: "0.1.86",
    changes: [
      {
        title: "Preview before you sign in",
        text: "A connected chat can show your app for 24 hours without an account, with a small temporary database. A link lets you keep it. [Preview drafts](/previews#loginless-preview-drafts).",
      },
    ],
  },
  {
    date: "2026-11-26",
    version: "0.1.85",
    changes: [
      {
        title: "Know the address before you deploy",
        text: "The project status shows the future Dev and Prod addresses, so you can set up sign-in callbacks and webhooks early. [Status](/status).",
      },
    ],
  },
  {
    date: "2026-11-26",
    version: "0.1.84",
    changes: [
      {
        title: "Run your own programs on files",
        text: "Paid workspaces can run a Linux program from their project on private files, for example to turn photos into a PDF. [Container jobs](/container-jobs).",
      },
    ],
  },
  {
    date: "2026-11-26",
    version: "0.1.83",
    changes: [
      {
        title: "Secret forms from the command line",
        text: "`ohmyhost secret form create` returns a private form for secret values, so they never pass through the chat. [Runtime secrets](/secrets).",
      },
      {
        title: "Let your DNS administrator connect the domain",
        text: "You can pass the private Cloudflare authorization link to whoever manages the domain. [Domains](/domains).",
      },
    ],
  },
  {
    date: "2026-11-25",
    version: "0.1.82",
    changes: [
      {
        title: "Password hashing for your own login",
        text: "Apps with their own accounts can hash and check passwords through the database connection. Existing Better Auth hashes keep working. [App-owned passwords](/application-auth#app-owned-password-hashing).",
      },
    ],
  },
  {
    date: "2026-11-24",
    version: "0.1.81",
    changes: [
      {
        title: "Replace functions and triggers",
        text: "A later migration can replace a function or trigger, and the plan lists it first. [Migrations](/migrations#replace-a-function-or-trigger).",
      },
    ],
  },
  {
    date: "2026-11-24",
    version: "0.1.80",
    changes: [
      {
        title: "Database changes from the chat",
        text: "Your agent can apply saved migrations to Dev or Prod and creates the database if there is none. [Migrations](/migrations).",
      },
      {
        title: "Large saves",
        text: "Saving many or large files to a managed project no longer fails. [Managed source](/sources).",
      },
    ],
  },
  {
    date: "2026-11-23",
    version: "0.1.79",
    changes: [
      {
        title: "Follow a deletion",
        text: "The status keeps answering while a project is being deleted. With many files that can take ten minutes. [Status](/status).",
      },
    ],
  },
  {
    date: "2026-11-23",
    version: "0.1.78",
    changes: [
      {
        title: "Previews last 24 hours",
        text: "After that, opening the preview gives you a new link. A preview that does not start says why and what to do. [Live previews](/previews#preview-lifetime).",
      },
    ],
  },
  {
    date: "2026-11-21",
    version: "0.1.72",
    changes: [
      {
        title: "Logins stay in containers",
        text: "The command line keeps its login in containers and cloud sessions. [Login and API tokens](/login-tokens).",
      },
    ],
  },
  {
    date: "2026-11-18",
    changes: [
      {
        title: "Next.js needs 16.4.5 or later",
        text: "Older versions have known security problems and are refused at the next deployment. Running sites stay online, but need a new deployment to be safe. [Next.js](/frameworks/nextjs#supported-versions-and-build).",
        update: {
          id: "nextjs-16-4-5",
          type: "required",
          appliesTo: { adapters: ["nextjs"], plannedBefore: "2026-11-19" },
          appliesWhen: "package.json or the lockfile names a Next.js version below 16.4.5.",
          nextStep:
            "Update next to 16.4.5 or later, run the package manager's install command, save the updated lockfile and deploy.",
          sayToUser:
            "Your app uses a Next.js version with known security problems, and the next deployment needs a newer one. Shall I update it?",
          docs: "frameworks/nextjs#supported-versions-and-build",
        },
      },
    ],
  },
  {
    date: "2026-11-16",
    version: "0.1.59",
    changes: [
      {
        title: "Realtime voice",
        text: "Apps can hold spoken conversations through the AI gateway. A session ends after five minutes at most. [Realtime voice](/ai#realtime-voice).",
      },
    ],
  },
  {
    date: "2026-11-15",
    version: "0.1.57",
    changes: [
      {
        title: "Start with Prod only",
        text: "Create a project without Dev and add Dev later on Paid. [Environments](/environments).",
      },
      {
        title: "PDFs from HTML",
        text: "Paid apps can turn their own HTML into a PDF on the server. [Render HTML as PDF](/browser-pdf).",
      },
      {
        title: "Refresh Next.js pages on demand",
        text: "Next.js apps can opt in to `revalidatePath` at request time. [Next.js](/frameworks/nextjs#opt-into-request-time-revalidatepath).",
      },
    ],
  },
  {
    date: "2026-11-14",
    version: "0.1.56",
    changes: [
      {
        title: "Manage connected apps and keys",
        text: "Owners can review and disconnect connected chat clients, disconnect GitHub, and replace AI, mail, storage or login keys. [Login and API tokens](/login-tokens).",
      },
    ],
  },
  {
    date: "2026-11-14",
    version: "0.1.55",
    changes: [
      {
        title: "Domains need proof of ownership",
        text: "A custom domain is served only after its `_omh-project` TXT record is verified. [Domains](/domains).",
      },
      {
        title: "Separate download link for exports",
        text: "Request a signed 24-hour link once your database export is ready. [Export your database](/backups).",
      },
    ],
  },
  {
    date: "2026-11-03",
    version: "0.1.48",
    changes: [
      {
        title: "AI calls without a recorded cost",
        text: "Chat and Responses calls use a cost of USD 0.01 when the provider reports none. A reported cost always wins. [AI billing](/ai#credits-and-budgets).",
      },
    ],
  },
  {
    date: "2026-11-03",
    version: "0.1.47",
    changes: [
      {
        title: "AI in your app",
        text: "Paid apps can use chat, image, speech and text recognition models without a provider account of their own. [Build AI features](/ai).",
      },
    ],
  },
  {
    date: "2026-11-01",
    version: "0.1.46",
    changes: [
      {
        title: "Create a table with one command",
        text: "`ohmyhost database table create` adds a table without a migration file. [Create a table](/database#create-a-table).",
      },
    ],
  },
  {
    date: "2026-11-01",
    version: "0.1.45",
    changes: [
      {
        title: "React to changed rows",
        text: "A table watch sends a signed webhook for each new, changed or deleted row, with the columns you choose. [Table watches](/database#table-watches).",
        update: {
          id: "table-watches",
          type: "useful",
          appliesTo: { database: true },
          appliesWhen:
            "The app checks its own tables again and again for changes, or another service has to learn about new or changed rows.",
          nextStep:
            "Create a watch for the table and the columns the receiver needs (ohmyhost database watch create), and verify the webhook signature in the receiver.",
          sayToUser:
            "Your app can be notified when rows change instead of checking for changes all the time. Shall I set that up?",
          docs: "database#table-watches",
        },
      },
    ],
  },
  {
    date: "2026-10-31",
    version: "0.1.44",
    changes: [
      {
        title: "Scheduled SQL without its own price",
        text: "A run costs only the time its database is awake. Schedules stop when the project reaches its Stop budget. [Schedules](/database#webhooks-schedules-and-executions).",
      },
    ],
  },
  {
    date: "2026-10-31",
    version: "0.1.43",
    changes: [
      {
        title: "Shorter credit balance",
        text: "The balance no longer lists meters and prices. Clients older than 0.1.43 cannot read it. [Usage](/usage).",
      },
    ],
  },
  {
    date: "2026-10-31",
    version: "0.1.42",
    changes: [
      {
        title: "Database webhooks and schedules",
        text: "Get a signed webhook when a database starts, sleeps or changes, and run SQL on a schedule. [Webhooks and schedules](/database#webhooks-schedules-and-executions).",
      },
    ],
  },
  {
    date: "2026-10-30",
    version: "0.1.41",
    changes: [
      {
        title: "Bought credits don't expire",
        text: "Top-up, bonus and referral credits stay, also after a move to Free. Monthly credits still end with their month and are used first. [Billing](/billing).",
      },
      {
        title: "One credit account per workspace",
        text: "All projects share it, and the usage report covers the last 14 days. [Usage](/usage).",
      },
      {
        title: "Databases run on PGCF",
        text: "Customer databases run on our open source PostgreSQL platform. [Postgres](/database).",
      },
    ],
  },
  {
    date: "2026-10-26",
    version: "0.1.39",
    changes: [
      {
        title: "Connect with psql",
        text: "Open a time-limited connection to your database with standard PostgreSQL tools. [Connect with psql](/database#connect-with-psql-or-a-sql-client).",
      },
    ],
  },
  {
    date: "2026-10-17",
    version: "0.1.35",
    changes: [
      {
        title: "Astro",
        text: "Deploy static and server-rendered Astro sites. [Astro](/frameworks/astro).",
      },
    ],
  },
  {
    date: "2026-10-16",
    version: "0.1.34",
    changes: [
      {
        title: "See which account you use",
        text: "`ohmyhost whoami` and the connected chat show the account's email and workspace names. [Check the current account](/login-tokens#check-the-current-account).",
      },
    ],
  },
  {
    date: "2026-10-10",
    version: "0.1.33",
    changes: [
      {
        title: "Next.js 16.4 with Cache Components",
        text: "Next.js apps can use Cache Components. [Cache Components](/frameworks/nextjs#cache-components).",
      },
    ],
  },
  {
    date: "2026-10-09",
    version: "0.1.30",
    changes: [
      {
        title: "Row-level security",
        text: "Let PostgreSQL decide which rows each user of your app may read and change. You turn it on per table. [Row-level security](/row-level-security).",
        update: {
          id: "row-level-security",
          type: "useful",
          appliesTo: { database: true },
          appliesWhen:
            "The app keeps data of several customers, teams or users in the same tables and separates them only in its own code.",
          nextStep:
            "Read the guide first. Add policies and enforcement in new migrations and pass the verified user through database.withRls(). Test on Dev before Prod.",
          sayToUser:
            "Your database can now make sure that each user only reaches their own data, in addition to the checks in your app. Shall I plan that?",
          docs: "row-level-security",
        },
      },
    ],
  },
  {
    date: "2026-09-28",
    version: "0.1.24",
    changes: [
      {
        title: "Share or separate Dev and Prod data",
        text: "Change later whether Dev uses its own database or the live one. No records are copied. [Data assignments](/environments#change-data-assignments).",
      },
    ],
  },
  {
    date: "2026-09-16",
    changes: [
      {
        title: "Open sign-up",
        text: "Everyone can create an account, without an invitation or waiting list. [Quickstart](/quickstart).",
      },
    ],
  },
];
