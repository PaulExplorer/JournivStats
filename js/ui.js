// js/ui.js
import { parseZip, processData } from "./parser.js";
import { updateAllCharts } from "./charts.js";
import { initMap, updateMap, nextMapStep, prevMapStep, triggerMapResize } from "./map.js";

let rawAppData = null; // Store full unparsed json
let allTimeMode = "all-time";

export function initUI() {
  const dropZone = document.getElementById("drop-zone");
  const zipInput = document.getElementById("zip-input");

  // Drag and Drop Flow
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  zipInput.addEventListener("change", (e) => {
    if (e.target.files.length) {
      handleFile(e.target.files[0]);
    }
  });

  // Control Flow Listeners
  document
    .getElementById("period-select")
    .addEventListener("change", handlePeriodChange);

  // Map Tracking Listeners
  document
    .getElementById("btn-map-prev")
    .addEventListener("click", prevMapStep);
  document
    .getElementById("btn-map-next")
    .addEventListener("click", nextMapStep);
}

async function handleFile(file) {
  if (!file.name.endsWith(".zip")) {
    alert("Please provide a valid ZIP file Export from Journiv.");
    return;
  }

  try {
    toggleLoading(true);
    rawAppData = await parseZip(file);

    // After parsing, proceed to show Dashboard
    setupDashboardControls(rawAppData);

    // Initialize map structure once
    initMap();

    updateView();

    toggleLoading(false);
    showDashboard();
  } catch (error) {
    console.error("Error processing file", error);
    alert("An error occurred while parsing the file. See console for details.");
    toggleLoading(false);
  }
}

function toggleLoading(isLoading) {
  const dropZone = document.getElementById("drop-zone");
  const loadingEl = document.getElementById("loading-indicator");

  if (isLoading) {
    dropZone.classList.add("hidden");
    loadingEl.classList.remove("hidden");
  } else {
    dropZone.classList.remove("hidden");
    loadingEl.classList.add("hidden");
  }
}

function showDashboard() {
  document.getElementById("upload-section").classList.add("hidden");
  document.getElementById("dashboard-section").classList.remove("hidden");
  
  // Inform Leaflet that its container is now visible so it can fetch missing tiles
  triggerMapResize();
}

function setupDashboardControls(rawData) {
  const moments = rawData.moments || [];
  const years = new Set();

  moments.forEach((m) => {
    const dateObj = m.logged_date_tz
      ? new Date(m.logged_date_tz)
      : new Date(m.logged_at_utc || m.created_at);
    years.add(dateObj.getFullYear().toString());
  });

  const yearSelect = document.getElementById("year-select");
  yearSelect.innerHTML = "";
  Array.from(years)
    .sort()
    .reverse()
    .forEach((y) => {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = y;
      yearSelect.appendChild(opt);
    });

  const monthSelect = document.getElementById("month-select");
  monthSelect.innerHTML = "";
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  months.forEach((m, i) => {
    const opt = document.createElement("option");
    opt.value = (i + 1).toString();
    opt.textContent = m;
    monthSelect.appendChild(opt);
  });

  // Attach additional listeners for selects updating
  document.getElementById("year-select").addEventListener("change", updateView);
  document
    .getElementById("month-select")
    .addEventListener("change", updateView);
}

function handlePeriodChange(e) {
  // Logic to show/hide year/month secondary selectors depending on choice
  const value = e.target.value;
  const yearSelectGroup = document.getElementById("year-select-group");
  const monthSelectGroup = document.getElementById("month-select-group");

  if (value === "all-time") {
    yearSelectGroup.classList.add("hidden");
    monthSelectGroup.classList.add("hidden");
  } else if (value === "year") {
    yearSelectGroup.classList.remove("hidden");
    monthSelectGroup.classList.add("hidden");
  } else if (value === "month") {
    yearSelectGroup.classList.remove("hidden");
    monthSelectGroup.classList.remove("hidden");
  }

  updateView();
}

function updateView() {
  if (!rawAppData) return;

  const period = document.getElementById("period-select").value;
  const year = document.getElementById("year-select").value;
  const month = document.getElementById("month-select").value;

  let filters = {};
  if (period === "year") {
    filters.year = year;
  } else if (period === "month") {
    filters.year = year;
    filters.month = month;
  }

  const processed = processData(rawAppData, filters);

  // Update Stat Cards
  document.getElementById("stat-entries").textContent = processed.totalEntries;
  document.getElementById("stat-words").textContent =
    processed.totalWords.toLocaleString();
  document.getElementById("stat-media").textContent = processed.totalMedia;
  document.getElementById("stat-best-day-words").textContent =
    processed.bestDay.words.toLocaleString();
  document.getElementById("stat-best-day-date").textContent =
    processed.bestDay.date || "N/A";

  // Update Charts
  updateAllCharts(processed);
  updateMap(processed);
  
  // Render Github-style Mood Calendar
  renderMoodCalendar(processed);
}

function renderMoodCalendar(data) {
  const container = document.getElementById("mood-calendar");
  const tooltip = document.getElementById("mood-calendar-tooltip");
  
  if (!container || !tooltip) return;
  container.innerHTML = "";
  
  const dates = Object.keys(data.timeline).sort();
  if (dates.length === 0) return;
  
  const firstDate = new Date(dates[0]);
  const lastDate = new Date(dates[dates.length - 1]);
  
  // Back up to the nearest Sunday for the first column
  const startDate = new Date(firstDate);
  startDate.setDate(startDate.getDate() - startDate.getDay());
  
  // Forward to the nearest Saturday for the last column
  const endDate = new Date(lastDate);
  if (endDate.getDay() !== 6) {
    endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));
  }
  
  let current = new Date(startDate);
  let currentWeekDiv = null;

  while (current <= endDate) {
    if (current.getDay() === 0) {
      currentWeekDiv = document.createElement("div");
      currentWeekDiv.className = "calendar-week";
      container.appendChild(currentWeekDiv);
    }

    const dateStr = current.toISOString().split("T")[0];
    const dayData = data.timeline[dateStr];
    
    const dayDiv = document.createElement("div");
    dayDiv.className = "calendar-day";
    
    if (dayData && dayData.moodCount > 0) {
      const avgScore = Math.round(dayData.moodScoreSum / dayData.moodCount);
      dayDiv.setAttribute("data-level", avgScore);
      
      dayDiv.addEventListener("mouseenter", () => {
        tooltip.innerHTML = `<strong>${dateStr}</strong><br/>Entries: ${dayData.entries}<br/>Avg Mood: ${avgScore}/5`;
        positionTooltip(dayDiv, tooltip);
      });
    } else {
      dayDiv.addEventListener("mouseenter", () => {
        tooltip.innerHTML = `<strong>${dateStr}</strong><br/>No entries`;
        positionTooltip(dayDiv, tooltip);
      });
    }

    dayDiv.addEventListener("mouseleave", () => {
      tooltip.classList.add("hidden");
    });

    if (currentWeekDiv) {
      currentWeekDiv.appendChild(dayDiv);
    }
    
    current.setDate(current.getDate() + 1);
  }
}

function positionTooltip(targetEl, tooltipEl) {
    tooltipEl.classList.remove("hidden");
    const rect = targetEl.getBoundingClientRect();
    const wrapperRect = document.getElementById("mood-calendar-wrapper").getBoundingClientRect();
    
    tooltipEl.style.left = (rect.left - wrapperRect.left + (rect.width / 2)) + "px";
    tooltipEl.style.top = (rect.top - wrapperRect.top - tooltipEl.offsetHeight - 8) + "px";
    tooltipEl.style.transform = "translateX(-50%)";
}
