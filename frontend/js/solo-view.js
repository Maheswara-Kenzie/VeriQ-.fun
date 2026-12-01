import { ui } from "./state.js";
import { escapeHtml } from "./escape.js";
import { SOLO_TOPICS, getSoloTopic } from "./solo-questions.js";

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

function topicCardMarkup(topic) {
  const passedCount = topic.levels.filter((level) =>
    isSoloLevelPassed(topic.id, level.id),
  ).length;
  const totalLevels = topic.levels.length;
  const totalScore = getSoloTopicTotalScore(topic.id);
  const pct = totalLevels > 0 ? Math.round((passedCount / totalLevels) * 100) : 0;

  return `<article class="solo-topic-card">
    <div class="solo-topic-card-top">
      <span class="eyebrow">SUBBAB</span>
      <span class="solo-score-pill">${totalScore} poin</span>
    </div>
    <h2>${escapeHtml(topic.title)}</h2>
    <p>${escapeHtml(topic.description)}</p>
    <div class="solo-topic-progress">
      <div class="solo-topic-progress-meta">
        <span>Progres</span>
        <strong>${passedCount}/${totalLevels} level lulus</strong>
      </div>
      <div class="quiz-progress-track" role="progressbar" aria-label="Progres ${escapeHtml(topic.title)}" aria-valuemin="0" aria-valuemax="${totalLevels}" aria-valuenow="${passedCount}">
        <span style="width: ${pct}%"></span>
      </div>
    </div>
    <div class="solo-topic-actions">
      <button class="hero-play-button" type="button" data-solo-topic="${escapeHtml(topic.id)}">
        Lihat level
        <span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></span>
      </button>
    </div>
  </article>`;
}

function levelCardMarkup(topicId, level) {
  const passed = isSoloLevelPassed(topicId, level.id);
  const unlocked = isSoloLevelUnlocked(topicId, level.id);
  const bestScore = getSoloLevelBestScore(topicId, level.id);

  let statusLabel = "Terkunci";
  let stateClass = "is-locked";
  if (passed) {
    statusLabel = "Lulus";
    stateClass = "is-passed";
  } else if (unlocked) {
    statusLabel = "Terbuka";
    stateClass = "is-open";
  }

  const buttonLabel = passed ? "Main lagi" : unlocked ? "Mulai" : "Terkunci";
  const statusIcon = passed
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>'
    : unlocked
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>';

  return `<article class="solo-level-card ${stateClass}">
    <div class="solo-level-main">
      <div class="solo-level-icon">${statusIcon}</div>
      <div class="solo-level-info">
        <div class="solo-level-title-row">
          <h3>${escapeHtml(level.title)}</h3>
          <span class="solo-level-badge ${stateClass}">${statusLabel}</span>
        </div>
        <p>${level.questions.length} soal · Syarat lulus 4/5${passed && bestScore > 0 ? ` · Skor terbaik ${bestScore}` : ""}</p>
      </div>
    </div>
    <button
      class="solo-level-play-button"
      type="button"
      data-solo-start-level="${level.id}"
      data-solo-topic-id="${escapeHtml(topicId)}"
      ${unlocked ? "" : "disabled"}
    >
      ${buttonLabel}
    </button>
  </article>`;
}

export function soloMenuMarkup() {
  const selectedTopic = ui.soloView.selectedTopicId
    ? getSoloTopic(ui.soloView.selectedTopicId)
    : null;

  if (!selectedTopic) {
    return `<section class="solo-menu" aria-label="Mode Singleplayer">
      <header class="solo-menu-header">
        <span class="eyebrow">KUIS PROGRES MANDIRI</span>
        <h1>Belajar bertahap, <em>naik level</em> tanpa batas waktu.</h1>
        <p>Pilih subbab di bawah ini. Selesaikan minimal 4 dari 5 soal dengan 2 nyawa untuk membuka level berikutnya.</p>
      </header>
      <div class="solo-topic-grid">
        ${SOLO_TOPICS.map(topicCardMarkup).join("")}
      </div>
    </section>`;
  }

  const totalScore = getSoloTopicTotalScore(selectedTopic.id);
  const passedCount = selectedTopic.levels.filter((level) =>
    isSoloLevelPassed(selectedTopic.id, level.id),
  ).length;

  return `<section class="solo-menu" aria-label="Daftar level ${escapeHtml(selectedTopic.title)}">
    <div class="solo-drill-top">
      <button class="solo-back-button" type="button" data-solo-back-topics>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
        <span>Kembali ke Subbab</span>
      </button>
      <span class="solo-score-pill">${totalScore} poin</span>
    </div>
    <header class="solo-menu-header solo-topic-detail-header">
      <span class="eyebrow">DAFTAR LEVEL · ${passedCount}/${selectedTopic.levels.length} LULUS</span>
      <h1>${escapeHtml(selectedTopic.title)}</h1>
      <p>${escapeHtml(selectedTopic.description)}</p>
    </header>
    <div class="solo-level-list">
      ${selectedTopic.levels.map((level) => levelCardMarkup(selectedTopic.id, level)).join("")}
    </div>
  </section>`;
}
