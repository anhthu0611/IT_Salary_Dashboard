// main.js - start the dashboard, connect the filters, redraw when anything changes.

function setupFilters() {
  setupDropdownToggles();

  // Field of Work: all ticked at the start
  state.fields = new Set(fieldList);
  buildMultiDropdown("field-dropdown", fieldList, state.fields, "All fields", onFieldChange);

  // DevType: all job types of the ticked fields
  rebuildDevTypeDropdown();

  // Region: Global + the regions
  rebuildRegionDropdown();

  // Country: disabled until a region is picked
  rebuildCountryDropdown();
  
  // Heatmap filters: Experience + Metric
  setupHeatmapFilters();

  // Reset all: every filter back to how the page opens
  document.getElementById("reset-all").addEventListener("click", resetAllFilters);
}

// ----- Reset all -----
// Field = all fields, DevType = all roles, Region = Global, Country = none,
// Sort = salary, Metric = Mean (Show detail stays open or closed as it was).
// Region view goes back to its start text and Country view hides (both follow state in updateDashboard).
function resetAllFilters() {
  closeAllPanels();
  hideTooltip();

  state.fields.clear();
  fieldList.forEach(function (field) { state.fields.add(field); });
  buildMultiDropdown("field-dropdown", fieldList, state.fields, "All fields", onFieldChange);
  rebuildDevTypeDropdown();

  state.region = "Global";
  state.country = null;
  rebuildRegionDropdown();
  rebuildCountryDropdown();

  // Experience filter lives on the Heatmap tab (T2). When it exists, it should define
  // resetExperienceFilter() to tick all 6 buckets again; Reset all calls it here.
  if (typeof resetExperienceFilter === "function") resetExperienceFilter();

  // Sort, Metric and the Median switch back to their start values. Show detail is NOT closed.
  state.showMedian = false;
  state.sortBy = "salary";
  state.metric = "mean";
  applyDetailMode();

  updateDashboard();
}

// ----- field changed: DevType list follows the ticked fields (and resets to all ticked) -----
function onFieldChange() {
  rebuildDevTypeDropdown();
  updateDashboard();
}

function rebuildDevTypeDropdown() {
  const available = getAvailableDevTypes();
  state.devTypes = new Set(available);
  buildMultiDropdown("devtype-dropdown", available, state.devTypes, "All roles", updateDashboard);
}

// ----- region -----
function rebuildRegionDropdown() {
  const options = [{ value: "Global", label: "Global" }].concat(
    regionList.map(function (r) { return { value: r, label: r }; })
  );
  buildSingleDropdown("region-dropdown", options, state.region, onRegionPick);
}

function onRegionPick(region) {
  state.region = region;
  state.country = null;       // new region -> country resets
  rebuildRegionDropdown();
  rebuildCountryDropdown();
  updateDashboard();
}

// ----- country -----
function rebuildCountryDropdown() {
  const hasRegion = state.region !== "Global";
  setDropdownEnabled("country-dropdown", hasRegion);
  document.getElementById("country-hint").hidden = hasRegion;

  let options = [{ value: "", label: "All countries" }];
  if (hasRegion) {
    options = options.concat(getCountriesOfRegion(state.region).map(function (c) {
      return { value: c, label: c };
    }));
  }
  buildSingleDropdown("country-dropdown", options, state.country || "", onCountryPick);
}

function onCountryPick(country) {
  state.country = country === "" ? null : country;
  rebuildCountryDropdown();
  updateDashboard();
}

// ----- Show detail button + Mean/Median switch (top-right of the chart) -----
function setupDetailButton() {
  document.getElementById("detail-btn").addEventListener("click", switchDetailMode);

  // Median switch: only shows / hides the ticks, the data does not change -> no redraw needed
  document.getElementById("median-switch").addEventListener("click", function () {
    state.showMedian = !state.showMedian;
    applyMedianSwitch();
  });

    document.querySelectorAll("#sort-switch .toggle-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      state.sortBy = button.dataset.sort;
      applyDetailMode();
      updateDashboard();
    });
  });
  document.querySelectorAll("#metric-switch .toggle-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      state.metric = button.dataset.metric;
      applyDetailMode();
      updateDashboard();
    });
  });
}

  document.querySelectorAll("#metric-switch .toggle-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      state.metric = button.dataset.metric;
      applyDetailMode();
      updateDashboard();
    });
  });

// Median switch look + ticks + legend line follow state.showMedian
function applyMedianSwitch() {
  const sw = document.getElementById("median-switch");
  sw.classList.toggle("on", state.showMedian);
  sw.setAttribute("aria-checked", state.showMedian ? "true" : "false");
  d3.select("#main-chart .median-ticks").classed("is-hidden", !state.showMedian);
  document.getElementById("legend-median").hidden = !state.showMedian;
}

// fade the old chart out, swap, then the new chart fades in (see chartIn in style.css)
let switchingChart = false;
function switchDetailMode() {
  if (switchingChart) return;            // ignore clicks while the animation is running
  switchingChart = true;

  const oldChart = document.getElementById(state.detailMode ? "detail-chart" : "main-chart");
  oldChart.classList.add("fade-out");

  setTimeout(function () {
    oldChart.classList.remove("fade-out");
    state.detailMode = !state.detailMode;
    applyDetailMode();
    updateDashboard();
    switchingChart = false;
  }, 300);
}

// show/hide the pieces that belong to normal view or detail view
function applyDetailMode() {
  hideTooltip();
  document.getElementById("main-chart").hidden = state.detailMode;
  document.getElementById("detail-chart").hidden = !state.detailMode;
  document.getElementById("sort-switch").hidden = !state.detailMode;
  document.getElementById("metric-switch").hidden = !state.detailMode;
  document.getElementById("legend-main").hidden = state.detailMode;
  document.getElementById("legend-detail").hidden = !state.detailMode;
  document.getElementById("detail-btn").textContent = state.detailMode ? "Show less" : "Show detail";
  document.getElementById("median-switch").hidden = state.detailMode;   // detail view has its own Mean/Median
  applyMedianSwitch();
  document.getElementById("legend-metric").textContent = metricLabel(state.metric);
  document.querySelectorAll("#sort-switch .toggle-btn").forEach(function (b) {
    b.classList.toggle("active", b.dataset.sort === state.sortBy);
  });
  document.querySelectorAll("#metric-switch .toggle-btn").forEach(function (b) {
    b.classList.toggle("active", b.dataset.metric === state.metric);
  });
}

// ----- tabs: click only changes state.activeTab, shows that tab's controls, then redraws -----
function setupTabs() {
  document.querySelectorAll(".tab[data-tab]").forEach(function (button) {
    button.addEventListener("click", function () {
      state.activeTab = button.dataset.tab;
      document.querySelectorAll(".tab[data-tab]").forEach(function (b) {
        b.classList.toggle("active", b === button);
      });
      closeAllPanels();
      hideTooltip();
      showActiveTabParts();
      updateDashboard();
    });
  });
}

// every element with data-tabs="main heatmap" is shown only on the tabs listed
function showActiveTabParts() {
  document.querySelectorAll("[data-tabs]").forEach(function (part) {
    part.hidden = part.dataset.tabs.split(" ").indexOf(state.activeTab) < 0;
  });
  document.getElementById("layout").classList.toggle("no-side", state.activeTab !== "main");
}
// ----- Heatmap filters: Experience + Metric -----
function setupHeatmapFilters() {
  const box = document.getElementById("experience-buttons");
  box.innerHTML = "";
  experienceBuckets.forEach(function (b) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill";
    btn.dataset.bucket = b;
    btn.textContent = b;
    box.appendChild(btn);
  });

  box.addEventListener("click", function (event) {
    const btn = event.target.closest(".pill");
    if (!btn) return;
    const b = btn.dataset.bucket;
    if (state.expBuckets.has(b)) {
      if (state.expBuckets.size === 1) return;   // don't allow all 6 to be unticked
      state.expBuckets.delete(b);
    } else {
      state.expBuckets.add(b);
    }
    renderHeatmapFilters();
    updateDashboard();
  });

  // Metric: 2 buttons, one listener for the group
  document.querySelector(".seg-group").addEventListener("click", function (event) {
    const btn = event.target.closest(".seg-btn");
    if (!btn) return;
    state.heatmapMetric = btn.dataset.metric;
    renderHeatmapFilters();
    updateDashboard();
  });

  renderHeatmapFilters();
}


// ----- redraw the heatmap filters (Experience + Metric) -----
function renderHeatmapFilters() {
  document.querySelectorAll("#experience-buttons .pill").forEach(function (btn) {
    btn.classList.toggle("off", !state.expBuckets.has(btn.dataset.bucket));
  });
  document.getElementById("experience-count").textContent =
    state.expBuckets.size + " of " + experienceBuckets.length + " buckets";

  document.querySelectorAll(".seg-btn").forEach(function (btn) {
    btn.classList.toggle("active", btn.dataset.metric === state.heatmapMetric);
  });
}

// ----- Reset experience filter: tick all 6 buckets, reset metric to median -----
function resetExperienceFilter() {
  experienceBuckets.forEach(function (b) { state.expBuckets.add(b); });
  state.heatmapMetric = "median";
  renderHeatmapFilters();
}

// title + subtitle heatmap
function updateHeatmapSubtitle() {
  const metricName = state.heatmapMetric === "mean" ? "Mean" : "Median";
  const buckets = experienceBuckets.filter(function (b) { return state.expBuckets.has(b); });
  const expText = buckets.length === experienceBuckets.length
    ? "all 6 buckets"
    : buckets.join(", ") + " yrs";
  const place = state.region;   // heatmap ignores Country

  document.getElementById("heatmap-title").textContent =
    metricName + " salary (USD / yr) by DevType × Experience";
  document.getElementById("heatmap-subtitle").textContent =
    "Experience: " + expText + " · Region: " + place + " · Hatched = N < 10";
}
// ----- redraw: filter rows, then call the draw function of the open tab -----
function updateDashboard() {
  if (state.activeTab === "heatmap") {
    drawHeatmap(getHeatmapRows(), state.heatmapMetric, state.expBuckets);
    updateHeatmapSubtitle();
    return;
  }
  updateMainTab();
}

function updateMainTab() {
  const rows = getChartRows();
  // main chart order is always mean, high -> low (no Sort by / Metric button)
  const summary = sortByMetric(summarizeBy(rows, "devType"), "mean");

    if (state.detailMode) {
        // order: by respondents ("n") or by the selected salary metric, big -> small
    const sortKey = state.sortBy === "respondents" ? "n" : state.metric;
    drawDetailChart(sortByMetric(summary, sortKey));
  } else {
    drawMainChart(summary);
  }
  updateChartSubtitle();
  updateTiles(summary);
  updateRegionView();
  updateCountryView();
}

async function startDashboard() {
  allRows = await loadSalaryData(DATA_PATH);
  buildLookups();
  initMainChart();
  initDetailChart();
  initHeatmap();
  setupFilters();
  setupTabs();
  setupDetailButton();
  applyDetailMode();
  showActiveTabParts();
  updateDashboard();
}

startDashboard();
