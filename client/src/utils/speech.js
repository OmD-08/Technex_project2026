export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let cachedVoices = [];
let activeQueueId = 0;

function loadVoices() {
  if (!isSpeechSupported()) return [];
  const list = window.speechSynthesis.getVoices();
  if (list && list.length) cachedVoices = list;
  return cachedVoices;
}

if (isSpeechSupported()) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    loadVoices();
  };
}

// Prioritize ultra-natural Neural / Online / Google human voices over robotic SAPI voices
const PREFERRED_VOICE_PATTERNS = [
  /neerja.*natural/i,
  /aria.*natural/i,
  /jenny.*natural/i,
  /ava.*natural/i,
  /sonia.*natural/i,
  /emma.*natural/i,
  /libby.*natural/i,
  /natural/i,
  /neural/i,
  /google uk english female/i,
  /google us english/i,
  /google.*english/i,
  /samantha/i,
  /veena/i,
  /karen/i,
  /moira/i,
  /heera/i,
  /zira/i,
];

export function pickHumanVoice(lang = 'en') {
  const voices = loadVoices();
  if (!voices.length) return null;

  const langPrefix = lang === 'hi' ? 'hi' : lang === 'mr' ? 'mr' : 'en';
  const matchingLang = voices.filter((v) => (v.lang || '').toLowerCase().startsWith(langPrefix));
  const pool = matchingLang.length ? matchingLang : voices;

  for (const pattern of PREFERRED_VOICE_PATTERNS) {
    const found = pool.find((v) => pattern.test(v.name || ''));
    if (found) return found;
  }

  // Prefer non-local (cloud neural) voices if available, otherwise first matching voice
  const onlineVoice = pool.find((v) => v.localService === false);
  return onlineVoice || pool[0] || null;
}

// Convert medical abbreviations & symbols into natural spoken words
function humanizeForSpeech(rawText) {
  return String(rawText || '')
    .replace(/\bBP\b/g, 'blood pressure')
    .replace(/\bSpO2\b/gi, 'oxygen level')
    .replace(/\bmg\/dL\b/gi, 'milligrams per deciliter')
    .replace(/\bmmHg\b/gi, '')
    .replace(/\bbpm\b/gi, 'beats per minute')
    .replace(/\bSOS\b/g, 'S O S')
    .replace(/\bCPR\b/g, 'C P R')
    .replace(/[•|—–]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakText(text, lang = 'en', callbacks = {}) {
  if (!isSpeechSupported() || !text) return false;
  window.speechSynthesis.cancel();
  const queueId = ++activeQueueId;

  const cleaned = humanizeForSpeech(text);
  // Break into natural sentences so speech breathes smoothly instead of droning
  const chunks = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!chunks.length) return false;

  const voice = pickHumanVoice(lang);
  const langMap = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };
  const targetLang = voice?.lang || langMap[lang] || 'en-US';

  let started = false;

  function speakChunk(index) {
    if (queueId !== activeQueueId) return;
    if (index >= chunks.length) {
      if (typeof callbacks.onEnd === 'function') callbacks.onEnd();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    if (voice) utterance.voice = voice;
    utterance.lang = targetLang;
    utterance.rate = 0.96;
    utterance.pitch = 1.03;
    utterance.volume = 1;

    utterance.onstart = () => {
      if (!started && typeof callbacks.onStart === 'function') {
        started = true;
        callbacks.onStart();
      }
    };

    utterance.onend = () => {
      if (queueId !== activeQueueId) return;
      if (index + 1 < chunks.length) {
        window.setTimeout(() => speakChunk(index + 1), 180);
      } else if (typeof callbacks.onEnd === 'function') {
        callbacks.onEnd();
      }
    };

    utterance.onerror = () => {
      if (queueId !== activeQueueId) return;
      if (typeof callbacks.onEnd === 'function') callbacks.onEnd();
    };

    window.speechSynthesis.speak(utterance);
  }

  speakChunk(0);
  return true;
}

export function stopSpeaking() {
  activeQueueId += 1;
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
