// dataLoader.js - read the CSV and keep only the columns we need.
// Path is relative to src/views/index.html
const DATA_PATH = "../../data/clean_survey_2025_with_region.csv";

function loadSalaryData(path) {
  return d3.csv(path, function (row) {
    return {
      devType: row.DevType,
      field: row.FieldOfWork,
      country: row.Country,
      region: row.Region,
      salary: +row.ConvertedCompYearly
    };
  });
}
