import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, Volume2, Square } from 'lucide-react';
import { apiRequest } from '../api/client';
import { speakText, stopSpeaking } from '../utils/speech';

const QUICK_CHIPS = [
  'Daily care briefing',
  'Check drug interactions',
  'Latest BP & sugar',
  'Pending handovers',
];

export default function FloatingChatbot({ lang = 'en', notify }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I am Care Pilot AI. Ask me about medications, vitals, caregiver duties, appointments, diet, or emergency details.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, loading]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  function handleToggleSpeak(idx, text) {
    if (speakingIdx === idx) {
      stopSpeaking();
      setSpeakingIdx(null);
      return;
    }
    const ok = speakText(text, lang, {
      onStart: () => setSpeakingIdx(idx),
      onEnd: () => setSpeakingIdx(null),
    });
    if (ok) {
      setSpeakingIdx(idx);
    } else if (notify) {
      notify('Voice synthesis is not supported in this browser.');
    }
  }

  async function sendMessage(text) {
    const trimmed = (text || input).trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    const minThinkingDelay = new Promise((resolve) => setTimeout(resolve, 950));
    try {
      const [res] = await Promise.all([
        apiRequest('/api/ai/chat', { method: 'POST', body: { message: trimmed } }),
        minThinkingDelay,
      ]);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      await minThinkingDelay;
      if (notify) notify(err.message);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Sorry, I couldn't fetch that: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chatbot-widget no-print">
      {open && (
        <div className="chatbot-panel" role="dialog" aria-label="Care Pilot AI Chatbot">
          <div className="chatbot-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} color="#d97757" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.1 }}>Care Pilot AI</div>
                <div style={{ fontSize: '0.74rem', opacity: 0.78 }}>Live care assistant</div>
              </div>
            </div>
            <button
              className="chatbot-close"
              onClick={() => {
                stopSpeaking();
                setSpeakingIdx(null);
                setOpen(false);
              }}
              aria-label="Close AI Chatbot"
            >
              <X size={17} />
            </button>
          </div>

          <div className="chatbot-chips">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                className="chatbot-chip"
                disabled={loading}
                onClick={() => sendMessage(chip)}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="chatbot-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`chatbot-bubble ${m.role}`}>
                <div style={{ whiteSpace: 'pre-line' }}>{m.text}</div>
                {m.role === 'assistant' && idx > 0 && (
                  <button
                    className="chatbot-speak"
                    onClick={() => handleToggleSpeak(idx, m.text)}
                    title={speakingIdx === idx ? 'Stop reading' : 'Read aloud'}
                  >
                    {speakingIdx === idx ? (
                      <>
                        <Square size={12} fill="currentColor" /> Stop
                      </>
                    ) : (
                      <>
                        <Volume2 size={13} /> Speak
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
            {loading && (
              <div className="chatbot-bubble assistant chatbot-thinking" aria-label="AI is thinking">
                <span className="typing-dots">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="chatbot-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              className="chatbot-input"
              placeholder="Ask Care Pilot AI..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="chatbot-send" type="submit" disabled={loading} aria-label="Send message">
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      <button
        className="chatbot-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close AI Chatbot' : 'Open AI Chatbot'}
      >
        {open ? <X size={19} /> : <Sparkles size={19} />}
        <span>{open ? 'Close' : 'Care Pilot AI'}</span>
      </button>
    </div>
  );
}
