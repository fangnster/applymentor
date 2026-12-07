# Optional local connections

Run one local server worker on the same computer as the browser. Keep it bound to loopback. Anyone who can use the local API can act through connected accounts. Use a trusted, single-user machine. The static demo has no integration backend.

Gmail, Calendar and browser assistance start **off**, even with credentials present. Enable each one separately in Connections. Enabling alone sends nothing. Disabling blocks new operations, invalidates reviews and unfinished sign-ins, and requests closure of an assisted window. It cannot recall information already transmitted or stop every in-flight request. Disconnect separately to remove credentials. Clearing local data resets these switches.

## Google setup

1. In your own Google Cloud project, enable the Gmail API, the Calendar API, or both. Configure the OAuth consent screen and add your Google account as a test user if the app is in testing.
2. Create a **Desktop app** OAuth client. Pass its client ID and secret to the local server through `APPLYTRELLIS_GOOGLE_CLIENT_ID` and `APPLYTRELLIS_GOOGLE_CLIENT_SECRET`. Keep credentials out of source control. Restart the server after changing its environment.
3. The desktop loopback callback is `http://127.0.0.1:8765/api/v1/connections/callback`. Set `APPLYTRELLIS_GOOGLE_PORT` if your backend uses another port. Disable access logging to keep authorization codes out of logs.
4. In Connections, connect one service, open the authorization link, check the account and scopes, grant access, then return and refresh. Repeat for the other service if needed. Reconnect if testing credentials expire. A new authorization replaces any unfinished authorization.

### Gmail

Gmail requests `gmail.readonly` and `gmail.compose`. The read grant covers the mailbox. A manual search such as `from:example.org newer_than:30d` fetches up to 15 candidate headers and thread identifiers. Subject labels are guesses. Search alone leaves the workspace unchanged. Confirm each relevant message against the selected job to save its metadata, append a timeline entry and pause follow-up reminders. Linking alone leaves the stage unchanged. A separate local check of a confirmed subject can suggest screening, assessment, interview, offer or rejection. Check the sender, job and date before confirming a change. This writes a timeline entry. Receipts require a separate submission record. Older messages, ambiguous wording and closed outcomes need manual review. No AI tokens or background polling are involved. You can also paste one current sentence under Track stage without connecting a mailbox. The temporary excerpt is excluded from workspace storage. Review older automatically matched headers again before replying. Unlinking leaves timeline entries and the reminder pause in place. Resume reminders from the job when appropriate.

**Read body** asks separately for each fetch. Google returns the full message, which may include inline data. The app displays up to 50,000 characters of inline plain text temporarily. It skips HTML rendering and separate attachment downloads. Some encodings, long messages and HTML-only mail need Gmail. Message bodies fetched here are excluded from workspace storage. Linked headers, thread identifiers and timeline entries can appear in exports. Clear links before changing accounts.

Compose accepts one recipient and an optional PDF up to 5 MiB. Review the recipient, message and attachment fingerprint. A reply uses the original subject, Gmail thread ID, Message-ID and References chain. Check the proposed Reply-To address. Missing or unsupported headers can prevent threading. Use Gmail directly in that case. Sending leaves existing drafts intact. Check Sent and Drafts manually after an uncertain outcome.

### Interviews and Calendar

Save multiple named rounds on a job without connecting Google. Use an IANA zone and elapsed minutes. Enter UTC for ambiguous or nonexistent daylight-saving wall times. Each round has a stable ICS identifier across edits. Import behavior depends on the calendar client. A legacy local time becomes a 45-minute round. Check any previous Google event ID manually with **Link existing event** because an older local time may describe a different meeting.

Calendar requests `calendar.freebusy` and `calendar.events.owned` on the primary calendar. Availability is a snapshot. New events inherit visibility and have no guests. Moving or canceling a linked event requests guest notifications. Review the event, times and guests before approving. Manage recurring, shared or all-day events in Google. Successful changes update the local round. Cancellation removes it. Unlinking keeps both copies and allows independent local edits. Job stage changes after cancellation remain manual.

Sync is user-initiated. **Check Google event** compares the stored version and times and offers to adopt remote details or remove a missing round after verification. A changed version blocks a move or cancellation. Google also checks the reviewed version on write. Use the same account throughout. Missing or inaccessible events may indicate the wrong account.

### Reviews and recovery

Each draft, send, create, move or cancellation requires fresh approval. A single-use review expires after five minutes and binds the exact payload. The local server keeps request hashes, timestamps, status and returned identifiers until local data is cleared. Repeating an identical attempt needs extra confirmation. Changed inputs can still produce duplicates.

Keep the page open until workspace saving finishes. Google and local saves are separate. After a timeout, navigation, conflict or failed save, inspect the latest operation in Connections and verify Google before retrying. There is no automatic retry. For a calendar write, keep the original round and use **Check Google event**. Creation uses an ID derived from the job and round so the same check can recover a lost creation response. Verify the account before accepting removal. Recovery can restore the current meeting details, but may leave gaps in the timeline.

### Local storage and removal

OAuth uses PKCE and a single-use state value. By default the Python keyring package uses macOS Keychain, Windows Credential Manager or Linux Secret Service. Unlock your desktop credential store before connecting. On Linux, run inside a desktop session with a working Secret Service. Authorization fails if secure storage is unavailable. The workspace directory identifies the keyring entry. Disconnect before moving or deleting that directory.

On a trusted POSIX machine without a supported credential store, explicitly set `APPLYTRELLIS_TOKEN_STORAGE=file` before starting the server to permit **plaintext** token files under `$APPLYTRELLIS_HOME/connections` (default `~/.applytrellis/connections`). Directory permissions are 0700 and files are 0600. Use a private local filesystem and protect the machine and backups with disk encryption. There is no automatic downgrade. Disconnect before switching storage modes. If upgrading from file storage, disconnect and reconnect to use the OS store.

Tokens stay outside workspace exports. Disconnect removes that local token. To revoke the grant, remove the app from your Google Account's third-party connections too. Disconnecting leaves synced headers and remote drafts, messages and events intact.

## Assisted applications

Install the optional Python dependency in the server environment and its browser.

```sh
python -m pip install playwright
python -m playwright install chromium
```

A graphical desktop is required. Select a job, open form assistance, verify the direct posting URL and review the fields before continuing. The site can collect values immediately. Supported hosts are jobs.lever.co, jobs.eu.lever.co, boards.greenhouse.io, job-boards.greenhouse.io and job-boards.eu.greenhouse.io. Lever opens the posting's application path.

One temporary Chromium window stays open while the server runs. The helper attempts empty, unambiguous name, email and location fields. Check name order and location suggestions. Optionally select a résumé PDF up to 5 MiB. Review the exact destination, fields, filename, byte count and SHA-256 fingerprint. A five-minute, single-use approval binds those values and the file bytes. Selecting a file on the site can transmit it immediately, even if you never submit.

The helper checks the posting URL before filling and again before selecting a file. It only targets one empty, enabled résumé file input with a recognized name or ID. It skips ambiguous or unsupported inputs. A selected file still needs verification in the browser. An interruption may occur after some details have reached the site. Handle any remaining attachments, custom questions, consent, sign-in and submission yourself. Close the window before opening another. Redirects, custom forms and embedded forms may need manual entry. The helper never clicks submit or marks a job applied.
