// mainChart.js - bars = mean, line = median (straight segments), one bar per DevType.
// Low sample (N < 10): faded bar + hollow median dot.
const chartSize = { width: 860, height: 470 };
const chartMargin = { top: 16, right: 16, bottom: 175, left: 100 };
const innerWidth = chartSize.width - chartMargin.left - chartMargin.right;
const innerHeight = chartSize.height - chartMargin.top - chartMargin.bottom;
const CHART_TIME = 600;

let chartGroup, gridGroup, xAxisGroup, yAxisGroup, barsGroup, linePath, dotsGroup;

function initMainChart() {
  const svg = d3.select("#main-chart")
    .append("svg")
    .attr("viewBox", "0 0 " + chartSize.width + " " + chartSize.height);

  chartGroup = svg.append("g").attr("transform", "translate(" + chartMargin.left + "," + chartMargin.top + ")");
  gridGroup = chartGroup.append("g").attr("class", "grid");
  xAxisGroup = chartGroup.append("g").attr("class", "x-axis").attr("transform", "translate(0," + innerHeight + ")");
  yAxisGroup = chartGroup.append("g").attr("class", "y-axis");
  barsGroup = chartGroup.append("g").attr("class", "bars");
  linePath = chartGroup.append("path").attr("class", "median-line");
  dotsGroup = chartGroup.append("g").attr("class", "dots");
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

  // ----- line (median): straight segments, no smoothing -----
  const lineMaker = d3.line()
    .x(function (d) { return x(d.key) + x.bandwidth() / 2; })
    .y(function (d) { return y(d.median); })
    .curve(d3.curveLinear);

  linePath.datum(summary).transition().duration(CHART_TIME).attr("d", lineMaker);

  dotsGroup.selectAll("circle")
    .data(summary, function (d) { return d.key; })
    .join(
      function (enter) {
        return enter.append("circle").attr("r", 3.5)
          .attr("cx", function (d) { return x(d.key) + x.bandwidth() / 2; })
          .attr("cy", innerHeight);
      },
      function (update) { return update; },
      function (exit) { return exit.remove(); }
    )
    .classed("low-sample", function (d) { return d.n < LOW_SAMPLE; })
    .on("mousemove", showTooltip)
    .on("mouseleave", hideTooltip)
    .transition().duration(CHART_TIME)
    .attr("cx", function (d) { return x(d.key) + x.bandwidth() / 2; })
    .attr("cy", function (d) { return y(d.median); });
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
