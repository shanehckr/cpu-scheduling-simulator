

"use strict";

const INITIAL_PROCESSES = [
  { id: "P1", arrival: 0, burst: 15, priority: 3 },
  { id: "P2", arrival: 1, burst: 8, priority: 2 },
  { id: "P3", arrival: 2, burst: 6, priority: 1 },
  { id: "P4", arrival: 3, burst: 10, priority: 4 },
  { id: "P5", arrival: 4, burst: 12, priority: 5 },
  { id: "P6", arrival: 6, burst: 7, priority: 2 },
];

const PROCESS_COLORS = [
  "#f6b4c4",
  "#a8e4ef",
  "#d9f29b",
  "#ddc4f2",
  "#ffcf91",
  "#a9d9bd",
];



const elements = {
  tableBody: document.getElementById("process-table-body"),
  processCount: document.getElementById("process-count"),

  addButton: document.getElementById("add-process-btn"),
  resetButton: document.getElementById("reset-btn"),
  clearButton: document.getElementById("clear-all-btn"),
  runButton: document.getElementById("run-simulation-btn"),

  quantumBox: document.getElementById("quantum-box"),
  quantumInput: document.getElementById("time-quantum"),
  quantumError: document.getElementById("quantum-error"),

  statusTitle: document.getElementById("control-status-title"),
  statusText: document.getElementById("control-status-text"),

  resultsShell: document.getElementById("results-shell"),
  resultsToggle: document.getElementById("results-toggle"),
  resultsContent: document.getElementById("results-content"),
  resultsMessage: document.getElementById("results-message"),

  ganttChart: document.getElementById("gantt-chart"),
  ganttSubtitle: document.getElementById("gantt-subtitle"),
  resultAlgorithm: document.getElementById("result-algorithm"),

  computationBody: document.getElementById("computation-table-body"),

  totalWaiting: document.getElementById("total-waiting"),
  averageWaiting: document.getElementById("average-waiting"),
  totalTurnaround: document.getElementById("total-turnaround"),
  averageTurnaround: document.getElementById("average-turnaround"),

  toast: document.getElementById("toast"),
};



let processes = INITIAL_PROCESSES.map((process, index) => ({
  ...process,
  order: index,
}));

let toastTimeout;
let lastSegments = [];
let ganttResizeTimer;



function selectedAlgorithm() {
  return (
    document.querySelector('input[name="algorithm"]:checked')?.value || "fcfs"
  );
}

function showToast(message, type = "info") {
  elements.toast.dataset.type = type;
  const icons = {
    success: '<path d="m5 12 4 4L19 6"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>'
  };
  elements.toast.innerHTML = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[type] || icons.info}</svg>`;
  const label = document.createElement("span");
  label.textContent = message;
  elements.toast.append(label);
  elements.toast.classList.add("is-visible");

  window.clearTimeout(toastTimeout);

  toastTimeout = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 4500);
}

function setStatus(title, message) {
  elements.statusTitle.textContent = title;
  elements.statusText.textContent = message;
}

function updateStep(step) {
  document.querySelectorAll(".step-item").forEach((item) => {
    const itemStep = Number(item.dataset.step);

    item.classList.toggle("is-active", itemStep === step);

    item.classList.toggle("is-complete", itemStep < step);
    if (itemStep === step) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
}



function updateQuantumVisibility() {
  const isRoundRobin = selectedAlgorithm() === "rr";

  elements.quantumBox.hidden = !isRoundRobin;
  elements.quantumInput.disabled = !isRoundRobin;

  elements.quantumError.textContent = "";
  elements.quantumInput.removeAttribute("aria-invalid");
}



function updateProcessCount() {
  const count = processes.length;
  elements.processCount.textContent = `${count} ${count === 1 ? "PROCESS" : "PROCESSES"}`;
  elements.addButton.title = "Add another process";
  elements.runButton.disabled = count === 0;
}

function createNumberInput(field, value, label, min = 0) {
  const input = document.createElement("input");

  input.type = "number";
  input.className = "number-input";
  input.min = String(min);
  input.step = field === "priority" ? "1" : "0.01";
  input.value = String(value);
  input.inputMode = "numeric";

  input.dataset.field = field;
  input.setAttribute("aria-label", label);

  input.required = true;

  return input;
}

function renderProcessRows() {
  elements.tableBody.replaceChildren();

  processes.forEach((process, index) => {
    const row = document.createElement("tr");
    row.style.backgroundColor = processColor(process.id);
    row.dataset.processId = process.id;

    // Process identity
    const identityCell = document.createElement("td");

    const identity = document.createElement("div");
    identity.className = "process-identity";

    const name = document.createElement("span");
    name.textContent = process.id;

    identity.append(name);
    identityCell.append(identity);

    // Arrival Time
    const arrivalCell = document.createElement("td");

    arrivalCell.append(
      createNumberInput(
        "arrival",
        process.arrival,
        `${process.id} arrival time`,
        0,
      ),
    );

    // Burst Time
    const burstCell = document.createElement("td");

    burstCell.append(
      createNumberInput("burst", process.burst, `${process.id} burst time`, 0.01),
    );

    // Priority
    const priorityCell = document.createElement("td");

    priorityCell.append(
      createNumberInput(
        "priority",
        process.priority,
        `${process.id} priority`,
        1,
      ),
    );

    // Remove button
    const actionCell = document.createElement("td");

    const removeButton = document.createElement("button");

    removeButton.type = "button";
    removeButton.className = "btn btn-remove";

    removeButton.dataset.removeId = process.id;

    removeButton.setAttribute("aria-label", `Remove ${process.id}`);

    removeButton.title = `Remove ${process.id}`;
    removeButton.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/></svg>';

    actionCell.append(removeButton);

    row.append(identityCell, arrivalCell, burstCell, priorityCell, actionCell);

    elements.tableBody.append(row);
  });

  updateProcessCount();
  document.getElementById("process-empty").hidden = processes.length !== 0;
}

function readProcessesFromTable() {
  const updated = [];
  const rows = [...elements.tableBody.querySelectorAll("tr")];
  for (const [index, row] of rows.entries()) {
    const process = processes[index];
    const values = {};
    for (const field of ["arrival", "burst", "priority"]) {
      const input = row.querySelector(`[data-field="${field}"]`);
      const value = input.value.trim();
      const number = Number(value);
      const min = field === "arrival" ? 0 : field === "burst" ? 0.01 : 1;
      const valid = value !== "" && Number.isFinite(number) && number >= min &&
        (field === "priority" ? Number.isSafeInteger(number) :
          Number.isSafeInteger(Math.round(number * 100)) && Math.abs(number * 100 - Math.round(number * 100)) < 0.000001);
      input.setAttribute("aria-invalid", String(!valid));
      if (!valid) {
        const message = field === "priority" ? "Priority must be a positive whole number." :
          field === "arrival" ? "Arrival time must be 0 or greater (up to 2 decimal places)." :
          "Burst time must be greater than 0 (up to 2 decimal places).";
        input.focus();
        showToast(`${process.id}: ${message}`, "error");
        setStatus("Check your inputs", `${process.id}: ${message}`);
        return null;
      }
      values[field] = number;
    }
    updated.push({ ...process, ...values });
  }
  return updated;
}

function syncDrafts() {
  [...elements.tableBody.querySelectorAll("tr")].forEach((row, index) => {
    for (const field of ["arrival", "burst", "priority"]) {
      processes[index][field] = row.querySelector(`[data-field="${field}"]`).value;
    }
  });
}

function getNextProcessNumber() {
  const used = new Set(processes.map((process) => Number(process.id.slice(1))));

  let number = 1;
  while (used.has(number)) number++;

  return number;
}

function addProcess() {
  syncDrafts();

  const number = getNextProcessNumber();
  const id = `P${number}`;

  processes.push({ id, arrival: 0, burst: 1, priority: 1, order: number - 1 });

  // Keep rows in P1, P2, P3... order so a refilled gap lands in its original place.
  processes.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));

  renderProcessRows();
  clearResults();

  elements.tableBody
    .querySelector(`tr[data-process-id="${id}"] [data-field="arrival"]`)
    .focus();

  setStatus("Process added!", `${id} is ready to configure.`);
  updateStep(1);
}

function removeProcess(id) {
  syncDrafts();
  processes = processes.filter(process => process.id !== id);
  renderProcessRows();
  clearResults();
  setStatus("Process removed.", "Update your processes before running again.");
  updateStep(1);
}



function getSortedByArrival(items) {
  return [...items].sort((a, b) => a.arrival - b.arrival || Number(a.id.slice(1)) - Number(b.id.slice(1)));
}

function addSegment(segments, processId, start, end) {
  if (end <= start) return;
  // Retain each Round Robin time slice, even when the same process runs again.
  if (segments.length >= 4000) throw new Error("This schedule exceeds 4,000 execution segments. Increase the time quantum or reduce burst times.");
  segments.push({ id: processId, start, end });
}



function runFCFS(items) {
  const sorted = getSortedByArrival(items);

  const segments = [];
  const completed = [];

  let time = 0;

  for (const process of sorted) {
    if (time < process.arrival) {
      addSegment(segments, "IDLE", time, process.arrival);

      time = process.arrival;
    }

    const start = time;

    time += process.burst;

    addSegment(segments, process.id, start, time);

    completed.push({
      ...process,
      completion: time,
    });
  }

  return {
    segments,
    completed,
  };
}



function runSJF(items) {
  const pending = [...items];

  const segments = [];
  const completed = [];

  let time = 0;

  while (pending.length) {
    const available = pending
      .filter((p) => p.arrival <= time)
      .sort(
        (a, b) =>
          a.burst - b.burst || a.arrival - b.arrival || Number(a.id.slice(1)) - Number(b.id.slice(1)),
      );

    if (!available.length) {
      const nextArrival = pending.reduce((min, p) => Math.min(min, p.arrival), Infinity);

      addSegment(segments, "IDLE", time, nextArrival);

      time = nextArrival;

      continue;
    }

    const process = available[0];

    pending.splice(
      pending.findIndex((p) => p.id === process.id),
      1,
    );

    const start = time;

    time += process.burst;

    addSegment(segments, process.id, start, time);

    completed.push({
      ...process,
      completion: time,
    });
  }

  return {
    segments,
    completed,
  };
}



function runPriority(items) {
  const pending = [...items];

  const segments = [];
  const completed = [];

  let time = 0;

  while (pending.length) {
    const available = pending
      .filter((p) => p.arrival <= time)
      .sort(
        (a, b) =>
          a.priority - b.priority || a.arrival - b.arrival || Number(a.id.slice(1)) - Number(b.id.slice(1)),
      );

    if (!available.length) {
      const nextArrival = pending.reduce((min, p) => Math.min(min, p.arrival), Infinity);

      addSegment(segments, "IDLE", time, nextArrival);

      time = nextArrival;

      continue;
    }

    const process = available[0];

    pending.splice(
      pending.findIndex((p) => p.id === process.id),
      1,
    );

    const start = time;

    time += process.burst;

    addSegment(segments, process.id, start, time);

    completed.push({
      ...process,
      completion: time,
    });
  }

  return {
    segments,
    completed,
  };
}



function runRoundRobin(items, quantum) {
  const sorted = getSortedByArrival(items);

  const remaining = new Map(items.map((p) => [p.id, p.burst]));

  const completionTimes = new Map();

  const segments = [];
  const queue = [];

  let time = 0;
  let nextIndex = 0;
  let queueHead = 0;

  while (completionTimes.size < items.length) {
    // Add arrived processes to the ready queue.
    while (nextIndex < sorted.length && sorted[nextIndex].arrival <= time) {
      queue.push(sorted[nextIndex]);
      nextIndex++;
    }

    // CPU is idle if no process is available.
    if (queueHead === queue.length) {
      const nextArrival = sorted[nextIndex].arrival;

      addSegment(segments, "IDLE", time, nextArrival);

      time = nextArrival;

      continue;
    }

    const process = queue[queueHead++];

    const slice = Math.min(quantum, remaining.get(process.id));

    const start = time;

    time += slice;

    remaining.set(process.id, remaining.get(process.id) - slice);

    addSegment(segments, process.id, start, time);

    // Add newly arrived processes.
    while (nextIndex < sorted.length && sorted[nextIndex].arrival <= time) {
      queue.push(sorted[nextIndex]);
      nextIndex++;
    }

    // Requeue unfinished processes.
    if (remaining.get(process.id) > 0) {
      queue.push(process);
    } else {
      completionTimes.set(process.id, time);
    }
  }

  const completed = items.map((process) => ({
    ...process,
    completion: completionTimes.get(process.id),
  }));

  return {
    segments,
    completed,
  };
}



function calculateMetrics(items, completed) {
  const byId = new Map(completed.map((p) => [p.id, p]));

  const rows = items.map((process) => {
    const result = byId.get(process.id);

    const turnaround = result.completion - process.arrival;

    const waiting = turnaround - process.burst;

    return {
      ...process,

      completion: result.completion,
      turnaround,
      waiting,
    };
  });

  const totalWaiting = rows.reduce((sum, p) => sum + p.waiting, 0);

  const totalTurnaround = rows.reduce((sum, p) => sum + p.turnaround, 0);

  return {
    rows,

    totalWaiting,

    averageWaiting: totalWaiting / rows.length,

    totalTurnaround,

    averageTurnaround: totalTurnaround / rows.length,
  };
}



function processColor(id) {
  const number = Number(id.replace("P", "")) || 1;

  return PROCESS_COLORS[(number - 1) % PROCESS_COLORS.length];
}



function formatTime(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

// Results (table + summary) always show two decimal places, e.g. 15.00
function formatMs(value) {
  return value.toFixed(2);
}

function renderGantt(segments) {
  lastSegments = segments;
  drawGantt();
}

function drawGantt() {
  const segments = lastSegments;
  elements.ganttChart.replaceChildren();

  const avail = elements.ganttChart.clientWidth;
  // Results panel may still be collapsed; openResults() draws again once visible.
  if (!segments.length || avail <= 0) return;

  // Wrap into balanced rows so no block gets too narrow to read.
  const cap = Math.max(4, Math.floor(avail / 56));
  const rowCount = Math.ceil(segments.length / cap);
  const perRow = Math.ceil(segments.length / rowCount);
  const rows = [];
  for (let i = 0; i < segments.length; i += perRow) rows.push(segments.slice(i, i + perRow));

  let proportional = true;

  rows.forEach((row) => {
    const rowTotal = row.at(-1).end - row[0].start;
    const durations = row.map((s) => s.end - s.start);
    const minPx = Math.min(...durations.map((d) => (d / rowTotal) * avail));
    const usePure = minPx >= 56;
    if (!usePure) proportional = false;

    // Pure proportional when it fits, otherwise blend with equal widths for readability.
    const weights = durations.map((d) =>
      usePure ? d / rowTotal : 0.4 * (d / rowTotal) + 0.6 / row.length,
    );

    // Decide which timestamps fit without overlapping.
    const candidates = row.map((s, i) => {
      const text = formatTime(s.start / 100);
      const w = text.length * 11 + 12;
      const left = weights.slice(0, i).reduce((a, b) => a + b, 0) * avail;
      return { index: i, text, w, pos: i === 0 ? w / 2 : left, isEnd: false };
    });
    const endText = formatTime(row.at(-1).end / 100);
    const endW = endText.length * 11 + 12;
    candidates.push({ index: row.length - 1, text: endText, w: endW, pos: avail - endW / 2, isEnd: true });

    const kept = [];
    for (const c of candidates) {
      const fits = () => !kept.length || c.pos - kept.at(-1).pos >= (c.w + kept.at(-1).w) / 2;
      if (c.isEnd) while (kept.length > 1 && !fits()) kept.pop();
      if (fits() || c.isEnd) kept.push(c);
    }

    const track = document.createElement("div");
    track.className = "gantt-track";

    row.forEach((segment, index) => {
      const duration = segment.end - segment.start;
      const px = weights[index] * avail;

      const cell = document.createElement("div");
      cell.className = "gantt-cell";
      cell.style.flex = `${weights[index]} 0 0px`;

      const block = document.createElement("div");
      block.className = "gantt-segment";
      if (segment.id === "IDLE") block.classList.add("is-idle");
      if (px < 72) block.classList.add("is-narrow");
      if (px < 44) block.classList.add("is-tiny");
      if (segment.id !== "IDLE") block.style.backgroundColor = processColor(segment.id);

      const processLabel = document.createElement("strong");
      processLabel.className = "gantt-process-label";
      processLabel.textContent = segment.id === "IDLE" ? "Idle" : segment.id;

      const durationLabel = document.createElement("small");
      durationLabel.className = "gantt-duration";
      durationLabel.textContent = `${formatTime(duration / 100)} ms`;

      block.append(processLabel, durationLabel);
      block.title = `${segment.id}: ${formatTime(segment.start / 100)}–${formatTime(segment.end / 100)} ms`;
      block.setAttribute("aria-label", block.title);
      cell.append(block);

      if (kept.some((k) => !k.isEnd && k.index === index)) {
        const marker = document.createElement("span");
        marker.className = "gantt-time";
        marker.textContent = formatTime(segment.start / 100);
        cell.append(marker);
      }

      if (index === row.length - 1) {
        const end = document.createElement("span");
        end.className = "gantt-time is-end";
        end.textContent = formatTime(segment.end / 100);
        cell.append(end);
      }

      track.append(cell);
    });

    elements.ganttChart.append(track);
  });

  elements.ganttChart.classList.toggle("is-dense", rows.length > 1);
  elements.ganttChart.dataset.proportional = String(proportional);
  elements.ganttChart.dataset.rows = String(rows.length);
  updateGanttNote();
}



function renderComputationTable(rows) {
  elements.computationBody.replaceChildren();

  rows.forEach((process) => {
    const tr = document.createElement("tr");
    tr.style.backgroundColor = processColor(process.id) + "55";

    const values = [
      process.id,
      process.arrival,
      process.burst,
      process.completion,
      process.turnaround,
      process.waiting,
    ];

    values.forEach((value, cellIndex) => {
      const td = document.createElement("td");

      if (cellIndex === 0) {
        const label = document.createElement("span");

        label.className = "result-process";

        const text = document.createElement("strong");

        text.textContent = value;

        label.append(text);
        td.append(label);
      } else {
        td.textContent = formatMs(value / 100);
      }

      tr.append(td);
    });

    elements.computationBody.append(tr);
  });
}



function updateGanttNote() {
  const note = document.getElementById("gantt-scale-note");
  const data = elements.ganttChart.dataset;

  note.textContent =
    "Execution time (ms)" +
    (data.proportional === "false" ? " · Block widths are adjusted for readability; timestamps remain exact." : "") +
    (Number(data.rows) > 1 ? " · The timeline continues on the next row." : "");
}

window.addEventListener("resize", () => {
  window.clearTimeout(ganttResizeTimer);
  ganttResizeTimer = window.setTimeout(() => {
    if (!elements.resultsContent.hidden) drawGantt();
  }, 150);
});

function openResults() {
  elements.resultsContent.hidden = false;
  drawGantt();

  elements.resultsShell.classList.add("is-open");

  elements.resultsToggle.setAttribute("aria-expanded", "true");

  elements.resultsMessage.textContent =
    "Simulation completed. Review your results below.";
}

function closeResults() {
  elements.resultsContent.hidden = true;

  elements.resultsShell.classList.remove("is-open");

  elements.resultsToggle.setAttribute("aria-expanded", "false");
}

function clearResults() {
  lastSegments = [];
  elements.ganttChart.replaceChildren();

  elements.computationBody.replaceChildren();

  elements.totalWaiting.textContent = "0.00 ms";
  elements.averageWaiting.textContent = "0.00 ms";

  elements.totalTurnaround.textContent = "0.00 ms";
  elements.averageTurnaround.textContent = "0.00 ms";

  elements.resultAlgorithm.textContent = "—";

  elements.ganttSubtitle.textContent =
    "CPU execution sequence";
  document.getElementById("gantt-total-time").textContent = "0 ms";

  elements.resultsMessage.textContent =
    "Results will appear here after you run the simulation.";

  closeResults();
}



function runSimulation() {
  clearResults();
  const current = readProcessesFromTable();

  if (!current) return;

  if (current.length === 0) {
    showToast("Add at least one process before running the simulation.", "error");

    return;
  }

  processes = current;

  const algorithm = selectedAlgorithm();
  const items = processes.map(p => ({ ...p, arrival: Math.round(p.arrival * 100), burst: Math.round(p.burst * 100) }));
  const bound = items.reduce((sum, p) => sum + p.burst, 0) + items.reduce((max, p) => Math.max(max, p.arrival), 0);
  if (!Number.isSafeInteger(bound * items.length)) {
    showToast("Time values are too large for accurate computation.", "error");
    setStatus("Check your inputs", "Reduce the time values and try again.");
    return;
  }
  let result;
  try {

  // Round Robin
  if (algorithm === "rr") {
    const quantum = Number(elements.quantumInput.value);

    if (!Number.isSafeInteger(quantum * 100) || !Number.isInteger(quantum) || quantum < 1) {
      elements.quantumInput.setAttribute("aria-invalid", "true");

      elements.quantumError.textContent =
        "Enter a whole number greater than 0.";

      elements.quantumInput.focus();

      showToast("Please enter a valid Time Quantum.", "error");

      return;
    }

    result = runRoundRobin(items, quantum * 100);

    // Shortest Job First
  } else if (algorithm === "sjf") {
    result = runSJF(items);

    // Priority
  } else if (algorithm === "priority") {
    result = runPriority(items);

    // First Come, First Served
  } else {
    result = runFCFS(items);
  }

  } catch (error) {
    setStatus("Simulation could not finish", error.message);
    showToast(error.message, "error");
    return;
  }
  // Calculate performance metrics from integer hundredths of a millisecond.
  const metrics = calculateMetrics(items, result.completed);

  const algorithmNames = {
    fcfs: "First Come, First Served (FCFS)",
    sjf: "Shortest Job First (SJF)",
    priority: "Priority Scheduling",
    rr: "Round Robin (RR)",
  };

  // Render Gantt chart.
  renderGantt(result.segments);

  // Render computation table.
  renderComputationTable(metrics.rows);

  // Update summary cards.
  elements.totalWaiting.textContent = `${formatMs(metrics.totalWaiting / 100)} ms`;

  elements.averageWaiting.textContent = `${(metrics.averageWaiting / 100).toFixed(2)} ms`;

  elements.totalTurnaround.textContent = `${formatMs(metrics.totalTurnaround / 100)} ms`;

  elements.averageTurnaround.textContent = `${(metrics.averageTurnaround / 100).toFixed(2)} ms`;

  // Update selected algorithm.
  elements.resultAlgorithm.textContent = ({ fcfs: "FCFS", sjf: "SJF", priority: "Priority", rr: "RR" })[algorithm];
  elements.resultAlgorithm.title = algorithmNames[algorithm];

  // Update timeline description.
  elements.ganttSubtitle.textContent = "CPU execution sequence";
  document.getElementById("gantt-total-time").textContent = `${formatTime((result.segments.at(-1)?.end ?? 0) / 100)} ms`;

  // Display results.
  openResults();

  updateStep(4);

  setStatus(
    "Simulation completed!",
    `${algorithmNames[algorithm]} results are ready below.`,
  );

  showToast("Simulation completed successfully.", "success");

  elements.resultsShell.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start",
  });
}



function resetSimulation() {
  processes = INITIAL_PROCESSES.map((process, index) => ({
    ...process,
    order: index,
  }));

  const fcfs = document.querySelector('input[name="algorithm"][value="fcfs"]');

  fcfs.checked = true;

  elements.quantumInput.value = "2";

  updateQuantumVisibility();

  renderProcessRows();

  clearResults();

  updateStep(1);

  setStatus(
    "Ready to execute your simulation?",
    "Enter your processes and choose an algorithm.",
  );

  showToast("Simulator has been reset to its initial values.", "success");
}



function clearAllProcesses() {
  if (!processes.length) return;
  processes = [];

  renderProcessRows();

  clearResults();

  updateStep(1);

  setStatus(
    "All processes cleared.",
    "Add processes to prepare a new simulation.",
  );

  showToast("All process entries have been cleared.", "success");
}



elements.addButton.addEventListener("click", addProcess);

elements.resetButton.addEventListener("click", resetSimulation);

const clearDialog = document.getElementById("clear-dialog");
elements.clearButton.addEventListener("click", () => {
  if (!processes.length) { showToast("There are no processes to clear."); return; }
  clearDialog.returnValue = "cancel";
  clearDialog.showModal();
});
clearDialog.addEventListener("close", () => {
  if (clearDialog.returnValue === "clear") clearAllProcesses();
});

elements.runButton.addEventListener("click", runSimulation);

// Remove process
elements.tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-id]");

  if (button) {
    removeProcess(button.dataset.removeId);
  }
});

// Process input changes
elements.tableBody.addEventListener("input", (event) => {
  if (!event.target.matches("[data-field]")) return;
  event.target.removeAttribute("aria-invalid");
  clearResults();
  setStatus("Process details updated.", "Run the simulation to calculate the new schedule.");
  updateStep(1);
});

// Algorithm selection
document.querySelectorAll('input[name="algorithm"]').forEach((input) => {
  input.addEventListener("change", () => {
    updateQuantumVisibility();

    clearResults();

    updateStep(2);

    const labels = {
      fcfs: "FCFS selected.",
      sjf: "SJF selected.",
      priority: "Priority Scheduling selected.",
      rr: "Round Robin selected.",
    };

    setStatus(
      labels[input.value],

      input.value === "rr"
        ? "Set the Time Quantum before running."
        : "Your algorithm is ready to configure.",
    );
  });
});

// Time Quantum input
elements.quantumInput.addEventListener("input", () => {
  elements.quantumInput.removeAttribute("aria-invalid");

  elements.quantumError.textContent = "";

  clearResults();
  updateStep(2);
  setStatus("Time Quantum updated.", "Run the simulation again to calculate the new schedule.");
});

// Results accordion
elements.resultsToggle.addEventListener("click", () => {
  const isExpanded =
    elements.resultsToggle.getAttribute("aria-expanded") === "true";

  if (isExpanded) {
    closeResults();
  } else {
    if (!lastSegments.length) {
      showToast("Run a simulation first to view results.");

      return;
    }

    openResults();
  }
});



renderProcessRows();
updateQuantumVisibility();
clearResults();
updateStep(1);