// dataLoader.js - read the CSV and keep only the columns we need.
// Student and Retired are not IT jobs we compare, so they are dropped here, once,
// and every number on the page (N, ranks, tiles) is computed without them.
// Path is relative to src/views/index.html
const DATA_PATH = "../../data/clean_survey_2025_with_region.csv";
// CSV for heatmap
const EXCLUDED_DEVTYPES = ["Student", "Retired"];

function loadSalaryData(path) {
  return d3.csv(path, function (row) {
    if (EXCLUDED_DEVTYPES.indexOf(row.DevType) >= 0) return null; // d3.csv skips null rows
    return {
      devType: row.DevType,
      field: row.FieldOfWork,
      country: row.Country,
      region: row.Region,
      salary: +row.ConvertedCompYearly,
      expBucket: String(row.Exp_bucket).trim()
    };
  });
}