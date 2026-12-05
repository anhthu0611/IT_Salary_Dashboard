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

  setupDetailControls();
}

// ----- Show more detail / Show less, Scale and Mean/Median buttons of the detail view -----
function setupDetailControls() {
  document.getElementById("detail-toggle").addEventListener("click", function () {
    state.detailOpen = !state.detailOpen;
    hideTooltip();
    showDetailParts();
    updateDashboard();
  });

  setupToggle("scale-toggle", "scale", function (value) { state.countScale = value; });
  setupToggle("detail-metric-toggle", "metric", function (value) { state.metric = value; });
}

// a row of .toggle-btn buttons: click one -> it becomes active, onPick(its data value), redraw
function setupToggle(rootId, dataName, onPick) {
  const buttons = document.querySelectorAll("#" + rootId + " .toggle-btn");
  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      buttons.forEach(function (b) { b.classList.toggle("active", b === button); });
      onPick(button.dataset[dataName]);
      updateDashboard();
    });
  });
}

function showDetailParts() {
  document.getElementById("compact-view").hidden = state.detailOpen;
  document.getElementById("detail-view").hidden = !state.detailOpen;
  document.getElementById("detail-toggle").textContent = state.detailOpen ? "Show less" : "Show more detail";
  document.getElementById("chart-title").textContent = state.detailOpen
    ? "Respondents and salary by DevType"
    : "Mean and median yearly compensation by DevType";
  document.getElementById("layout").classList.toggle("detail-open", state.detailOpen && state.activeTab === "main");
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
  showDetailParts();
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

  if (state.detailOpen) {
    drawDetailChart(summary);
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
  showActiveTabParts();
  updateDashboard();
}

startDashboard();
