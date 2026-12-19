export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakText(text, lang = 'en', callbacks = {}) {
  if (!isSpeechSupported() || !text) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const langMap = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };
  utterance.lang = langMap[lang] || 'en-IN';
  utterance.rate = 0.94;
  utterance.pitch = 1;
  if (typeof callbacks.onStart === 'function') {
    utterance.onstart = callbacks.onStart;
  }
  if (typeof callbacks.onEnd === 'function') {
    utterance.onend = callbacks.onEnd;
    utterance.onerror = callbacks.onEnd;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
