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

export function initialSoloProgress() {
  return {
    version: 1,
    topics: {
      "pengetahuan-umum": { passedLevels: [], bestScores: {} },
      "biologi-dasar": { passedLevels: [], bestScores: {} },
    },
  };
}

export function initialSolo() {
  return {
    stage: "lobby",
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
    resetConfirmOpen: false,
  },
  soloProgress: initialSoloProgress(),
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
