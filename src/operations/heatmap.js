// Dimensions and Margins 
const heatmapSize = { width: 860, height: 470 };
const heatmapMargin = { top: 34, right: 16, bottom: 10, left: 230 };
const heatmapInnerWidth = heatmapSize.width - heatmapMargin.left - heatmapMargin.right;
const heatmapInnerHeight = heatmapSize.height - heatmapMargin.top - heatmapMargin.bottom;

// Constants
const experienceBuckets = ["0-2", "3-5", "6-10", "11-20", "21-30", "30+"];
const HEATMAP_LOW_SAMPLE = 10;   // N < 10
const HEATMAP_ROW_HEIGHT = 34;

const heatmapScale = d3.scaleLinear()
  .domain([0, 0.55, 1])
  .range(["#e3edfc", "#1f6feb", "#1b3fa8"])
  .interpolate(d3.interpolateRgb);

const heatmapColor = t => heatmapScale(t);

let heatmapSvg, heatmapRoot;

// create SVG
function initHeatmap() {
  d3.select("#heatmap-chart").html("");

  heatmapSvg = d3.select("#heatmap-chart")
    .append("svg")
    .attr("width", "100%");
  const defs = heatmapSvg.append("defs");

  // Pattern for N < 10
  const hatch = defs.append("pattern")
    .attr("id", "heatmap-hatch")
    .attr("patternUnits", "userSpaceOnUse")
    .attr("width", 8).attr("height", 8)
    .attr("patternTransform", "rotate(45)");
  hatch.append("rect").attr("width", 8).attr("height", 8).attr("fill", "#fff");
  hatch.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 8)
    .attr("stroke", "#bbb").attr("stroke-width", 3);

  // Gradient for legend
  const gradient = defs.append("linearGradient").attr("id", "heatmap-grad");
  d3.range(0, 1.001, 0.1).forEach(t => {
    gradient.append("stop")
      .attr("offset", `${t * 100}%`)
      .attr("stop-color", heatmapColor(t));
  });

  heatmapRoot = heatmapSvg.append("g")
    .attr("transform", `translate(${heatmapMargin.left},${heatmapMargin.top})`);
}

// drawHeatmap
// rows: [{ devType, expBucket, amount, average, median }]
// metric: "median" | "mean"
// visibleBuckets: Set of experience buckets to show (null = all)
function drawHeatmap(rows, metric = "median", visibleBuckets = null) {
  if (!heatmapRoot) initHeatmap();
  heatmapRoot.selectAll("*").remove();

  const getSalary = d => (metric === "mean" ? d.average : d.median);

  // Data manipulation 
  const buckets = experienceBuckets.filter(b => !visibleBuckets || visibleBuckets.has(b));

  const data = rows
    .map(d => ({
      devType: d.devType,
      experience: String(d.expBucket).trim(),
      amount: +d.amount,
      value: getSalary(d)
    }))
    .filter(d => d.devType && Number.isFinite(d.amount) && buckets.includes(d.experience));

  if (data.length === 0) {
    heatmapRoot.append("text").attr("x", 20).attr("y", 30).text("No heatmap data available.");
    document.getElementById("heatmap-legend").innerHTML = ""; 
    return;
  }

  // choose roles, sort by salary 
  const roleList = Array.from(d3.group(data, d => d.devType), ([role, list]) => ({
    role: role,
    total: d3.sum(list, d => d.amount), 
    score: d3.mean(list, d => d.value) || 0 
  })).sort((a, b) => b.score - a.score);

  const shownRoles = roleList;  
  const roles = shownRoles.map(d => d.role);
  const innerH = roles.length * HEATMAP_ROW_HEIGHT;
  const totalH = heatmapMargin.top + innerH + heatmapMargin.bottom;
  heatmapSvg.attr("viewBox", `0 0 ${heatmapSize.width} ${totalH}`);

  // create cell (role x bucket) 
  const lookup = new Map(data.map(d => [d.devType + "|" + d.experience, d]));

  const cells = [];
  roles.forEach(role => {
    buckets.forEach(bucket => {
      const found = lookup.get(role + "|" + bucket);
      cells.push({
        devType: role,
        experience: bucket,
        amount: found ? found.amount : 0,
        value: found ? found.value : NaN
      });
    });
  });

  // Scales
  const x = d3.scaleBand().domain(buckets).range([0, heatmapInnerWidth]).paddingInner(0.02);
  const y = d3.scaleBand().domain(roles).range([0, innerH]).paddingInner(0.04);

  // color scale: min/max salary, ignoring N < 10 and NaN
  const validValues = cells
    .filter(d => d.amount >= HEATMAP_LOW_SAMPLE && Number.isFinite(d.value))
    .map(d => d.value);
  const minSalary = d3.min(validValues) ?? 0;
  const maxSalary = d3.max(validValues) ?? 1;

  const t = d3.scaleLinear().domain([minSalary, maxSalary]).range([0, 1]).clamp(true);

  // column label 
  heatmapRoot.selectAll(".experience-label")
    .data(buckets)
    .join("text")
    .attr("class", "experience-label")
    .attr("x", b => x(b) + x.bandwidth() / 2)
    .attr("y", -12)
    .attr("text-anchor", "middle")
    .style("font-size", "12px")
    .style("font-weight", "bold")
    .text(b => b + " yrs");

  // role label 
  const roleLabels = heatmapRoot.selectAll(".role-label")
    .data(shownRoles)
    .join("text")
    .attr("class", "role-label")
    .attr("x", -10)
    .attr("y", d => y(d.role) + y.bandwidth() / 2)
    .attr("text-anchor", "end")
    .attr("dominant-baseline", "middle")
    .style("font-size", "11px");

  roleLabels.append("tspan")
    .text(d => (d.role.length > 30 ? d.role.slice(0, 29) + "…" : d.role));
  roleLabels.append("tspan")
    .attr("dx", 3)
    .style("fill", "#777")
    .text(d => `(${d3.format(",")(d.total)})`);

  // draw cells 
  const cellGroups = heatmapRoot.selectAll(".heatmap-cell")
    .data(cells)
    .join("g")
    .attr("class", "heatmap-cell")
    .attr("transform", d => `translate(${x(d.experience)},${y(d.devType)})`);

  cellGroups.append("rect")
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("fill", d => {
      if (d.amount === 0) return "#fff";                          // no data
      if (d.amount < HEATMAP_LOW_SAMPLE) return "url(#heatmap-hatch)"; // low sample
      return heatmapColor(t(d.value));
    })
    .attr("stroke", d => (d.amount === 0 ? "#aaa" : "none"))
    .attr("stroke-dasharray", d => (d.amount === 0 ? "4,3" : null));

  // cell text
  cellGroups.append("text")
    .attr("x", x.bandwidth() / 2)
    .attr("y", y.bandwidth() / 2)
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "middle")
    .style("font-size", "11px")
    .style("font-style", d => (d.amount > 0 && d.amount < HEATMAP_LOW_SAMPLE ? "italic" : "normal"))
    .style("fill", d => {
      if (d.amount < HEATMAP_LOW_SAMPLE) return "#666";
      return t(d.value) > 0.5 ? "#fff" : "#222";
    })
    .text(d => {
      if (d.amount === 0) return "—";
      const salary = "$" + d3.format(".2~s")(d.value);
      return d.amount < HEATMAP_LOW_SAMPLE ? `${salary} · N=${d.amount}` : salary;
    });

  drawHeatmapLegend(metric, minSalary, maxSalary);
}
// Legend 
function drawHeatmapLegend(metric, minSalary, maxSalary) {
  const money = v => "$" + d3.format(".2~s")(v);
  const stops = d3.range(0, 1.001, 0.1).map(t => heatmapColor(t)).join(", ");

  document.getElementById("heatmap-legend").innerHTML =
    `<span class="lg-title">${metric === "mean" ? "Mean" : "Median"} salary</span>` +
    `<div class="lg-range">
      <div class="lg-bar" style="background: linear-gradient(to right, ${stops})"></div>
      <div class="lg-ends"><span>${money(minSalary)}</span><span>${money(maxSalary)}</span></div>
    </div>` +
    `<span class="lg-item"><i class="lg-swatch" style="background:${heatmapColor(0.5)}"></i>N ≥ 10</span>` +
    `<span class="lg-item"><i class="lg-swatch lg-hatch"></i>Low sample (N &lt; 10)</span>` +
    `<span class="lg-item"><i class="lg-swatch lg-empty"></i>No respondents</span>`;
}