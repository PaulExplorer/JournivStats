// js/map.js

let mapInstance = null;
let polylineLayer = null;
let markersLayer = null;

let currentMapData = null;
let currentStepIndex = -1;
let currentMarker = null; // Highlight marker for the current step

export function initMap() {
  if (mapInstance) return; // Prevent re-initialization error

  // Initial map setup, centered roughly on the world
  mapInstance = L.map("map-container").setView([20, 0], 2);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 18,
  }).addTo(mapInstance);

  markersLayer = L.layerGroup().addTo(mapInstance);
  polylineLayer = L.layerGroup().addTo(mapInstance);
}

export function updateMap(data) {
  if (!mapInstance) return;

  // Clear previous layers
  markersLayer.clearLayers();
  polylineLayer.clearLayers();
  if (currentMarker) mapInstance.removeLayer(currentMarker);
  currentMarker = null;
  currentStepIndex = -1;

  if (!data || !data.locations || data.locations.length === 0) {
    // Reset view if no data
    mapInstance.setView([20, 0], 2);
    document.getElementById("map-controls").classList.add("hidden");
    return;
  }

  // Store reference for tracking
  currentMapData = data.locations;

  const latlngs = [];
  const bounds = L.latLngBounds();

  data.locations.forEach((loc, index) => {
    if (loc.lat != null && loc.lng != null) {
      const latlng = [loc.lat, loc.lng];
      latlngs.push(latlng);
      bounds.extend(latlng);

      // Create a marker for each point
      let tooltipText = `<b>${loc.date}</b>`;
      if (loc.name) tooltipText += `<br/>${loc.name}`;
      if (loc.mood) tooltipText += `<br/>Mood: ${loc.mood}`;

      // Styling: highlight the first and last differently if we want,
      // but for simplicity just standard markers or small circles.
      const marker = L.circleMarker(latlng, {
        radius: 6,
        fillColor: "#3b82f6",
        color: "#ffffff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8,
      }).bindTooltip(tooltipText);

      markersLayer.addLayer(marker);
    }
  });

  // Draw the path between the lines
  if (latlngs.length > 1) {
    const polyline = L.polyline(latlngs, {
      color: "#3b82f6",
      weight: 3,
      opacity: 0.5,
      dashArray: "5, 10",
    });
    polylineLayer.addLayer(polyline);
  }

  // Fit map bounds to show all points
  if (latlngs.length > 0) {
    // Add a bit of padding so pins aren't cut off on the edge
    mapInstance.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });

    // Show tracking controls
    document.getElementById("map-controls").classList.remove("hidden");
    updateMapTrackerUI();
  }
}

export function nextMapStep() {
  if (!currentMapData || currentMapData.length === 0) return;
  if (currentStepIndex < currentMapData.length - 1) {
    currentStepIndex++;
    focusOnCurrentStep();
  }
}

export function prevMapStep() {
  if (!currentMapData || currentMapData.length === 0) return;
  if (currentStepIndex > 0) {
    currentStepIndex--;
    focusOnCurrentStep();
  } else if (currentStepIndex === 0) {
    // Reset to full view
    currentStepIndex = -1;
    focusOnCurrentStep();
  }
}

function focusOnCurrentStep() {
  updateMapTrackerUI();

  if (currentMarker) {
    mapInstance.removeLayer(currentMarker);
    currentMarker = null;
  }

  if (currentStepIndex === -1) {
    // Reset to default bounds
    const bounds = L.latLngBounds();
    currentMapData.forEach((loc) => {
      if (loc.lat != null && loc.lng != null) bounds.extend([loc.lat, loc.lng]);
    });
    mapInstance.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    return;
  }

  const loc = currentMapData[currentStepIndex];
  if (loc.lat != null && loc.lng != null) {
    const latlng = [loc.lat, loc.lng];

    mapInstance.flyTo(latlng, 10, { duration: 1.5 });

    let tooltipText = `<b>${loc.date}</b>`;
    if (loc.name) tooltipText += `<br/>${loc.name}`;

    currentMarker = L.circleMarker(latlng, {
      radius: 10,
      fillColor: "#ef4444",
      color: "#ffffff",
      weight: 3,
      opacity: 1,
      fillOpacity: 1,
    })
      .bindTooltip(tooltipText)
      .addTo(mapInstance);

    currentMarker.openTooltip();
  }
}

function updateMapTrackerUI() {
  const infoEl = document.getElementById("map-step-info");
  if (currentStepIndex === -1) {
    infoEl.textContent = `All Destinations (${currentMapData.length} total)`;
  } else {
    const loc = currentMapData[currentStepIndex];
    infoEl.textContent = `Destination ${currentStepIndex + 1} of ${currentMapData.length}: ${loc.date}`;
  }

  document.getElementById("btn-map-prev").disabled = currentStepIndex === -1;
  document.getElementById("btn-map-next").disabled =
    currentStepIndex === currentMapData.length - 1;
}

export function triggerMapResize() {
  if (mapInstance) {
    // Timeout gives browser time to render display:block before calculating size
    setTimeout(() => {
        mapInstance.invalidateSize();
    }, 100);
  }
}
