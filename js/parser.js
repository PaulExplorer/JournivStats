// js/parser.js

export async function parseZip(file) {
  // This will load 'JSZip' from the global window boundary (since we included it via script tag)
  const jszip = new JSZip();

  console.log("Loading zip file...");
  const zip = await jszip.loadAsync(file);

  // Find data.json
  let dataFile = null;
  zip.forEach((relativePath, zipEntry) => {
    if (relativePath.endsWith("data.json")) {
      dataFile = zipEntry;
    }
  });

  if (!dataFile) {
    throw new Error("data.json not found in the ZIP archive.");
  }

  const jsonString = await dataFile.async("text");
  const rawData = JSON.parse(jsonString);

  return rawData;
}

export function processData(rawData, filters = {}) {
  const processed = {
    totalWords: 0,
    totalEntries: 0,
    totalMedia: 0,
    entriesWithMedia: 0,
    bestDay: { date: null, words: 0 },
    timeline: {}, // { "YYYY-MM-DD": { words, entries, moodScoreSum, moodCount } }
    moods: {}, // { "Awesome": 5 }
    activities: {}, // { "Exercise": 2 }
    locations: [], // Array of { date, lat, lng, name, mood }
    dayOfWeek: { 0: { entries: 0, words: 0 }, 1: { entries: 0, words: 0 }, 2: { entries: 0, words: 0 }, 3: { entries: 0, words: 0 }, 4: { entries: 0, words: 0 }, 5: { entries: 0, words: 0 }, 6: { entries: 0, words: 0 } },
    moodActivity: {}, // { moodName: { activityName: count } }
    volumeMood: {},   // { moodName: { words: 0, entries: 0 } }
    topLocations: {}, // { locationName: count }
    moodColors: {}    // { "Awesome": "#10b981" }
  };

  // Build a consistent color dictionary for moods based on score (1-5)
  const scoreColors = {
      1: "#fca5a5", // Bad (Red)
      2: "#fcd34d", // Meh (Yellow)
      3: "#93c5fd", // Okay (Blue-ish)
      4: "#6ee7b7", // Good (Light Green)
      5: "#10b981", // Awesome (Green)
  };

  (rawData.mood_definitions || []).forEach(m => {
      processed.moodColors[m.name] = scoreColors[m.score] || "#8b5cf6"; // Default purple fallback
  });

  let moments = rawData.moments || [];

  // Apply Time Period Filters
  if (filters.year) {
    moments = moments.filter((m) => {
      const dateObj = m.logged_date_tz
        ? new Date(m.logged_date_tz)
        : new Date(m.logged_at_utc || m.created_at);
      return dateObj.getFullYear().toString() === filters.year;
    });
  }

  if (filters.month) {
    moments = moments.filter((m) => {
      const dateObj = m.logged_date_tz
        ? new Date(m.logged_date_tz)
        : new Date(m.logged_at_utc || m.created_at);
      return (dateObj.getMonth() + 1).toString() === filters.month;
    });
  }

  processed.totalEntries = moments.length;

  // Iterate moments to aggregate stats manually
  moments.forEach((moment) => {
    const text = moment.entry?.content_plain_text || "";

    // Manual Word Count overriding the internal stat
    const wordCount = countWords(text);
    processed.totalWords += wordCount;

    // Best effort extraction of date for other tracking
    const dateObj = moment.logged_date_tz
      ? new Date(moment.logged_date_tz)
      : new Date(moment.logged_at_utc || moment.created_at);
    const dateStr = dateObj.toISOString().split("T")[0];

    // Day of Week tracking
    const dayIndex = dateObj.getDay(); // 0 is Sunday, 6 is Saturday
    processed.dayOfWeek[dayIndex].entries += 1;
    processed.dayOfWeek[dayIndex].words += wordCount;

    // Timeline aggregation
    if (!processed.timeline[dateStr]) {
      processed.timeline[dateStr] = {
        words: 0,
        entries: 0,
        moodScoreSum: 0,
        moodCount: 0,
      };
    }
    processed.timeline[dateStr].words += wordCount;
    processed.timeline[dateStr].entries += 1;

    // Gather media
    const media = moment.media || [];
    processed.totalMedia += media.length;
    if (media.length > 0) processed.entriesWithMedia += 1;

    // Process Mood & Activities
    const moodName = moment.primary_mood_name;
    const moodActivities = moment.mood_activity || [];

    if (moodName) {
      processed.moods[moodName] = (processed.moods[moodName] || 0) + 1;

      // Find score for the average mood chart
      const moodDef = (rawData.mood_definitions || []).find(
        (m) => m.name === moodName,
      );
      if (moodDef) {
        processed.timeline[dateStr].moodScoreSum += moodDef.score;
        processed.timeline[dateStr].moodCount += 1;
      }

      // Volume vs Mood correlation
      if (!processed.volumeMood[moodName]) {
          processed.volumeMood[moodName] = { words: 0, entries: 0 };
      }
      processed.volumeMood[moodName].words += wordCount;
      processed.volumeMood[moodName].entries += 1;

      // Mood vs Activity correlation
      if (!processed.moodActivity[moodName]) {
          processed.moodActivity[moodName] = {};
      }
      moodActivities.forEach((ma) => {
          if (ma.activity_name) {
              processed.moodActivity[moodName][ma.activity_name] = 
                  (processed.moodActivity[moodName][ma.activity_name] || 0) + 1;
          }
      });
    }

    // Process General Activities (Independent of mood mapping above)
    moodActivities.forEach((ma) => {
      if (ma.activity_name) {
        processed.activities[ma.activity_name] =
          (processed.activities[ma.activity_name] || 0) + 1;
      }
    });

    // Location extraction logic
    let lat = moment.latitude;
    let lng = moment.longitude;
    let locName = null;

    if (moment.location_json) {
      lat = moment.location_json.latitude || lat;
      lng = moment.location_json.longitude || lng;
      locName = moment.location_json.name || moment.location_json.locality;
    }

    if (locName) {
        processed.topLocations[locName] = (processed.topLocations[locName] || 0) + 1;
    }

    // We store the raw entries first. Will forward-fill missing locations afterwards as requested by the user.
    processed.locations.push({
      date: dateStr,
      utcDate: moment.logged_at_utc || moment.created_at,
      lat: lat,
      lng: lng,
      name: locName,
      mood: moodName,
    });
  });

  // Calculate best day words from aggregated daily totals
  Object.entries(processed.timeline).forEach(([date, dayData]) => {
    if (dayData.words > processed.bestDay.words) {
      processed.bestDay.words = dayData.words;
      processed.bestDay.date = date;
    }
  });

  // Sort locations by date to properly draw lines and fill missing gaps
  processed.locations.sort((a, b) => new Date(a.utcDate) - new Date(b.utcDate));

  // Forward-fill missing locations (User requirement: "If no data given a certain day, take the last given location. If no location given before, do not count this day")
  let lastKnownLocation = null;
  const filledLocations = [];

  for (let i = 0; i < processed.locations.length; i++) {
    const loc = processed.locations[i];
    if (loc.lat != null && loc.lng != null) {
      lastKnownLocation = { lat: loc.lat, lng: loc.lng, name: loc.name };
      filledLocations.push(loc);
    } else if (lastKnownLocation != null) {
      // Fill missing with last known
      loc.lat = lastKnownLocation.lat;
      loc.lng = lastKnownLocation.lng;
      loc.name = lastKnownLocation.name;
      filledLocations.push(loc);
    }
  }

  // Deduplicate consecutive identical locations to reduce clicks for "Next Destination"
  const journeyStays = [];
  let currentStay = null;

  for (let i = 0; i < filledLocations.length; i++) {
    const loc = filledLocations[i];
    if (!currentStay) {
      currentStay = { ...loc, endDate: loc.date };
    } else {
      // If we are at the exact same coordinates, just extend the stay duration
      if (currentStay.lat === loc.lat && currentStay.lng === loc.lng) {
        currentStay.endDate = loc.date;
      } else {
        journeyStays.push(currentStay);
        currentStay = { ...loc, endDate: loc.date };
      }
    }
  }
  if (currentStay) {
    journeyStays.push(currentStay);
  }

  // Format date strings to reflect multi-day stays
  journeyStays.forEach((stay) => {
    if (stay.date !== stay.endDate) {
      stay.date = `${stay.date} to ${stay.endDate}`;
    }
  });

  processed.locations = journeyStays;

  return processed;
}

function countWords(str) {
  if (!str || str.trim().length === 0) return 0;
  // split by whitespace (spaces, tabs, newlines)
  return str.trim().split(/\s+/).length;
}
