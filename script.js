/* =========================================================
   DataShield - script.js
   Frontend-only interactions (no backend, no real scanning)
   ========================================================= */

/* ---------- 1. Settings ---------- */
const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt"];
const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const DEMO_SCAN_DURATION = 2000; // milliseconds

/* ---------- 2. Get elements from the page ---------- */
// Sidebar
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarClose = document.getElementById("sidebarClose");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const navLinks = document.querySelectorAll(".nav-link");

// Scanner
const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");
const fileError = document.getElementById("fileError");
const fileInfo = document.getElementById("fileInfo");
const fileNameEl = document.getElementById("fileName");
const fileSizeEl = document.getElementById("fileSize");
const removeFileBtn = document.getElementById("removeFileBtn");
const scanBtn = document.getElementById("scanBtn");
const scanBtnText = document.getElementById("scanBtnText");
const scanStatus = document.getElementById("scanStatus");

// Risk analysis (demo result)
const resultFileName = document.getElementById("resultFileName");
const resultStatus = document.getElementById("resultStatus");
const resultRisk = document.getElementById("resultRisk");
const riskScoreValue = document.getElementById("riskScoreValue");
const riskProgress = document.getElementById("riskProgress");
const riskBar = document.getElementById("riskBar");
const categoryList = document.getElementById("categoryList");

// Variables that remember the current state
let selectedFile = null;
let isScanning = false;

const DEFAULT_STATUS_MESSAGE =
  "Demo mode: no real scanning is performed. Files are not uploaded anywhere.";

/* =========================================================
   3. SIDEBAR (open / close on small screens)
   ========================================================= */
function openSidebar() {
  sidebar.classList.add("open");
  sidebarOverlay.hidden = false;
  sidebarToggle.setAttribute("aria-expanded", "true");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.hidden = true;
  sidebarToggle.setAttribute("aria-expanded", "false");
}

sidebarToggle.addEventListener("click", openSidebar);
sidebarClose.addEventListener("click", closeSidebar);
sidebarOverlay.addEventListener("click", closeSidebar);

// Close the sidebar with the Escape key
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSidebar();
  }
});

// If the window becomes wide again, reset the mobile sidebar state
window.addEventListener("resize", () => {
  if (window.innerWidth > 992) {
    closeSidebar();
  }
});

/* =========================================================
   4. SIDEBAR NAVIGATION - active link
   ========================================================= */
function setActiveLink(id) {
  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === "#" + id;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

// Highlight the link that was clicked
navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    setActiveLink(link.getAttribute("href").substring(1));
    closeSidebar(); // useful on mobile
  });
});

// Highlight the link of the section currently visible while scrolling
const sectionIds = Array.from(navLinks).map((link) =>
  link.getAttribute("href").substring(1)
);

function updateActiveLinkOnScroll() {
  const scrollPosition = window.scrollY + 140;
  let currentId = sectionIds[0];

  sectionIds.forEach((id) => {
    const section = document.getElementById(id);
    if (section && section.offsetTop <= scrollPosition) {
      currentId = id;
    }
  });

  // If we reached the bottom of the page, select the last section
  const reachedBottom =
    window.innerHeight + window.scrollY >= document.body.offsetHeight - 4;
  if (reachedBottom) {
    currentId = sectionIds[sectionIds.length - 1];
  }

  setActiveLink(currentId);
}

window.addEventListener("scroll", updateActiveLinkOnScroll);

/* =========================================================
   5. FILE SELECTION + VALIDATION
   ========================================================= */

// Convert bytes into a readable size (KB / MB)
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function getExtension(fileName) {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "";
}

function showError(message) {
  fileError.textContent = message;
  fileError.hidden = false;
}

function clearError() {
  fileError.textContent = "";
  fileError.hidden = true;
}

// Returns an error message, or an empty string if the file is valid
function validateFile(file) {
  const extension = getExtension(file.name);

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return "Unsupported file type. Please upload a PDF, DOCX or TXT file.";
  }
  if (file.size === 0) {
    return "This file is empty. Please choose a different file.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (${formatFileSize(file.size)}). Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.`;
  }
  return "";
}

// Called for both browse and drag-and-drop
function handleFile(file) {
  if (!file || isScanning) return;

  const errorMessage = validateFile(file);

  if (errorMessage) {
    resetFileSelection();
    showError(errorMessage);
    return;
  }

  selectedFile = file;
  clearError();

  // textContent is used so file names are always shown as plain text
  fileNameEl.textContent = file.name;
  fileSizeEl.textContent = formatFileSize(file.size);
  fileInfo.hidden = false;
  scanBtn.disabled = false;
  scanStatus.textContent = "File ready. Click “Scan Document” to run the demo.";
}

function resetFileSelection() {
  selectedFile = null;
  fileInput.value = ""; // allows choosing the same file again
  fileNameEl.textContent = "";
  fileSizeEl.textContent = "";
  fileInfo.hidden = true;
  scanBtn.disabled = true;
  scanStatus.textContent = DEFAULT_STATUS_MESSAGE;
}

// Browse button opens the hidden file input
browseBtn.addEventListener("click", () => fileInput.click());

// File chosen through the file dialog
fileInput.addEventListener("change", () => {
  handleFile(fileInput.files[0]);
});

// Remove selected file
removeFileBtn.addEventListener("click", () => {
  if (isScanning) return;
  resetFileSelection();
  clearError();
});

/* =========================================================
   6. DRAG AND DROP
   ========================================================= */
["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
  });
});

dropzone.addEventListener("drop", (event) => {
  const files = event.dataTransfer.files;
  if (files.length === 0) return;

  handleFile(files[0]);

  if (files.length > 1) {
    scanStatus.textContent =
      "Only one file can be scanned at a time. The first file was selected.";
  }
});

// Stop the browser from opening a file if it is dropped outside the box
window.addEventListener("dragover", (event) => event.preventDefault());
window.addEventListener("drop", (event) => event.preventDefault());

/* =========================================================
   7. DEMO SCAN (fake result - no real scanning happens)
   ========================================================= */

// Returns a random whole number between min and max (inclusive)
function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Demo settings for each risk level
const DEMO_LEVELS = {
  low:    { label: "Low",    scoreRange: [10, 39], countRange: [0, 3] },
  medium: { label: "Medium", scoreRange: [40, 69], countRange: [2, 9] },
  high:   { label: "High",   scoreRange: [70, 95], countRange: [6, 20] },
};

// Generates random demo data (NOT based on the file content)
function generateDemoResult() {
  const levelKeys = Object.keys(DEMO_LEVELS);
  const level = levelKeys[randomBetween(0, levelKeys.length - 1)];
  const config = DEMO_LEVELS[level];

  return {
    level: level,
    label: config.label,
    score: randomBetween(config.scoreRange[0], config.scoreRange[1]),
    categories: [
      { icon: "fa-envelope", name: "Email Addresses",      count: randomBetween(...config.countRange) },
      { icon: "fa-phone",    name: "Phone Numbers",        count: randomBetween(...config.countRange) },
      { icon: "fa-user",     name: "Personal Information", count: randomBetween(...config.countRange) },
      { icon: "fa-id-card",  name: "ID Numbers",           count: randomBetween(0, Math.ceil(config.countRange[1] / 3)) },
    ],
  };
}

function showDemoResult(fileName, result) {
  // File name and status
  resultFileName.textContent = fileName;
  resultStatus.textContent = "Demo Scan Completed";

  // Risk level badge
  resultRisk.textContent = result.label;
  resultRisk.className = "badge risk-" + result.level;

  // Risk score number and bar
  riskScoreValue.textContent = result.score;
  riskProgress.setAttribute("aria-valuenow", result.score);
  riskBar.className = "progress__bar risk-" + result.level + "-bar";
  riskBar.style.width = result.score + "%";

  // Category list (the values here are static demo text, not user input)
  categoryList.innerHTML = result.categories
    .map(
      (category) => `
      <li class="category">
        <span class="category__icon" aria-hidden="true"><i class="fa-solid ${category.icon}"></i></span>
        <span class="category__name">${category.name}</span>
        <span class="category__count">${category.count}</span>
      </li>`
    )
    .join("");
}

function runDemoScan() {
  if (!selectedFile || isScanning) return;

  isScanning = true;
  scanBtn.disabled = true;
  removeFileBtn.disabled = true;
  scanBtn.classList.add("is-loading");
  scanBtnText.textContent = "Running demo...";
  scanStatus.textContent = "Demo in progress. No real analysis is being performed.";

  // setTimeout simulates waiting for a result
  setTimeout(() => {
    const result = generateDemoResult();
    showDemoResult(selectedFile.name, result);

    isScanning = false;
    scanBtn.disabled = false;
    removeFileBtn.disabled = false;
    scanBtn.classList.remove("is-loading");
    scanBtnText.textContent = "Scan Document";
    scanStatus.textContent =
      "Demo result generated with random sample values. No real scan was performed.";

    // Bring the results panel into view
    document.getElementById("results").scrollIntoView({ behavior: "smooth", block: "start" });
  }, DEMO_SCAN_DURATION);
}

scanBtn.addEventListener("click", runDemoScan);