// detailChart.js - "Show more detail" view of the main chart.
// Two horizontal panels that share one row per DevType (like a population pyramid):
//   left  = number of respondents, bars grow to the left  (Scale: Linear / Compressed)
//   right = salary (Mean or Median), bars grow to the right (Mean / Median button)
// Rows are sorted by respondents, high -> low, so each role lines up on both sides.

const detailSize = { width: 1100, rowHeight: 24, top: 44, bottom: 10 };
const detailCols = { left: 0, leftWidth: 400, labelWidth: 250, rightWidth: 450 };
const DETAIL_TIME = 500;

let detailSvg, detailCountGroup, detailSalaryGroup, detailLabelGroup;

function initDetailChart() {
  detailSvg = d3.select("#detail-chart").append("svg");

  const labelX = detailCols.leftWidth + detailCols.labelWidth / 2;
  const rightX = detailCols.leftWidth + detailCols.labelWidth;

  // panel titles
  detailSvg.append("text").attr("class", "detail-head")
    .attr("x", detailCols.leftWidth).attr("y", 18).attr("text-anchor", "end")
    .text("Respondents");
  detailSvg.append("text").attr("class", "detail-head")
    .attr("x", labelX).attr("y", 18).attr("text-anchor", "middle")
    .text("DevType");
  detailSvg.append("text").attr("class", "detail-head").attr("id", "detail-salary-head")
    .attr("x", rightX).attr("y", 18).attr("text-anchor", "start")
    .text("Mean salary (USD)");

  detailCountGroup = detailSvg.append("g").attr("class", "detail-count");
  detailLabelGroup = detailSvg.append("g").attr("class", "detail-labels");
  detailSalaryGroup = detailSvg.append("g").attr("class", "detail-salary");
}

// summary: [{ key, n, median, mean }] (any order)
function drawDetailChart(summary) {
  const metric = state.metric;
  const rows = summary.slice().sort(function (a, b) { return b.n - a.n || d3.ascending(a.key, b.key); });

  const height = detailSize.top + rows.length * detailSize.rowHeight + detailSize.bottom;
  detailSvg.attr("viewBox", "0 0 " + detailSize.width + " " + height);

  const y = d3.scaleBand()
    .domain(rows.map(function (d) { return d.key; }))
    .range([detailSize.top, height - detailSize.bottom])
    .padding(0.22);

  // left panel: respondents. sqrt for "Compressed" (N can be 0, so no log)
  const maxN = d3.max(rows, function (d) { return d.n; }) || 1;
  const countScale = (state.countScale === "compressed" ? d3.scaleSqrt() : d3.scaleLinear())
    .domain([0, maxN])
    .range([0, detailCols.leftWidth - 60]);

  // right panel: salary. Same range for Mean and Median so switching moves the bars, not the axis.
  const maxSalary = d3.max(rows, function (d) { return Math.max(d.mean, d.median); }) || 1;
  const salaryScale = d3.scaleLinear()
    .domain([0, maxSalary])
    .range([0, detailCols.rightWidth - 70]);

  const countEnd = detailCols.leftWidth;                          // left bars end here, grow leftwards
  const labelX = detailCols.leftWidth + detailCols.labelWidth / 2;
  const salaryStart = detailCols.leftWidth + detailCols.labelWidth; // right bars start here

  d3.select("#detail-salary-head").text(metricLabel(metric) + " salary (USD)");
  document.getElementById("scale-note").hidden = state.countScale !== "compressed";

  function keyOf(d) { return d.key; }
  function midY(d) { return y(d.key) + y.bandwidth() / 2; }

  // ----- left: respondents bars + value -----
  const countRows = detailCountGroup.selectAll("g.detail-row")
    .data(rows, keyOf)
    .join(function (enter) {
      const g = enter.append("g").attr("class", "detail-row");
      g.append("rect").attr("class", "count-bar").attr("x", countEnd).attr("width", 0);
      g.append("text").attr("class", "detail-value").attr("text-anchor", "end");
      return g;
    })
    .on("mousemove", showTooltip)
    .on("mouseleave", hideTooltip);

  countRows.select("rect").transition().duration(DETAIL_TIME)
    .attr("y", function (d) { return y(d.key); })
    .attr("height", y.bandwidth())
    .attr("x", function (d) { return countEnd - countScale(d.n); })
    .attr("width", function (d) { return countScale(d.n); });

  countRows.select("text").transition().duration(DETAIL_TIME)
    .attr("x", function (d) { return countEnd - countScale(d.n) - 6; })
    .attr("y", midY)
    .attr("dy", "0.35em")
    .text(function (d) { return d3.format(",")(d.n); });

  // ----- middle: role names -----
  detailLabelGroup.selectAll("text")
    .data(rows, keyOf)
    .join("text")
    .attr("class", "detail-label")
    .attr("text-anchor", "middle")
    .attr("dy", "0.35em")
    .text(function (d) { return shortenLabel(d.key); })
    .transition().duration(DETAIL_TIME)
    .attr("x", labelX)
    .attr("y", midY);

  // ----- right: salary bars + value (faded when N < 10) -----
  const salaryRows = detailSalaryGroup.selectAll("g.detail-row")
    .data(rows, keyOf)
    .join(function (enter) {
      const g = enter.append("g").attr("class", "detail-row");
      g.append("rect").attr("class", "salary-bar").attr("x", salaryStart).attr("width", 0);
      g.append("text").attr("class", "detail-value");
      return g;
    })
    .classed("low-sample", function (d) { return d.n < LOW_SAMPLE; })
    .on("mousemove", showTooltip)
    .on("mouseleave", hideTooltip);

  salaryRows.select("rect").transition().duration(DETAIL_TIME)
    .attr("x", salaryStart)
    .attr("y", function (d) { return y(d.key); })
    .attr("height", y.bandwidth())
    .attr("width", function (d) { return salaryScale(d[metric]); });

  salaryRows.select("text").transition().duration(DETAIL_TIME)
    .attr("x", function (d) { return salaryStart + salaryScale(d[metric]) + 6; })
    .attr("y", midY)
    .attr("dy", "0.35em")
    .text(function (d) { return formatK(d[metric]); });
}
