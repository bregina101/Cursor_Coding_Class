const questForm = document.querySelector("#quest-form");
const questInput = document.querySelector("#quest-input");
const questList = document.querySelector("#quest-list");
const questCount = document.querySelector("#quest-count");
const dailyComplete = document.querySelector("#daily-complete");
const dailyTotal = document.querySelector("#daily-total");
const currentXpElement = document.querySelector("#current-xp");
const targetXpElement = document.querySelector("#target-xp");
const xpRemaining = document.querySelector("#xp-remaining");
const xpFill = document.querySelector("#xp-fill");
const xpSpark = document.querySelector("#xp-spark");
const levelNumber = document.querySelector("#level-number");
const questsDone = document.querySelector("#quests-done");
const toast = document.querySelector("#toast");

const timerDisplay = document.querySelector("#timer-display");
const timerLabel = document.querySelector("#timer-label");
const timerToggle = document.querySelector("#timer-toggle");
const timerToggleText = timerToggle.querySelector("span");
const timerProgress = document.querySelector("#timer-progress");
const resetTimerButton = document.querySelector("#reset-timer");
const modeButtons = document.querySelectorAll(".mode");
const sessionsCount = document.querySelector("#sessions-count");

const TIMER_CIRCUMFERENCE = 2 * Math.PI * 104;
const XP_TARGET = 1000;
const STORAGE_KEY = "studyQuestState";

let state = {
  xp: 740,
  level: 8,
  totalQuests: 18,
  sessions: 3,
};

let timer = {
  duration: 25 * 60,
  remaining: 25 * 60,
  intervalId: null,
  running: false,
  mode: "Focus",
};

let toastTimeout;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function saveState() {
  const quests = [...questList.querySelectorAll(".quest-item")].map((item) => ({
    title: item.querySelector(".quest-copy strong").textContent,
    detail: item.querySelector(".quest-copy span").textContent,
    xp: Number(item.dataset.xp),
    completed: item.classList.contains("completed"),
  }));

  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, quests }));
}

function updateProgress() {
  const percentage = Math.min((state.xp / XP_TARGET) * 100, 100);
  currentXpElement.textContent = state.xp;
  targetXpElement.textContent = XP_TARGET;
  levelNumber.textContent = state.level;
  questsDone.textContent = state.totalQuests;
  sessionsCount.textContent = state.sessions;
  xpRemaining.textContent = `${Math.max(XP_TARGET - state.xp, 0)} XP`;
  xpFill.style.width = `${percentage}%`;
  xpSpark.style.left = `${percentage}%`;

  const progressbar = document.querySelector(".xp-track");
  progressbar.setAttribute("aria-valuenow", state.xp);
  document.querySelector(".xp-footer > span:last-child").textContent = `${Math.round(percentage)}%`;
  document.querySelector(".xp-footer > span:first-child").lastChild.textContent = ` to Level ${state.level + 1}`;
}

function addXp(amount) {
  state.xp += amount;

  if (state.xp >= XP_TARGET) {
    state.xp -= XP_TARGET;
    state.level += 1;
    showToast(`Level up! You reached Level ${state.level}.`);
  }

  updateProgress();
}

function updateQuestStats() {
  const quests = [...questList.querySelectorAll(".quest-item")];
  const completed = quests.filter((item) => item.classList.contains("completed")).length;
  questCount.textContent = `${completed} / ${quests.length}`;
  dailyComplete.textContent = completed;
  dailyTotal.textContent = quests.length;
}

function createQuestElement({ title, detail = "Personal quest · Just added", xp = 20, completed = false }) {
  const item = document.createElement("li");
  item.className = `quest-item${completed ? " completed" : ""}`;
  item.dataset.xp = xp;

  const checkButton = document.createElement("button");
  checkButton.className = "quest-check";
  checkButton.type = "button";
  checkButton.setAttribute("aria-label", `Mark ${title} ${completed ? "incomplete" : "complete"}`);
  checkButton.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>';

  const copy = document.createElement("div");
  copy.className = "quest-copy";
  const questTitle = document.createElement("strong");
  questTitle.textContent = title;
  const questDetail = document.createElement("span");
  questDetail.textContent = detail;
  copy.append(questTitle, questDetail);

  const reward = document.createElement("span");
  reward.className = "xp-reward";
  reward.textContent = `+${xp} XP`;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-quest";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete ${title}`);
  deleteButton.textContent = "×";

  item.append(checkButton, copy, reward, deleteButton);
  return item;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return;

    state = {
      xp: Number(saved.xp) || state.xp,
      level: Number(saved.level) || state.level,
      totalQuests: Number(saved.totalQuests) || state.totalQuests,
      sessions: Number(saved.sessions) || state.sessions,
    };

    if (Array.isArray(saved.quests)) {
      questList.replaceChildren(...saved.quests.map(createQuestElement));
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

questForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = questInput.value.trim();
  if (!title) return;

  questList.append(createQuestElement({ title }));
  questInput.value = "";
  updateQuestStats();
  saveState();
  showToast("New quest added to your log.");
});

questList.addEventListener("click", (event) => {
  const item = event.target.closest(".quest-item");
  if (!item) return;

  if (event.target.closest(".quest-check")) {
    const wasCompleted = item.classList.toggle("completed");
    const xp = Number(item.dataset.xp);
    const title = item.querySelector(".quest-copy strong").textContent;
    const button = item.querySelector(".quest-check");

    button.setAttribute("aria-label", `Mark ${title} ${wasCompleted ? "incomplete" : "complete"}`);

    if (wasCompleted) {
      state.totalQuests += 1;
      addXp(xp);
      showToast(`Quest complete! +${xp} XP`);
    } else {
      state.totalQuests = Math.max(0, state.totalQuests - 1);
      state.xp = Math.max(0, state.xp - xp);
      updateProgress();
    }

    updateQuestStats();
    saveState();
  }

  if (event.target.closest(".delete-quest")) {
    item.style.opacity = "0";
    item.style.transform = "translateX(12px)";
    window.setTimeout(() => {
      item.remove();
      updateQuestStats();
      saveState();
    }, 180);
  }
});

function updateTimerDisplay() {
  const minutes = Math.floor(timer.remaining / 60);
  const seconds = timer.remaining % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  document.title = timer.running
    ? `${timerDisplay.textContent} — Study Quest`
    : "Study Quest — Gamified Study Companion";

  const elapsedRatio = 1 - timer.remaining / timer.duration;
  timerProgress.style.strokeDasharray = TIMER_CIRCUMFERENCE;
  timerProgress.style.strokeDashoffset = TIMER_CIRCUMFERENCE * elapsedRatio;
}

function stopTimer() {
  window.clearInterval(timer.intervalId);
  timer.intervalId = null;
  timer.running = false;
  timerToggle.classList.remove("running");
  timerToggleText.textContent = timer.remaining === timer.duration ? "Start Focus" : "Resume";
  document.title = "Study Quest — Gamified Study Companion";
}

function completeTimer() {
  stopTimer();
  timer.remaining = 0;
  updateTimerDisplay();

  if (timer.mode === "Focus") {
    state.sessions += 1;
    addXp(50);
    saveState();
    showToast("Focus session complete! +50 XP");
  } else {
    showToast("Break complete. Ready for another quest?");
  }

  timerToggleText.textContent = "Start Again";
}

function startTimer() {
  if (timer.remaining <= 0) {
    timer.remaining = timer.duration;
  }

  timer.running = true;
  timerToggle.classList.add("running");
  timerToggleText.textContent = "Pause";
  timer.intervalId = window.setInterval(() => {
    timer.remaining -= 1;
    updateTimerDisplay();

    if (timer.remaining <= 0) {
      completeTimer();
    }
  }, 1000);
}

timerToggle.addEventListener("click", () => {
  if (timer.running) {
    stopTimer();
  } else {
    startTimer();
  }
});

resetTimerButton.addEventListener("click", () => {
  stopTimer();
  timer.remaining = timer.duration;
  timerToggleText.textContent = timer.mode === "Focus" ? "Start Focus" : "Start Break";
  updateTimerDisplay();
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    modeButtons.forEach((mode) => mode.classList.remove("active"));
    button.classList.add("active");
    stopTimer();

    timer.mode = button.textContent;
    timer.duration = Number(button.dataset.minutes) * 60;
    timer.remaining = timer.duration;
    timerLabel.textContent = timer.mode === "Focus" ? "Focus session" : timer.mode;
    timerToggleText.textContent = timer.mode === "Focus" ? "Start Focus" : "Start Break";
    updateTimerDisplay();
  });
});

document.querySelector(".eyebrow").textContent = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());

loadState();
updateQuestStats();
updateProgress();
updateTimerDisplay();
