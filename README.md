# IT Salary Dashboard

An interactive dashboard for exploring IT salary data by developer role, region, country, and experience level.

## Project Structure

```text
IT_Salary_Dashboard/
├── data/
│   ├── clean_survey_2025_with_region.csv
│   └── salary_analysis_DevType_x_exp_bucket.csv
│
├── src/
│   ├── operations/
│   │   ├── dataLoader.js
│   │   ├── stats.js
│   │   ├── state.js
│   │   ├── dropdowns.js
│   │   ├── mainChart.js
│   │   ├── heatmap.js
│   │   ├── panels.js
│   │   └── main.js
│   │
│   └── views/
│       ├── index.html
│       └── style.css
│
└── README.md
```

## File Responsibilities

| File | Responsibility |
|---|---|
| `dataLoader.js` | Loads the CSV file and prepares the required data fields. |
| `stats.js` | Provides statistical calculations, ranking, and value formatting. |
| `state.js` | Stores shared dashboard filters and provides data lookup/filtering functions. |
| `dropdowns.js` | Creates and manages dropdown filters and their interactions. |
| `mainChart.js` | Creates and updates the main dual-axis salary chart. |
| `heatmap.js` | Creates the salary heatmap by DevType and Experience, including its legend and low-sample/no-data states. |
| `panels.js` | Updates the Region and Country panels and summary tiles. |
| `main.js` | Initializes the dashboard, handles filter events, and coordinates updates across components. |
| `index.html` | Defines the dashboard structure and loads the required CSS and JavaScript files. |
| `style.css` | Defines the dashboard layout, colors, typography, and component styles. |

## Team Task Distribution

| Member | Assigned Files | Main Responsibilities |
|---|---|---|
| **Task 1: Quốc Thắng** | `dataLoader.js`, `stats.js`, `state.js` | Add Experience information to the data and shared state. Ensure statistics and respondent counts are correct when filters are combined. |
| **Task 2: Anh Thư** | `mainChart.js`, `heatmap.js`, `panels.js`, `style.css` | Improve the dual-axis chart, implement the heatmap, and update the Region/Country panels and visual styling. |
| **Task 3: Quang Dũng** | `main.js`, `dropdowns.js`, `index.html`, `README.md` | Complete filter interactions, breadcrumb navigation, Return and Reset all controls, and integrate the chart tabs. |

## Member Deliverables

### Task 1 — Data and Statistics

- `dataLoader.js`: Each loaded record includes a valid `experienceBucket` based on the actual experience column in the source CSV. Missing or invalid experience values are handled explicitly.
- `state.js`: The shared `state` includes the selected Experience buckets, with all six buckets selected by default. Filtering functions can retrieve rows matching the active selections.
- `stats.js`: Statistics can be calculated by DevType and Experience, including respondent count (`N`), Mean, and Median. The low-sample rule uses `N < 10`.
- **Handoff:** Document the actual source column used for experience, the bucket labels, and the data shape/functions that Members 2 and 3 should use.

### Task 2 — Charts and Panels

- `mainChart.js`: The dual-axis chart updates using the active filters and selected metric.
- `heatmap.js`: The Heatmap displays DevType by Experience, supports Mean/Median, and distinguishes Low Sample (`N < 10`) from No Data (`N = 0`).
- `panels.js`: Region/Country panels and summary tiles update using the current dashboard selections.
- `style.css`: New and updated components follow the dashboard's existing visual style.
- **Handoff:** Provide the chart update functions, required input data structure, and any HTML element IDs/classes that need to be added or used.

### Task 3 — Filters and Integration

- `dropdowns.js`: Filter controls support the required selections and interactions.
- `main.js`: Filter changes update the shared state and refresh all relevant charts and panels.
- `index.html`: Includes the required filter controls, breadcrumb/navigation elements, chart tabs, and script references.
- `README.md`: Keeps the project structure, responsibilities, and run instructions up to date.
- **Handoff:** Provide the final interaction flow, required function calls, and a working integrated dashboard. Confirm that switching tabs preserves filters and Reset all restores the defaults.

## Shared Guidelines

1. All filters must use the same shared `state` and apply consistently to every chart.
2. Default settings: all roles selected, Global region, all six Experience buckets enabled, and Median metric.
3. **Low Sample:** `N < 10`. **No Data:** `N = 0`.
4. Switching chart tabs must not reset the selected filters.
5. **Reset all** must restore every filter to its default setting.
6. Agree on variable names, data structures, and function interfaces before implementation.
7. Do not duplicate existing functionality unnecessarily; extend the current code where possible.

## How to Run

1. Open the project root folder in Visual Studio Code.
2. Open `src/views/index.html` using the **Live Server** extension.
3. Keep the CSV files in the `data/` folder and ensure that their paths match the paths referenced in `dataLoader.js`.

The dashboard uses D3.js. Run it through a local server rather than opening the HTML file directly with `file://`, so that the CSV can be loaded correctly.
