import { loadStoredHistory } from "./history-storage.js";

export function initialQuiz() {
  return {
    stage: "lobby",
    roomId: null,
    opponent: null,
    questionIndex: 0,
    totalQuestions: 5,
    question: "",
    options: [],
    selectedAnswer: null,
    answerCorrect: null,
    answerFeedback: null,
    waitingAfterFeedback: false,
    winnerText: "",
    completed: false,
    playerId: null,
    startedAt: null,
    endedAt: null,
    scores: {},
    players: {},
    playerResults: {},
    opponentResults: {},
    answerSubmitted: false,
    waitingForOpponent: false,
    opponentLeft: false,
    opponentWantsRematch: false,
    rematchWaiting: false,
    rematchUnavailable: false,
    rematchMessage: "",
    rematchRequester: "",
    rematchNoticeOpen: false,
    rematchCountdown: null,
    questionLog: [],
    historySaved: false,
    historyEntryId: null,
  };
}

const SOLO_PROGRESS_STORAGE_KEY = "veriq-solo-progress";

export function initialSoloProgress() {
  return {
    version: 1,
    topics: {
      "pengetahuan-umum": { passedLevels: [], bestScores: {} },
      "biologi-dasar": { passedLevels: [], bestScores: {} },
      teknologi: { passedLevels: [], bestScores: {} },
      "sejarah-indonesia": { passedLevels: [], bestScores: {} },
    },
    stats: {
      gamesPlayed: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      bestScore: 0,
    },
  };
}

export function loadSoloProgress() {
  const base = initialSoloProgress();
  try {
    const raw = window.localStorage.getItem(SOLO_PROGRESS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return base;

    const mergedTopics = { ...base.topics };
    if (parsed.topics && typeof parsed.topics === "object") {
      for (const [topicId, topicData] of Object.entries(parsed.topics)) {
        if (!topicData || typeof topicData !== "object") continue;
        mergedTopics[topicId] = {
          passedLevels: Array.isArray(topicData.passedLevels) ? topicData.passedLevels : [],
          bestScores:
            topicData.bestScores && typeof topicData.bestScores === "object"
              ? topicData.bestScores
              : {},
        };
      }
    }

    const rawStats = parsed.stats && typeof parsed.stats === "object" ? parsed.stats : {};
    return {
      version: 1,
      topics: mergedTopics,
      stats: {
        gamesPlayed: Number(rawStats.gamesPlayed) || 0,
        totalAnswered: Number(rawStats.totalAnswered) || 0,
        totalCorrect: Number(rawStats.totalCorrect) || 0,
        bestScore: Number(rawStats.bestScore) || 0,
      },
    };
  } catch {
    return base;
  }
}

export function saveSoloProgress(progress) {
  try {
    window.localStorage.setItem(SOLO_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Keep solo playable when browser storage is unavailable.
  }
}

export function initialSolo() {
  return {
    stage: "lobby",
    mode: "progression",
    topicId: null,
    levelId: null,
    questionIndex: 0,
    totalQuestions: 5,
    lives: 2,
    maxLives: 2,
    score: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    timeLeft: 20,
    maxTime: 20,
    powerUps: {
      fiftyFifty: 1,
      skip: 1,
      extraLife: 1,
    },
    eliminatedOptions: [],
    selectedAnswer: null,
    answerSubmitted: false,
    answerFeedback: null,
    questionResults: {},
    passed: false,
    lifeBonus: 0,
  };
}

export const ui = {
  activeTab: "hero",
  homeMode: "multiplayer",
  navNotice: "",
  names: { 1: "" },
  connected: { 1: false },
  canFindAgain: false,
  quiz: initialQuiz(),
  soloView: {
    selectedTopicId: null,
    practiceMode: false,
    resetConfirmOpen: false,
  },
  soloProgress: loadSoloProgress(),
  solo: initialSolo(),
  serverMessage: {
    type: "info",
    status: "info",
    message: "Connect a player to start.",
  },
  logs: [],
  history: loadStoredHistory(),
  expandedHistoryIds: [],
  historyFilter: "all",
};

export const refs = {
  sockets: { 1: null },
  activeSocket: null,
  activePlayerId: null,
  resultReconnectTimer: null,
  resultReconnectDeadline: null,
};
