// js/charts.js

let chartInstances = {};

export function initCharts() {
  // Optionally pre-initialize empty states
}

export function updateAllCharts(data) {
  if (!data) return;

  renderTimelineChart(data);
  renderMoodChart(data);
  renderActivitiesChart(data);
  renderProportionChart(data);
  renderAverageMoodChart(data);
}

function renderTimelineChart(data) {
  const ctx = document.getElementById("timelineChart").getContext("2d");

  if (chartInstances.timeline) {
    chartInstances.timeline.destroy();
  }

  const labels = Object.keys(data.timeline).sort();
  const wordData = labels.map((l) => data.timeline[l].words);
  const entryData = labels.map((l) => data.timeline[l].entries);

  chartInstances.timeline = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Words Written",
          data: wordData,
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          yAxisID: "y",
          fill: true,
          tension: 0.3,
        },
        {
          label: "Entries",
          data: entryData,
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          yAxisID: "y1",
          type: "bar",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      scales: {
        y: {
          type: "linear",
          display: true,
          position: "left",
          title: { display: true, text: "Words" },
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          grid: { drawOnChartArea: false },
          title: { display: true, text: "Entries" },
        },
      },
    },
  });
}

function renderMoodChart(data) {
  const ctx = document.getElementById("moodChart").getContext("2d");

  if (chartInstances.mood) chartInstances.mood.destroy();

  const labels = Object.keys(data.moods);
  const moodCounts = labels.map((l) => data.moods[l]);

  // Attempt graceful colors based on general sentiment
  const defaultColors = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"];

  chartInstances.mood = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          data: moodCounts,
          backgroundColor: defaultColors.slice(0, labels.length),
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" },
      },
    },
  });
}

function renderActivitiesChart(data) {
  const ctx = document.getElementById("activitiesChart").getContext("2d");

  if (chartInstances.activities) chartInstances.activities.destroy();

  const labels = Object.keys(data.activities).sort(
    (a, b) => data.activities[b] - data.activities[a],
  );
  const counts = labels.map((l) => data.activities[l]);

  chartInstances.activities = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels.slice(0, 10), // Top 10 max
      datasets: [
        {
          label: "Occurrences",
          data: counts.slice(0, 10),
          backgroundColor: "#3b82f6",
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      plugins: {
        legend: { display: false },
      },
    },
  });
}

function renderProportionChart(data) {
  const ctx = document.getElementById("proportionChart").getContext("2d");
  if (chartInstances.proportion) chartInstances.proportion.destroy();

  chartInstances.proportion = new Chart(ctx, {
    type: "pie",
    data: {
      labels: ["Entries without Media", "Entries with Media"],
      datasets: [
        {
          data: [
            Math.max(0, data.totalEntries - data.entriesWithMedia),
            data.entriesWithMedia,
          ],
          backgroundColor: ["#e2e8f0", "#8b5cf6"],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" },
      },
    },
  });
}

function renderAverageMoodChart(data) {
  const ctx = document.getElementById("averageMoodChart").getContext("2d");
  if (chartInstances.avgMood) chartInstances.avgMood.destroy();

  const labels = Object.keys(data.timeline).sort();
  const scores = labels.map((l) => {
    const day = data.timeline[l];
    if (day.moodCount === 0) return null;
    return day.moodScoreSum / day.moodCount;
  });

  chartInstances.avgMood = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Average Mood Score (1-5)",
          data: scores,
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245, 158, 11, 0.1)",
          tension: 0.3,
          fill: true,
          spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          min: 1,
          max: 5,
          title: { display: true, text: "Score" },
        },
      },
    },
  });
}
