// state.js - the current filter choices + the data, and helpers to filter it.
const state = {
  activeTab: "main",     // "main" or "heatmap"
  sortBy: "salary",      // detail view order: "salary" (Mean/Median) or "respondents"
  detailMode: false,     // false = normal bar+line chart, true = "Show detail" (respondents | salary)
  showMedian: false,     // main chart: median ticks on/off (Median switch, off when the page opens)
  fields: new Set(),     // ticked fields of work
  devTypes: new Set(),   // ticked DevTypes
  region: "Global",
  country: null,         // null = all countries
  metric: "mean",        // "mean" or "median". No filter button any more (Phase 3); kept for the
                         // tiles / Region / Country ranks and the future Mean/Median button on the chart
  heatmapMetric: "median",
  expBuckets: new Set(["0-2", "3-5", "6-10", "11-20", "21-30", "30+"])
};

let allRows = [];
let fieldList = [];
let regionList = [];
const devTypesByField = new Map();

function sortOtherLast(a, b) {
  if (a === "Other" && b !== "Other") return 1;
  if (b === "Other" && a !== "Other") return -1;
  return d3.ascending(a, b);
}

function buildLookups() {
  fieldList = Array.from(new Set(allRows.map(function (d) { return d.field; }))).sort(sortOtherLast);
  regionList = Array.from(new Set(allRows.map(function (d) { return d.region; })))
    .filter(function (r) { return r !== "Unknown"; })
    .sort(d3.ascending);

  fieldList.forEach(function (field) {
    const types = new Set(allRows.filter(function (d) { return d.field === field; })
      .map(function (d) { return d.devType; }));
    devTypesByField.set(field, Array.from(types).sort(d3.ascending));
  });
}

// DevTypes that belong to the currently ticked fields
function getAvailableDevTypes() {
  let list = [];
  state.fields.forEach(function (field) {
    list = list.concat(devTypesByField.get(field) || []);
  });
  return list.sort(d3.ascending);
}

function getCountriesOfRegion(region) {
  const set = new Set();
  allRows.forEach(function (d) { if (d.region === region) set.add(d.country); });
  return Array.from(set).sort(d3.ascending);
}

// rows that pass Field of Work + DevType (before region/country)
function getRoleRows() {
  return allRows.filter(function (d) {
    return state.fields.has(d.field) && state.devTypes.has(d.devType);
  });
}

// rows that pass every filter - this is what the main chart uses
function getChartRows() {
  let rows = getRoleRows();
  if (state.region !== "Global") {
    rows = rows.filter(function (d) { return d.region === state.region; });
  }
  if (state.country) {
    rows = rows.filter(function (d) { return d.country === state.country; });
  }
  return rows;
}

// rows for the heatmap tab, grouped by DevType x Experience.
// Uses Field of Work + DevType + Region. Country is NOT applied: the heatmap always shows
// the whole region, even if a country is picked on the main tab.
function getHeatmapRows() {
  let rows = getRoleRows();
  if (state.region !== "Global") {
    rows = rows.filter(function (d) { return d.region === state.region; });
  }
  rows = rows.filter(function (d) {
    return d.expBucket && Number.isFinite(d.salary);
  });

  const grouped = d3.rollup(
    rows,
    function (list) {
      const salaries = list.map(function (d) { return d.salary; });
      return {
        amount: list.length,
        average: d3.mean(salaries),
        median: d3.median(salaries)
      };
    },
    function (d) { return d.devType; },
    function (d) { return d.expBucket; }
  );

  const result = [];
  grouped.forEach(function (byBucket, devType) {
    byBucket.forEach(function (stats, expBucket) {
      result.push({
        devType: devType,
        expBucket: expBucket,
        amount: stats.amount,
        average: stats.average,
        median: stats.median
      });
    });
  });
  return result;
}
function resetExperienceFilter() {
  ["0-2", "3-5", "6-10", "11-20", "21-30", "30+"].forEach(function (b) {
    state.expBuckets.add(b);
  });
}