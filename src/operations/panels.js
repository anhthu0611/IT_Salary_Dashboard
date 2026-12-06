// panels.js - the 3 tiles under the chart + Region view + Country view.

function updateChartSubtitle() {
  let text = state.region === "Global" ? "Global" : state.region;
  if (state.country) text += " · " + state.country;
      let sortText = "mean salary";
  if (state.detailMode) sortText = state.sortBy === "respondents" ? "respondents" : state.metric + " salary";
  text += " · sorted by " + sortText + ", high to low";
  document.getElementById("chart-subtitle").textContent = text;
}

// ---------- 3 tiles ----------
function updateTiles(summary) {
  // tile 1: how many DevTypes are displayed + tiny bars of respondents
  document.getElementById("tile-count-value").textContent = summary.length;

  const spark = d3.select("#tile-count-spark");
  const maxN = d3.max(summary, function (d) { return d.n; }) || 1;
  const sx = d3.scaleBand().domain(d3.range(summary.length)).range([0, 160]).padding(0.2);
  spark.selectAll("rect")
    .data(summary)
    .join("rect")
    .attr("x", function (d, i) { return sx(i); })
    .attr("width", sx.bandwidth())
    .attr("y", function (d) { return 44 - (d.n / maxN) * 44; })
    .attr("height", function (d) { return (d.n / maxN) * 44; });

  // tile 2: highest-paying role (roles with N >= 10 first; if none, use all)
  const metric = state.metric;
  let pool = summary.filter(function (d) { return d.n >= LOW_SAMPLE; });
  if (pool.length === 0) pool = summary;

  const nameEl = document.getElementById("tile-top-name");
  const subEl = document.getElementById("tile-top-sub");
  if (pool.length === 0) {
    nameEl.textContent = "-";
    subEl.textContent = "No data";
  } else {
    const best = pool.reduce(function (a, b) { return b[metric] > a[metric] ? b : a; });
    nameEl.textContent = best.key;
    subEl.textContent = metricLabel(metric) + " salary " + formatMoney(best[metric]);
  }

  // tile 3: salary range of the low-sample roles
  const low = summary.filter(function (d) { return d.n < LOW_SAMPLE; });
  const lowEl = document.getElementById("tile-low-value");
  const lowSub = document.getElementById("tile-low-sub");
  if (low.length === 0) {
    lowEl.textContent = "None";
    lowSub.textContent = "All displayed roles have N ≥ 10";
  } else {
    const lowest = d3.min(low, function (d) { return d[metric]; });
    const highest = d3.max(low, function (d) { return d[metric]; });
    lowEl.textContent = low.length === 1 || Math.round(lowest) === Math.round(highest)
      ? formatK(lowest) : formatK(lowest) + "–" + formatK(highest);
    lowSub.textContent = "Among displayed roles (" + low.length + " role" + (low.length > 1 ? "s" : "") + ")";
  }
}

// ---------- Region view ----------
function updateRegionView() {
  const hint = document.getElementById("region-hint");
  const stats = document.getElementById("region-stats");
  document.getElementById("region-name").textContent = state.region;

  if (state.region === "Global") {
    hint.hidden = false;
    stats.hidden = true;
    return;
  }
  hint.hidden = true;
  stats.hidden = false;

  // rank every region using the same Field/DevType filters
  const regionRows = getRoleRows().filter(function (d) { return d.region !== "Unknown"; });
  const regionSummary = summarizeBy(regionRows, "region");
  const mine = regionSummary.find(function (d) { return d.key === state.region; });
  const result = rankOf(regionSummary, state.region, state.metric);

  fillRankBox("region", mine, result, "Ranked by " + metricLabel(state.metric) + " salary");
}

// ---------- Country view ----------
function updateCountryView() {
  const card = document.getElementById("country-view");
  if (!state.country) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  document.getElementById("country-name").textContent = state.country;

  const countryRows = getRoleRows().filter(function (d) { return d.region === state.region; });
  const countrySummary = summarizeBy(countryRows, "country");
  const mine = countrySummary.find(function (d) { return d.key === state.country; });
  const result = rankOf(countrySummary, state.country, state.metric);

  fillRankBox("country", mine, result, "Ranked within " + state.region);
}

// shared by both cards. prefix = "region" or "country"
function fillRankBox(prefix, mine, result, subText) {
  const rankEl = document.getElementById(prefix + "-rank");
  const subEl = document.getElementById(prefix + "-rank-sub");
  const countEl = document.getElementById(prefix + "-count");
  const flagEl = document.getElementById(prefix + "-flag");

  if (!mine || !result) {
    rankEl.textContent = "–";
    subEl.textContent = "No data for the current filters";
    countEl.textContent = "0";
    flagEl.hidden = true;
    return;
  }
  rankEl.textContent = ordinal(result.rank) + " / " + result.total;
  subEl.textContent = subText + " (" + metricLabel(state.metric) + " " + formatMoney(mine[state.metric]) + ")";
  countEl.textContent = d3.format(",")(mine.n);
  flagEl.hidden = mine.n >= LOW_SAMPLE;
}
