/**
 * ============================================================
 *  📊 Excel Application Tracker — excel_tracker.js
 * ============================================================
 *  Automatically logs all sent job applications into an external Excel spreadsheet.
 *  - Primary external file: Job_Applications_Tracker.xlsx (in project root / Desktop)
 *  - Automatically syncs from sent_history.json
 *  - Appends every new email dispatch continuously
 * ============================================================
 */

const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// Determine external tracker paths
function getTrackerPaths() {
  const paths = [];

  // 1. Configured custom path via .env (e.g. TRACKER_EXCEL_PATH)
  if (process.env.TRACKER_EXCEL_PATH) {
    paths.push(path.resolve(process.env.TRACKER_EXCEL_PATH));
  }

  // 2. Desktop location (outside of project)
  const homeDir = process.env.USERPROFILE || process.env.HOME || "C:\\Users\\manit";
  const oneDriveDesktop = path.join(homeDir, "OneDrive", "Desktop", "Job_Applications_Tracker.xlsx");
  const regularDesktop = path.join(homeDir, "Desktop", "Job_Applications_Tracker.xlsx");

  if (fs.existsSync(path.dirname(oneDriveDesktop))) {
    paths.push(oneDriveDesktop);
  } else if (fs.existsSync(path.dirname(regularDesktop))) {
    paths.push(regularDesktop);
  }

  // 3. Project Root location (outside of automatic_mailer directory)
  const projectRootPath = path.resolve(__dirname, "..", "Job_Applications_Tracker.xlsx");
  paths.push(projectRootPath);

  // Return deduplicated list
  return [...new Set(paths)];
}

function formatDate(isoString) {
  if (!isoString) return new Date().toLocaleString();
  try {
    const d = new Date(isoString);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  } catch (e) {
    return isoString;
  }
}

/**
 * Safely reads existing rows from any active Job_Applications_Tracker.xlsx.
 */
function readExistingTrackerRows() {
  const targetPaths = getTrackerPaths();
  for (const targetPath of targetPaths) {
    if (fs.existsSync(targetPath)) {
      try {
        const workbook = XLSX.readFile(targetPath);
        const sheetName = workbook.SheetNames[0];
        if (sheetName) {
          const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
          if (rows && rows.length > 0) {
            return rows;
          }
        }
      } catch (e) {
        // Try next path
      }
    }
  }
  return [];
}

/**
 * Writes rows with standard formatting to all tracker paths.
 */
function writeRowsToExcel(rows) {
  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Set column widths
  worksheet["!cols"] = [
    { wch: 6 },   // S.No
    { wch: 18 },  // Date Applied
    { wch: 30 },  // Company Name
    { wch: 32 },  // Role Applied
    { wch: 36 },  // Recipient Email
    { wch: 10 },  // Status
    { wch: 45 },  // Message ID
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Applied Applications");

  const targetPaths = getTrackerPaths();
  let savedCount = 0;

  for (const targetPath of targetPaths) {
    try {
      XLSX.writeFile(workbook, targetPath);
      savedCount++;
    } catch (err) {
      // Desktop write might be sandboxed; root path will succeed
    }
  }
  return savedCount;
}

/**
 * Syncs history to the Excel tracker while preserving all existing Excel rows.
 */
function syncHistoryToExcel(historyFilePath = null) {
  const historyFile = historyFilePath || path.join(__dirname, "sent_history.json");
  let history = [];
  if (fs.existsSync(historyFile)) {
    try {
      history = JSON.parse(fs.readFileSync(historyFile, "utf-8"));
    } catch (e) {
      console.error(`[Excel Tracker] Could not parse ${historyFile}:`, e.message);
    }
  }

  // Load existing rows from Excel to ensure past records are NEVER lost
  const existingRows = readExistingTrackerRows();
  const existingKeys = new Set(
    existingRows.map((r) => `${(r["Recipient Email"] || "").toLowerCase()}_${r["Message ID"] || ""}`)
  );

  let updatedRows = [...existingRows];

  // Merge any new items from history
  for (const item of history) {
    const key = `${(item.recipientEmail || "").toLowerCase()}_${item.messageId || ""}`;
    if (!existingKeys.has(key)) {
      existingKeys.add(key);
      updatedRows.push({
        "S.No": updatedRows.length + 1,
        "Date Applied": formatDate(item.timestamp),
        "Company Name": item.company || "General",
        "Role Applied": item.role || "Full-Stack Developer",
        "Recipient Email": item.recipientEmail || "",
        "Status": item.status || "SENT",
        "Message ID": item.messageId || "N/A",
      });
    }
  }

  // Re-index S.No
  updatedRows = updatedRows.map((row, idx) => ({ ...row, "S.No": idx + 1 }));

  if (updatedRows.length > 0) {
    writeRowsToExcel(updatedRows);
  }

  return updatedRows;
}

/**
 * Records a single new dispatch event to the Excel tracker (append-only).
 */
function recordToExcel(entry) {
  if (!entry) return syncHistoryToExcel();

  const existingRows = readExistingTrackerRows();
  const email = (entry.recipientEmail || "").toLowerCase();
  const messageId = entry.messageId || "";

  // Check if already in Excel
  const alreadyExists = existingRows.some(
    (r) => (r["Recipient Email"] || "").toLowerCase() === email && (r["Message ID"] || "") === messageId
  );

  if (!alreadyExists) {
    const newRow = {
      "S.No": existingRows.length + 1,
      "Date Applied": formatDate(entry.timestamp || new Date()),
      "Company Name": entry.company || "General",
      "Role Applied": entry.role || "Full-Stack Developer",
      "Recipient Email": entry.recipientEmail || "",
      "Status": entry.status || "SENT",
      "Message ID": entry.messageId || "N/A",
    };
    existingRows.push(newRow);
    writeRowsToExcel(existingRows);
    return existingRows;
  }

  return existingRows;
}

module.exports = {
  syncHistoryToExcel,
  recordToExcel,
  getTrackerPaths,
};

if (require.main === module) {
  console.log("📊 Syncing sent history to Excel tracker...");
  const records = syncHistoryToExcel();
  console.log(`✔ Synchronized ${records.length} application records to Excel tracker.`);
  const paths = getTrackerPaths();
  paths.forEach((p) => {
    if (fs.existsSync(p)) {
      console.log(`   📄 File active at: ${p}`);
    }
  });
}
