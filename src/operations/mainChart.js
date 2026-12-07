// mainChart.js - bars = mean, a horizontal tick across each bar = median, one bar per DevType.
// No line between roles: roles have no natural order, so a line would suggest a fake trend.
// Low sample (N < 10): faded bar + dashed median tick.
const chartSize = { width: 860, height: 470 };
const chartMargin = { top: 16, right: 16, bottom: 175, left: 100 };
const innerWidth = chartSize.width - chartMargin.left - chartMargin.right;
const innerHeight = chartSize.height - chartMargin.top - chartMargin.bottom;
const CHART_TIME = 600;

let chartGroup, gridGroup, xAxisGroup, yAxisGroup, barsGroup, ticksGroup;

function initMainChart() {
  const svg = d3.select("#main-chart")
    .append("svg")
    .attr("viewBox", "0 0 " + chartSize.width + " " + chartSize.height);

  chartGroup = svg.append("g").attr("transform", "translate(" + chartMargin.left + "," + chartMargin.top + ")");
  gridGroup = chartGroup.append("g").attr("class", "grid");
  xAxisGroup = chartGroup.append("g").attr("class", "x-axis").attr("transform", "translate(0," + innerHeight + ")");
  yAxisGroup = chartGroup.append("g").attr("class", "y-axis");
  barsGroup = chartGroup.append("g").attr("class", "bars");
  ticksGroup = chartGroup.append("g").attr("class", "median-ticks");
}

function shortenLabel(text) {
  return text.length > 26 ? text.slice(0, 25) + "…" : text;
}

// summary: [{ key, n, median, mean }] already sorted by mean, high -> low
function drawMainChart(summary) {
  document.getElementById("chart-empty").hidden = summary.length > 0;

  const x = d3.scaleBand()
    .domain(summary.map(function (d) { return d.key; }))
    .range([0, innerWidth])
    .padding(0.25);

  const maxValue = d3.max(summary, function (d) { return Math.max(d.median, d.mean); }) || 100000 / 1.08;
  const y = d3.scaleLinear().domain([0, maxValue * 1.08]).nice().range([innerHeight, 0]);

  // ----- axes + grid -----
  gridGroup.transition().duration(CHART_TIME)
    .call(d3.axisLeft(y).ticks(5).tickSize(-innerWidth).tickFormat(""));
  gridGroup.select(".domain").remove();

  yAxisGroup.transition().duration(CHART_TIME)
    .call(d3.axisLeft(y).ticks(5).tickFormat(function (v) { return "$" + (v / 1000) + "k"; }));

  xAxisGroup.call(d3.axisBottom(x).tickSize(0).tickPadding(8).tickFormat(shortenLabel));
  xAxisGroup.selectAll("text")
    .attr("transform", "rotate(-40)")
    .style("text-anchor", "end");

  // ----- bars (mean) -----
  barsGroup.selectAll("rect.bar")
    .data(summary, function (d) { return d.key; })
    .join(
      function (enter) {
        return enter.append("rect").attr("class", "bar")
          .attr("x", function (d) { return x(d.key); })
          .attr("width", x.bandwidth())
          .attr("y", innerHeight)
          .attr("height", 0);
      },
      function (update) { return update; },
      function (exit) {
        return exit.transition().duration(300).attr("y", innerHeight).attr("height", 0).remove();
      }
    )
    .classed("low-sample", function (d) { return d.n < LOW_SAMPLE; })
    .on("mousemove", showTooltip)
    .on("mouseleave", hideTooltip)
    .transition().duration(CHART_TIME)
    .attr("x", function (d) { return x(d.key); })
    .attr("width", x.bandwidth())
    .attr("y", function (d) { return y(d.mean); })
    .attr("height", function (d) { return innerHeight - y(d.mean); });

  // ----- median: a tick exactly as wide as its bar (edge to edge, nothing sticks out) -----
  ticksGroup.selectAll("line.median-tick")
    .data(summary, function (d) { return d.key; })
    .join(
      function (enter) {
        return enter.append("line").attr("class", "median-tick")
          .attr("x1", function (d) { return x(d.key); })
          .attr("x2", function (d) { return x(d.key) + x.bandwidth(); })
          .attr("y1", innerHeight)
          .attr("y2", innerHeight);
      },
      function (update) { return update; },
      function (exit) { return exit.remove(); }
    )
    .classed("low-sample", function (d) { return d.n < LOW_SAMPLE; })
    .on("mousemove", showTooltip)
    .on("mouseleave", hideTooltip)
    .transition().duration(CHART_TIME)
    .attr("x1", function (d) { return x(d.key); })
    .attr("x2", function (d) { return x(d.key) + x.bandwidth(); })
    .attr("y1", function (d) { return y(d.median); })
    .attr("y2", function (d) { return y(d.median); });
}

// ----- tooltip -----
function showTooltip(event, d) {
  const tip = document.getElementById("tooltip");
  tip.innerHTML =
    "<strong>" + d.key + "</strong><br>" +
    "Mean: " + formatMoney(d.mean) + "<br>" +
    "Median: " + formatMoney(d.median) + "<br>" +
    "Respondents: " + d3.format(",")(d.n) +
    (d.n < LOW_SAMPLE ? "<br><span class='tip-warn'>Low sample</span>" : "");
  tip.hidden = false;
  tip.style.left = (event.pageX + 14) + "px";
  tip.style.top = (event.pageY + 14) + "px";
}

function hideTooltip() {
  document.getElementById("tooltip").hidden = true;
}

// =====================================================================
// "Show detail" chart: left = respondents, right = salary (Mean or Median), role name in the middle
// =====================================================================
const detail = { width: 860, rowH: 26, top: 40, bottom: 12, pad: 10, centerW: 210 };
let detailSvg, detailRows;

function initDetailChart() {
  detailSvg = d3.select("#detail-chart")
    .append("svg")
    .attr("viewBox", "0 0 " + detail.width + " 300");
  detailSvg.append("text").attr("class", "dhead dhead-left").attr("y", 22).attr("text-anchor", "end");
  detailSvg.append("text").attr("class", "dhead dhead-right").attr("y", 22);
  detailRows = detailSvg.append("g");
}

function rowY(i) { return detail.top + i * detail.rowH; }

// summary: [{ key, n, median, mean }] sorted by the selected salary metric, high -> low
function drawDetailChart(summary) {
  document.getElementById("chart-empty").hidden = summary.length > 0;

  const metric = state.metric;
  const sideW = (detail.width - 2 * detail.pad - detail.centerW) / 2;
  const leftEdge = detail.pad + sideW;           // left bars grow to the LEFT from here
  const rightStart = leftEdge + detail.centerW;  // right bars grow to the RIGHT from here
  const barH = detail.rowH - 8;
  const midY = detail.rowH / 2;

  detailSvg.attr("viewBox", "0 0 " + detail.width + " " + (detail.top + summary.length * detail.rowH + detail.bottom));

  const maxN = d3.max(summary, function (d) { return d.n; }) || 1;
  const maxPay = d3.max(summary, function (d) { return d[metric]; }) || 1;
  const wLeft = d3.scaleLinear().domain([0, maxN]).range([0, sideW - 40]);
  const wRight = d3.scaleLinear().domain([0, maxPay]).range([0, sideW - 56]);

  detailSvg.select(".dhead-left").attr("x", leftEdge).text("Respondents");
  detailSvg.select(".dhead-right").attr("x", rightStart).text(metricLabel(metric) + " salary");

  const rows = detailRows.selectAll("g.row")
    .data(summary, function (d) { return d.key; })
    .join(function (enter) {
      const g = enter.append("g").attr("class", "row")
        .attr("transform", function (d, i) { return "translate(0," + rowY(i) + ")"; });
      g.append("rect").attr("class", "drow-bg").attr("width", detail.width).attr("height", detail.rowH);
      g.append("rect").attr("class", "dbar dbar-left").attr("y", 4).attr("height", barH).attr("x", leftEdge).attr("width", 0);
      g.append("rect").attr("class", "dbar dbar-right").attr("y", 4).attr("height", barH).attr("x", rightStart).attr("width", 0);
      g.append("text").attr("class", "dlabel").attr("x", leftEdge + detail.centerW / 2).attr("y", midY).attr("dy", "0.35em").attr("text-anchor", "middle");
      g.append("text").attr("class", "dval dval-left").attr("y", midY).attr("dy", "0.35em").attr("text-anchor", "end");
      g.append("text").attr("class", "dval dval-right").attr("y", midY).attr("dy", "0.35em");
      return g;
    });

  rows.classed("low-sample", function (d) { return d.n < LOW_SAMPLE; })
    .on("mousemove", showTooltip)
    .on("mouseleave", hideTooltip);

  rows.transition().duration(CHART_TIME)
    .attr("transform", function (d, i) { return "translate(0," + rowY(i) + ")"; });

  rows.select(".dlabel").text(function (d) { return shortenLabel(d.key); });

  rows.select(".dbar-left").transition().duration(CHART_TIME)
    .attr("x", function (d) { return leftEdge - wLeft(d.n); })
    .attr("width", function (d) { return wLeft(d.n); });
  rows.select(".dval-left").text(function (d) { return d3.format(",")(d.n); })
    .transition().duration(CHART_TIME)
    .attr("x", function (d) { return leftEdge - wLeft(d.n) - 5; });

  rows.select(".dbar-right").transition().duration(CHART_TIME)
    .attr("width", function (d) { return wRight(d[metric]); });
  rows.select(".dval-right").text(function (d) { return formatK(d[metric]); })
    .transition().duration(CHART_TIME)
    .attr("x", function (d) { return rightStart + wRight(d[metric]) + 5; });
}