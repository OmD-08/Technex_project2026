export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let cachedVoices = [];
let activeQueueId = 0;
let activeUtterance = null; // Prevent Chromium GC from dropping utterances mid-speech
let resumeTimer = null;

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

const PREFERRED_VOICE_PATTERNS = [
  /neerja.*natural/i,
  /aria.*natural/i,
  /jenny.*natural/i,
  /ava.*natural/i,
  /sonia.*natural/i,
  /natural/i,
  /neural/i,
  /google uk english female/i,
  /google us english/i,
  /google.*english/i,
  /samantha/i,
  /heera/i,
  /zira/i,
  /david/i,
];

export function pickHumanVoice(lang = 'en', { localOnly = false } = {}) {
  const voices = loadVoices();
  if (!voices.length) return null;

  const langPrefix = lang === 'hi' ? 'hi' : lang === 'mr' ? 'mr' : 'en';
  let pool = voices.filter((v) => (v.lang || '').toLowerCase().startsWith(langPrefix));
  if (!pool.length) pool = voices;

  if (localOnly) {
    const localPool = pool.filter((v) => v.localService);
    if (localPool.length) pool = localPool;
  }

  for (const pattern of PREFERRED_VOICE_PATTERNS) {
    const found = pool.find((v) => pattern.test(v.name || ''));
    if (found) return found;
  }

  return pool[0] || null;
}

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

function clearTimers() {
  if (resumeTimer) {
    window.clearInterval(resumeTimer);
    resumeTimer = null;
  }
}

export function speakText(text, lang = 'en', callbacks = {}) {
  if (!isSpeechSupported() || !text) return false;

  const queueId = ++activeQueueId;
  clearTimers();
  activeUtterance = null;
  window.speechSynthesis.cancel();

  const cleaned = humanizeForSpeech(text);
  const chunks = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!chunks.length) return false;

  let started = false;
  let useLocalFallback = false;

  function speakChunk(index, retriedLocal = false) {
    if (queueId !== activeQueueId) return;
    if (index >= chunks.length) {
      clearTimers();
      activeUtterance = null;
      if (typeof callbacks.onEnd === 'function') callbacks.onEnd();
      return;
    }

    const voice = pickHumanVoice(lang, { localOnly: useLocalFallback || retriedLocal });
    const langMap = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };
    const targetLang = voice?.lang || langMap[lang] || 'en-US';

    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    activeUtterance = utterance;
    if (voice && !retriedLocal) {
      utterance.voice = voice;
    } else if (retriedLocal && voice?.localService) {
      utterance.voice = voice;
    }
    utterance.lang = targetLang;
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    utterance.volume = 1;

    utterance.onstart = () => {
      if (queueId !== activeQueueId) return;
      if (!started && typeof callbacks.onStart === 'function') {
        started = true;
        callbacks.onStart();
      }
    };

    utterance.onend = () => {
      if (queueId !== activeQueueId) return;
      if (index + 1 < chunks.length) {
        window.setTimeout(() => speakChunk(index + 1, false), 140);
      } else {
        clearTimers();
        activeUtterance = null;
        if (typeof callbacks.onEnd === 'function') callbacks.onEnd();
      }
    };

    utterance.onerror = (evt) => {
      if (queueId !== activeQueueId) return;
      // If a cloud/neural voice failed, immediately retry with local Windows/system voice
      if (!retriedLocal && evt?.error !== 'canceled' && evt?.error !== 'interrupted') {
        useLocalFallback = true;
        window.setTimeout(() => speakChunk(index, true), 60);
        return;
      }
      clearTimers();
      activeUtterance = null;
      if (typeof callbacks.onEnd === 'function') callbacks.onEnd();
    };

    try {
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    } catch {
      clearTimers();
      activeUtterance = null;
      if (typeof callbacks.onEnd === 'function') callbacks.onEnd();
    }
  }

  // Keep Chromium from pausing longer speeches
  resumeTimer = window.setInterval(() => {
    if (queueId !== activeQueueId) {
      clearTimers();
      return;
    }
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }, 5000);

  // Brief delay after cancel() prevents Chrome/Edge on Windows from dropping the first utterance
  window.setTimeout(() => {
    if (queueId === activeQueueId) {
      speakChunk(0, false);
    }
  }, 60);

  return true;
}

export function stopSpeaking() {
  activeQueueId += 1;
  clearTimers();
  activeUtterance = null;
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
