const questForm = document.querySelector("#quest-form");
const questInput = document.querySelector("#quest-input");
const questDifficulty = document.querySelector("#quest-difficulty");
const questLogLists = document.querySelector(".quest-log-lists");
const activeQuestList = document.querySelector("#active-quest-list");
const completedQuestList = document.querySelector("#completed-quest-list");
const questLists = [activeQuestList, completedQuestList];
const questTabs = [...document.querySelectorAll(".quest-tab")];
const activeQuestCount = document.querySelector("#active-quest-count");
const completedQuestCount = document.querySelector("#completed-quest-count");
const questCount = document.querySelector("#quest-count");
const dailyComplete = document.querySelector("#daily-complete");
const dailyTotal = document.querySelector("#daily-total");
const currentXpElement = document.querySelector("#current-xp");
const targetXpElement = document.querySelector("#target-xp");
const xpRemaining = document.querySelector("#xp-remaining");
const xpFill = document.querySelector("#xp-fill");
const xpSpark = document.querySelector("#xp-spark");
const levelNumber = document.querySelector("#level-number");
const levelBadgeRank = document.querySelector("#level-badge-rank");
const currentRank = document.querySelector("#current-rank");
const totalXpEarned = document.querySelector("#total-xp-earned");
const questsDone = document.querySelector("#quests-done");
const toast = document.querySelector("#toast");
const themeSelect = document.querySelector("#theme-select");
const tokenWallet = document.querySelector(".token-wallet");
const tokenBalanceHeader = document.querySelector("#token-balance-header");
const shopTokenBalance = document.querySelector("#shop-token-balance");
const themeShopGrid = document.querySelector("#theme-shop-grid");

const timerDisplay = document.querySelector("#timer-display");
const timerLabel = document.querySelector("#timer-label");
const timerStartButton = document.querySelector("#timer-start");
const timerPauseButton = document.querySelector("#timer-pause");
const timerProgress = document.querySelector("#timer-progress");
const resetTimerButton = document.querySelector("#reset-timer");
const modeButtons = document.querySelectorAll(".mode");
const sessionsCount = document.querySelector("#sessions-count");

const TIMER_CIRCUMFERENCE = 2 * Math.PI * 104;
const XP_PER_LEVEL = 100;
const STORAGE_KEY = "studyQuestState";
const THEME_STORAGE_KEY = "studyQuestTheme";
const STORAGE_VERSION = 3;
const MAX_QUEST_TITLE_LENGTH = 80;
const MAX_QUEST_DETAIL_LENGTH = 120;
const DEFAULT_THEME = "cyberpunk";
const DIFFICULTIES = {
  easy: { label: "Easy", xp: 10 },
  medium: { label: "Medium", xp: 25 },
  hard: { label: "Hard", xp: 50 },
};
const THEMES = {
  cyberpunk: {
    label: "Cyberpunk Dark",
    tier: "Starter",
    price: 0,
    description: "The original neon command center.",
    colors: ["#080a11", "#2ee9d1", "#9d6cff"],
  },
  retro: {
    label: "Retro 8-Bit",
    tier: "Standard",
    price: 1,
    description: "Pixel edges, arcade green, and hot magenta.",
    colors: ["#11091f", "#4dfc8d", "#ff4fd8"],
  },
  pastel: {
    label: "Pastel Anime",
    tier: "Rare",
    price: 2,
    description: "Soft skies and dreamy study energy.",
    colors: ["#fff5fb", "#20aaa8", "#8a68d2"],
  },
  arcade: {
    label: "Deep Sea Arcade",
    tier: "Epic",
    price: 4,
    description: "Dive into electric blue focus mode.",
    colors: ["#031922", "#3de6ff", "#3274ff"],
  },
  mario: {
    label: "Nintendo Mario Bros Gold",
    tier: "Gold",
    price: 4,
    description: "Coin gold, power-up red, and bright Mushroom Kingdom skies.",
    colors: ["#5c94fc", "#e52521", "#fbd000"],
  },
  celestial: {
    label: "Celestial Gold",
    tier: "Legendary",
    price: 10,
    description: "A cosmic vault reserved for study legends.",
    colors: ["#110d20", "#ffd76a", "#d38cff"],
  },
};

let state = {
  totalXp: 0,
  level: 1,
  highestLevelReached: 1,
  tokens: 0,
  purchasedThemes: [DEFAULT_THEME],
  totalQuests: 0,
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
let chimeContext;

// localStorage can be unavailable in private browsing or restricted embeds.
// These helpers keep the app functional without leaking storage errors to the console.
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing else is required when storage is unavailable.
  }
}

function toNonNegativeInteger(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : fallback;
}

/**
 * Normalizes user-controlled values into bounded plain text.
 *
 * HTML characters are intentionally preserved so a title such as "<study>"
 * still reads correctly. Security comes from assigning the result only through
 * textContent/setAttribute below—never through innerHTML—so markup and event
 * handlers remain inert text instead of executable DOM.
 */
function sanitizePlainText(value, maxLength) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function getOwnedThemeIds() {
  return state.purchasedThemes.filter((theme) => THEMES[theme]);
}

function renderThemeOptions() {
  const activeTheme = document.body.dataset.theme;
  const options = getOwnedThemeIds().map((themeId) => {
    const option = document.createElement("option");
    option.value = themeId;
    option.textContent = THEMES[themeId].label;
    return option;
  });

  themeSelect.replaceChildren(...options);
  themeSelect.value = getOwnedThemeIds().includes(activeTheme) ? activeTheme : DEFAULT_THEME;
}

function applyTheme(theme, persist = true) {
  const selectedTheme =
    THEMES[theme] && getOwnedThemeIds().includes(theme) ? theme : DEFAULT_THEME;
  document.body.dataset.theme = selectedTheme;
  themeSelect.value = selectedTheme;

  if (persist) {
    writeStorage(THEME_STORAGE_KEY, selectedTheme);
  }
}

function loadTheme() {
  renderThemeOptions();
  applyTheme(readStorage(THEME_STORAGE_KEY) || DEFAULT_THEME, false);
}

themeSelect.addEventListener("change", () => applyTheme(themeSelect.value));

function updateTokenDisplays() {
  tokenBalanceHeader.textContent = state.tokens;
  shopTokenBalance.textContent = state.tokens;
  tokenWallet.setAttribute(
    "aria-label",
    `Open theme shop, ${state.tokens} ${state.tokens === 1 ? "token" : "tokens"} available`,
  );
}

function createThemeCard(themeId, theme) {
  const isOwned = state.purchasedThemes.includes(themeId);
  const canAfford = state.tokens >= theme.price;
  const card = document.createElement("article");
  card.className = "theme-card";
  card.dataset.tier = theme.tier.toLowerCase();

  const preview = document.createElement("div");
  preview.className = "theme-preview";
  preview.setAttribute("aria-hidden", "true");
  theme.colors.forEach((color) => {
    const swatch = document.createElement("span");
    swatch.style.background = color;
    preview.append(swatch);
  });

  const tier = document.createElement("span");
  tier.className = "theme-tier";
  tier.textContent = theme.tier;
  const title = document.createElement("h3");
  title.textContent = theme.label;
  const description = document.createElement("p");
  description.textContent = theme.description;

  const purchaseButton = document.createElement("button");
  purchaseButton.type = "button";
  purchaseButton.dataset.themeId = themeId;

  if (isOwned) {
    purchaseButton.className = "theme-owned";
    purchaseButton.disabled = true;
    purchaseButton.textContent = "Owned";
  } else {
    purchaseButton.className = "theme-purchase";
    purchaseButton.disabled = !canAfford;
    purchaseButton.textContent = canAfford ? `Unlock · ◆ ${theme.price}` : `Need ◆ ${theme.price}`;
    purchaseButton.setAttribute(
      "aria-label",
      `${canAfford ? "Purchase" : "Not enough tokens for"} ${theme.label}, ${theme.price} tokens`,
    );
  }

  card.append(preview, tier, title, description, purchaseButton);
  return card;
}

function renderShop() {
  updateTokenDisplays();
  const shopThemes = Object.entries(THEMES)
    .filter(([themeId]) => themeId !== DEFAULT_THEME)
    .map(([themeId, theme]) => createThemeCard(themeId, theme));
  themeShopGrid.replaceChildren(...shopThemes);
}

function purchaseTheme(themeId) {
  const theme = THEMES[themeId];
  if (!theme || themeId === DEFAULT_THEME || state.purchasedThemes.includes(themeId)) return;

  if (state.tokens < theme.price) {
    showToast(`You need ${theme.price - state.tokens} more tokens for ${theme.label}.`);
    return;
  }

  state.tokens -= theme.price;
  state.purchasedThemes.push(themeId);
  saveState();
  renderShop();
  renderThemeOptions();
  showToast(`${theme.label} unlocked! Find it in the theme menu.`);
}

themeShopGrid.addEventListener("click", (event) => {
  const purchaseButton = event.target.closest(".theme-purchase");
  if (purchaseButton) {
    purchaseTheme(purchaseButton.dataset.themeId);
  }
});

function getAllQuestItems() {
  return [...questLogLists.querySelectorAll(".quest-item")];
}

function activateQuestTab(panelId, moveFocus = false) {
  questTabs.forEach((tab) => {
    const isActive = tab.dataset.panel === panelId;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    if (isActive && moveFocus) tab.focus();
  });

  questLists.forEach((list) => {
    list.hidden = list.id !== panelId;
  });
}

questTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => activateQuestTab(tab.dataset.panel));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();

    let nextIndex = index;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + questTabs.length) % questTabs.length;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % questTabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = questTabs.length - 1;
    activateQuestTab(questTabs[nextIndex].dataset.panel, true);
  });
});

function saveState() {
  // Mapping an empty NodeList intentionally produces [] so clearing every quest
  // is a valid, persistent state.
  const quests = getAllQuestItems().map((item) => ({
    title: item.querySelector(".quest-copy strong").textContent,
    detail: item.querySelector(".quest-copy span").textContent,
    difficulty: item.dataset.difficulty,
    completed: item.classList.contains("completed"),
  }));

  return writeStorage(
    STORAGE_KEY,
    JSON.stringify({
      version: STORAGE_VERSION,
      level: state.level,
      highestLevelReached: state.highestLevelReached,
      totalXp: state.totalXp,
      tokens: state.tokens,
      purchasedThemes: getOwnedThemeIds(),
      totalQuests: state.totalQuests,
      sessions: state.sessions,
      quests,
    }),
  );
}

function getRank(level) {
  const ranks = ["Novice", "Apprentice", "Scholar", "Adept", "Expert", "Master", "Grandmaster"];
  return ranks[Math.min(level - 1, ranks.length - 1)] || ranks[0];
}

function updateProgress() {
  const xpIntoLevel = state.totalXp % XP_PER_LEVEL;
  const percentage = (xpIntoLevel / XP_PER_LEVEL) * 100;
  const rank = getRank(state.level);

  currentXpElement.textContent = xpIntoLevel;
  targetXpElement.textContent = XP_PER_LEVEL;
  levelNumber.textContent = `Level ${state.level}`;
  levelBadgeRank.textContent = rank;
  currentRank.textContent = rank;
  totalXpEarned.textContent = `${state.totalXp} total XP earned`;
  questsDone.textContent = state.totalQuests;
  sessionsCount.textContent = state.sessions;
  xpRemaining.textContent = `${XP_PER_LEVEL - xpIntoLevel} XP`;
  xpFill.style.width = `${percentage}%`;
  xpSpark.style.left = `${percentage}%`;

  const progressbar = document.querySelector(".xp-track");
  progressbar.setAttribute("aria-valuemax", XP_PER_LEVEL);
  progressbar.setAttribute("aria-valuenow", xpIntoLevel);
  document.querySelector(".xp-footer > span:last-child").textContent = `${Math.round(percentage)}%`;
  document.querySelector(".xp-footer > span:first-child").lastChild.textContent = ` to Level ${state.level + 1}`;
}

function showLevelUpCelebration(level, tokensEarned = 0) {
  document.querySelector(".level-up-overlay")?.remove();

  const overlay = document.createElement("div");
  overlay.className = "level-up-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute(
    "aria-label",
    `Level up! You reached Level ${level} ${getRank(level)}${
      tokensEarned
        ? ` and earned ${tokensEarned} theme ${tokensEarned === 1 ? "token" : "tokens"}`
        : ""
    }`,
  );

  const card = document.createElement("div");
  card.className = "level-up-card";

  const emblem = document.createElement("div");
  emblem.className = "level-up-emblem";
  emblem.setAttribute("aria-hidden", "true");
  emblem.textContent = "★";

  const eyebrow = document.createElement("span");
  eyebrow.textContent = "Level up!";
  const heading = document.createElement("h2");
  heading.textContent = `Level ${level} ${getRank(level)}`;
  const message = document.createElement("p");
  message.textContent = tokensEarned
    ? "Your focus is getting stronger—and your theme collection can too."
    : "Your focus is getting stronger. Keep the streak alive!";
  const tokenReward = document.createElement("div");
  tokenReward.className = "level-token-reward";
  tokenReward.textContent = `◆ +${tokensEarned} theme ${tokensEarned === 1 ? "token" : "tokens"}`;
  tokenReward.hidden = tokensEarned === 0;
  const continueButton = document.createElement("button");
  continueButton.type = "button";
  continueButton.textContent = "Continue the quest";

  card.append(emblem, eyebrow, heading, message, tokenReward, continueButton);
  overlay.append(card);

  const colors = ["#2ee9d1", "#9d6cff", "#ffc857", "#ff6d8a", "#f3f5fb"];
  for (let index = 0; index < 30; index += 1) {
    const confetti = document.createElement("i");
    confetti.className = "level-confetti";
    confetti.setAttribute("aria-hidden", "true");
    confetti.style.setProperty("--left", `${Math.random() * 100}%`);
    confetti.style.setProperty("--size", `${5 + Math.random() * 7}px`);
    confetti.style.setProperty("--color", colors[index % colors.length]);
    confetti.style.setProperty("--rotation", `${Math.random() * 180}deg`);
    confetti.style.setProperty("--drift", `${-45 + Math.random() * 90}px`);
    confetti.style.setProperty("--duration", `${1.8 + Math.random() * 1.5}s`);
    confetti.style.setProperty("--delay", `${Math.random() * 0.45}s`);
    overlay.append(confetti);
  }

  document.body.append(overlay);
  continueButton.focus();

  let closeTimeout;
  const dismiss = () => {
    if (overlay.classList.contains("closing")) return;
    window.clearTimeout(closeTimeout);
    document.removeEventListener("keydown", onKeydown);
    overlay.classList.add("closing");
    window.setTimeout(() => overlay.remove(), 260);
  };
  const onKeydown = (event) => {
    if (event.key === "Escape") dismiss();
  };

  continueButton.addEventListener("click", dismiss);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) dismiss();
  });
  document.addEventListener("keydown", onKeydown);
  closeTimeout = window.setTimeout(dismiss, 5000);
}

function addXp(amount) {
  const previousLevel = state.level;
  const currentXp = toNonNegativeInteger(state.totalXp);
  const xpChange = Number(amount);

  // Ignore malformed rewards and clamp deductions at zero.
  state.totalXp = Number.isFinite(xpChange)
    ? Math.floor(Math.max(0, currentXp + xpChange))
    : currentXp;
  state.level = Math.floor(state.totalXp / XP_PER_LEVEL) + 1;
  const tokensEarned = Math.max(0, state.level - state.highestLevelReached);
  state.highestLevelReached = Math.max(state.highestLevelReached, state.level);
  state.tokens += tokensEarned;
  updateProgress();
  renderShop();

  if (state.level > previousLevel) {
    playLevelUpSound();
    showLevelUpCelebration(state.level, tokensEarned);
  }
}

function updateQuestStats() {
  const quests = getAllQuestItems();
  const completed = quests.filter((item) => item.classList.contains("completed")).length;
  const active = quests.length - completed;
  questCount.textContent = `${completed} / ${quests.length}`;
  dailyComplete.textContent = completed;
  dailyTotal.textContent = quests.length;
  activeQuestCount.textContent = active;
  completedQuestCount.textContent = completed;
}

function inferDifficulty(xp) {
  if (Number(xp) >= DIFFICULTIES.hard.xp) return "hard";
  if (Number(xp) >= DIFFICULTIES.medium.xp) return "medium";
  return "easy";
}

function createQuestElement({ title, detail, difficulty, xp, completed = false }) {
  const difficultyKey = DIFFICULTIES[difficulty] ? difficulty : inferDifficulty(xp);
  const difficultyData = DIFFICULTIES[difficultyKey];
  const safeTitle = sanitizePlainText(title, MAX_QUEST_TITLE_LENGTH) || "Untitled quest";
  const safeDetail = sanitizePlainText(detail, MAX_QUEST_DETAIL_LENGTH);
  const item = document.createElement("li");
  item.className = `quest-item${completed ? " completed" : ""}`;
  item.dataset.xp = difficultyData.xp;
  item.dataset.difficulty = difficultyKey;

  const checkButton = document.createElement("button");
  checkButton.className = "quest-check";
  checkButton.type = "button";
  checkButton.setAttribute("aria-label", `Mark ${safeTitle} ${completed ? "incomplete" : "complete"}`);
  // This is a trusted, static SVG template; user input never reaches innerHTML.
  checkButton.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>';

  const copy = document.createElement("div");
  copy.className = "quest-copy";
  const questTitle = document.createElement("strong");
  questTitle.textContent = safeTitle;
  const questDetail = document.createElement("span");
  questDetail.textContent =
    safeDetail || `${difficultyData.label} quest · ${difficultyData.xp} XP reward`;
  copy.append(questTitle, questDetail);

  const reward = document.createElement("span");
  reward.className = "xp-reward";
  reward.textContent = `+${difficultyData.xp} XP`;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-quest";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete ${safeTitle}`);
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
  const storedState = readStorage(STORAGE_KEY);
  if (storedState === null) return;

  try {
    const saved = JSON.parse(storedState);
    if (!saved || typeof saved !== "object") {
      throw new TypeError("Invalid saved state");
    }

    const savedTotalXp = Number(saved.totalXp);
    const hasCurrentLevelData = Number.isFinite(savedTotalXp) && savedTotalXp >= 0;
    const totalXp = hasCurrentLevelData ? Math.floor(savedTotalXp) : 0;
    const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
    const savedTheme = readStorage(THEME_STORAGE_KEY);
    const purchasedThemes = new Set(
      Array.isArray(saved.purchasedThemes)
        ? saved.purchasedThemes.filter((themeId) => THEMES[themeId])
        : [],
    );
    purchasedThemes.add(DEFAULT_THEME);

    // Existing users keep any theme they selected before the shop existed.
    if (THEMES[savedTheme]) {
      purchasedThemes.add(savedTheme);
    }

    state = {
      totalXp,
      level,
      highestLevelReached: Math.max(
        level,
        toNonNegativeInteger(saved.highestLevelReached, level),
      ),
      tokens: toNonNegativeInteger(saved.tokens),
      purchasedThemes: [...purchasedThemes],
      totalQuests: hasCurrentLevelData ? toNonNegativeInteger(saved.totalQuests) : 0,
      sessions: toNonNegativeInteger(saved.sessions, state.sessions),
    };

    if (Array.isArray(saved.quests)) {
      const validQuests = saved.quests.filter(
        (quest) => quest && typeof quest.title === "string" && quest.title.trim(),
      );
      const activeQuests = [];
      const completedQuests = [];
      validQuests.forEach((quest) => {
        const item = createQuestElement(quest);
        (quest.completed ? completedQuests : activeQuests).push(item);
      });
      activeQuestList.replaceChildren(...activeQuests);
      completedQuestList.replaceChildren(...completedQuests);
    }

    if (
      !hasCurrentLevelData ||
      saved.version !== STORAGE_VERSION ||
      !Array.isArray(saved.purchasedThemes)
    ) {
      saveState();
    }
  } catch {
    removeStorage(STORAGE_KEY);
  }
}

questForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = sanitizePlainText(questInput.value, MAX_QUEST_TITLE_LENGTH);
  if (!title) return;

  const difficulty = questDifficulty.value;
  activeQuestList.append(createQuestElement({ title, difficulty }));
  activateQuestTab(activeQuestList.id);
  questInput.value = "";
  questDifficulty.value = "medium";
  questInput.focus();
  updateQuestStats();
  saveState();
  playAddQuestSound();
  showToast(`${DIFFICULTIES[difficulty].label} quest added · ${DIFFICULTIES[difficulty].xp} XP`);
});

function toggleQuestCompletion(item) {
  const isCompleted = item.classList.toggle("completed");
  const xpReward = toNonNegativeInteger(item.dataset.xp);
  const title = item.querySelector(".quest-copy strong").textContent;

  item
    .querySelector(".quest-check")
    .setAttribute("aria-label", `Mark ${title} ${isCompleted ? "incomplete" : "complete"}`);
  item.querySelector(".delete-quest").hidden = !isCompleted;

  if (isCompleted) {
    state.totalQuests += 1;
    playQuestCompleteSound();
    addXp(xpReward);
    playQuestCompleteEffect(item);
    showToast(`Quest complete! +${xpReward} XP`);
    // Keep the success animation visible before moving the quest to its tab.
    window.setTimeout(() => {
      if (!item.isConnected || item.dataset.deleted === "true") return;
      const destination = item.classList.contains("completed")
        ? completedQuestList
        : activeQuestList;
      destination.append(item);
      saveState();
    }, 650);
  } else {
    state.totalQuests = Math.max(0, state.totalQuests - 1);
    addXp(-xpReward);
    activeQuestList.append(item);
  }

  updateQuestStats();
  saveState();
}

function deleteCompletedQuest(item) {
  if (!item.classList.contains("completed")) return;

  item.dataset.deleted = "true";
  item.style.opacity = "0";
  item.style.transform = "translateX(12px)";
  window.setTimeout(() => {
    item.remove();
    updateQuestStats();
    saveState();
  }, 180);
}

questLogLists.addEventListener("click", (event) => {
  const item = event.target.closest(".quest-item");
  if (!item) return;

  if (event.target.closest(".quest-check")) {
    toggleQuestCompletion(item);
    return;
  }

  if (event.target.closest(".delete-quest")) {
    deleteCompletedQuest(item);
  }
});

function updateTimerDisplay() {
  // Keep both the state and UI at 00:00 or above, even if an unexpected
  // callback or external script supplies a negative value.
  timer.remaining = toNonNegativeInteger(timer.remaining);
  const minutes = Math.floor(timer.remaining / 60);
  const seconds = timer.remaining % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  document.title = timer.running
    ? `${timerDisplay.textContent} — Study Quest`
    : "Study Quest — Gamified Study Companion";

  const duration = Math.max(1, toNonNegativeInteger(timer.duration, 1));
  const elapsedRatio = Math.min(1, Math.max(0, 1 - timer.remaining / duration));
  timerProgress.style.strokeDasharray = TIMER_CIRCUMFERENCE;
  timerProgress.style.strokeDashoffset = TIMER_CIRCUMFERENCE * elapsedRatio;
}

function stopTimer() {
  if (timer.intervalId !== null) {
    window.clearInterval(timer.intervalId);
  }
  timer.intervalId = null;
  timer.running = false;
  timerStartButton.disabled = false;
  timerPauseButton.disabled = true;
  document.title = "Study Quest — Gamified Study Companion";
}

function getChimeContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;

  if (!chimeContext || chimeContext.state === "closed") {
    chimeContext = new AudioContext();
  }

  if (chimeContext.state === "suspended") {
    chimeContext.resume();
  }

  return chimeContext;
}

function playSound(notes, { type = "sine", volume = 0.16 } = {}) {
  try {
    const context = getChimeContext();
    if (!context) return;

    notes.forEach(({ frequency, start, duration }) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, context.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(volume, context.currentTime + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + start + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(context.currentTime + start);
      oscillator.stop(context.currentTime + start + duration);
    });
  } catch {
    // Audio can be blocked by browser autoplay policies; the visual alert still appears.
  }
}

function playAddQuestSound() {
  playSound(
    [
      { frequency: 440, start: 0, duration: 0.08 },
      { frequency: 659.25, start: 0.07, duration: 0.12 },
    ],
    { type: "square", volume: 0.07 },
  );
}

function playQuestCompleteSound() {
  playSound(
    [
      { frequency: 523.25, start: 0, duration: 0.16 },
      { frequency: 659.25, start: 0.12, duration: 0.16 },
      { frequency: 783.99, start: 0.24, duration: 0.18 },
      { frequency: 1046.5, start: 0.38, duration: 0.36 },
    ],
    { type: "triangle", volume: 0.13 },
  );
}

function playLevelUpSound() {
  playSound(
    [
      { frequency: 392, start: 0.48, duration: 0.18 },
      { frequency: 523.25, start: 0.6, duration: 0.18 },
      { frequency: 659.25, start: 0.72, duration: 0.2 },
      { frequency: 783.99, start: 0.86, duration: 0.22 },
      { frequency: 1046.5, start: 1.02, duration: 0.5 },
    ],
    { type: "sine", volume: 0.18 },
  );
}

function playChime() {
  playSound(
    [
      { frequency: 523.25, start: 0, duration: 0.2 },
      { frequency: 659.25, start: 0.18, duration: 0.2 },
      { frequency: 783.99, start: 0.36, duration: 0.42 },
    ],
    { type: "sine", volume: 0.18 },
  );
}

function showFocusCompleteNotification() {
  document.querySelector(".focus-complete-popup")?.remove();

  const popup = document.createElement("div");
  popup.className = "focus-complete-popup";
  popup.setAttribute("role", "alertdialog");
  popup.setAttribute("aria-label", "Quest Complete! Take a 5-minute break");

  const icon = document.createElement("span");
  icon.className = "focus-complete-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "✓";

  const copy = document.createElement("div");
  copy.className = "focus-complete-copy";
  const title = document.createElement("strong");
  title.textContent = "Quest Complete!";
  const message = document.createElement("span");
  message.textContent = "Take a 5-minute break · +30 XP awarded";
  copy.append(title, message);

  const dismissButton = document.createElement("button");
  dismissButton.type = "button";
  dismissButton.textContent = "Got it";
  popup.append(icon, copy, dismissButton);
  document.body.append(popup);

  let closeTimeout;
  const dismiss = () => {
    if (popup.classList.contains("closing")) return;
    window.clearTimeout(closeTimeout);
    popup.classList.add("closing");
    window.setTimeout(() => popup.remove(), 300);
  };

  dismissButton.addEventListener("click", dismiss);
  closeTimeout = window.setTimeout(dismiss, 7000);
}

function selectTimerMode(button) {
  if (!button) return;

  const minutes = toNonNegativeInteger(button.dataset.minutes);
  if (minutes === 0) return;

  modeButtons.forEach((mode) => mode.classList.remove("active"));
  button.classList.add("active");
  stopTimer();

  timer.mode = button.textContent;
  timer.duration = minutes * 60;
  timer.remaining = timer.duration;
  timerLabel.textContent = timer.mode === "Focus" ? "Focus session" : timer.mode;
  updateTimerDisplay();
}

function completeTimer() {
  // A stopped timer at zero has already been handled; do not award XP twice.
  if (!timer.running && timer.remaining === 0) return;

  const completedMode = timer.mode;
  stopTimer();
  timer.remaining = 0;
  updateTimerDisplay();
  playChime();

  if (completedMode === "Focus") {
    state.sessions += 1;
    addXp(30);
    saveState();
    const shortBreakButton = [...modeButtons].find((button) => button.dataset.minutes === "5");
    selectTimerMode(shortBreakButton);
    showFocusCompleteNotification();
  } else {
    showToast("Break complete. Ready for another quest?");
  }
}

function tickTimer() {
  if (!timer.running) return;

  timer.remaining = Math.max(0, timer.remaining - 1);
  updateTimerDisplay();

  if (timer.remaining === 0) {
    completeTimer();
  }
}

function startTimer() {
  if (timer.running) return;

  try {
    getChimeContext();
  } catch {
    // The timer remains usable when audio is unavailable.
  }

  timer.duration = Math.max(1, toNonNegativeInteger(timer.duration, 25 * 60));
  timer.remaining = toNonNegativeInteger(timer.remaining);
  if (timer.remaining === 0) {
    timer.remaining = timer.duration;
  }

  timer.running = true;
  timerStartButton.disabled = true;
  timerPauseButton.disabled = false;
  timer.intervalId = window.setInterval(tickTimer, 1000);
}

timerStartButton.addEventListener("click", startTimer);
timerPauseButton.addEventListener("click", stopTimer);

resetTimerButton.addEventListener("click", () => {
  stopTimer();
  timer.remaining = timer.duration;
  updateTimerDisplay();
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => selectTimerMode(button));
});

document.querySelector(".eyebrow").textContent = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());

loadState();
loadTheme();
activateQuestTab(activeQuestList.id);
updateQuestStats();
updateProgress();
renderShop();
updateTimerDisplay();
