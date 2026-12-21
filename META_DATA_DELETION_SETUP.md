# Meta domain verification and data deletion

## Deployment

Deploy the existing separate Vercel projects with Root Directories `frontend` and `backend` respectively. The frontend build includes the static `data-deletion.html`, its stylesheet and script, and the `/data-deletion` rewrite. The root directory is a local preview, not the production backend.

Existing backend `FRONTEND_URL`, `SESSION_SECRET`, `MONGODB_URI` and `MONGODB_DB` configuration is used; no new secrets are needed for this request register. The new actions are in the existing `/api/auth` function to preserve the 12-function limit. No automatic deletion or Meta callback is configured; select **Data deletion instructions URL**, not Data deletion callback URL.

1. Redeploy frontend and backend. Ensure the production domain is publicly accessible, without deployment protection requiring authentication.
2. Visit `https://aistudio.spworldtech.com/data-deletion` in a private browser window; it should show the public instructions without login. Test email link, creator request submission, and admin queue with a test account and database.
3. View the raw source at `https://aistudio.spworldtech.com/`. Confirm this tag is inside the original HTML head:
   `<meta name="facebook-domain-verification" content="g4qyiqqqeg24eejf9kbr4650whco2v" />`
4. In Meta App settings > Basic > User data deletion, choose Data deletion instructions URL and enter `https://aistudio.spworldtech.com/data-deletion`. Save.
5. In Meta Business Settings, select the domain for which Meta issued this tag and click Verify domain. Use the Sharing Debugger if necessary. If the requested domain is the apex `spworldtech.com` rather than `aistudio.spworldtech.com`, the tag must also appear on that domain's actual homepage; this ZIP only changes the AI Studio site.

## Operator workflow — required before claiming completion

The administrator signs in and opens the Data deletion link in the admin navigation. The public page conditionally displays pending requests for that administrator only. The backend stores verified Google subject, email, scope, creation time and reference in `studio_deletion_requests`. Duplicate pending requests for the same subject and scope return the same reference. Email-only requests must be handled by the operator separately.

For each request:

- Verify ownership of the account, Meta asset or content. For email requests, independently confirm the requester is authorized. Never request passwords or tokens. Follow up by email for exact account, media/job IDs or scope. Do not remove a shared operator-managed connection at a creator's request without verifying authorization.
- For account deletion, coordinate with the creator, suspend the account while processing, stop relevant queued/running jobs, reconcile any credit or payment records, and prevent concurrent sign-ins/writes during cleanup. Existing sessions are stateless and expire after eight hours; suspending a creator blocks commerce operations, not every route. Coordinate session expiry or revocation before irreversible deletion.
- Review `studio_users` by `_id` (Google subject), `studio_media_jobs`, `studio_payments`, `studio_ledger` and `studio_audit` by `owner`; remove eligible account data, uploads, job records, and worker files (`service-<job-id>.mp4`) only for the authorized subject. Preserve only necessary records where applicable and restrict access. Review logs and backups. Do not delete other users' data or global scheduled publishing jobs.
- For verified Meta requests, review operator-managed publishing configuration and relevant Meta data. Use the existing admin disconnect controls, remove corresponding credentials from deployment/worker configuration where applicable, revoke provider permissions, and review relevant job records and media. Coordinate with the worker so credentials are not restored. Published posts and provider-held data may require separate requests or deletion on the provider's platform.
- Notify the requester of the outcome and any retained data or limitations. Only then check the completion confirmation and remove the processed request from the queue. This deletes the request-register row, not the user's underlying data. Maintain minimal completion evidence separately as required, with appropriate access and retention controls.

The online register does not automatically email the operator or requester. The operator must regularly review the register and support inbox. This release does not automate data erasure, account tombstoning, provider revocation or backup purging. Do not represent a submitted request as completed. No live MongoDB or Meta verification has been attempted during local testing.

## Checks

- `npm --prefix frontend run build`
- `npm --prefix backend test`
- `npm test`

The existing Google sign-in callback in this source is `https://aistudio.spworldtech.com/api/oauth/google` (not the earlier illustrative backend callback URL). This is unchanged.
