// Bank soal mode Singleplayer (terpisah dari bank soal multiplayer).
import pengetahuanUmumBank from "./solo-banks/pengetahuan-umum.json" with { type: "json" };
import biologiDasarBank from "./solo-banks/biologi-dasar.json" with { type: "json" };
import teknologiBank from "./solo-banks/teknologi.json" with { type: "json" };
import sejarahIndonesiaBank from "./solo-banks/sejarah-indonesia.json" with { type: "json" };

const OPTION_KEYS = ["A", "B", "C", "D"];

function normalizeQuestion(raw) {
  const optionsObj = raw.options || {};
  const options = OPTION_KEYS.map((key) => optionsObj[key] ?? "");
  const answerIndex = Math.max(0, OPTION_KEYS.indexOf(String(raw.answer || "A").toUpperCase()));
  return {
    id: raw.id || "",
    question: raw.question || "",
    options,
    answer: answerIndex,
    explanation: raw.explanation || "",
  };
}

function normalizeBank(bank, id, description) {
  const category = bank?.categories?.[0];
  const rawLevels = Array.isArray(category?.levels) ? category.levels : [];
  return {
    id,
    title: category?.name || id,
    description,
    levels: rawLevels.map((lvl) => ({
      id: Number(lvl.level),
      title: `Level ${lvl.level}`,
      difficulty: lvl.difficulty || "",
      questions: Array.isArray(lvl.questions) ? lvl.questions.map(normalizeQuestion) : [],
    })),
  };
}

export const SOLO_TOPICS = [
  normalizeBank(
    pengetahuanUmumBank,
    "pengetahuan-umum",
    "Uji wawasan umum dari tingkat mudah hingga sangat menantang dalam 5 level bertahap.",
  ),
  normalizeBank(
    biologiDasarBank,
    "biologi-dasar",
    "Pahami konsep fundamental biologi secara bertahap dalam 5 level tantangan.",
  ),
  normalizeBank(
    teknologiBank,
    "teknologi",
    "Jelajahi komputasi, sistem terdistribusi, dan algoritma dalam 5 level tantangan.",
  ),
  normalizeBank(
    sejarahIndonesiaBank,
    "sejarah-indonesia",
    "Telusuri perjalanan sejarah Nusantara hingga kemerdekaan dalam 5 level tantangan.",
  ),
];

export function getSoloTopic(topicId) {
  return SOLO_TOPICS.find((topic) => topic.id === topicId) || null;
}

export function getSoloLevel(topicId, levelId) {
  const topic = getSoloTopic(topicId);
  if (!topic) return null;
  return topic.levels.find((level) => level.id === levelId) || null;
}
