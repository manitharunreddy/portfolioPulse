#!/usr/bin/env node

/**
 * ============================================================
 *  🚀 Automated Job Outreach Mailer & Tracker — send_jobs.js
 * ============================================================
 *  Features:
 *   • Multi-source job lead ingestion (.xlsx, .xls, .csv, .md, .docx, .json, CLI --add)
 *   • Automated Resume PDF attachment (manitharunreddy_resume_full_stack_developer.pdf)
 *   • Smart role-tailored outreach emails complying with recruiter checklist (mail_instructions.txt)
 *   • Duplicate prevention & history tracking (sent_history.json)
 *   • Anti-spam randomized delays (jitter) & rate limiting
 *   • Rich HTML + plain text dual formatting
 *   • Dry-run preview generator (preview_emails.json)
 * ============================================================
 */

const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const nodemailer = require("nodemailer");
const XLSX = require("xlsx");
const mammoth = require("mammoth");
const { recordToExcel } = require("./excel_tracker");

// ─── ANSI Styling Helpers ──────────────────────────────────────
const C = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  bgGreen: "\x1b[42m",
  bgRed: "\x1b[41m",
  bgYellow: "\x1b[43m",
  bgBlue: "\x1b[44m",
  bgMagenta: "\x1b[45m",
  bgCyan: "\x1b[46m",
};

const log = {
  info: (msg) => console.log(`${C.cyan}ℹ ${C.reset}${msg}`),
  success: (msg) => console.log(`${C.green}✔ ${C.reset}${C.green}${msg}${C.reset}`),
  warn: (msg) => console.log(`${C.yellow}⚠ ${C.reset}${C.yellow}${msg}${C.reset}`),
  error: (msg) => console.log(`${C.red}✖ ${C.reset}${C.red}${msg}${C.reset}`),
  header: (msg) =>
    console.log(`\n${C.bgBlue}${C.white}${C.bright} ${msg} ${C.reset}\n`),
  divider: () => console.log(`${C.dim}${"─".repeat(65)}${C.reset}`),
  email: (idx, total, to, company, role, status, note = "") => {
    const tag =
      status === "sent"
        ? `${C.bgGreen}${C.white} SENT `
        : status === "draft"
        ? `${C.bgYellow}${C.white} DRAFT `
        : status === "skip"
        ? `${C.bgCyan}${C.white} SKIP `
        : `${C.bgRed}${C.white} FAIL `;
    console.log(
      `${tag}${C.reset} ${C.dim}[${idx}/${total}]${C.reset} ${C.bright}${company}${C.reset} → ${C.cyan}${to}${C.reset}`
    );
    console.log(`       ${C.dim}Role:${C.reset} ${role} ${note ? `${C.yellow}(${note})${C.reset}` : ""}`);
  },
};

// ─── Configuration ─────────────────────────────────────────────
const CONFIG = {
  senderEmail: process.env.SENDER_EMAIL || "manitharunreddy@gmail.com",
  appPassword: process.env.GMAIL_APP_PASSWORD,
  senderName: "Manitharun Reddy",
  senderPhone: "+91 9912939402",
  portfolioUrl: "https://manitharunreddy.in",
  githubUrl: "https://github.com/manitharunreddy",
  linkedinUrl: "https://linkedin.com/in/manitharunreddy",
  baseDelayMs: 60000, // 60s (1 minute) delay between emails
  jitterMs: 0,      // exact 1m spacing by default (override via --delay <sec>)
  previewFile: path.join(__dirname, "preview_emails.json"),
  historyFile: path.join(__dirname, "sent_history.json"),
  resumePdfFile: fs.existsSync(path.join(__dirname, "..", "manitharunreddy_resume_full_stack_developer.pdf"))
    ? path.join(__dirname, "..", "manitharunreddy_resume_full_stack_developer.pdf")
    : path.join(__dirname, "manitharunreddy_resume_full_stack_developer.pdf"),
  resumeTxtFile: path.join(__dirname, "resume.txt"),
};

// ─── Sent History Management ───────────────────────────────────
function loadHistory() {
  if (!fs.existsSync(CONFIG.historyFile)) {
    return [];
  }
  try {
    const data = fs.readFileSync(CONFIG.historyFile, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    log.warn(`Could not read sent history: ${err.message}. Starting fresh.`);
    return [];
  }
}

function saveHistory(history) {
  try {
    fs.writeFileSync(CONFIG.historyFile, JSON.stringify(history, null, 2), "utf-8");
  } catch (err) {
    log.error(`Failed to save sent history: ${err.message}`);
  }
}

function recordSent(recipientEmail, company, role, messageId, status = "SENT") {
  const history = loadHistory();
  const entry = {
    timestamp: new Date().toISOString(),
    recipientEmail: recipientEmail.toLowerCase().trim(),
    company: company.trim(),
    role: role.trim(),
    status,
    messageId,
  };
  history.push(entry);
  saveHistory(history);
  try {
    recordToExcel(entry);
  } catch (err) {
    // Graceful fallback if Excel write has permission issue
  }
}

/**
 * Removes a successfully sent lead from the active pending JSON file.
 */
function removeLeadFromPendingJson(filePath, email) {
  if (!filePath || !filePath.endsWith(".json") || !fs.existsSync(filePath)) return;
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      const normalized = email.toLowerCase().trim();
      const updated = list.filter((item) => {
        const itemEmail = (item.email || item.targetEmail || item.hrEmail || "").toLowerCase().trim();
        return itemEmail !== normalized;
      });
      fs.writeFileSync(filePath, JSON.stringify(updated, null, 2), "utf-8");
    }
  } catch (err) {
    log.warn(`Could not remove ${email} from ${path.basename(filePath)}: ${err.message}`);
  }
}

function isAlreadySent(email, history) {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return history.some((h) => h.recipientEmail === normalized && h.status === "SENT");
}

// ─── Input Ingestion Engine ────────────────────────────────────

/**
 * Parses Excel (.xlsx, .xls) and CSV (.csv) files.
 */
function parseExcelOrCsv(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  return rows
    .map((row) => {
      const company =
        row["Company Name"] ||
        row["company_name"] ||
        row["Company"] ||
        row["company"] ||
        "";
      const email =
        row["HR Email"] ||
        row["HR/Recruiter Email"] ||
        row["Email"] ||
        row["email"] ||
        row["hr_email"] ||
        row["Recruiter Email"] ||
        row["Target Email"] ||
        "";
      const jobLink =
        row["Job Link"] ||
        row["Job Application Link"] ||
        row["job_link"] ||
        row["Link"] ||
        row["Application Link"] ||
        row["URL"] ||
        "";
      const role =
        row["Role"] ||
        row["Job Role"] ||
        row["Position"] ||
        row["Job Title"] ||
        row["role"] ||
        "Full-Stack Developer";
      const location =
        row["Location"] ||
        row["location"] ||
        row["City"] ||
        "";
      const companyContext =
        row["Company Context"] ||
        row["Context"] ||
        row["company_context"] ||
        row["Notes"] ||
        "";

      return {
        company: String(company).trim(),
        email: String(email).trim(),
        jobLink: String(jobLink).trim(),
        role: String(role).trim(),
        location: String(location).trim(),
        companyContext: String(companyContext).trim(),
      };
    })
    .filter((r) => r.email && r.company);
}

/**
 * Parses Markdown (.md) lists (such as job_opportunities_curated.md).
 */
function parseMarkdown(filePath) {
  const content = fs.readFileSync(filePath, "utf-8");
  const entries = [];

  // Match blocks like:
  // ### 1. 🏢 Company Name
  // * **Role:** Role Name
  // * **Location:** Location
  // * **Target Email:** `email@domain.com`
  // * **Status:** ...
  const sections = content.split(/###\s+\d+\.\s+🏢\s+/i);

  for (const sec of sections) {
    if (!sec.trim()) continue;
    const lines = sec.split("\n");
    const company = lines[0].replace(/\r$/, "").trim();

    const roleMatch = sec.match(/\*\s+\*\*Role:\*\*\s*(.+)/i);
    const emailMatch = sec.match(/\*\s+\*\*Target Email:\*\*\s*`?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})`?/i);
    const locationMatch = sec.match(/\*\s+\*\*Location:\*\*\s*(.+)/i);
    const linkMatch = sec.match(/\*\s+\*\*Job Link:\*\*\s*(.+)/i) || sec.match(/(https?:\/\/[^\s\)]+)/i);

    if (company && emailMatch) {
      entries.push({
        company: company,
        email: emailMatch[1].trim(),
        role: roleMatch ? roleMatch[1].trim() : "Full-Stack Developer",
        location: locationMatch ? locationMatch[1].trim() : "Hyderabad / Bangalore",
        jobLink: linkMatch ? linkMatch[1].trim() : "",
        companyContext: "",
      });
    }
  }

  return entries;
}

/**
 * Parses JSON (.json) input files.
 */
function parseJson(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const content = fs.readFileSync(filePath, "utf-8");
  if (!content || content.trim() === "" || content.trim() === "[]") {
    return [];
  }
  const data = JSON.parse(content);
  if (!Array.isArray(data)) {
    throw new Error("JSON file must contain an array of job application objects.");
  }
  return data
    .map((item) => ({
      company: item.company || item.companyName || item["Company Name"] || "",
      email: item.email || item.targetEmail || item.hrEmail || item["HR Email"] || "",
      role: item.role || item.position || "Full-Stack Developer",
      location: item.location || "",
      recruiterName: item.recruiterName || item.recruiter || "",
      jobLink: item.jobLink || item.link || "",
      companyContext: item.companyContext || item.context || "",
    }))
    .filter((r) => r.email && r.company);
}

/**
 * Parses Word (.docx) documents.
 */
async function parseDocx(filePath) {
  const buffer = fs.readFileSync(filePath);
  const result = await mammoth.extractRawText({ buffer });
  const text = result.value;

  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const entries = [];
  for (const line of lines) {
    const parts = line.includes("|") ? line.split("|") : line.split("\t");
    if (parts.length >= 2) {
      const emailPart = parts.find((p) => p.includes("@"));
      const linkPart = parts.find((p) => p.startsWith("http"));
      const companyPart = parts.find((p) => !p.includes("@") && !p.startsWith("http"));
      const rolePart = parts.find((p) => p !== emailPart && p !== linkPart && p !== companyPart);

      if (emailPart && companyPart) {
        entries.push({
          company: companyPart.trim(),
          email: emailPart.trim(),
          role: rolePart ? rolePart.trim() : "Full-Stack Developer",
          jobLink: linkPart ? linkPart.trim() : "",
          location: "",
          companyContext: "",
        });
      }
    }
  }
  return entries;
}

/**
 * Parses single pipe-delimited text string passed via CLI.
 * Format: "Company | Email | Role | Location"
 */
function parseSingleLead(leadStr) {
  const parts = leadStr.split("|").map((p) => p.trim());
  if (parts.length < 2) {
    throw new Error('Single lead format must be: "Company | email@corp.com | [Role] | [Location]"');
  }
  const company = parts[0];
  const email = parts[1];
  const role = parts[2] || "Full-Stack Developer";
  const location = parts[3] || "";

  return [
    {
      company,
      email,
      role,
      location,
      jobLink: "",
      companyContext: "",
    },
  ];
}

/**
 * Auto-detects input file in directory if none specified.
 */
function findDefaultInputFile() {
  const files = fs.readdirSync(__dirname);
  const preferred = [
    "pending_manual.json",
    "pending_auto_sourced.json",
  ];

  for (const name of preferred) {
    if (files.includes(name)) {
      return { file: path.join(__dirname, name), ext: path.extname(name).toLowerCase() };
    }
  }

  const supportedExts = [".json", ".xlsx", ".xls", ".csv", ".md", ".docx"];
  for (const ext of supportedExts) {
    const match = files.find(
      (f) =>
        f.toLowerCase().endsWith(ext) &&
        !f.startsWith("~$") &&
        f.toLowerCase() !== "package.json" &&
        f.toLowerCase() !== "package-lock.json" &&
        f.toLowerCase() !== "preview_emails.json" &&
        f.toLowerCase() !== "sent_history.json" &&
        f.toLowerCase() !== "sent_history_backup.json"
    );
    if (match) return { file: path.join(__dirname, match), ext };
  }
  return null;
}

// ─── Email Personalization Engine ──────────────────────────────
function generateOutreachEmail(app) {
  const { company, role, location, recruiterName } = app;
  const appliedRole = (!role || role.trim() === "" || role.toLowerCase() === "role") ? "Full-Stack Developer" : role.trim();
  const roleLower = appliedRole.toLowerCase();

  const greeting = recruiterName ? `Dear ${recruiterName},` : `Dear Hiring Team,`;

  // ── 1. Dynamic Location & Relocation Detection ──
  let targetCity = "";
  if (location) {
    const locLower = location.toLowerCase();
    if (locLower.includes("chennai")) targetCity = "Chennai";
    else if (locLower.includes("bangalore") || locLower.includes("bengaluru")) targetCity = "Bangalore";
    else if (locLower.includes("hyderabad")) targetCity = "Hyderabad";
    else if (locLower.includes("pune")) targetCity = "Pune";
    else if (locLower.includes("noida") || locLower.includes("gurgaon") || locLower.includes("delhi")) targetCity = "Delhi NCR";
    else if (locLower.includes("mumbai")) targetCity = "Mumbai";
  }

  let relocateSuffix = "Ready to Relocate";
  let relocationBullet = "Immediate joiner (0-5 days), based in Hyderabad, ready to relocate / open to Remote.";

  if (targetCity === "Hyderabad") {
    relocateSuffix = "Based in Hyderabad";
    relocationBullet = "Immediate joiner (0-5 days), based locally in Hyderabad.";
  } else if (targetCity) {
    relocateSuffix = `Ready to Relocate to ${targetCity}`;
    relocationBullet = `Immediate joiner (0-5 days), based in Hyderabad and ready to relocate to ${targetCity}.`;
  }

  // ── 2. Dynamic Role Classification & Tech Stack / Experience Tailoring ──
  const isFullStackExplicit =
    roleLower.includes("full stack") ||
    roleLower.includes("fullstack") ||
    roleLower.includes("full-stack") ||
    roleLower.includes("mern");
  const hasFrontend =
    roleLower.includes("frontend") ||
    roleLower.includes("front end") ||
    /\bui\b/.test(roleLower) ||
    roleLower.includes("react") ||
    roleLower.includes("web developer") ||
    roleLower.includes("javascript");
  const hasBackend =
    roleLower.includes("backend") ||
    roleLower.includes("back end") ||
    roleLower.includes("node") ||
    /\bapis?\b/.test(roleLower);

  let roleType = "fullstack";
  if (!isFullStackExplicit && !(hasFrontend && hasBackend)) {
    if (hasFrontend) {
      roleType = "frontend";
    } else if (hasBackend) {
      roleType = "backend";
    }
  }

  let roleIntro = "";
  let techHighlight = "";
  let projectBullets = [];

  if (roleType === "frontend") {
    roleIntro = "Frontend / UI Developer with 4 years of professional experience building scalable, responsive web and desktop applications using React.js and TypeScript";
    techHighlight = "React.js, TypeScript, JavaScript (ES6+), Tailwind CSS, Bootstrap, Electron.js, and REST APIs";
    projectBullets = [
      `Hands-on expertise developing responsive web applications and interactive dashboards using ${techHighlight}.`,
      "Built offline-first desktop POS applications using React, Electron.js, and SQLite, processing 700+ daily transactions across 6 retail outlets with real-time UI status indicators.",
      "Developed high-conversion UI modules for retail checkout, GST calculations, barcode scanning, and multi-tenant B2B ERP portals (RetailSoft).",
      "Engineered silent thermal printing desktop clients (Stealthy Print) and integrated third-party food aggregation workflows.",
    ];
  } else if (roleType === "backend") {
    roleIntro = "Backend / Software Engineer with 4 years of professional experience engineering resilient APIs, microservices, and database architectures using Node.js, Express, and SQL/NoSQL databases";
    techHighlight = "Node.js, Express.js, TypeScript, PostgreSQL, MySQL, MongoDB, SQLite, RESTful APIs, and WebSockets";
    projectBullets = [
      `Extensive experience architecting robust backend services and REST APIs with ${techHighlight}.`,
      "Architected database-per-tenant multi-tenancy for RetailSoft (B2B retail ERP) serving 10+ business tenants with isolated schema security.",
      "Implemented bidirectional WebSocket-based real-time synchronization between offline retail outlet systems and central cloud infrastructure with unique transaction deduplication.",
      "Developed procurement, indent tracking, and RBAC multi-level approval workflows for the Telangana State Forensic Science Laboratory (TGFSL) across 30 district offices.",
    ];
  } else {
    // Full-Stack Developer
    roleIntro = "Full-Stack Software Engineer with 4 years of professional experience building enterprise web platforms, offline-first POS systems, and distributed business applications";
    techHighlight = "React.js, Node.js, Express.js, TypeScript, PostgreSQL, MySQL, MongoDB, SQLite, and Electron.js";
    projectBullets = [
      `Full-lifecycle engineering experience across frontend and backend using ${techHighlight}.`,
      "Contributed to an offline-first retail POS ecosystem (Electron.js, SQLite, WebSockets) supporting 6 outlets and 700+ daily transactions per store with local-to-cloud bidirectional sync.",
      "Built multi-tenant enterprise applications (RetailSoft) using database-per-tenant architecture and government procurement systems (TGFSL) across 30 district offices.",
      "Engineered Stealthy Print (Electron desktop service with embedded Express server for silent thermal printing) and integrated Swiggy/Zomato webhook APIs for restaurant management.",
    ];
  }

  // ── 3. Subject Line ──
  const subject = `${appliedRole} | 4 Yrs Exp | Immediate Joiner (0-5 Days) | ${relocateSuffix} - Manitharun Reddy`;

  // ── 4. Plain Text Body ──
  const bulletsText = projectBullets.map((b) => `- ${b}`).join("\n");
  const plainBody = `${greeting}

I hope you're doing well.

My name is Manitharun Reddy, and I am a ${roleIntro}, actively seeking full-time opportunities.

I came across the opening for the ${appliedRole} role at ${company} and would like to apply. Based on my hands-on background delivering production-grade applications, I believe my skills are a strong match for your requirements.

A quick summary of my background:
${bulletsText}
- ${relocationBullet}

Please find my resume attached for your review.

Portfolio: ${CONFIG.portfolioUrl}
GitHub: ${CONFIG.githubUrl}
LinkedIn: ${CONFIG.linkedinUrl}

Thank you for your time and consideration. I would welcome the opportunity to speak with you.

Best regards,

Manitharun Reddy
Email: ${CONFIG.senderEmail}
Mobile: ${CONFIG.senderPhone}`;

  // ── 5. Clean HTML Body ──
  const bulletsHtml = projectBullets.map((b) => `    <li>${b}</li>`).join("\n");
  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #222222; line-height: 1.6; font-size: 14px; margin: 0; padding: 0; }
    p { margin: 0 0 12px 0; }
    ul { margin: 0 0 14px 0; padding-left: 20px; }
    li { margin-bottom: 6px; }
    a { color: #0066cc; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .sign { margin-top: 18px; line-height: 1.5; color: #333333; }
  </style>
</head>
<body>
  <p>${greeting}</p>

  <p>I hope you're doing well.</p>

  <p>My name is <strong>Manitharun Reddy</strong>, and I am a ${roleIntro}, actively seeking full-time opportunities.</p>

  <p>I came across the opening for the <strong>${appliedRole}</strong> role at <strong>${company}</strong> and would like to apply. Based on my hands-on background delivering production-grade applications, I believe my skills are a strong match for your requirements.</p>

  <p><strong>A quick summary of my background:</strong></p>
  <ul>
${bulletsHtml}
    <li>${relocationBullet}</li>
  </ul>

  <p>Please find my resume attached for your review.</p>

  <p><strong>Portfolio:</strong> <a href="${CONFIG.portfolioUrl}">${CONFIG.portfolioUrl}</a></p>
  <p><strong>GitHub:</strong> <a href="${CONFIG.githubUrl}">${CONFIG.githubUrl}</a></p>
  <p><strong>LinkedIn:</strong> <a href="${CONFIG.linkedinUrl}">${CONFIG.linkedinUrl}</a></p>

  <p>Thank you for your time and consideration. I would welcome the opportunity to speak with you.</p>

  <div class="sign">
    Best regards,<br>
    <strong>Manitharun Reddy</strong><br>
    Email: <a href="mailto:${CONFIG.senderEmail}">${CONFIG.senderEmail}</a><br>
    Mobile: ${CONFIG.senderPhone}
  </div>
</body>
</html>`;

  return { subject, plainBody, htmlBody };
}

// ─── Delay with Jitter Utility ─────────────────────────────────
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function randomDelay(baseMs = CONFIG.baseDelayMs, jitterMs = CONFIG.jitterMs) {
  const totalMs = baseMs + Math.floor(Math.random() * jitterMs);
  return sleep(totalMs);
}

// ─── Create Nodemailer Transport ───────────────────────────────
function createTransport() {
  if (!CONFIG.appPassword || CONFIG.appPassword === "your_16_digit_app_password") {
    log.error("GMAIL_APP_PASSWORD is not set in .env!");
    log.info("Generate one at: https://myaccount.google.com/apppasswords");
    process.exit(1);
  }

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: CONFIG.senderEmail,
      pass: CONFIG.appPassword.replace(/\s+/g, ""),
    },
  });
}

// ─── Attachments Verifier ──────────────────────────────────────
function getAttachments() {
  const attachments = [];
  if (fs.existsSync(CONFIG.resumePdfFile)) {
    attachments.push({
      filename: path.basename(CONFIG.resumePdfFile),
      path: CONFIG.resumePdfFile,
    });
  } else {
    log.warn(`Resume PDF not found at: ${CONFIG.resumePdfFile}. Email will be sent without PDF attachment.`);
  }
  return attachments;
}

// ─── DRY RUN Mode ──────────────────────────────────────────────
async function runDryRun(entries, force = false) {
  log.header("🔍 DRY RUN — Generating & Validating Email Previews");
  log.info(`Found ${entries.length} candidate recipient(s) to process.\n`);

  const history = loadHistory();
  const previews = [];
  let eligibleCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < entries.length; i++) {
    const app = entries[i];
    const alreadySent = isAlreadySent(app.email, history);

    if (alreadySent && !force) {
      skippedCount++;
      log.email(i + 1, entries.length, app.email, app.company, app.role, "skip", "Already contacted");
      continue;
    }

    eligibleCount++;
    const { subject, plainBody, htmlBody } = generateOutreachEmail(app);

    previews.push({
      index: eligibleCount,
      company: app.company,
      recipientEmail: app.email,
      role: app.role,
      location: app.location || "N/A",
      jobLink: app.jobLink || "N/A",
      subject,
      attachment: getAttachments(app.company).length > 0 ? getAttachments(app.company)[0].filename : "None",
      body: plainBody,
    });

    log.email(i + 1, entries.length, app.email, app.company, app.role, "draft");
    log.divider();
  }

  try {
    fs.writeFileSync(CONFIG.previewFile, JSON.stringify(previews, null, 2), "utf-8");
  } catch (err) {
    log.warn(`Could not write preview file (${err.message}), continuing.`);
  }

  console.log("");
  log.success(`Generated ${previews.length} ready-to-send draft(s) in: preview_emails.json`);
  if (skippedCount > 0) {
    log.info(`Skipped ${skippedCount} recipient(s) already in sent history (use --force to override).`);
  }
  console.log("");
  log.info("To dispatch these emails for real, run:");
  console.log(`   ${C.bright}${C.green}npm run send${C.reset}  or  ${C.bright}${C.cyan}node send_jobs.js --send${C.reset}\n`);
}

// ─── SEND Mode ─────────────────────────────────────────────────
async function runSend(entries, force = false, sourceFilePath = null) {
  log.header("🚀 SENDING OUTREACH EMAILS via Gmail SMTP");

  const transporter = createTransport();

  // Verify SMTP connection first
  try {
    process.stdout.write("Verifying Gmail SMTP connection... ");
    await transporter.verify();
    console.log(`${C.green}CONNECTED ✔${C.reset}\n`);
  } catch (err) {
    console.log(`${C.red}FAILED ✖${C.reset}`);
    log.error(`SMTP verification failed: ${err.message}`);
    log.info("Check your SENDER_EMAIL and GMAIL_APP_PASSWORD in .env");
    process.exit(1);
  }

  const attachments = getAttachments();
  if (attachments.length > 0) {
    log.success(`PDF Resume attached: ${attachments[0].filename} (${(fs.statSync(attachments[0].path).size / 1024).toFixed(1)} KB)`);
  }

  const history = loadHistory();
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < entries.length; i++) {
    const app = entries[i];
    const alreadySent = isAlreadySent(app.email, history);

    if (alreadySent && !force) {
      skipped++;
      log.email(i + 1, entries.length, app.email, app.company, app.role, "skip", "Already contacted");
      continue;
    }

    const { subject, plainBody, htmlBody } = generateOutreachEmail(app);

    const mailOptions = {
      from: `"${CONFIG.senderName}" <${CONFIG.senderEmail}>`,
      to: app.email,
      subject,
      text: plainBody,
      html: htmlBody,
      attachments: getAttachments(app.company),
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      sent++;
      recordSent(app.email, app.company, app.role, info.messageId, "SENT");
      if (sourceFilePath) {
        removeLeadFromPendingJson(sourceFilePath, app.email);
      }
      log.email(i + 1, entries.length, app.email, app.company, app.role, "sent");
    } catch (err) {
      failed++;
      recordSent(app.email, app.company, app.role, null, `FAILED: ${err.message}`);
      log.email(i + 1, entries.length, app.email, app.company, app.role, "fail");
      log.error(`  Error: ${err.message}`);
    }

    log.divider();

    // Anti-spam jitter delay between emails
    if (i < entries.length - 1) {
      const waitTimeMs = CONFIG.baseDelayMs + Math.floor(Math.random() * CONFIG.jitterMs);
      process.stdout.write(
        `${C.dim}  ⏳ Waiting ${(waitTimeMs / 1000).toFixed(1)}s before next dispatch...${C.reset}\r`
      );
      await sleep(waitTimeMs);
      process.stdout.write("                                                      \r");
    }
  }

  // Summary Report
  console.log("");
  log.header("📊 OUTREACH DISPATCH SUMMARY");
  log.success(`Sent Successfully: ${sent}`);
  if (skipped > 0) log.info(`Skipped (Duplicates): ${skipped}`);
  if (failed > 0) log.error(`Failed Deliveries:    ${failed}`);
  log.info(`Total Processed:      ${entries.length}`);
  if (sourceFilePath && fs.existsSync(sourceFilePath)) {
    log.info(`Active queue (${path.basename(sourceFilePath)}) updated.`);
  }
  console.log("");
}

// ─── HISTORY Mode ──────────────────────────────────────────────
function showHistory() {
  log.header("📋 SENT APPLICATIONS HISTORY");
  const history = loadHistory();

  if (history.length === 0) {
    log.info("No outreach history recorded yet.");
    return;
  }

  console.log(`Total outreach records: ${C.bright}${history.length}${C.reset}\n`);
  history.forEach((h, idx) => {
    const timeStr = new Date(h.timestamp).toLocaleString();
    const tag = h.status === "SENT" ? `${C.green}✔ SENT${C.reset}` : `${C.red}✖ ${h.status}${C.reset}`;
    console.log(
      `${C.dim}[${idx + 1}]${C.reset} ${tag} | ${C.bright}${h.company}${C.reset} (${C.cyan}${h.recipientEmail}${C.reset})`
    );
    console.log(`    ${C.dim}Role:${C.reset} ${h.role} | ${C.dim}Date:${C.reset} ${timeStr}`);
  });
  console.log("");
}

// ─── CLI Entrypoint ───────────────────────────────────────────
async function main() {
  console.log("");
  console.log(
    `${C.bgMagenta}${C.white}${C.bright} 📧  AUTOMATED JOB OUTREACH MAILER & TRACKER  ${C.reset}`
  );
  console.log(
    `${C.dim}    Personalized cold applications with PDF Resume attachment & tracking${C.reset}`
  );
  console.log("");

  const args = process.argv.slice(2);

  // Check for history flag
  if (args.includes("--history") || args.includes("-h")) {
    showHistory();
    return;
  }

  // Determine mode
  const isSend = args.includes("--send") || args.includes("-s");
  const isDryRun = args.includes("--dry-run") || args.includes("-d") || args.includes("--preview");
  const force = args.includes("--force") || args.includes("-f");
  const delayIdx = args.indexOf("--delay");
  if (delayIdx !== -1 && args[delayIdx + 1]) {
    const customSec = Number(args[delayIdx + 1]);
    if (!Number.isNaN(customSec) && customSec >= 0) {
      CONFIG.baseDelayMs = Math.round(customSec * 1000);
      CONFIG.jitterMs = 0;
    }
  }

  // Determine input source
  let entries = [];
  let activeSourceFilePath = null;
  const addIdx = args.indexOf("--add");
  const inputIdx = args.indexOf("--input") !== -1 ? args.indexOf("--input") : args.indexOf("-i");
  const sourceManual = (args.includes("--source") && args[args.indexOf("--source") + 1] === "manual") || args.includes("--manual");
  const sourceAuto = (args.includes("--source") && args[args.indexOf("--source") + 1] === "auto") || args.includes("--auto");

  if (addIdx !== -1 && args[addIdx + 1]) {
    const leadStr = args[addIdx + 1];
    log.info(`Parsing single lead from CLI: "${leadStr}"`);
    entries = parseSingleLead(leadStr);
  } else if (sourceManual) {
    activeSourceFilePath = path.join(__dirname, "pending_manual.json");
    if (!fs.existsSync(activeSourceFilePath)) {
      fs.writeFileSync(activeSourceFilePath, "[]", "utf-8");
    }
    entries = parseJson(activeSourceFilePath);
    if (entries.length === 0) {
      log.info(`pending_manual.json is currently empty (0 leads).`);
      log.info(`Paste job posts or recruiter emails into chat or use: node send_jobs.js --add "Company | email | Role | Location"`);
      process.exit(0);
    }
    log.info(`Using manual pending queue: ${path.basename(activeSourceFilePath)} (${entries.length} leads)`);
  } else if (sourceAuto) {
    activeSourceFilePath = path.join(__dirname, "pending_auto_sourced.json");
    if (!fs.existsSync(activeSourceFilePath)) {
      fs.writeFileSync(activeSourceFilePath, "[]", "utf-8");
    }
    entries = parseJson(activeSourceFilePath);
    if (entries.length === 0) {
      log.info(`pending_auto_sourced.json is currently empty (0 leads).`);
      process.exit(0);
    }
    log.info(`Using auto-sourced pending queue: ${path.basename(activeSourceFilePath)} (${entries.length} leads)`);
  } else if (inputIdx !== -1 && args[inputIdx + 1]) {
    activeSourceFilePath = path.resolve(process.cwd(), args[inputIdx + 1]);
    if (!fs.existsSync(activeSourceFilePath)) {
      log.error(`Specified input file does not exist: ${activeSourceFilePath}`);
      process.exit(1);
    }
    const ext = path.extname(activeSourceFilePath).toLowerCase();
    log.info(`Reading custom input file: ${path.basename(activeSourceFilePath)} (${ext})`);

    if (ext === ".xlsx" || ext === ".xls" || ext === ".csv") {
      entries = parseExcelOrCsv(activeSourceFilePath);
    } else if (ext === ".md") {
      entries = parseMarkdown(activeSourceFilePath);
    } else if (ext === ".json") {
      entries = parseJson(activeSourceFilePath);
    } else if (ext === ".docx") {
      entries = await parseDocx(activeSourceFilePath);
    } else {
      log.error(`Unsupported file extension: ${ext}`);
      process.exit(1);
    }
  } else {
    // Default fallback: Check pending_manual.json first if non-empty; otherwise pending_auto_sourced.json
    const manualPath = path.join(__dirname, "pending_manual.json");
    const autoPath = path.join(__dirname, "pending_auto_sourced.json");

    if (fs.existsSync(manualPath) && JSON.parse(fs.readFileSync(manualPath, "utf-8") || "[]").length > 0) {
      activeSourceFilePath = manualPath;
      entries = parseJson(manualPath);
      log.info(`Auto-detected manual queue: ${path.basename(manualPath)} (${entries.length} leads)`);
    } else if (fs.existsSync(autoPath) && JSON.parse(fs.readFileSync(autoPath, "utf-8") || "[]").length > 0) {
      activeSourceFilePath = autoPath;
      entries = parseJson(autoPath);
      log.info(`Auto-detected auto-sourced queue: ${path.basename(autoPath)} (${entries.length} leads)`);
    } else {
      const found = findDefaultInputFile();
      if (!found) {
        log.error("No input data file found (.xlsx, .csv, .md, .docx, .json).");
        process.exit(1);
      }
      activeSourceFilePath = found.file;
      log.info(`Auto-detected input source: ${path.basename(found.file)} (${found.ext})`);
      if (found.ext === ".json") entries = parseJson(found.file);
      else if (found.ext === ".xlsx" || found.ext === ".xls" || found.ext === ".csv") entries = parseExcelOrCsv(found.file);
      else if (found.ext === ".md") entries = parseMarkdown(found.file);
      else if (found.ext === ".docx") entries = await parseDocx(found.file);
    }
  }

  if (!entries || entries.length === 0) {
    log.error("No valid job application records could be parsed.");
    process.exit(1);
  }

  log.success(`Parsed ${entries.length} job lead(s).`);

  if (!isSend && !isDryRun) {
    log.warn("No execution mode flag passed. Defaulting to --dry-run preview.\n");
    await runDryRun(entries, force);
    return;
  }

  if (isDryRun) {
    await runDryRun(entries, force);
  } else if (isSend) {
    await runSend(entries, force, activeSourceFilePath);
  }
}

main().catch((err) => {
  log.error(`Fatal execution error: ${err.message}`);
  console.error(err);
  process.exit(1);
});
