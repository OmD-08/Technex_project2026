import React, { useState } from 'react';
import { Sparkles, Send, Volume2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { speakText } from '../utils/speech';

const QUICK_PROMPTS = [
  'Give me today’s complete care briefing',
  'Check medication drug interactions & low stock refills',
  'Summarize latest BP, sugar, and vitals trends',
  'Who is responsible for pending caregiver handovers?',
  'Review today’s diet and exercise plan',
  'Show emergency doctor and insurance details',
];

export default function AssistantTab({ lang, notify }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am Care Pilot AI Care Assistant. I read your live medications, vitals, caregiver duties, and health plans to help coordinate care safely. Ask me anything or tap a quick prompt below.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendMessage(text) {
    const trimmed = (text || input).trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await apiRequest('/api/ai/chat', { method: 'POST', body: { message: trimmed } });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply, disclaimer: res.disclaimer }]);
    } catch (err) {
      notify(err.message);
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title"><Sparkles size={20} /> AI Care Assistant</h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Context-aware assistant analyzing live medications, drug interactions, vitals, duties, and routines.
          </p>
        </div>
      </div>

      <div className="row-actions" style={{ marginBottom: '1rem' }}>
        {QUICK_PROMPTS.map((p) => (
          <button key={p} className="btn btn-secondary btn-sm" onClick={() => sendMessage(p)} disabled={loading}>
            {p}
          </button>
        ))}
      </div>

      <div className="item-list" style={{ maxHeight: 420, overflowY: 'auto', marginBottom: '1rem', paddingRight: '0.25rem' }}>
        {messages.map((m, idx) => (
          <div
            key={idx}
            className="list-row"
            style={{
              background: m.role === 'user' ? 'var(--forest)' : 'var(--bg)',
              color: m.role === 'user' ? '#ffffff' : 'var(--text)',
              alignSelf: m.role === 'user' ? 'flex-end' : 'stretch',
              maxWidth: m.role === 'user' ? '82%' : '100%',
              flexDirection: 'column',
              gap: '0.45rem',
            }}
          >
            <div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem' }}>{m.text}</div>
            {m.disclaimer && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.disclaimer}</div>
            )}
            {m.role === 'assistant' && (
              <div>
                <button className="btn btn-secondary btn-sm" onClick={() => speakText(m.text, lang)}>
                  <Volume2 size={13} /> Speak Answer
                </button>
              </div>
            )}
          </div>
        ))}
        {loading && <div className="list-row">Analyzing family care logs...</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        style={{ display: 'flex', gap: '0.6rem' }}
      >
        <input
          className="input"
          placeholder="Ask about missed meds, drug interactions, vitals, handovers..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={loading}>
          <Send size={16} /> Send
        </button>
      </form>
    </div>
  );
}
