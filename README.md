# 💼 PortfolioPulse — Automated Job Outreach & Application Tracker

**PortfolioPulse** is an automated cold email outreach, candidate lead management, and job application tracking platform tailored for **Manitharun Reddy** (Full-Stack Software Engineer, 4 Years Experience).

It connects curated job leads with an anti-spam Gmail SMTP transmission engine, automatic PDF resume attachment, dynamic 3-way cover letter personalization, and an external master Excel tracking sheet.

---

## 📁 Project Structure & File Guide

Below is the complete dictionary of every file in the project, explaining **what it is** and **why we use it**:

### Root Directory
| File | What It Is | Why We Use It |
| :--- | :--- | :--- |
| [`Job_Applications_Tracker.xlsx`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/Job_Applications_Tracker.xlsx) | **Master Excel Application Tracker** | The primary spreadsheet tracking all applied jobs outside the code. Auto-updated every time an email is dispatched. Displays Serial No, Date, Company, Role, Recipient Email, Status (`SENT`), and Gmail `Message ID`. |
| [`manitharunreddy_resume_full_stack_developer.pdf`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/manitharunreddy_resume_full_stack_developer.pdf) | **Official Candidate PDF Resume** | Your single-page, ATS-optimized resume. The mailer automatically verifies and attaches this file to every outreach email. |
| [`README.md`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/README.md) | **Master Documentation** | High-level overview of how the pipeline works, project structure, commands, and Mode 1 guide link. |
| [`README_MODE_1.md`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/README_MODE_1.md) | **Mode 1 Guide** | Send queued emails from `pending_manual.json` with 60s pacing and Excel tracking. |

### `automatic_mailer/` Directory
| File | What It Is | Why We Use It |
| :--- | :--- | :--- |
| [`send_jobs.js`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/send_jobs.js) | **Unified Mailer CLI Engine** | The core application script. Parses leads, personalizes emails, attaches your PDF resume, enforces anti-spam jitter delays, dispatches emails via Gmail SMTP, removes sent leads from pending, and updates the tracker. |
| [`excel_tracker.js`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/excel_tracker.js) | **Excel Synchronization Module** | Reads `sent_history.json` and safely appends new entries to `Job_Applications_Tracker.xlsx` without overwriting or losing previous rows. |
| [`pending_manual.json`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/pending_manual.json) | **Manual Leads Queue** | Dedicated staging file for leads you paste into the chat or add via CLI. When sent, leads are automatically removed from this file. |
| [`pending_auto_sourced.json`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/pending_auto_sourced.json) | **Auto-Sourced Backlog Queue** | Pre-seeded with 940 verified, uncontacted company leads. Serves as your persistent pool for scheduled or bulk daily outreach. |
| [`sent_history.json`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/sent_history.json) | **Sent History & Duplicate Guard** | Machine-readable log of dispatched emails. The mailer checks this file before drafting to guarantee you never contact the same recruiter twice. |
| [`.env`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/.env) | **Environment Configuration & Secrets** | Stores sensitive credentials: `SENDER_EMAIL` (`manitharunreddy@gmail.com`) and `GMAIL_APP_PASSWORD`. Never commit this to public version control. |
| [`.env.example`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/.env.example) | **Credentials Template** | A safe boilerplate showing which environment variables are required. |
| [`ats_autofill_bookmarklet.js`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/ats_autofill_bookmarklet.js) | **1-Click Browser ATS Form Filler** | A JavaScript bookmarklet for Google Chrome / Edge. Click it on any job application portal (Workday, Greenhouse, Lever, SmartRecruiters) to instantly autofill your name, email, phone, notice period, and portfolio links. |
| [`resume.txt`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/resume.txt) | **Candidate Profile Plain Text** | Plain-text transcription of your skills, employment at Young Minds Technology Solutions, and education. Used for quick LLM ingestion and reference. |
| [`package.json`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/package.json) | **Dependencies & NPM Scripts** | Defines project dependencies (`nodemailer`, `xlsx`, `dotenv`, `mammoth`) and shortcuts for manual/auto preview and send commands. |
| [`.agents/rules/relocation_and_mailer_rules.md`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/.agents/rules/relocation_and_mailer_rules.md) | **Candidate & Mailer Business Rules** | System prompt rules enforcing candidate truths: 4 years experience, Hyderabad location, immediate joiner (0-5 days), zero emojis, and dual MIME format. |

---

## ⚡ Quick Start & Commands

Navigate to `automatic_mailer` to run commands:
```powershell
cd automatic_mailer
```

### 1. Manual Leads (Pasted by You)
Whenever you paste recruiter text into the chat, it gets added to `pending_manual.json`.
```powershell
# Preview email drafts (100% safe — generates preview, no emails sent)
npm run dry-run:manual

# Dispatch live emails (auto-removes sent leads from pending, appends to Excel)
npm run send:manual
```

### 2. Auto-Sourced Leads (940 Leads Backlog)
```powershell
# Preview drafts from pending_auto_sourced.json
npm run dry-run:auto

# Dispatch live emails for auto-sourced leads
npm run send:auto
```

### 3. Quick Single Lead via Terminal
```powershell
# Format: "Company Name | HR Email | Role | Location"
node send_jobs.js --add "Acme Corp | hr@acme.com | Full-Stack Developer | Hyderabad" --dry-run
node send_jobs.js --add "Acme Corp | hr@acme.com | Full-Stack Developer | Hyderabad" --send
```

### 4. View Dispatched History & Re-Sync Excel
```powershell
# View dispatched applications summary in console
npm run history

# Verify / re-sync Job_Applications_Tracker.xlsx
npm run sync-excel
```

---

## 🧠 Dynamic 3-Way Email Personalization

The engine automatically analyzes the job title and dynamically tailors the pitch:

1. **Full-Stack Developer Roles**:
   - Highlights end-to-end web architecture, React frontend + Node.js/Express backend, SQLite/PostgreSQL/MySQL, Electron.js, and bidirectional WebSockets.
2. **Frontend / React Developer Roles**:
   - Highlights component design, TypeScript, React Hooks, Context API, Tailwind CSS, offline POS cashier modules, and responsive admin portals.
3. **Backend / Node.js Developer Roles**:
   - Highlights Node.js microservices, Express.js REST APIs, database-per-tenant multi-tenancy (*RetailSoft*), and government procurement systems (*TGFSL*).

### Universal Deliverability Standards:
- **0 Emojis & 0 Checkmarks**: Prevents email provider spam classification.
- **ASCII Clean Hyphens**: Uses clean `0-5 days` formatting (no unicode character corruption).
- **Dual MIME Structure**: Sends both semantic HTML and clean plain-text fallback.
- **1-Minute Pacing Delay:** 60-second (`1m`) interval between consecutive emails to protect Gmail sender reputation (overridable via `--delay <sec>`).
- **Courtesy Notice**: Includes an opt-out footer so recruiters do not click "Report Spam".

---

## 🔗 Live Recruiter Lead Sourcing (Past 24 Hours)

Use these pre-filtered LinkedIn search queries to find active recruiter and HR posts:

- [LinkedIn: Full-Stack Developer Hiring Posts (Past 24h)](https://www.linkedin.com/search/results/content/?datePosted=%22past-24h%22&keywords=%28%22full%20stack%22%20OR%20%22fullstack%22%29%20AND%20%28%22hiring%22%20OR%20%22urgent%20requirement%22%29%20AND%20%28%22email%22%20OR%20%22share%20resume%22%29%20India&origin=GLOBAL_SEARCH_HEADER&sortBy=%22date_posted%22)
- [LinkedIn: React Developer Hiring Posts (Past 24h)](https://www.linkedin.com/search/results/content/?datePosted=%22past-24h%22&keywords=%28%22react%22%20OR%20%22frontend%22%29%20AND%20%28%22hiring%22%20OR%20%22opening%22%29%20AND%20%28%22send%20cv%22%20OR%20%22share%20profile%22%29%20India&origin=GLOBAL_SEARCH_HEADER&sortBy=%22date_posted%22)
- [LinkedIn: Node.js Developer Hiring Posts (Past 24h)](https://www.linkedin.com/search/results/content/?datePosted=%22past-24h%22&keywords=%28%22nodejs%22%20OR%20%22backend%22%29%20AND%20%28%22immediate%20joiner%22%20OR%20%22urgent%22%29%20AND%20%22email%22%20India&origin=GLOBAL_SEARCH_HEADER&sortBy=%22date_posted%22)

Whenever you find recruiter posts, copy-paste the text directly into the chat and I will extract the leads and place them into [`pending_manual.json`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/pending_manual.json).

---

## 🎯 Active Mode

| Mode | Purpose | Guide File |
| :--- | :--- | :--- |
| **Mode 1** | Send queued emails from `pending_manual.json` (`60s` spacing + `Job_Applications_Tracker.xlsx` sync) | [`README_MODE_1.md`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/README_MODE_1.md) |

---

## 👤 Active Candidate Profile Reference

- **Candidate:** Manitharun Reddy Thallapureddy (Manitharun Reddy)
- **Role:** Full-Stack Software Engineer (4 Years Experience at *Young Minds Technology Solutions Pvt. Ltd.*, 27 Oct 2022 – 31 Oct 2026)
- **Location:** Hyderabad, Telangana, India (Immediate Joiner, `0-5 days`)
- **Contact:** +91 9912939402 | `manitharunreddy@gmail.com`
- **Portfolio:** [manitharunreddy.in](https://manitharunreddy.in)
- **GitHub:** [github.com/manitharunreddy](https://github.com/manitharunreddy)
- **LinkedIn:** [linkedin.com/in/manitharunreddy](https://linkedin.com/in/manitharunreddy)
- **Attachment:** `manitharunreddy_resume_full_stack_developer.pdf`


Execute PortfolioPulse Mode 1 strictly following
README_MODE_1.md.

Apply every filtering rule independently to each vacancy.
Expand relevant recruitment posts before classification.
Report rejection reasons and filtering statistics.

Do not send emails or submit applications.