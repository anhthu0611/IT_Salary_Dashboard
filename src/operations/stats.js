// stats.js - small helper functions (median/mean per group, ranking, formatting)
const LOW_SAMPLE = 10;

// rows -> [{ key, n, median, mean }]  grouped by one column (e.g. "devType")
function summarizeBy(rows, columnName) {
  const groups = d3.group(rows, function (d) { return d[columnName]; });
  return Array.from(groups, function (entry) {
    const key = entry[0];
    const items = entry[1];
    const pay = items.map(function (d) { return d.salary; });
    return { key: key, n: items.length, median: d3.median(pay), mean: d3.mean(pay) };
  });
}

function sortByMetric(list, metric) {
  return list.slice().sort(function (a, b) { return b[metric] - a[metric]; });
}

// returns { rank, total } or null if the key is not in the list
function rankOf(list, key, metric) {
  const sorted = sortByMetric(list, metric);
  const index = sorted.findIndex(function (d) { return d.key === key; });
  if (index < 0) return null;
  return { rank: index + 1, total: sorted.length };
}

function ordinal(n) {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return n + "th";
  const last = n % 10;
  if (last === 1) return n + "st";
  if (last === 2) return n + "nd";
  if (last === 3) return n + "rd";
  return n + "th";
}

function formatMoney(value) { return "$" + d3.format(",.0f")(value); }
function formatK(value) { return "$" + Math.round(value / 1000) + "k"; }
function metricLabel(metric) { return metric === "median" ? "Median" : "Mean"; }
