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

  // Advanced Visualizations
  renderDayOfWeekChart(data);
  renderTopLocationsChart(data);
  renderMoodActivityChart(data);
  renderVolumeMoodChart(data);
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

function renderDayOfWeekChart(data) {
    const ctx = document.getElementById("dayOfWeekChart").getContext("2d");
    if (chartInstances.dayOfWeek) chartInstances.dayOfWeek.destroy();

    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const entries = days.map((_, i) => data.dayOfWeek[i].entries);
    const words = days.map((_, i) => data.dayOfWeek[i].words);

    chartInstances.dayOfWeek = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: days,
            datasets: [
                {
                    label: "Entries",
                    data: entries,
                    backgroundColor: "rgba(16, 185, 129, 0.7)",
                    yAxisID: 'y'
                },
                {
                    label: "Words",
                    data: words,
                    backgroundColor: "rgba(59, 130, 246, 0.7)",
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { type: 'linear', position: 'left', title: {display: true, text: "Entries"} },
                y1: { type: 'linear', position: 'right', title: {display: true, text: "Words"}, grid: {drawOnChartArea: false} }
            }
        }
    });
}

function renderTopLocationsChart(data) {
    const ctx = document.getElementById("topLocationsChart").getContext("2d");
    if (chartInstances.topLocations) chartInstances.topLocations.destroy();

    // Sort locations by count
    const sortedLocs = Object.keys(data.topLocations).sort((a, b) => data.topLocations[b] - data.topLocations[a]).slice(0, 10);
    const counts = sortedLocs.map(l => data.topLocations[l]);

    chartInstances.topLocations = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedLocs,
            datasets: [{
                label: "Visits/Entries",
                data: counts,
                backgroundColor: "#8b5cf6",
                borderRadius: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false, indexAxis: 'y',
            plugins: { legend: { display: false } }
        }
    });
}

function renderMoodActivityChart(data) {
    const ctx = document.getElementById("moodActivityChart").getContext("2d");
    if (chartInstances.moodActivity) chartInstances.moodActivity.destroy();

    // Find top 8 overall activities to put on the radar axes to avoid clutter
    const topActivities = Object.keys(data.activities).sort((a,b) => data.activities[b] - data.activities[a]).slice(0, 8);
    const moods = Object.keys(data.moodActivity);

    // Default colors for moods mapping roughly to sentiment colors if possible, or random
    const defaultColors = ["rgba(16, 185, 129, 0.5)", "rgba(59, 130, 246, 0.5)", "rgba(245, 158, 11, 0.5)", "rgba(239, 68, 68, 0.5)", "rgba(139, 92, 246, 0.5)"];

    const datasets = moods.map((mood, idx) => {
        const dataPoints = topActivities.map(act => data.moodActivity[mood][act] || 0);
        return {
            label: mood,
            data: dataPoints,
            backgroundColor: defaultColors[idx % defaultColors.length],
            borderColor: defaultColors[idx % defaultColors.length].replace("0.5", "1"),
            fill: true
        };
    });

    chartInstances.moodActivity = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: topActivities,
            datasets: datasets
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: { r: { ticks: { stepSize: 1 } } }
        }
    });
}

function renderVolumeMoodChart(data) {
    const ctx = document.getElementById("volumeMoodChart").getContext("2d");
    if (chartInstances.volumeMood) chartInstances.volumeMood.destroy();

    const moods = Object.keys(data.volumeMood);
    const avgWords = moods.map(m => {
        const mData = data.volumeMood[m];
        return mData.entries > 0 ? Math.round(mData.words / mData.entries) : 0;
    });

    const defaultColors = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"];

    chartInstances.volumeMood = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: moods,
            datasets: [{
                label: "Average Words per Entry",
                data: avgWords,
                backgroundColor: defaultColors.slice(0, moods.length),
                borderRadius: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { title: { display: true, text: "Avg Word Count" } } }
        }
    });
}
