const questForm = document.querySelector("#quest-form");
const questInput = document.querySelector("#quest-input");
const questDifficulty = document.querySelector("#quest-difficulty");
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
const DIFFICULTIES = {
  easy: { label: "Easy", xp: 10 },
  medium: { label: "Medium", xp: 25 },
  hard: { label: "Hard", xp: 50 },
};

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
    difficulty: item.dataset.difficulty,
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

  while (state.xp >= XP_TARGET) {
    state.xp -= XP_TARGET;
    state.level += 1;
    showToast(`Level up! You reached Level ${state.level}.`);
  }

  while (state.xp < 0 && state.level > 1) {
    state.level -= 1;
    state.xp += XP_TARGET;
  }

  state.xp = Math.max(0, state.xp);
  updateProgress();
}

function updateQuestStats() {
  const quests = [...questList.querySelectorAll(".quest-item")];
  const completed = quests.filter((item) => item.classList.contains("completed")).length;
  questCount.textContent = `${completed} / ${quests.length}`;
  dailyComplete.textContent = completed;
  dailyTotal.textContent = quests.length;
}

function inferDifficulty(xp) {
  if (Number(xp) >= DIFFICULTIES.hard.xp) return "hard";
  if (Number(xp) >= DIFFICULTIES.medium.xp) return "medium";
  return "easy";
}

function createQuestElement({ title, detail, difficulty, xp, completed = false }) {
  const difficultyKey = DIFFICULTIES[difficulty] ? difficulty : inferDifficulty(xp);
  const difficultyData = DIFFICULTIES[difficultyKey];
  const item = document.createElement("li");
  item.className = `quest-item${completed ? " completed" : ""}`;
  item.dataset.xp = difficultyData.xp;
  item.dataset.difficulty = difficultyKey;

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
  questDetail.textContent = detail || `${difficultyData.label} quest · ${difficultyData.xp} XP reward`;
  copy.append(questTitle, questDetail);

  const reward = document.createElement("span");
  reward.className = "xp-reward";
  reward.textContent = `+${difficultyData.xp} XP`;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-quest";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete ${title}`);
  deleteButton.hidden = !completed;
  deleteButton.textContent = "×";

  item.append(checkButton, copy, reward, deleteButton);
  return item;
}

function playQuestCompleteEffect(item) {
  item.querySelectorAll(".quest-particle").forEach((particle) => particle.remove());
  item.classList.remove("completion-flash");
  void item.offsetWidth;
  item.classList.add("completion-flash");

  for (let index = 0; index < 8; index += 1) {
    const particle = document.createElement("span");
    particle.className = "quest-particle";
    particle.setAttribute("aria-hidden", "true");
    particle.style.setProperty("--angle", `${index * 45}deg`);
    particle.style.setProperty("--distance", `${24 + Math.random() * 18}px`);
    item.append(particle);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
  }

  window.setTimeout(() => item.classList.remove("completion-flash"), 700);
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

  const difficulty = questDifficulty.value;
  questList.append(createQuestElement({ title, difficulty }));
  questInput.value = "";
  questDifficulty.value = "medium";
  questInput.focus();
  updateQuestStats();
  saveState();
  showToast(`${DIFFICULTIES[difficulty].label} quest added · ${DIFFICULTIES[difficulty].xp} XP`);
});

questList.addEventListener("click", (event) => {
  const item = event.target.closest(".quest-item");
  if (!item) return;

  if (event.target.closest(".quest-check")) {
    const wasCompleted = item.classList.toggle("completed");
    const xp = Number(item.dataset.xp);
    const title = item.querySelector(".quest-copy strong").textContent;
    const button = item.querySelector(".quest-check");
    const deleteButton = item.querySelector(".delete-quest");

    button.setAttribute("aria-label", `Mark ${title} ${wasCompleted ? "incomplete" : "complete"}`);
    deleteButton.hidden = !wasCompleted;

    if (wasCompleted) {
      state.totalQuests += 1;
      addXp(xp);
      playQuestCompleteEffect(item);
      showToast(`Quest complete! +${xp} XP`);
    } else {
      state.totalQuests = Math.max(0, state.totalQuests - 1);
      addXp(-xp);
    }

    updateQuestStats();
    saveState();
  }

  if (event.target.closest(".delete-quest")) {
    if (!item.classList.contains("completed")) return;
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
