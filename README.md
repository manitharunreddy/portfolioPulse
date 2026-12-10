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

### Mode 1: Browser Sourcing Mode (LinkedIn & Naukri → `pending_manual.json`)
*Opens Chrome, scans live LinkedIn hiring posts and Naukri job listings with recruiter/HR emails, filters for your 4-year JS/React/Node/Full-Stack profile across Pan-India (excluding Delhi/NCR), deduplicates against your tracker, saves into `pending_manual.json`, and runs a dry-run preview without sending.*

```text
Open Chrome via the browser agent and grab live job leads with direct HR/recruiter/company email IDs from both LinkedIn (hiring posts from past 24h / past week) and Naukri.

Strict Filters:
- Roles: Full-Stack Developer, Frontend Developer, Backend Developer, React.js Developer, Node.js Developer, MERN Stack Developer, TypeScript / Web / Software Engineer.
- Experience Match: 2 to 5 years (my experience is 4 years; exclude 6+ yrs minimum, Architect, and pure Java / .NET / C# / PHP / mobile-only roles).
- Location: Pan-India & Remote EXCEPT Delhi, New Delhi, Noida, Gurgaon/Gurugram, and NCR.
- Deduplication: Check against Job_Applications_Tracker.xlsx, sent_history.json, and pending_auto_sourced.json so no already-contacted email is repeated, and keep 1 primary recruiter per company.

Save all clean, unique leads (company, email, role, location, recruiterName, jobLink, source) into automatic_mailer/pending_manual.json and run `npm run dry-run:manual` to verify. Do NOT send any emails yet—wait for my confirmation.
```

> **Note for Chrome Connection:** Make sure Google Chrome is open, signed in to LinkedIn & Naukri, and Remote Debugging is enabled at `chrome://inspect/#remote-debugging`.

---

### Mode 2: Manual Paste Mode (Chat Text → `pending_manual.json`)
*Use this when you already copied job posts or recruiter emails yourself.*

```text
Extract company name, HR/recruiter email, posted role, location, and recruiter name from the text below. Skip duplicates already in Job_Applications_Tracker.xlsx or sent_history.json, append the clean leads into automatic_mailer/pending_manual.json, and run `npm run dry-run:manual` to verify without sending any emails:

[PASTE LINKEDIN POSTS / EMAILS HERE]
```

---

### Mode 3: Send Manual Queue Mode (`pending_manual.json` → Gmail + Excel Tracker)
*Sends all staged leads from `pending_manual.json`, removes each sent lead from the pending file, and appends all records to `Job_Applications_Tracker.xlsx`.*

```text
Send all emails currently staged in automatic_mailer/pending_manual.json with my PDF resume attached. Verify each sent lead is removed from pending_manual.json and appended to Job_Applications_Tracker.xlsx and sent_history.json, then show me the final count.
```

---

### Mode 4: Auto-Sourced Batch Send Mode (`pending_auto_sourced.json` → Gmail + Excel Tracker)
*Safely sends a controlled daily batch (e.g., 30–50 emails) from your 940-lead auto-sourced backlog to protect Gmail deliverability.*

```text
Preview the next 30 leads from automatic_mailer/pending_auto_sourced.json (verify zero duplicates against Job_Applications_Tracker.xlsx and sent_history.json). After verification, send this batch of 30 emails, remove the sent leads from pending_auto_sourced.json, and update Job_Applications_Tracker.xlsx.
```

---

### Mode 5: Quick Test Email Mode (`dev.manitharunreddy@gmail.com`)
*Sends a single test application to your secondary email to verify formatting, links, and PDF attachment.*

```text
Send a test Full-Stack Developer outreach email to dev.manitharunreddy@gmail.com using send_jobs.js and confirm the subject, attachment, and tracker update.
```

---

### Mode 6: Hyderabad Walk-In Drives Mode (Next 7 Days → `Hyderabad_Walkins_Tracker.xlsx`)
*Opens Chrome, searches Naukri (Walk-in filter) and LinkedIn posts for upcoming walk-in interview drives in Hyderabad over the next 7 days, and saves all venue, timing, contact, and preparation details into a separate Excel sheet (`Hyderabad_Walkins_Tracker.xlsx`).*

```text
Open Chrome via the browser agent and search Naukri (Walk-in jobs in Hyderabad) and LinkedIn (Hyderabad walk-in hiring posts from the past 7 days) for all upcoming walk-in interview drives happening over the next 1 week (next 7 days from today).

Strict Filters:
- Location: Hyderabad only (HITEC City, Madhapur, Gachibowli, Kondapur, Financial District, Begumpet, Uppal, etc.).
- Roles: Full-Stack Developer, Frontend Developer, Backend Developer, React.js Developer, Node.js Developer, MERN Stack, TypeScript, Web / Software Engineer.
- Experience Match: 2 to 6 years (my experience is 4 years; exclude fresher-only drives and 7+ yrs minimum / pure Java / .NET / PHP / non-tech BPO drives).
- Date Window: Strictly walk-ins scheduled within the next 7 days from today (ignore expired dates).

For each verified walk-in drive, collect ALL details needed to attend:
1. Drive Date(s) & Day
2. Reporting Time / Interview Slot
3. Company Name
4. Role / Job Title
5. Experience Required & Key Skills
6. Full Venue Address & Nearest Landmark / Area (plus Google Maps link if available)
7. HR / Contact Person Name
8. HR Email / Contact Phone
9. Pre-Registration Link / Requirement (Direct Walk-in vs Must Register / Apply Online First)
10. Documents & Items to Carry (printed resumes, govt ID proof, passport photos, laptop if coding test, etc.)
11. Source (Naukri / LinkedIn) & Direct Post URL

Save and append all unique upcoming drives (avoiding duplicates) into a separate Excel workbook at the project root: `Hyderabad_Walkins_Tracker.xlsx` (using `automatic_mailer/node_modules/xlsx`, cleanly formatted with auto column widths and sorted by Drive Date). Show me a summary table of all upcoming Hyderabad walk-ins sorted chronologically.
```

> **Note:** `Hyderabad_Walkins_Tracker.xlsx` is completely separate from `Job_Applications_Tracker.xlsx` and does not send any emails.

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
