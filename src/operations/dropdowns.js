// dropdowns.js - custom dropdown menus (multi-select with checkboxes, and single-select).
// Each dropdown in the HTML = a button (.dropdown-btn) + a panel (.dropdown-panel).

function closeAllPanels() {
  document.querySelectorAll(".dropdown-panel").forEach(function (panel) { panel.hidden = true; });
}

// Click on a dropdown button: open its panel, close the others.
function setupDropdownToggles() {
  document.querySelectorAll(".dropdown").forEach(function (dropdown) {
    const button = dropdown.querySelector(".dropdown-btn");
    const panel = dropdown.querySelector(".dropdown-panel");
    button.addEventListener("click", function () {
      const wasHidden = panel.hidden;
      closeAllPanels();
      panel.hidden = !wasHidden;
    });
  });

  // click anywhere outside = close
  document.addEventListener("click", function (event) {
    if (!event.target.closest(".dropdown")) closeAllPanels();
  });
}

// ---------- multi-select (Field of Work, DevType) ----------
// options: array of strings, selected: a Set (it is changed directly)
function buildMultiDropdown(rootId, options, selected, allText, onChange) {
  const root = document.getElementById(rootId);
  const label = root.querySelector(".dropdown-label");
  const panel = root.querySelector(".dropdown-panel");
  panel.innerHTML = "";

  // two buttons on top: Deselect all / Reset
  const actions = document.createElement("div");
  actions.className = "dropdown-actions";

  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.textContent = "Deselect all";
  clearButton.addEventListener("click", function () {
    selected.clear();
    refresh();
    onChange();
  });

  const resetButton = document.createElement("button");
  resetButton.type = "button";
  resetButton.textContent = "Reset";
  resetButton.addEventListener("click", function () {
    options.forEach(function (opt) { selected.add(opt); });
    refresh();
    onChange();
  });

  actions.appendChild(clearButton);
  actions.appendChild(resetButton);
  panel.appendChild(actions);

  // one checkbox per option
  const list = document.createElement("div");
  list.className = "dropdown-list";
  options.forEach(function (opt) {
    const row = document.createElement("label");
    row.className = "check-row";

    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = opt;
    box.addEventListener("change", function () {
      if (box.checked) selected.add(opt); else selected.delete(opt);
      updateLabel();
      onChange();
    });

    const text = document.createElement("span");
    text.textContent = opt;

    row.appendChild(box);
    row.appendChild(text);
    list.appendChild(row);
  });
  panel.appendChild(list);

  function refresh() {
    list.querySelectorAll("input").forEach(function (box) {
      box.checked = selected.has(box.value);
    });
    updateLabel();
  }

  function updateLabel() {
    if (selected.size === options.length && options.length > 0) label.textContent = allText;
    else if (selected.size === 0) label.textContent = "None selected";
    else if (selected.size === 1) label.textContent = Array.from(selected)[0];
    else label.textContent = selected.size + " of " + options.length + " selected";
  }

  refresh();
}

// ---------- single-select (Region, Country) ----------
// options: [{ value, label }]
function buildSingleDropdown(rootId, options, currentValue, onPick) {
  const root = document.getElementById(rootId);
  const label = root.querySelector(".dropdown-label");
  const panel = root.querySelector(".dropdown-panel");
  panel.innerHTML = "";

  const list = document.createElement("div");
  list.className = "dropdown-list";

  options.forEach(function (opt) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "pick-row";
    item.textContent = opt.label;
    if (opt.value === currentValue) {
      item.classList.add("active");
      label.textContent = opt.label;
    }
    item.addEventListener("click", function () {
      panel.hidden = true;
      onPick(opt.value);
    });
    list.appendChild(item);
  });
  panel.appendChild(list);
}

// grey out / enable a dropdown (used for Country)
function setDropdownEnabled(rootId, enabled) {
  const root = document.getElementById(rootId);
  root.classList.toggle("disabled", !enabled);
  root.querySelector(".dropdown-btn").disabled = !enabled;
  if (!enabled) root.querySelector(".dropdown-panel").hidden = true;
}
