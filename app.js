const STORAGE_KEY = "panel-dnia-v1";

const categories = {
  private: { label: "Prywatne", color: "#c85448" },
  studies: { label: "Studia", color: "#2d6cdf" },
  work: { label: "Praca", color: "#bd812d" },
  investments: { label: "Inwestycje", color: "#2f7d58" },
  longterm: { label: "Longterm", color: "#6c58b8" },
};

const priorityLabels = {
  high: "Wysoki",
  medium: "Średni",
  low: "Niski",
};

const weekdayShort = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"];

const dom = {
  activeDate: document.querySelector("#activeDate"),
  taskDate: document.querySelector("#taskDate"),
  taskForm: document.querySelector("#taskForm"),
  taskTitle: document.querySelector("#taskTitle"),
  taskCategory: document.querySelector("#taskCategory"),
  taskPriority: document.querySelector("#taskPriority"),
  taskTime: document.querySelector("#taskTime"),
  dailyNote: document.querySelector("#dailyNote"),
  content: document.querySelector("#content"),
  tabs: document.querySelectorAll(".view-tabs button"),
  prevDate: document.querySelector("#prevDate"),
  nextDate: document.querySelector("#nextDate"),
  todayDone: document.querySelector("#todayDone"),
  weekLoad: document.querySelector("#weekLoad"),
  goalAverage: document.querySelector("#goalAverage"),
  investmentCount: document.querySelector("#investmentCount"),
  emptyTemplate: document.querySelector("#emptyStateTemplate"),
  exportData: document.querySelector("#exportData"),
  importData: document.querySelector("#importData"),
  importFile: document.querySelector("#importFile"),
  syncStatus: document.querySelector("#syncStatus"),
};

let state = loadState();

function todayISO() {
  return toISO(new Date());
}

function toISO(date) {
  const copy = new Date(date);
  copy.setMinutes(copy.getMinutes() - copy.getTimezoneOffset());
  return copy.toISOString().slice(0, 10);
}

function parseISO(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(value, days) {
  const date = parseISO(value);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

function startOfWeek(value) {
  const date = parseISO(value);
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  return toISO(date);
}

function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat("pl-PL", options).format(parseISO(value));
}

function uid(prefix) {
  const randomId =
    globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${randomId}`;
}

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }

  const now = todayISO();
  return {
    activeDate: now,
    view: "day",
    notes: {
      [now]: "Ustaw dzień pod jedną najważniejszą decyzję i pilnuj energii.",
    },
    tasks: [
      {
        id: uid("task"),
        title: "Ruch albo spacer 30 minut",
        category: "private",
        priority: "medium",
        date: now,
        time: "07:30",
        done: false,
      },
      {
        id: uid("task"),
        title: "Przegląd materiałów na zajęcia",
        category: "studies",
        priority: "high",
        date: now,
        time: "10:00",
        done: false,
      },
      {
        id: uid("task"),
        title: "Blok głębokiej pracy nad projektem",
        category: "work",
        priority: "high",
        date: now,
        time: "13:00",
        done: false,
      },
      {
        id: uid("task"),
        title: "Sprawdzić tezę inwestycyjną przed zakupem",
        category: "investments",
        priority: "medium",
        date: addDays(now, 1),
        time: "18:00",
        done: false,
      },
      {
        id: uid("task"),
        title: "Godzina nad celem długoterminowym",
        category: "longterm",
        priority: "medium",
        date: addDays(now, 3),
        time: "09:00",
        done: false,
      },
    ],
    goals: [
      {
        id: uid("goal"),
        title: "Zbudować stabilny rytm nauki i pracy",
        category: "longterm",
        horizon: "12 miesięcy",
        progress: 34,
        nextStep: "Zablokować trzy stałe sesje tygodniowo.",
      },
      {
        id: uid("goal"),
        title: "Poduszka finansowa",
        category: "investments",
        horizon: "18 miesięcy",
        progress: 46,
        nextStep: "Dopisać przelew automatyczny po wypłacie.",
      },
    ],
    investments: [
      {
        id: uid("inv"),
        name: "ETF globalny",
        type: "Długoterminowo",
        note: "Dopłacać cyklicznie, nie reagować na krótkie wahania.",
        allocation: 60,
        updatedAt: now,
      },
      {
        id: uid("inv"),
        name: "Gotówka / rezerwa",
        type: "Bezpieczeństwo",
        note: "Pilnować płynności na 4-6 miesięcy kosztów.",
        allocation: 25,
        updatedAt: now,
      },
    ],
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function exportState() {
  const payload = {
    app: "panel-dnia",
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `panel-dnia-${todayISO()}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  setSyncStatus("Eksport gotowy. Przenieś plik na drugie urządzenie i użyj importu.");
}

function importState(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const parsed = JSON.parse(reader.result);
      const imported = parsed.data || parsed;
      if (!Array.isArray(imported.tasks) || !Array.isArray(imported.goals) || !Array.isArray(imported.investments)) {
        throw new Error("Nieprawidłowy plik");
      }
      state = {
        ...imported,
        activeDate: imported.activeDate || todayISO(),
        view: imported.view || "day",
        notes: imported.notes || {},
      };
      saveState();
      setSyncStatus("Import zakończony. Dane z pliku są teraz na tym urządzeniu.");
      render();
    } catch (error) {
      setSyncStatus("Nie udało się zaimportować pliku. Wybierz eksport z Panelu dnia.");
    } finally {
      dom.importFile.value = "";
    }
  });
  reader.readAsText(file);
}

function setSyncStatus(message) {
  dom.syncStatus.textContent = message;
}

function setView(view) {
  state.view = view;
  saveState();
  render();
}

function setDate(value) {
  state.activeDate = value;
  dom.taskDate.value = value;
  saveState();
  render();
}

function taskSorter(a, b) {
  return (a.time || "99:99").localeCompare(b.time || "99:99") || a.title.localeCompare(b.title);
}

function tasksOn(date) {
  return state.tasks.filter((task) => task.date === date).sort(taskSorter);
}

function weekDates(anchor = state.activeDate) {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

function monthDates(anchor = state.activeDate) {
  const date = parseISO(anchor);
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = startOfWeek(toISO(first));
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

function createEmptyState() {
  return dom.emptyTemplate.content.firstElementChild.cloneNode(true);
}

function categoryPill(category) {
  const meta = categories[category];
  return `<span class="pill"><span class="swatch" style="background:${meta.color}"></span>${meta.label}</span>`;
}

function priorityPill(priority) {
  return `<span class="pill">${priorityLabels[priority]}</span>`;
}

function render() {
  dom.activeDate.value = state.activeDate;
  dom.taskDate.value = state.activeDate;
  dom.dailyNote.value = state.notes[state.activeDate] || "";

  dom.tabs.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === state.view);
  });

  renderSummary();

  if (state.view === "day") renderDay();
  if (state.view === "week") renderWeek();
  if (state.view === "month") renderMonth();
  if (state.view === "goals") renderGoals();
  if (state.view === "investments") renderInvestments();
}

function renderSummary() {
  const todayTasks = tasksOn(state.activeDate);
  const done = todayTasks.filter((task) => task.done).length;
  const weekSet = new Set(weekDates());
  const activeWeek = state.tasks.filter((task) => weekSet.has(task.date) && !task.done).length;
  const average =
    state.goals.length === 0
      ? 0
      : Math.round(state.goals.reduce((total, goal) => total + Number(goal.progress), 0) / state.goals.length);

  dom.todayDone.textContent = `${done}/${todayTasks.length}`;
  dom.weekLoad.textContent = activeWeek;
  dom.goalAverage.textContent = `${average}%`;
  dom.investmentCount.textContent = state.investments.length;
}

function renderHeader(title, subtitle, actions = "") {
  return `
    <div class="view-header">
      <div>
        <h2>${title}</h2>
        <p>${subtitle}</p>
      </div>
      <div class="view-header-actions">${actions}</div>
    </div>
  `;
}

function renderDay() {
  const dayTasks = tasksOn(state.activeDate);
  const body = document.createElement("div");
  body.innerHTML = `
    ${renderHeader(
      formatDate(state.activeDate, { weekday: "long", day: "numeric", month: "long" }),
      "Plan dnia z podziałem na obszary życia i priorytety."
    )}
    <div class="content-body">
      <div class="day-grid">
        <div class="section-block">
          <h3>Oś dnia</h3>
          <div class="task-list" id="dayTaskList"></div>
        </div>
        <div class="insight-grid">
          ${renderFocusInsight(dayTasks)}
          ${renderCategoryBars(dayTasks)}
          ${renderNextLongterm()}
        </div>
      </div>
    </div>
  `;
  dom.content.replaceChildren(...body.childNodes);
  const list = document.querySelector("#dayTaskList");
  if (dayTasks.length === 0) {
    list.append(createEmptyState());
    return;
  }
  dayTasks.forEach((task) => list.append(renderTaskCard(task)));
}

function renderFocusInsight(dayTasks) {
  const high = dayTasks.filter((task) => task.priority === "high" && !task.done).slice(0, 3);
  const items = high.length
    ? high.map((task) => `<span class="pill">${esc(task.title)}</span>`).join("")
    : `<span class="pill">Brak pilnych spraw</span>`;

  return `
    <div class="insight">
      <strong>Najważniejsze teraz</strong>
      <div class="task-meta">${items}</div>
    </div>
  `;
}

function renderCategoryBars(tasks) {
  const total = Math.max(tasks.length, 1);
  const rows = Object.entries(categories)
    .map(([key, meta]) => {
      const count = tasks.filter((task) => task.category === key).length;
      const width = Math.round((count / total) * 100);
      return `
        <div class="bar-row">
          <header><span>${meta.label}</span><span>${count}</span></header>
          <div class="bar-track"><div class="bar-fill" style="width:${width}%; background:${meta.color}"></div></div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="insight">
      <strong>Rozkład dnia</strong>
      <div class="category-bars">${rows}</div>
    </div>
  `;
}

function renderNextLongterm() {
  const goal = [...state.goals].sort((a, b) => a.progress - b.progress)[0];
  if (!goal) {
    return `
      <div class="insight">
        <strong>Następny krok longterm</strong>
        <span class="pill">Dodaj pierwszy cel</span>
      </div>
    `;
  }
  return `
    <div class="insight">
      <strong>Następny krok longterm</strong>
      <p>${esc(goal.nextStep)}</p>
      <div class="progress-line">
        <div class="progress-track"><div class="progress-fill" style="width:${goal.progress}%"></div></div>
        <span>${goal.progress}%</span>
      </div>
    </div>
  `;
}

function renderTaskCard(task) {
  const card = document.createElement("article");
  card.className = `task-card ${task.done ? "done" : ""}`;
  card.dataset.category = task.category;
  card.innerHTML = `
    <div class="task-main">
      <input type="checkbox" ${task.done ? "checked" : ""} aria-label="Zmień status: ${esc(task.title)}" />
      <div>
        <div class="task-title">${esc(task.title)}</div>
        <div class="task-meta">
          ${task.time ? `<span>${task.time}</span>` : "<span>Bez godziny</span>"}
          ${categoryPill(task.category)}
          ${priorityPill(task.priority)}
        </div>
      </div>
      <button class="mini-button" type="button" aria-label="Usuń zadanie">×</button>
    </div>
  `;
  card.querySelector("input").addEventListener("change", (event) => {
    task.done = event.target.checked;
    saveState();
    render();
  });
  card.querySelector("button").addEventListener("click", () => {
    state.tasks = state.tasks.filter((item) => item.id !== task.id);
    saveState();
    render();
  });
  return card;
}

function renderWeek() {
  const dates = weekDates();
  const first = formatDate(dates[0], { day: "numeric", month: "short" });
  const last = formatDate(dates[6], { day: "numeric", month: "short" });
  const columns = dates
    .map((date, index) => {
      const items = tasksOn(date);
      const taskHtml =
        items.length === 0
          ? `<div class="week-task">Wolne miejsce</div>`
          : items
              .map(
                (task) => `
                  <div class="week-task" data-category="${task.category}">
                    <strong>${task.time || "--:--"} ${esc(task.title)}</strong>
                    <span>${categories[task.category].label} · ${priorityLabels[task.priority]}</span>
                  </div>
                `
              )
              .join("");
      return `
        <article class="week-day ${date === todayISO() ? "today" : ""}">
          <header>
            <span>${weekdayShort[index]}</span>
            <span>${formatDate(date, { day: "numeric", month: "numeric" })}</span>
          </header>
          ${taskHtml}
        </article>
      `;
    })
    .join("");

  dom.content.innerHTML = `
    ${renderHeader(`${first} - ${last}`, "Tygodniowy rozkład obciążeń w pięciu obszarach.")}
    <div class="content-body">
      <div class="week-grid">${columns}</div>
    </div>
  `;
}

function renderMonth() {
  const active = parseISO(state.activeDate);
  const activeMonth = active.getMonth();
  const headers = weekdayShort.map((day) => `<div class="month-head">${day}</div>`).join("");
  const days = monthDates()
    .map((date) => {
      const parsed = parseISO(date);
      const tasks = tasksOn(date);
      const dots = tasks
        .slice(0, 8)
        .map((task) => `<span class="task-dot" style="background:${categories[task.category].color}"></span>`)
        .join("");
      return `
        <button class="month-day ${parsed.getMonth() !== activeMonth ? "other-month" : ""} ${
          date === state.activeDate ? "active-day" : ""
        }" type="button" data-date="${date}">
          <span class="month-number">${parsed.getDate()}</span>
          <span class="dot-list">${dots}</span>
        </button>
      `;
    })
    .join("");

  dom.content.innerHTML = `
    ${renderHeader(
      formatDate(state.activeDate, { month: "long", year: "numeric" }),
      "Miesięczna mapa rytmu, terminów i napięć."
    )}
    <div class="content-body">
      <div class="month-grid">${headers}${days}</div>
    </div>
  `;

  document.querySelectorAll(".month-day").forEach((button) => {
    button.addEventListener("click", () => {
      setDate(button.dataset.date);
      setView("day");
    });
  });
}

function renderGoals() {
  dom.content.innerHTML = `
    ${renderHeader("Cele długoterminowe", "Łącz codzienne działania z większym kierunkiem.")}
    <div class="content-body">
      <div class="goal-tools">
        <div class="section-block">
          <h3>Aktywne cele</h3>
          <div class="goal-list" id="goalList"></div>
        </div>
        <form class="tool-surface" id="goalForm">
          <h3>Nowy cel</h3>
          <label><span>Nazwa</span><input id="goalTitle" required placeholder="np. własny produkt cyfrowy" /></label>
          <label><span>Obszar</span>
            <select id="goalCategory">
              <option value="longterm">Longterm</option>
              <option value="studies">Studia</option>
              <option value="work">Praca</option>
              <option value="private">Prywatne</option>
              <option value="investments">Inwestycje</option>
            </select>
          </label>
          <label><span>Horyzont</span><input id="goalHorizon" required placeholder="np. 6 miesięcy" /></label>
          <label><span>Następny krok</span><textarea id="goalNextStep" rows="4" required></textarea></label>
          <button class="primary-action" type="submit">Dodaj cel</button>
        </form>
      </div>
    </div>
  `;

  const list = document.querySelector("#goalList");
  if (state.goals.length === 0) {
    list.append(createEmptyState());
  } else {
    state.goals.forEach((goal) => list.append(renderGoalCard(goal)));
  }

  document.querySelector("#goalForm").addEventListener("submit", addGoal);
}

function renderGoalCard(goal) {
  const card = document.createElement("article");
  card.className = "goal-card";
  card.dataset.category = goal.category;
  card.innerHTML = `
    <strong>${esc(goal.title)}</strong>
    <div class="goal-meta">
      ${categoryPill(goal.category)}
      <span class="pill">${esc(goal.horizon)}</span>
    </div>
    <p>${esc(goal.nextStep)}</p>
    <div class="progress-line">
      <div class="progress-track"><div class="progress-fill" style="width:${goal.progress}%"></div></div>
      <span>${goal.progress}%</span>
    </div>
    <div class="goal-actions">
      <button class="secondary-action" type="button" data-action="down">-10%</button>
      <button class="secondary-action" type="button" data-action="up">+10%</button>
      <button class="danger-action" type="button" data-action="delete">Usuń</button>
    </div>
  `;

  card.addEventListener("click", (event) => {
    const action = event.target.dataset.action;
    if (!action) return;
    if (action === "up") goal.progress = Math.min(100, Number(goal.progress) + 10);
    if (action === "down") goal.progress = Math.max(0, Number(goal.progress) - 10);
    if (action === "delete") state.goals = state.goals.filter((item) => item.id !== goal.id);
    saveState();
    render();
  });

  return card;
}

function renderInvestments() {
  const totalAllocation = state.investments.reduce((total, item) => total + Number(item.allocation || 0), 0);
  dom.content.innerHTML = `
    ${renderHeader(
      "Inwestycje",
      "Miejsce na pozycje, tezy, ryzyko i spokojne decyzje.",
      `<span class="pill">Alokacja: ${totalAllocation}%</span>`
    )}
    <div class="content-body">
      <div class="investment-tools">
        <div class="section-block">
          <h3>Lista inwestycyjna</h3>
          <div class="investment-list" id="investmentList"></div>
        </div>
        <form class="tool-surface" id="investmentForm">
          <h3>Nowa pozycja / notatka</h3>
          <label><span>Nazwa</span><input id="investmentName" required placeholder="np. obligacje, ETF, gotówka" /></label>
          <label><span>Typ</span><input id="investmentType" required placeholder="np. Długoterminowo" /></label>
          <label><span>Alokacja %</span><input id="investmentAllocation" type="number" min="0" max="100" value="10" required /></label>
          <label><span>Notatka</span><textarea id="investmentNote" rows="4" required></textarea></label>
          <button class="primary-action" type="submit">Dodaj wpis</button>
        </form>
      </div>
    </div>
  `;

  const list = document.querySelector("#investmentList");
  if (state.investments.length === 0) {
    list.append(createEmptyState());
  } else {
    state.investments.forEach((item) => list.append(renderInvestmentCard(item)));
  }

  document.querySelector("#investmentForm").addEventListener("submit", addInvestment);
}

function renderInvestmentCard(item) {
  const card = document.createElement("article");
  card.className = "investment-card";
  card.dataset.category = "investments";
  card.innerHTML = `
    <strong>${esc(item.name)}</strong>
    <div class="investment-meta">
      <span class="pill">${esc(item.type)}</span>
      <span class="pill">${item.allocation}%</span>
      <span class="pill">${formatDate(item.updatedAt, { day: "numeric", month: "short" })}</span>
    </div>
    <p>${esc(item.note)}</p>
    <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, item.allocation)}%"></div></div>
    <button class="danger-action" type="button">Usuń</button>
  `;
  card.querySelector("button").addEventListener("click", () => {
    state.investments = state.investments.filter((entry) => entry.id !== item.id);
    saveState();
    render();
  });
  return card;
}

function addTask(event) {
  event.preventDefault();
  state.tasks.push({
    id: uid("task"),
    title: dom.taskTitle.value.trim(),
    category: dom.taskCategory.value,
    priority: dom.taskPriority.value,
    date: dom.taskDate.value,
    time: dom.taskTime.value,
    done: false,
  });
  dom.taskTitle.value = "";
  dom.taskTime.value = "";
  saveState();
  render();
}

function addGoal(event) {
  event.preventDefault();
  state.goals.push({
    id: uid("goal"),
    title: document.querySelector("#goalTitle").value.trim(),
    category: document.querySelector("#goalCategory").value,
    horizon: document.querySelector("#goalHorizon").value.trim(),
    progress: 0,
    nextStep: document.querySelector("#goalNextStep").value.trim(),
  });
  saveState();
  render();
}

function addInvestment(event) {
  event.preventDefault();
  state.investments.push({
    id: uid("inv"),
    name: document.querySelector("#investmentName").value.trim(),
    type: document.querySelector("#investmentType").value.trim(),
    allocation: Number(document.querySelector("#investmentAllocation").value),
    note: document.querySelector("#investmentNote").value.trim(),
    updatedAt: todayISO(),
  });
  saveState();
  render();
}

dom.taskForm.addEventListener("submit", addTask);

dom.activeDate.addEventListener("change", (event) => setDate(event.target.value));
dom.prevDate.addEventListener("click", () => setDate(addDays(state.activeDate, -1)));
dom.nextDate.addEventListener("click", () => setDate(addDays(state.activeDate, 1)));

dom.tabs.forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view));
});

dom.dailyNote.addEventListener("input", (event) => {
  state.notes[state.activeDate] = event.target.value;
  saveState();
});

dom.exportData.addEventListener("click", exportState);
dom.importData.addEventListener("click", () => dom.importFile.click());
dom.importFile.addEventListener("change", (event) => importState(event.target.files[0]));

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

render();
