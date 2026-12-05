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

  // Metric toggle
  document.querySelectorAll("#metric-toggle .toggle-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      state.metric = button.dataset.metric;
      document.querySelectorAll("#metric-toggle .toggle-btn").forEach(function (b) {
        b.classList.toggle("active", b === button);
      });
      updateDashboard();
    });
  });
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
  const summary = sortByMetric(summarizeBy(rows, "devType"), state.metric);

  drawMainChart(summary);
  updateChartSubtitle();
  updateTiles(summary);
  updateRegionView();
  updateCountryView();
}

async function startDashboard() {
  allRows = await loadSalaryData(DATA_PATH);
  buildLookups();
  initMainChart();
  initHeatmap();
  setupFilters();
  setupTabs();
  showActiveTabParts();
  updateDashboard();
}

startDashboard();
