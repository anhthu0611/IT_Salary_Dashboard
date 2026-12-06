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

  // Reset all: every filter back to how the page opens
  document.getElementById("reset-all").addEventListener("click", resetAllFilters);
}

// ----- Reset all -----
// Field = all fields, DevType = all roles, Region = Global, Country = none.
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

// ----- redraw: filter rows, then call the draw function of the open tab -----
function updateDashboard() {
  if (state.activeTab === "heatmap") {
    drawHeatmap(getHeatmapRows());
  } else {
    updateMainTab();
  }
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
