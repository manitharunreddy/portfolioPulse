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
| [`README.md`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/README.md) | **Single Master Documentation** | The sole documentation for the entire project, explaining how the pipeline works, all commands, and file roles. |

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
- **Jitter Delays**: Natural 3–5s randomized interval between sends to protect Gmail sender reputation.
- **Courtesy Notice**: Includes an opt-out footer so recruiters do not click "Report Spam".

---

## 🔗 Live Recruiter Lead Sourcing (Past 24 Hours)

Use these pre-filtered LinkedIn search queries to find active recruiter and HR posts:

- [LinkedIn: Full-Stack Developer Hiring Posts (Past 24h)](https://www.linkedin.com/search/results/content/?datePosted=%22past-24h%22&keywords=%28%22full%20stack%22%20OR%20%22fullstack%22%29%20AND%20%28%22hiring%22%20OR%20%22urgent%20requirement%22%29%20AND%20%28%22email%22%20OR%20%22share%20resume%22%29%20India&origin=GLOBAL_SEARCH_HEADER&sortBy=%22date_posted%22)
- [LinkedIn: React Developer Hiring Posts (Past 24h)](https://www.linkedin.com/search/results/content/?datePosted=%22past-24h%22&keywords=%28%22react%22%20OR%20%22frontend%22%29%20AND%20%28%22hiring%22%20OR%20%22opening%22%29%20AND%20%28%22send%20cv%22%20OR%20%22share%20profile%22%29%20India&origin=GLOBAL_SEARCH_HEADER&sortBy=%22date_posted%22)
- [LinkedIn: Node.js Developer Hiring Posts (Past 24h)](https://www.linkedin.com/search/results/content/?datePosted=%22past-24h%22&keywords=%28%22nodejs%22%20OR%20%22backend%22%29%20AND%20%28%22immediate%20joiner%22%20OR%20%22urgent%22%29%20AND%20%22email%22%20India&origin=GLOBAL_SEARCH_HEADER&sortBy=%22date_posted%22)

Whenever you find recruiter posts, copy-paste the text directly into the chat and I will extract the leads and place them into [`pending_manual.json`](file:///c:/Users/manit/OneDrive/Desktop/Projects/PortfolioPulse/automatic_mailer/pending_manual.json).

---

## 🎯 Modes & Copy-Paste Prompts

Copy any prompt below and paste it directly into chat whenever you want to run that mode:

### Mode 1: Unified Browser Sourcing + Walk-In Segregation (LinkedIn & Naukri → `pending_manual.json` + `Hyderabad_Walkins_Tracker.xlsx`)
*Does both jobs in **one single Chrome pass** across LinkedIn and Naukri: **normal email leads** go into `pending_manual.json` (ready to email), while **Hyderabad walk-in drives (next 7 days)** are segregated out into `Hyderabad_Walkins_Tracker.xlsx` with zero emails sent to walk-ins so you can manually plan attending in person.*

```text
Open Chrome via the browser agent and do one combined sourcing pass across LinkedIn (hiring posts from past 24h / past week) and Naukri (developer jobs + Hyderabad walk-in filter).

Strict Candidate Filters (Apply to Both):
- Roles: Full-Stack Developer, Frontend Developer, Backend Developer, React.js Developer, Node.js Developer, MERN Stack Developer, TypeScript / Web / Software Engineer.
- Experience Match: 2 to 5 years (my experience is 4 years; exclude fresher-only drives, 6+ yrs minimum, Architect, and pure Java / .NET / C# / PHP / mobile-only roles).

Segregate Leads into 2 Buckets (Do NOT mix them):

1. BUCKET A — Email Outreach Leads -> `automatic_mailer/pending_manual.json`
   - Include ONLY non-walk-in roles with direct HR/recruiter/company email IDs.
   - Location: Pan-India & Remote EXCEPT Delhi, New Delhi, Noida, Gurgaon/Gurugram, and NCR.
   - Deduplicate against Job_Applications_Tracker.xlsx, sent_history.json, and pending_auto_sourced.json; keep 1 primary recruiter per company.
   - Save (`company`, `email`, `role`, `location`, `recruiterName`, `jobLink`, `source`) into `automatic_mailer/pending_manual.json` and run `npm run dry-run:manual`.

2. BUCKET B — Hyderabad Walk-In Drives (Next 7 Days) -> `Hyderabad_Walkins_Tracker.xlsx`
   - Segregate ALL Hyderabad walk-in drives happening in the next 7 days OUT of the email queue (do NOT put walk-in drives into `pending_manual.json` and do NOT email them).
   - Location: Hyderabad only (HITEC City, Madhapur, Gachibowli, Kondapur, Financial District, Begumpet, Uppal, etc.).
   - Collect all attendance details: Drive Date & Day, Reporting Time / Slot, Company Name, Role, Experience & Skills, Full Venue Address & Landmark (plus Google Maps link if shown), HR Contact Name, HR Email / Phone, Pre-Registration Requirement/Link (Direct Walk-in vs Must Register Online), Documents/Items to Carry (printed resumes, govt ID proof, passport photos, laptop if coding test), and Source URL.
   - Append unique upcoming drives (avoiding duplicates) into `Hyderabad_Walkins_Tracker.xlsx` at project root sorted chronologically by Drive Date.

Do NOT send any emails yet—present both summaries (Bucket A ready-to-email count + Bucket B Hyderabad Walk-In schedule table) and wait for my confirmation.
```

> **Note for Chrome Connection:** Make sure Google Chrome is open, signed in to LinkedIn & Naukri, and Remote Debugging is enabled at `chrome://inspect/#remote-debugging`.

---

### Mode 2: Send Queued Emails (`pending_manual.json` → Gmail + `Job_Applications_Tracker.xlsx`)
*Dispatches only the non-walk-in email leads staged by Mode 1, clears `pending_manual.json`, and logs every sent mail to `Job_Applications_Tracker.xlsx`.*

```text
Send all emails currently staged in automatic_mailer/pending_manual.json with my PDF resume attached. Verify each sent lead is removed from pending_manual.json and appended to Job_Applications_Tracker.xlsx and sent_history.json, then show me the final count.
```

---

### Mode 3: Quick Test Email Mode (`dev.manitharunreddy@gmail.com`)
*Sends a single test application to your secondary email to verify formatting, links, and PDF attachment.*

```text
Send a test Full-Stack Developer outreach email to dev.manitharunreddy@gmail.com using send_jobs.js and confirm the subject, attachment, and tracker update.
```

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
