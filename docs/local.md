# Run ApplyMentor locally

[Community overview](../README.md) · [Find jobs](seeker.md) · [Find talent](../README.md#find-talent) · [简体中文](setup.zh-CN.md)

Use Python 3.11+, Node.js 22.13+ and npm. Open `ApplyMentor.cmd` on Windows or `ApplyMentor.command` on macOS. You can also run `bash start.sh` on macOS or Linux. The first launch downloads the dependencies. Keep the terminal open and visit `http://127.0.0.1:8765/?lang=en`. Use Ctrl+C in the terminal to stop the service.

## Choose where to save your work

| Where your records live | Job search | Recruiting |
| --- | --- | --- |
| Current browser profile, as shown in the README | `#/web-seeker` | `#/web-recruit` |
| Local service data folder | `#/app` | `#/recruit` |

Append the route to the local address above. The launcher opens `#/start` and can resume the last workspace. For example, `http://127.0.0.1:8765/?lang=en#/web-seeker` opens **Find jobs** directly. If your list looks empty, check the route and browser profile before restoring anything. Browser exports are separate from the service data folder.

**Optional employer directory**. Run `python3 scripts/jobs.py` with Python 3.11+ and curl before building or starting. Repeat to refresh. The optional Bilibili and ByteDance feeds also need the project’s npm dependencies and Google Chrome. Other feeds work without Chrome. This writes public titles, locations, source labels, URLs and check dates to `public/employer-jobs.json`. The directory is excluded from Git and source archives. No user data or API key is required. Your local copy only refreshes when you run the command again. The check date may differ from the posting date.

For manual setup, create a virtual environment, install `requirements.txt`, then run `npm ci` and `npm run build`. Start the service in that Python environment.

```sh
python -m uvicorn server.main:app --host 127.0.0.1 --port 8765 --no-access-log --no-proxy-headers
```

Use one worker. Keep this service on loopback. It checks browser origins and hostnames, with a state-validated OAuth callback exception. Other processes and users on this machine may still call the API. There is no account login or database encryption. Use a trusted machine and disk encryption.

## Storage and deletion

The default data directory is `~/.applytrellis`. Set `APPLYTRELLIS_HOME` before starting to choose another private directory outside the repository. Stop the server before backing up this directory. Treat backups as sensitive.

All endpoints below use the prefix `/api/v1`.

- `GET /health` reports service availability and whether a model URL and name are configured.
- `GET /state` returns the saved JSON object or an empty object. `PUT /state` replaces the whole object. Every successful read, replacement and deletion returns an `ETag` header. Supply its exact value, including quotation marks, in `If-Match` on each replacement or deletion. Retain the new tag after every successful change. Missing tags return HTTP 428. Stale tags return HTTP 409 without changing the workspace. If two tabs conflict, copy or export unsaved edits, reload and reconcile them before saving.
- `DELETE /state` clears the saved workspace, schedules and local connection records. Close other tabs first to avoid stale writes. This does not revoke remote grants, remove browser storage, erase backups or delete previously exported files.
- `POST /import` accepts a multipart field named `file` up to 10 MB. PDF needs selectable text and at most 100 pages. DOCX, UTF-8 TXT and Markdown are supported. Review reading order and formatting after extraction.
- `POST /export` takes JSON fields `text` and `format` (pdf or docx). It creates a new text-based document. PDF uses standard Latin or Chinese fonts. Glyph support varies by viewer, especially for emoji. Use DOCX to adjust typography.

## Job sources and schedules

`POST /scan` accepts a source and query. For greenhouse, lever or ashby use a board slug or a standard board URL. For url use a public HTTPS job page. For arbeitnow or v2ex use latest. Built-in providers use fixed HTTPS hosts and reject redirects. Custom URLs require publicly routable DNS results at every redirect. A VPN or DNS proxy returning synthetic private addresses can block custom scans. In that case use a built-in provider or paste the description. The reader checks JobPosting structured data and falls back to page text. It cannot sign in, execute page scripts or bypass access restrictions. Review imported details. Each scan makes outbound requests and returns up to 500 jobs from one response, with descriptions capped at 30,000 characters each. Respect each source’s terms.

`POST /schedules` saves the same fields plus optional `intervalHours` (1–720, default 24). The server checks for due work every 30 seconds and runs sources sequentially. A new schedule is due immediately. Leave the server running for unattended checks. Overdue scans run once on restart. `GET /schedules` returns the latest successful jobs, last error and UTC timestamps for each schedule. Failed checks retry at the next interval. `DELETE /schedules/{id}` removes a schedule and its cached results. A request already underway may finish. Its result is discarded if the schedule was deleted while it ran. Scans never submit applications.

## Restore and scheduled results

Export workspace JSON before experimenting. Restore validates the document, requires the current revision and saves a local snapshot before replacing existing records. Finish or cancel AI batches first. Exports omit connections, scan schedules, provider credentials and AI history. A complete recovery also needs the private data directory and fresh authorization where necessary. Clear snapshots and external copies separately. Scheduled results enter a durable inbox. Pause, resume or run individual sources from the workspace.

## Optional model

Open AI settings in the local app to configure your endpoint, model, key storage and budgets. Read the [AI guide](ai.md) before testing. See [experimental connections](integrations.md) for separate permissions.
