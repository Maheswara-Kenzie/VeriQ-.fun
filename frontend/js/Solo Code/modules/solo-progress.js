import { ui } from "../../state.js";

function getTopicProgress(topicId) {
  const topicData = ui.soloProgress?.topics?.[topicId];
  return {
    passedLevels: Array.isArray(topicData?.passedLevels) ? topicData.passedLevels : [],
    bestScores:
      topicData?.bestScores && typeof topicData.bestScores === "object"
        ? topicData.bestScores
        : {},
  };
}

export function isSoloLevelPassed(topicId, levelId) {
  return getTopicProgress(topicId).passedLevels.includes(levelId);
}

export function isSoloLevelUnlocked(topicId, levelId) {
  if (levelId === 1) return true;
  return isSoloLevelPassed(topicId, levelId - 1);
}

export function getSoloTopicTotalScore(topicId) {
  const { passedLevels, bestScores } = getTopicProgress(topicId);
  return passedLevels.reduce((total, levelId) => {
    const score = Number(bestScores[levelId]);
    return total + (Number.isFinite(score) && score > 0 ? score : 0);
  }, 0);
}

export function getSoloLevelBestScore(topicId, levelId) {
  const { bestScores } = getTopicProgress(topicId);
  const score = Number(bestScores[levelId]);
  return Number.isFinite(score) && score > 0 ? score : 0;
}

export function getSoloStatsSummary() {
  const stats = ui.soloProgress?.stats || {};
  const gamesPlayed = Number(stats.gamesPlayed) || 0;
  const totalAnswered = Number(stats.totalAnswered) || 0;
  const totalCorrect = Number(stats.totalCorrect) || 0;
  const bestScore = Number(stats.bestScore) || 0;
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  return { gamesPlayed, totalAnswered, totalCorrect, bestScore, accuracy };
}
