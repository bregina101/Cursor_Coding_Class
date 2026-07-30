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
const gameShopGrid = document.querySelector("#game-shop-grid");
const storeTabs = [...document.querySelectorAll(".store-tab")];
const storePanels = [...document.querySelectorAll(".store-panel")];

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
const STORAGE_VERSION = 4;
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
const GAMES = {
  darkMaze: {
    label: "Shadow Maze",
    tier: "Arcade",
    price: 4,
    description: "Collect every light shard in a pitch-black maze while roaming enemies hunt you.",
  },
  floatPlatformer: {
    label: "Minimalist Platformer",
    tier: "Arcade",
    price: 4,
    description: "Float a tiny ghost across static platforms to reach and scare the rooftop target.",
  },
  verticalHopper: {
    label: "Endless Vertical Hopper",
    tier: "Arcade",
    price: 4,
    description: "Steer an auto-bouncing hero up an endless tower. Miss once and instantly restart.",
  },
  brickBreaker: {
    label: "Paddle & Brick Breaker",
    tier: "Arcade",
    price: 4,
    description: "Break every block and catch random expand or shrink paddle modifiers.",
  },
};
const DARK_MAZE_MAP = [
  "#############",
  "#...#.......#",
  "#.#.#.#####.#",
  "#.#...#...#.#",
  "#.#####.#.#.#",
  "#.......#...#",
  "#####.#####.#",
  "#...#.....#.#",
  "#.#.#####.#.#",
  "#.#.......#.#",
  "#.#######.#.#",
  "#...........#",
  "#############",
];
const MAZE_CELL_SIZE = 32;

let state = {
  totalXp: 0,
  level: 1,
  highestLevelReached: 1,
  tokens: 0,
  testingGrantClaimed: false,
  purchasedThemes: [DEFAULT_THEME],
  purchasedGames: [],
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
    `Open token store, ${state.tokens} ${state.tokens === 1 ? "token" : "tokens"} available`,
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
  renderGameShop();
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

function createGameCard(gameId, game) {
  const isOwned = state.purchasedGames.includes(gameId);
  const canAfford = state.tokens >= game.price;
  const card = document.createElement("article");
  card.className = "game-card";

  const preview = document.createElement("div");
  preview.className = `game-preview game-preview-${gameId}`;
  preview.setAttribute("aria-hidden", "true");
  // Trusted static preview markup; no user-controlled values are interpolated.
  const previewMarkup = {
    darkMaze:
      '<span class="preview-light"></span><span class="preview-player"></span><span class="preview-shard"></span><span class="preview-enemy"></span>',
    floatPlatformer:
      '<span class="preview-platform p1"></span><span class="preview-platform p2"></span><span class="preview-platform p3"></span><span class="preview-ghost">●</span><span class="preview-target">!</span>',
    verticalHopper:
      '<span class="preview-hop-platform h1"></span><span class="preview-hop-platform h2"></span><span class="preview-hop-platform h3"></span><span class="preview-hopper">◆</span>',
    brickBreaker:
      '<span class="preview-bricks"></span><span class="preview-ball"></span><span class="preview-paddle"></span><span class="preview-modifier">↔</span>',
  };
  preview.innerHTML = previewMarkup[gameId];

  const tier = document.createElement("span");
  tier.className = "game-tier";
  tier.textContent = game.tier;
  const title = document.createElement("h3");
  title.textContent = game.label;
  const description = document.createElement("p");
  description.textContent = game.description;

  const actionButton = document.createElement("button");
  actionButton.type = "button";
  actionButton.dataset.gameId = gameId;

  if (isOwned) {
    actionButton.className = "game-play";
    actionButton.textContent = "Play on break";
    actionButton.setAttribute("aria-label", `Play ${game.label}`);
  } else {
    actionButton.className = "game-purchase";
    actionButton.disabled = !canAfford;
    actionButton.textContent = canAfford ? `Unlock · ◆ ${game.price}` : `Need ◆ ${game.price}`;
    actionButton.setAttribute(
      "aria-label",
      `${canAfford ? "Purchase" : "Not enough tokens for"} ${game.label}, ${game.price} tokens`,
    );
  }

  card.append(preview, tier, title, description, actionButton);
  return card;
}

function renderGameShop() {
  const cards = Object.entries(GAMES).map(([gameId, game]) => createGameCard(gameId, game));
  gameShopGrid.replaceChildren(...cards);
}

function purchaseGame(gameId) {
  const game = GAMES[gameId];
  if (!game || state.purchasedGames.includes(gameId)) return;

  if (state.tokens < game.price) {
    showToast(`You need ${game.price - state.tokens} more tokens for ${game.label}.`);
    return;
  }

  state.tokens -= game.price;
  state.purchasedGames.push(gameId);
  saveState();
  renderShop();
  showToast(`${game.label} unlocked! Open the Game Store to play.`);
}

gameShopGrid.addEventListener("click", (event) => {
  const purchaseButton = event.target.closest(".game-purchase");
  if (purchaseButton) {
    purchaseGame(purchaseButton.dataset.gameId);
    return;
  }

  const playButton = event.target.closest(".game-play");
  if (!playButton) return;
  const launchers = {
    darkMaze: openDarkMaze,
    floatPlatformer: openMinimalistPlatformer,
    verticalHopper: openVerticalHopper,
    brickBreaker: openBrickBreaker,
  };
  launchers[playButton.dataset.gameId]?.();
});

function activateStoreTab(panelId, moveFocus = false) {
  storeTabs.forEach((tab) => {
    const isActive = tab.dataset.panel === panelId;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    if (isActive && moveFocus) tab.focus();
  });

  storePanels.forEach((panel) => {
    panel.hidden = panel.id !== panelId;
  });
}

storeTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => activateStoreTab(tab.dataset.panel));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + storeTabs.length) % storeTabs.length;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % storeTabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = storeTabs.length - 1;
    activateStoreTab(storeTabs[nextIndex].dataset.panel, true);
  });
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
      testingGrantClaimed: state.testingGrantClaimed,
      purchasedThemes: getOwnedThemeIds(),
      purchasedGames: state.purchasedGames.filter((gameId) => GAMES[gameId]),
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
    const purchasedGames = new Set(
      Array.isArray(saved.purchasedGames)
        ? saved.purchasedGames.filter((gameId) => GAMES[gameId])
        : [],
    );

    state = {
      totalXp,
      level,
      highestLevelReached: Math.max(
        level,
        toNonNegativeInteger(saved.highestLevelReached, level),
      ),
      tokens: toNonNegativeInteger(saved.tokens),
      testingGrantClaimed: saved.testingGrantClaimed === true,
      purchasedThemes: [...purchasedThemes],
      purchasedGames: [...purchasedGames],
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
      !Array.isArray(saved.purchasedThemes) ||
      !Array.isArray(saved.purchasedGames)
    ) {
      saveState();
    }
  } catch {
    removeStorage(STORAGE_KEY);
  }
}

function grantTestingTokens() {
  if (state.testingGrantClaimed) return;

  state.tokens += 100;
  state.testingGrantClaimed = true;
  saveState();
  showToast("Testing bonus unlocked: +100 tokens");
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

let activeMazeGame = null;

function isOpenMazeCell(x, y) {
  return (
    y >= 0 &&
    y < DARK_MAZE_MAP.length &&
    x >= 0 &&
    x < DARK_MAZE_MAP[y].length &&
    DARK_MAZE_MAP[y][x] !== "#"
  );
}

function mazePositionKey(x, y) {
  return `${x},${y}`;
}

function updateMazeStatus(game, message = "") {
  const collected = game.totalShards - game.shards.size;
  game.status.textContent =
    message || `Light shards: ${collected} / ${game.totalShards} · Avoid the red shadows`;
}

function drawDarkMaze(game) {
  const { context } = game;
  const width = DARK_MAZE_MAP[0].length * MAZE_CELL_SIZE;
  const height = DARK_MAZE_MAP.length * MAZE_CELL_SIZE;
  context.clearRect(0, 0, width, height);

  DARK_MAZE_MAP.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      context.fillStyle = cell === "#" ? "#183241" : "#0c1820";
      context.fillRect(x * MAZE_CELL_SIZE, y * MAZE_CELL_SIZE, MAZE_CELL_SIZE, MAZE_CELL_SIZE);
      if (cell === "#") {
        context.strokeStyle = "#24536a";
        context.lineWidth = 1;
        context.strokeRect(
          x * MAZE_CELL_SIZE + 1,
          y * MAZE_CELL_SIZE + 1,
          MAZE_CELL_SIZE - 2,
          MAZE_CELL_SIZE - 2,
        );
      }
    });
  });

  game.shards.forEach((position) => {
    const [x, y] = position.split(",").map(Number);
    const centerX = x * MAZE_CELL_SIZE + MAZE_CELL_SIZE / 2;
    const centerY = y * MAZE_CELL_SIZE + MAZE_CELL_SIZE / 2;
    context.beginPath();
    context.fillStyle = "#ffd85e";
    context.shadowColor = "#ffd85e";
    context.shadowBlur = 10;
    context.arc(centerX, centerY, 6, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
  });

  game.enemies.forEach((enemy) => {
    const centerX = enemy.x * MAZE_CELL_SIZE + MAZE_CELL_SIZE / 2;
    const centerY = enemy.y * MAZE_CELL_SIZE + MAZE_CELL_SIZE / 2;
    context.beginPath();
    context.fillStyle = "#ff4f6d";
    context.arc(centerX, centerY, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#25040a";
    context.fillRect(centerX - 5, centerY - 2, 3, 3);
    context.fillRect(centerX + 2, centerY - 2, 3, 3);
  });

  const playerCenterX = game.player.x * MAZE_CELL_SIZE + MAZE_CELL_SIZE / 2;
  const playerCenterY = game.player.y * MAZE_CELL_SIZE + MAZE_CELL_SIZE / 2;
  context.beginPath();
  context.fillStyle = "#2ee9d1";
  context.shadowColor = "#2ee9d1";
  context.shadowBlur = 14;
  context.arc(playerCenterX, playerCenterY, 9, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;

  // A radial darkness layer hides the maze beyond a small halo around the player.
  const darkness = context.createRadialGradient(
    playerCenterX,
    playerCenterY,
    MAZE_CELL_SIZE * 0.45,
    playerCenterX,
    playerCenterY,
    MAZE_CELL_SIZE * 2.3,
  );
  darkness.addColorStop(0, "rgba(0, 0, 0, 0)");
  darkness.addColorStop(0.55, "rgba(0, 0, 0, 0.12)");
  darkness.addColorStop(0.82, "rgba(0, 0, 0, 0.82)");
  darkness.addColorStop(1, "rgba(0, 0, 0, 1)");
  context.fillStyle = darkness;
  context.fillRect(0, 0, width, height);

  if (!game.running) {
    context.fillStyle = "rgba(2, 5, 8, 0.78)";
    context.fillRect(0, height / 2 - 45, width, 90);
    context.fillStyle = game.won ? "#ffd85e" : "#ff6d8a";
    context.font = "700 22px Space Grotesk, sans-serif";
    context.textAlign = "center";
    context.fillText(game.won ? "MAZE CLEARED!" : "CAUGHT IN THE DARK", width / 2, height / 2 - 4);
    context.fillStyle = "#d9e6eb";
    context.font = "12px Inter, sans-serif";
    context.fillText("Press Restart to play again", width / 2, height / 2 + 23);
  }
}

function hasMazeCollision(game) {
  return game.enemies.some(
    (enemy) => enemy.x === game.player.x && enemy.y === game.player.y,
  );
}

function finishDarkMaze(game, won) {
  if (!game.running) return;
  game.running = false;
  game.won = won;
  window.clearInterval(game.enemyTimer);
  game.enemyTimer = null;

  if (won) {
    playQuestCompleteSound();
    updateMazeStatus(game, "Maze cleared! You found every light shard.");
  } else {
    playSound(
      [
        { frequency: 220, start: 0, duration: 0.2 },
        { frequency: 146.83, start: 0.18, duration: 0.4 },
      ],
      { type: "sawtooth", volume: 0.08 },
    );
    updateMazeStatus(game, "A shadow caught you. Restart and try another route.");
  }
  drawDarkMaze(game);
}

function collectMazeShard(game) {
  const position = mazePositionKey(game.player.x, game.player.y);
  if (!game.shards.delete(position)) return;

  playSound(
    [
      { frequency: 659.25, start: 0, duration: 0.09 },
      { frequency: 880, start: 0.07, duration: 0.13 },
    ],
    { type: "sine", volume: 0.07 },
  );
  updateMazeStatus(game);
  if (game.shards.size === 0) finishDarkMaze(game, true);
}

function moveMazePlayer(game, dx, dy) {
  if (!game.running) return;
  const nextX = game.player.x + dx;
  const nextY = game.player.y + dy;
  if (!isOpenMazeCell(nextX, nextY)) return;

  game.player = { x: nextX, y: nextY };
  collectMazeShard(game);
  if (hasMazeCollision(game)) finishDarkMaze(game, false);
  drawDarkMaze(game);
}

function moveMazeEnemies(game) {
  if (!game.running) return;
  const directions = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  game.enemies.forEach((enemy) => {
    const available = directions
      .map((direction) => ({ x: enemy.x + direction.x, y: enemy.y + direction.y }))
      .filter((position) => isOpenMazeCell(position.x, position.y));
    if (!available.length) return;

    // Shadows usually drift randomly, but sometimes choose the route nearest the player.
    if (Math.random() < 0.45) {
      available.sort(
        (a, b) =>
          Math.abs(a.x - game.player.x) +
          Math.abs(a.y - game.player.y) -
          (Math.abs(b.x - game.player.x) + Math.abs(b.y - game.player.y)),
      );
      Object.assign(enemy, available[0]);
    } else {
      Object.assign(enemy, available[Math.floor(Math.random() * available.length)]);
    }
  });

  if (hasMazeCollision(game)) finishDarkMaze(game, false);
  drawDarkMaze(game);
}

function resetDarkMaze(game) {
  window.clearInterval(game.enemyTimer);
  game.player = { x: 1, y: 1 };
  game.shards = new Set(["3,1", "11,1", "5,3", "9,3", "7,5", "1,7", "9,7", "3,9", "9,11"]);
  game.totalShards = game.shards.size;
  game.enemies = [
    { x: 11, y: 5 },
    { x: 1, y: 11 },
    { x: 7, y: 11 },
  ];
  game.running = true;
  game.won = false;
  updateMazeStatus(game);
  drawDarkMaze(game);
  game.enemyTimer = window.setInterval(() => moveMazeEnemies(game), 520);
  game.canvas.focus();
}

function closeDarkMaze() {
  if (!activeMazeGame) return;
  window.clearInterval(activeMazeGame.enemyTimer);
  document.removeEventListener("keydown", activeMazeGame.keyHandler);
  activeMazeGame.overlay.remove();
  activeMazeGame = null;
}

function openDarkMaze() {
  closeArcadeGame();
  closeDarkMaze();

  const overlay = document.createElement("div");
  overlay.className = "game-modal-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "dark-maze-title");

  const modal = document.createElement("div");
  modal.className = "game-modal";
  const header = document.createElement("div");
  header.className = "game-modal-header";
  const headingGroup = document.createElement("div");
  const eyebrow = document.createElement("span");
  eyebrow.textContent = "Break game";
  const title = document.createElement("h2");
  title.id = "dark-maze-title";
  title.textContent = "Shadow Maze";
  headingGroup.append(eyebrow, title);
  const closeButton = document.createElement("button");
  closeButton.className = "game-close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close Shadow Maze");
  closeButton.textContent = "×";
  header.append(headingGroup, closeButton);

  const status = document.createElement("p");
  status.className = "game-status";
  status.setAttribute("aria-live", "polite");
  const canvas = document.createElement("canvas");
  canvas.className = "maze-canvas";
  canvas.width = DARK_MAZE_MAP[0].length * MAZE_CELL_SIZE;
  canvas.height = DARK_MAZE_MAP.length * MAZE_CELL_SIZE;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Shadow Maze game. Use arrow keys or W A S D to collect light shards and avoid enemies.",
  );

  const controls = document.createElement("div");
  controls.className = "maze-controls";
  const controlLayout = [
    ["up", "↑", 0, -1],
    ["left", "←", -1, 0],
    ["down", "↓", 0, 1],
    ["right", "→", 1, 0],
  ];
  controlLayout.forEach(([direction, label, dx, dy]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `maze-${direction}`;
    button.setAttribute("aria-label", `Move ${direction}`);
    button.textContent = label;
    button.addEventListener("click", () => {
      moveMazePlayer(activeMazeGame, dx, dy);
      canvas.focus();
    });
    controls.append(button);
  });

  const footer = document.createElement("div");
  footer.className = "game-modal-footer";
  const instructions = document.createElement("p");
  instructions.textContent = "Move with arrow keys or WASD. Your light only reveals nearby danger.";
  const restartButton = document.createElement("button");
  restartButton.type = "button";
  restartButton.textContent = "Restart";
  footer.append(instructions, restartButton);

  modal.append(header, status, canvas, controls, footer);
  overlay.append(modal);
  document.body.append(overlay);

  const keyHandler = (event) => {
    const moves = {
      ArrowUp: [0, -1],
      w: [0, -1],
      W: [0, -1],
      ArrowDown: [0, 1],
      s: [0, 1],
      S: [0, 1],
      ArrowLeft: [-1, 0],
      a: [-1, 0],
      A: [-1, 0],
      ArrowRight: [1, 0],
      d: [1, 0],
      D: [1, 0],
    };
    if (event.key === "Escape") {
      closeDarkMaze();
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    moveMazePlayer(activeMazeGame, move[0], move[1]);
  };

  activeMazeGame = {
    overlay,
    canvas,
    context: canvas.getContext("2d"),
    status,
    keyHandler,
    enemyTimer: null,
  };
  closeButton.addEventListener("click", closeDarkMaze);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeDarkMaze();
  });
  restartButton.addEventListener("click", () => resetDarkMaze(activeMazeGame));
  document.addEventListener("keydown", keyHandler);
  resetDarkMaze(activeMazeGame);
}

let activeArcadeGame = null;

function closeArcadeGame() {
  if (!activeArcadeGame) return;
  window.cancelAnimationFrame(activeArcadeGame.animationFrame);
  document.removeEventListener("keydown", activeArcadeGame.keyDownHandler);
  document.removeEventListener("keyup", activeArcadeGame.keyUpHandler);
  activeArcadeGame.destroy?.();
  activeArcadeGame.overlay.remove();
  activeArcadeGame = null;
}

function launchArcadeGame({
  title,
  instructions,
  width,
  height,
  controls = ["left", "right"],
  createController,
}) {
  closeDarkMaze();
  closeArcadeGame();

  const overlay = document.createElement("div");
  overlay.className = "game-modal-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", title);

  const modal = document.createElement("div");
  modal.className = "game-modal arcade-game-modal";
  const header = document.createElement("div");
  header.className = "game-modal-header";
  const headingGroup = document.createElement("div");
  const eyebrow = document.createElement("span");
  eyebrow.textContent = "Break game";
  const heading = document.createElement("h2");
  heading.textContent = title;
  headingGroup.append(eyebrow, heading);
  const closeButton = document.createElement("button");
  closeButton.className = "game-close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", `Close ${title}`);
  closeButton.textContent = "×";
  header.append(headingGroup, closeButton);

  const status = document.createElement("p");
  status.className = "game-status";
  status.setAttribute("aria-live", "polite");
  const canvas = document.createElement("canvas");
  canvas.className = "arcade-canvas";
  canvas.width = width;
  canvas.height = height;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", `${title}. ${instructions}`);

  const touchControls = document.createElement("div");
  touchControls.className = "arcade-controls";
  const labels = { left: "←", right: "→", action: "↑" };
  controls.forEach((control) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.control = control;
    button.setAttribute("aria-label", control === "action" ? "Float or launch" : `Move ${control}`);
    button.textContent = labels[control];
    touchControls.append(button);
  });

  const footer = document.createElement("div");
  footer.className = "game-modal-footer";
  const help = document.createElement("p");
  help.textContent = instructions;
  const restartButton = document.createElement("button");
  restartButton.type = "button";
  restartButton.textContent = "Restart";
  footer.append(help, restartButton);

  modal.append(header, status, canvas, touchControls, footer);
  overlay.append(modal);
  document.body.append(overlay);

  const game = {
    overlay,
    canvas,
    context: canvas.getContext("2d"),
    status,
    keys: new Set(),
    animationFrame: null,
    lastFrame: performance.now(),
    setStatus(message) {
      status.textContent = message;
    },
  };

  const keyMap = {
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
    ArrowUp: "action",
    w: "action",
    W: "action",
    " ": "action",
  };
  game.keyDownHandler = (event) => {
    if (event.key === "Escape") {
      closeArcadeGame();
      return;
    }
    const control = keyMap[event.key];
    if (!control) return;
    event.preventDefault();
    game.keys.add(control);
  };
  game.keyUpHandler = (event) => {
    const control = keyMap[event.key];
    if (control) game.keys.delete(control);
  };

  touchControls.querySelectorAll("button").forEach((button) => {
    const control = button.dataset.control;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      game.keys.add(control);
      canvas.focus();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((eventName) => {
      button.addEventListener(eventName, () => game.keys.delete(control));
    });
  });

  Object.assign(game, createController(game));
  activeArcadeGame = game;
  closeButton.addEventListener("click", closeArcadeGame);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeArcadeGame();
  });
  restartButton.addEventListener("click", () => {
    game.keys.clear();
    game.reset();
    canvas.focus();
  });
  document.addEventListener("keydown", game.keyDownHandler);
  document.addEventListener("keyup", game.keyUpHandler);

  game.reset();
  const frame = (timestamp) => {
    if (activeArcadeGame !== game) return;
    const delta = Math.min((timestamp - game.lastFrame) / 1000, 0.034);
    game.lastFrame = timestamp;
    game.update(delta);
    game.draw();
    game.animationFrame = window.requestAnimationFrame(frame);
  };
  game.animationFrame = window.requestAnimationFrame(frame);
  canvas.focus();
}

function openMinimalistPlatformer() {
  launchArcadeGame({
    title: "Minimalist Platformer",
    instructions: "Move with ← → or A D. Hold ↑, W, or Space to float toward the glowing target.",
    width: 480,
    height: 320,
    controls: ["left", "action", "right"],
    createController(game) {
      const platforms = [
        { x: 0, y: 292, width: 105, height: 20 },
        { x: 125, y: 254, width: 80, height: 14 },
        { x: 225, y: 210, width: 76, height: 14 },
        { x: 325, y: 166, width: 72, height: 14 },
        { x: 215, y: 120, width: 76, height: 14 },
        { x: 330, y: 78, width: 115, height: 14 },
      ];
      const target = { x: 414, y: 42, width: 22, height: 32 };
      let player;
      let won;

      function reset() {
        player = { x: 35, y: 264, width: 20, height: 25, vx: 0, vy: 0 };
        won = false;
        game.setStatus("Float to the rooftop target. Falling resets the run.");
      }

      function update(delta) {
        if (won) return;
        const direction = Number(game.keys.has("right")) - Number(game.keys.has("left"));
        player.vx = direction * 135;
        player.vy += 115 * delta;
        if (game.keys.has("action")) player.vy -= 255 * delta;
        player.vy = Math.max(-105, Math.min(125, player.vy));

        const previousBottom = player.y + player.height;
        player.x = Math.max(0, Math.min(480 - player.width, player.x + player.vx * delta));
        player.y += player.vy * delta;

        if (player.vy >= 0) {
          platforms.forEach((platform) => {
            const overlapsX =
              player.x + player.width > platform.x && player.x < platform.x + platform.width;
            const crossedTop =
              previousBottom <= platform.y && player.y + player.height >= platform.y;
            if (overlapsX && crossedTop) {
              player.y = platform.y - player.height;
              player.vy = 0;
            }
          });
        }

        const reachedTarget =
          player.x < target.x + target.width &&
          player.x + player.width > target.x &&
          player.y < target.y + target.height &&
          player.y + player.height > target.y;
        if (reachedTarget) {
          won = true;
          playQuestCompleteSound();
          game.setStatus("Target scared! Minimalist mission complete.");
        } else if (player.y > 330) {
          reset();
          game.setStatus("You drifted into the void—instant restart.");
        }
      }

      function draw() {
        const context = game.context;
        const gradient = context.createLinearGradient(0, 0, 0, 320);
        gradient.addColorStop(0, "#17132a");
        gradient.addColorStop(1, "#090b16");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 480, 320);

        context.fillStyle = "rgba(255,255,255,.06)";
        for (let index = 0; index < 28; index += 1) {
          context.fillRect((index * 73) % 480, (index * 47) % 250, 2, 2);
        }
        platforms.forEach((platform) => {
          context.fillStyle = "#6254a8";
          context.fillRect(platform.x, platform.y, platform.width, platform.height);
          context.fillStyle = "#9d8cff";
          context.fillRect(platform.x, platform.y, platform.width, 3);
        });

        context.fillStyle = "#ffc857";
        context.shadowColor = "#ffc857";
        context.shadowBlur = 12;
        context.fillRect(target.x, target.y, target.width, target.height);
        context.shadowBlur = 0;
        context.fillStyle = "#281d08";
        context.font = "700 17px sans-serif";
        context.textAlign = "center";
        context.fillText("!", target.x + target.width / 2, target.y + 23);

        context.fillStyle = won ? "#ffc857" : "#e8e5ff";
        context.shadowColor = "#9d8cff";
        context.shadowBlur = 12;
        context.beginPath();
        context.arc(player.x + 10, player.y + 10, 10, Math.PI, 0);
        context.lineTo(player.x + 20, player.y + 23);
        context.lineTo(player.x + 15, player.y + 19);
        context.lineTo(player.x + 10, player.y + 24);
        context.lineTo(player.x + 5, player.y + 19);
        context.lineTo(player.x, player.y + 23);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;
        context.fillStyle = "#2a2442";
        context.fillRect(player.x + 5, player.y + 8, 3, 4);
        context.fillRect(player.x + 13, player.y + 8, 3, 4);

        if (won) {
          context.fillStyle = "rgba(5, 6, 14, .72)";
          context.fillRect(0, 132, 480, 56);
          context.fillStyle = "#ffc857";
          context.font = "700 20px Space Grotesk, sans-serif";
          context.textAlign = "center";
          context.fillText("TARGET SCARED!", 240, 166);
        }
      }

      return {
        reset,
        update,
        draw,
        getState: () => ({ player: { ...player }, won }),
        target,
        platforms,
      };
    },
  });
}

function openVerticalHopper() {
  launchArcadeGame({
    title: "Endless Vertical Hopper",
    instructions: "The hopper bounces automatically. Steer with ← → or A D and never miss a platform.",
    width: 360,
    height: 480,
    controls: ["left", "right"],
    createController(game) {
      let player;
      let platforms;
      let score = 0;
      let best = 0;
      let resets = 0;

      function makePlatform(y, x = 20 + Math.random() * 250) {
        return { x, y, width: 78, height: 11 };
      }

      function reset() {
        best = Math.max(best, Math.floor(score / 10));
        score = 0;
        player = { x: 170, y: 395, width: 20, height: 24, vx: 0, vy: -335 };
        platforms = [
          makePlatform(430, 140),
          makePlatform(355, 35),
          makePlatform(285, 220),
          makePlatform(215, 105),
          makePlatform(145, 248),
          makePlatform(75, 45),
        ];
        game.setStatus(`Height: 0 · Best: ${best}${resets ? " · Instant retry!" : ""}`);
      }

      function update(delta) {
        const direction = Number(game.keys.has("right")) - Number(game.keys.has("left"));
        player.vx = direction * 175;
        player.x += player.vx * delta;
        if (player.x + player.width < 0) player.x = 360;
        if (player.x > 360) player.x = -player.width;

        const previousBottom = player.y + player.height;
        player.vy += 760 * delta;
        player.y += player.vy * delta;

        if (player.vy > 0) {
          for (const platform of platforms) {
            const overlapsX =
              player.x + player.width > platform.x && player.x < platform.x + platform.width;
            const crossedTop =
              previousBottom <= platform.y && player.y + player.height >= platform.y;
            if (overlapsX && crossedTop) {
              player.y = platform.y - player.height;
              player.vy = -335;
              playSound([{ frequency: 440, start: 0, duration: 0.07 }], {
                type: "square",
                volume: 0.025,
              });
              break;
            }
          }
        }

        if (player.y < 170) {
          const shift = 170 - player.y;
          player.y = 170;
          score += shift;
          platforms.forEach((platform) => {
            platform.y += shift;
          });
          platforms = platforms.filter((platform) => platform.y < 500);
          if (!platforms.length) platforms.push(makePlatform(80));
          let highestY = Math.min(...platforms.map((platform) => platform.y));
          while (highestY > 45) {
            highestY -= 70 + Math.random() * 15;
            platforms.push(makePlatform(highestY));
          }
          best = Math.max(best, Math.floor(score / 10));
          game.setStatus(`Height: ${Math.floor(score / 10)} · Best: ${best}`);
        }

        if (player.y > 480) {
          resets += 1;
          reset();
        }
      }

      function draw() {
        const context = game.context;
        const gradient = context.createLinearGradient(0, 0, 0, 480);
        gradient.addColorStop(0, "#11295a");
        gradient.addColorStop(1, "#090d20");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 360, 480);
        context.fillStyle = "rgba(255,255,255,.35)";
        for (let index = 0; index < 34; index += 1) {
          context.fillRect((index * 61) % 360, (index * 89 + score * 0.2) % 480, 2, 2);
        }

        platforms.forEach((platform, index) => {
          context.fillStyle = index % 2 ? "#3de6ff" : "#9d6cff";
          context.shadowColor = context.fillStyle;
          context.shadowBlur = 7;
          context.fillRect(platform.x, platform.y, platform.width, platform.height);
          context.shadowBlur = 0;
        });

        context.fillStyle = "#ffc857";
        context.shadowColor = "#ffc857";
        context.shadowBlur = 10;
        context.beginPath();
        context.moveTo(player.x + player.width / 2, player.y);
        context.lineTo(player.x + player.width, player.y + player.height / 2);
        context.lineTo(player.x + player.width / 2, player.y + player.height);
        context.lineTo(player.x, player.y + player.height / 2);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;

        context.fillStyle = "rgba(5,8,18,.7)";
        context.fillRect(10, 10, 108, 31);
        context.fillStyle = "#e7faff";
        context.font = "700 13px Space Grotesk, sans-serif";
        context.textAlign = "left";
        context.fillText(`HEIGHT ${Math.floor(score / 10)}`, 20, 31);
      }

      return {
        reset,
        update,
        draw,
        getState: () => ({
          player: { ...player },
          platforms: platforms.map((platform) => ({ ...platform })),
          score,
          best,
          resets,
        }),
        forceMiss() {
          player.y = 500;
        },
      };
    },
  });
}

function openBrickBreaker() {
  launchArcadeGame({
    title: "Paddle & Brick Breaker",
    instructions: "Move the paddle with ← →, A D, or pointer. Catch ↔ drops—green expands, red shrinks.",
    width: 480,
    height: 360,
    controls: ["left", "right"],
    createController(game) {
      const colors = ["#ff6d8a", "#ffc857", "#2ee9d1", "#6aa8ff", "#b47cff"];
      let paddle;
      let ball;
      let blocks;
      let modifiers;
      let lives;
      let score;
      let won;

      function makeBlocks() {
        const result = [];
        for (let row = 0; row < 5; row += 1) {
          for (let column = 0; column < 8; column += 1) {
            result.push({
              x: 13 + column * 58,
              y: 42 + row * 23,
              width: 50,
              height: 14,
              color: colors[row],
              alive: true,
            });
          }
        }
        return result;
      }

      function resetBall() {
        ball = {
          x: 240,
          y: 292,
          radius: 6,
          vx: (Math.random() < 0.5 ? -1 : 1) * 155,
          vy: -195,
        };
      }

      function updateStatus(message = "") {
        const remaining = blocks.filter((block) => block.alive).length;
        game.setStatus(
          message ||
            `Blocks: ${40 - remaining} / 40 · Lives: ${lives} · Paddle: ${Math.round(paddle.width)}px`,
        );
      }

      function reset() {
        paddle = { x: 196, y: 330, width: 88, height: 12, speed: 245 };
        blocks = makeBlocks();
        modifiers = [];
        lives = 3;
        score = 0;
        won = false;
        resetBall();
        updateStatus();
      }

      function applyModifier(modifier) {
        if (modifier.type === "expand") {
          paddle.width = Math.min(140, paddle.width + 28);
          playSound([{ frequency: 760, start: 0, duration: 0.16 }], {
            type: "sine",
            volume: 0.07,
          });
          updateStatus("Expand modifier! Your paddle grew wider.");
        } else {
          paddle.width = Math.max(44, paddle.width - 24);
          playSound([{ frequency: 190, start: 0, duration: 0.2 }], {
            type: "square",
            volume: 0.05,
          });
          updateStatus("Shrink modifier! Keep control of the smaller paddle.");
        }
        paddle.x = Math.min(paddle.x, 480 - paddle.width);
      }

      function update(delta) {
        if (won) return;
        const direction = Number(game.keys.has("right")) - Number(game.keys.has("left"));
        paddle.x = Math.max(
          0,
          Math.min(480 - paddle.width, paddle.x + direction * paddle.speed * delta),
        );

        ball.x += ball.vx * delta;
        ball.y += ball.vy * delta;
        if (ball.x - ball.radius <= 0 && ball.vx < 0) {
          ball.x = ball.radius;
          ball.vx *= -1;
        }
        if (ball.x + ball.radius >= 480 && ball.vx > 0) {
          ball.x = 480 - ball.radius;
          ball.vx *= -1;
        }
        if (ball.y - ball.radius <= 0 && ball.vy < 0) {
          ball.y = ball.radius;
          ball.vy *= -1;
        }

        const hitsPaddle =
          ball.vy > 0 &&
          ball.y + ball.radius >= paddle.y &&
          ball.y - ball.radius <= paddle.y + paddle.height &&
          ball.x >= paddle.x &&
          ball.x <= paddle.x + paddle.width;
        if (hitsPaddle) {
          ball.y = paddle.y - ball.radius;
          const offset = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
          ball.vx = offset * 220;
          ball.vy = -Math.max(180, Math.abs(ball.vy));
        }

        for (const block of blocks) {
          if (
            !block.alive ||
            ball.x + ball.radius < block.x ||
            ball.x - ball.radius > block.x + block.width ||
            ball.y + ball.radius < block.y ||
            ball.y - ball.radius > block.y + block.height
          ) {
            continue;
          }
          block.alive = false;
          score += 1;
          ball.vy *= -1;
          if (Math.random() < 0.28) {
            modifiers.push({
              x: block.x + block.width / 2,
              y: block.y + block.height,
              vy: 90,
              type: Math.random() < 0.5 ? "expand" : "shrink",
            });
          }
          playSound([{ frequency: 300 + score * 8, start: 0, duration: 0.06 }], {
            type: "square",
            volume: 0.025,
          });
          updateStatus();
          break;
        }

        modifiers.forEach((modifier) => {
          modifier.y += modifier.vy * delta;
          const caught =
            modifier.y >= paddle.y &&
            modifier.y <= paddle.y + paddle.height + 8 &&
            modifier.x >= paddle.x &&
            modifier.x <= paddle.x + paddle.width;
          if (caught) {
            modifier.caught = true;
            applyModifier(modifier);
          }
        });
        modifiers = modifiers.filter((modifier) => !modifier.caught && modifier.y < 370);

        if (ball.y - ball.radius > 360) {
          lives -= 1;
          if (lives <= 0) {
            const previousScore = score;
            reset();
            updateStatus(`Game over at ${previousScore} blocks—instant fresh board.`);
          } else {
            resetBall();
            updateStatus("Ball lost. Back in play!");
          }
        }

        if (blocks.every((block) => !block.alive)) {
          won = true;
          playQuestCompleteSound();
          game.setStatus("Board cleared! Brick-break mission complete.");
        }
      }

      function draw() {
        const context = game.context;
        const gradient = context.createLinearGradient(0, 0, 0, 360);
        gradient.addColorStop(0, "#11172b");
        gradient.addColorStop(1, "#070a13");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 480, 360);

        blocks.forEach((block) => {
          if (!block.alive) return;
          context.fillStyle = block.color;
          context.fillRect(block.x, block.y, block.width, block.height);
          context.fillStyle = "rgba(255,255,255,.28)";
          context.fillRect(block.x, block.y, block.width, 2);
        });

        modifiers.forEach((modifier) => {
          context.fillStyle = modifier.type === "expand" ? "#2ee9d1" : "#ff6d8a";
          context.beginPath();
          context.arc(modifier.x, modifier.y, 8, 0, Math.PI * 2);
          context.fill();
          context.fillStyle = "#081014";
          context.font = "700 11px sans-serif";
          context.textAlign = "center";
          context.fillText("↔", modifier.x, modifier.y + 4);
        });

        context.fillStyle = "#9d6cff";
        context.shadowColor = "#9d6cff";
        context.shadowBlur = 10;
        context.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
        context.shadowBlur = 0;
        context.fillStyle = "#f5fbff";
        context.beginPath();
        context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        context.fill();

        if (won) {
          context.fillStyle = "rgba(5, 7, 13, .78)";
          context.fillRect(0, 147, 480, 66);
          context.fillStyle = "#2ee9d1";
          context.font = "700 20px Space Grotesk, sans-serif";
          context.textAlign = "center";
          context.fillText("ALL BLOCKS CLEARED!", 240, 185);
        }
      }

      const pointerMove = (event) => {
        const rect = game.canvas.getBoundingClientRect();
        const pointerX = ((event.clientX - rect.left) / rect.width) * 480;
        paddle.x = Math.max(0, Math.min(480 - paddle.width, pointerX - paddle.width / 2));
      };
      game.canvas.addEventListener("pointermove", pointerMove);

      return {
        reset,
        update,
        draw,
        destroy: () => game.canvas.removeEventListener("pointermove", pointerMove),
        getState: () => ({
          paddle: { ...paddle },
          ball: { ...ball },
          blocksRemaining: blocks.filter((block) => block.alive).length,
          modifiers: modifiers.map((modifier) => ({ ...modifier })),
          lives,
          score,
          won,
        }),
        spawnModifier(type, x = paddle.x + paddle.width / 2, y = paddle.y) {
          modifiers.push({ x, y, vy: 0, type });
        },
        clearBlocks() {
          blocks.forEach((block) => {
            block.alive = false;
          });
        },
      };
    },
  });
}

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
grantTestingTokens();
loadTheme();
activateQuestTab(activeQuestList.id);
activateStoreTab("theme-store-panel");
updateQuestStats();
updateProgress();
renderShop();
updateTimerDisplay();
