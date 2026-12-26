# PortfolioPulse — Mode 1

## Dispatch queued manual outreach emails

**Purpose:** Send only the leads currently staged in `automatic_mailer/pending_manual.json` via Gmail SMTP, attach the candidate PDF resume, enforce a **1-minute (60-second) pacing delay** between consecutive emails, remove sent leads from `pending_manual.json`, and synchronize every sent application into `sent_history.json` and `Job_Applications_Tracker.xlsx`.

## 1. Pre-flight checks

Run from the PortfolioPulse project root (commands execute inside `automatic_mailer/`):

1. Confirm `automatic_mailer/pending_manual.json` exists, is valid JSON, and contains the intended leads.
2. Confirm `manitharunreddy_resume_full_stack_developer.pdf` exists in the project root.
3. Do **not** print, read, or log `.env` or `GMAIL_APP_PASSWORD`.
4. Do **not** send leads from `pending_auto_sourced.json` in Mode 1.

## 2. Safe dry-run preview (optional before live send)

```powershell
cd automatic_mailer
npm run dry-run:manual
```

This generates `preview_emails.json` without connecting to SMTP or mutating `pending_manual.json`, `sent_history.json`, or `Job_Applications_Tracker.xlsx`. Delete `preview_emails.json` after reviewing if desired.

## 3. Live dispatch command

```powershell
cd automatic_mailer
npm run send:manual
```

Underlying script (`package.json`):

```text
node send_jobs.js --source manual --send
```

### Enforced runtime behavior

| Setting | Behavior |
|---|---|
| Source queue | `automatic_mailer/pending_manual.json` only |
| Attachment | `manitharunreddy_resume_full_stack_developer.pdf` |
| Pacing delay | `60s` (`1 minute`) between every consecutive email (`--delay <sec>` overrides if explicitly requested) |
| Duplicate guard | Checks `automatic_mailer/sent_history.json` before dispatching |
| Personalization | 3-way dynamic pitch (Full-Stack / Frontend-React / Backend-Node.js) with dual HTML + plain-text MIME |
| Formatting | Zero emojis, plain ASCII hyphens (`0-5 days`), opt-out footer |
| Queue cleanup | Sent leads are removed from `pending_manual.json` |
| Tracking | Appended to `automatic_mailer/sent_history.json` and `Job_Applications_Tracker.xlsx` |

> **Sandbox note:** If running inside an isolated shell without network access, SMTP verification fails with `ENOTFOUND smtp.gmail.com`. Re-run the exact send command with network access enabled.

## 4. Post-send verification

Verify exact counts after completion (do not dump full files into chat):

- `pending_manual.json` remaining lead count
- `sent_history.json` total record count
- `Job_Applications_Tracker.xlsx` total row count and latest `S.No`

If `Job_Applications_Tracker.xlsx` appears out of sync with `sent_history.json`, run:

```powershell
cd automatic_mailer
npm run sync-excel
```

## 5. Compact final report

Return only:

- Exit status (`SEND_EXIT=0` or error summary)
- Sent count (`Sent / Total`) and list of sent leads (`Company | Email | Role | S.No`)
- Attachment name and size
- Pacing delay and total duration
- Updated counts for `pending_manual.json`, `sent_history.json`, and `Job_Applications_Tracker.xlsx`
- Any failed or skipped recipients

## Launch prompt

```text
Execute PortfolioPulse Mode 1 using README_MODE_1.md. Send all emails currently staged in automatic_mailer/pending_manual.json with my PDF resume attached, waiting 1 minute (60 seconds) between every email. Verify each sent lead is removed from pending_manual.json and appended to Job_Applications_Tracker.xlsx and sent_history.json, then show me the final compact summary.
```
