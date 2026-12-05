// heatmap.js - Heatmap tab.
// RULE: the heatmap is built from DATA only. drawHeatmap() gets rows as a parameter and never
// reads filters or the page. main.js decides which rows to pass (see getHeatmapRows in state.js).

function initHeatmap() {
  // later: create the svg once here (same idea as initMainChart)
}

function drawHeatmap(rows) {
  // TODO: group rows by DevType x experience bucket, then draw the cells.
  // For now it only proves the data reaches this file.
  d3.select("#heatmap-chart")
    .html("")
    .append("p")
    .attr("class", "muted heatmap-placeholder")
    .text("Heatmap coming soon. Rows received: " + d3.format(",")(rows.length));
}
