import { ui, initialSolo, initialSoloProgress, saveSoloProgress } from "../../state.js";
import { getSoloLevel } from "../solo-questions.js";
import { playSfx } from "../../audio.js";
import { render } from "../../render.js";
import { isSoloLevelUnlocked } from "./solo-progress.js";
import { soloQuestionMarkup, soloResultMarkup } from "./solo-play-view.js";

const BASE_QUESTION_SCORE = 20;
const STREAK_STEP_BONUS = 2;

let soloTimerId = null;
let soloAdvanceId = null;
let lastSoloStamp = "";

function clearSoloTimers() {
  if (soloTimerId !== null) {
    window.clearInterval(soloTimerId);
    soloTimerId = null;
  }
  if (soloAdvanceId !== null) {
    window.clearTimeout(soloAdvanceId);
    soloAdvanceId = null;
  }
}

export function getQuestionScore(streak, timeLeft = 0) {
  const streakBonus = streak <= 1 ? 0 : (streak - 1) * STREAK_STEP_BONUS;
  const speedBonus = Math.max(0, Math.floor(timeLeft / 4));
  return BASE_QUESTION_SCORE + streakBonus + speedBonus;
}

function handleSoloTimeout() {
  const s = ui.solo;
  if (s.stage !== "question" || s.answerSubmitted || s.mode !== "progression") return;
  const level = getSoloLevel(s.topicId, s.levelId);
  const current = level?.questions?.[s.questionIndex];
  if (!current) return;

  s.answerSubmitted = true;
  s.streak = 0;
  s.lives = Math.max(0, s.lives - 1);
  s.questionResults[s.questionIndex] = false;
  s.answerFeedback = {
    questionIndex: s.questionIndex,
    selectedAnswer: null,
    correctAnswer: current.answer,
    isCorrect: false,
    pointsEarned: 0,
    timedOut: true,
  };

  ui.soloProgress.stats.totalAnswered += 1;
  saveSoloProgress(ui.soloProgress);
  playSfx("incorrect");
  render();

  soloAdvanceId = window.setTimeout(advanceSoloQuestion, 1100);
}

function startSoloTimer() {
  if (soloTimerId !== null) return;
  soloTimerId = window.setInterval(() => {
    const s = ui.solo;
    if (s.stage !== "question" || s.mode !== "progression" || s.answerSubmitted) return;
    s.timeLeft = Math.max(0, s.timeLeft - 1);
    const timerEl = document.getElementById("solo-timer");
    if (timerEl) {
      timerEl.textContent = `${s.timeLeft}d`;
      timerEl.classList.toggle("is-urgent", s.timeLeft <= 5);
    }
    if (s.timeLeft === 0) {
      handleSoloTimeout();
    }
  }, 1000);
}

export function resetSoloProgress() {
  clearSoloTimers();
  lastSoloStamp = "";
  ui.soloProgress = initialSoloProgress();
  ui.soloView.resetConfirmOpen = false;
  saveSoloProgress(ui.soloProgress);
  playSfx("click");
  render();
}

export function startSoloLevel(topicId, levelId) {
  const level = getSoloLevel(topicId, levelId);
  if (!level) return;
  if (!isSoloLevelUnlocked(topicId, levelId)) return;

  clearSoloTimers();
  lastSoloStamp = "";
  ui.solo = {
    ...initialSolo(),
    stage: "question",
    mode: "progression",
    topicId,
    levelId,
    totalQuestions: level.questions.length,
    timeLeft: 20,
    maxTime: 20,
  };
  playSfx("click");
  render();
}

export function selectSoloOption(index) {
  const s = ui.solo;
  if (s.stage !== "question" || s.answerSubmitted) return;
  if (s.eliminatedOptions.includes(index)) return;
  s.selectedAnswer = index;
  playSfx("click");
  render();
}

export function submitSoloAnswer() {
  const s = ui.solo;
  if (s.stage !== "question" || s.answerSubmitted || s.selectedAnswer === null) return;
  const level = getSoloLevel(s.topicId, s.levelId);
  const current = level?.questions?.[s.questionIndex];
  if (!current) return;

  s.answerSubmitted = true;
  const isCorrect = s.selectedAnswer === current.answer;
  let pointsEarned = 0;

  if (isCorrect) {
    s.streak += 1;
    s.maxStreak = Math.max(s.maxStreak, s.streak);
    s.correctCount += 1;
    pointsEarned = getQuestionScore(s.streak, s.timeLeft);
    s.score += pointsEarned;
    ui.soloProgress.stats.totalCorrect += 1;
    playSfx("correct");
  } else {
    s.streak = 0;
    if (s.mode === "progression") {
      s.lives = Math.max(0, s.lives - 1);
    }
    playSfx("incorrect");
  }

  ui.soloProgress.stats.totalAnswered += 1;
  saveSoloProgress(ui.soloProgress);

  s.questionResults[s.questionIndex] = isCorrect;
  s.answerFeedback = {
    questionIndex: s.questionIndex,
    selectedAnswer: s.selectedAnswer,
    correctAnswer: current.answer,
    isCorrect,
    pointsEarned,
    timedOut: false,
  };
  render();

  soloAdvanceId = window.setTimeout(advanceSoloQuestion, 1100);
}

export function useSoloPowerUp(type) {
  const s = ui.solo;
  if (s.stage !== "question" || s.answerSubmitted) return;
  const level = getSoloLevel(s.topicId, s.levelId);
  const current = level?.questions?.[s.questionIndex];
  if (!current) return;

  if (type === "fiftyFifty" && s.powerUps.fiftyFifty > 0 && s.eliminatedOptions.length === 0) {
    const wrongIndices = current.options
      .map((_, idx) => idx)
      .filter((idx) => idx !== current.answer);
    for (let i = wrongIndices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    s.eliminatedOptions = wrongIndices.slice(0, 2);
    if (s.eliminatedOptions.includes(s.selectedAnswer)) {
      s.selectedAnswer = null;
    }
    s.powerUps.fiftyFifty -= 1;
    playSfx("click");
    render();
    return;
  }

  if (type === "skip" && s.powerUps.skip > 0) {
    s.powerUps.skip -= 1;
    s.questionResults[s.questionIndex] = "skipped";
    playSfx("click");
    advanceSoloQuestion();
    return;
  }

  if (type === "extraLife" && s.mode === "progression" && s.powerUps.extraLife > 0) {
    s.powerUps.extraLife -= 1;
    s.lives += 1;
    playSfx("click");
    render();
  }
}

export function advanceSoloQuestion() {
  if (soloAdvanceId !== null) {
    window.clearTimeout(soloAdvanceId);
    soloAdvanceId = null;
  }
  const s = ui.solo;
  if (s.stage !== "question") return;

  const outOfLives = s.mode === "progression" && s.lives <= 0;
  const finishedQuestions = s.questionIndex + 1 >= s.totalQuestions;
  if (outOfLives || finishedQuestions) {
    finishSoloLevel();
    return;
  }

  s.questionIndex += 1;
  s.selectedAnswer = null;
  s.answerSubmitted = false;
  s.answerFeedback = null;
  s.eliminatedOptions = [];
  s.timeLeft = s.maxTime;
  render();
}

function finishSoloLevel() {
  clearSoloTimers();
  const s = ui.solo;
  s.stage = "result";
  s.passed = s.mode === "progression" ? s.correctCount >= 4 && s.lives > 0 : s.correctCount >= 4;

  ui.soloProgress.stats.gamesPlayed += 1;
  ui.soloProgress.stats.bestScore = Math.max(ui.soloProgress.stats.bestScore || 0, s.score);

  if (s.mode === "progression" && s.passed) {
    if (!ui.soloProgress.topics[s.topicId]) {
      ui.soloProgress.topics[s.topicId] = { passedLevels: [], bestScores: {} };
    }
    const topicProgress = ui.soloProgress.topics[s.topicId];
    if (!topicProgress.passedLevels.includes(s.levelId)) {
      topicProgress.passedLevels.push(s.levelId);
    }
    const prevBest = Number(topicProgress.bestScores[s.levelId]) || 0;
    topicProgress.bestScores[s.levelId] = Math.max(prevBest, s.score);
  }

  saveSoloProgress(ui.soloProgress);
  playSfx(s.passed ? "win" : "loss");
  render();
}

export function exitSoloToLobby() {
  clearSoloTimers();
  lastSoloStamp = "";
  ui.solo = initialSolo();
  render();
}

export function syncSolo() {
  const root = document.getElementById("quiz-root");
  if (!root || ui.solo.stage === "lobby") {
    lastSoloStamp = "";
    if (ui.quiz.stage === "lobby") {
      clearSoloTimers();
    }
    return;
  }

  if (ui.solo.stage === "question" && ui.solo.mode === "progression") {
    startSoloTimer();
  } else if (soloTimerId !== null) {
    window.clearInterval(soloTimerId);
    soloTimerId = null;
  }

  const s = ui.solo;
  const stamp = [
    s.stage,
    s.mode,
    s.topicId,
    s.levelId,
    s.questionIndex,
    s.lives,
    s.score,
    s.streak,
    s.selectedAnswer,
    s.answerSubmitted,
    s.eliminatedOptions.join(","),
    s.powerUps.fiftyFifty,
    s.powerUps.skip,
    s.powerUps.extraLife,
    s.answerFeedback ? `${s.answerFeedback.questionIndex}:${s.answerFeedback.isCorrect}:${s.answerFeedback.timedOut}` : "",
  ].join("|");

  if (stamp !== lastSoloStamp) {
    lastSoloStamp = stamp;
    root.innerHTML = s.stage === "result" ? soloResultMarkup() : soloQuestionMarkup();
  }
}
