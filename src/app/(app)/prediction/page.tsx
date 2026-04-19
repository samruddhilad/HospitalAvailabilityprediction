"use client";

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import styles from './Prediction.module.css';

interface Msg {
  role: 'user' | 'ai';
  text: string;
  triage?: { level: string; message: string; action: string };
}

const SUGGESTIONS = [
  'I have severe chest pain',
  'High fever with chills',
  'Broken arm after a fall',
  'Mild headache and fatigue',
  'Difficulty breathing',
];

const levelClass: Record<string, string> = {
  Red: styles.red, Yellow: styles.yellow, Green: styles.green,
};

export default function PredictionPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([{
    role: 'ai',
    text: "Hello! I'm MediRoute AI, your intelligent triage assistant. Describe your symptoms in detail and I'll assess the urgency and guide you to the right care."
  }]);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef             = useRef<HTMLDivElement>(null);

  const scrollBottom = () => setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);

  const send = async (text?: string) => {
    const query = (text ?? input).trim();
    if (!query) return;
    setInput('');
    setMessages(p => [...p, { role: 'user', text: query }]);
    setLoading(true);
    scrollBottom();
    try {
      const res = await api.predictTriage(query);
      setMessages(p => [...p, {
        role: 'ai',
        text: res.message,
        triage: { level: res.level, message: res.message, action: res.action }
      }]);
    } catch {
      setMessages(p => [...p, { role: 'ai', text: "Sorry — I couldn't reach the triage service. Please try again." }]);
    } finally {
      setLoading(false);
      scrollBottom();
    }
  };

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroLabel}>🤖 AI Triage</div>
        <h1 className={styles.heroTitle}>Symptom Assessment</h1>
        <p className={styles.heroSubtitle}>Describe what you're feeling — get immediate triage guidance.</p>
      </div>

      <div className={styles.chatCard}>
        {/* Messages */}
        <div className={styles.messages}>
          {messages.map((m, i) => (
            <div key={i} className={`${styles.bubble} ${styles[m.role]}`}>
              <div className={`${styles.avatar} ${styles[m.role]}`}>
                {m.role === 'ai' ? '⚕️' : '👤'}
              </div>
              <div className={styles.bubbleContent}>
                {m.triage ? (
                  <div className={styles.triageResult}>
                    <span className={`${styles.levelPill} ${levelClass[m.triage.level]}`}>
                      {m.triage.level === 'Red' ? '🔴' : m.triage.level === 'Yellow' ? '🟡' : '🟢'}{' '}
                      Triage Level: {m.triage.level}
                    </span>
                    <p className={styles.triageMsg}>{m.triage.message}</p>
                    <button className={styles.actionPill} onClick={() => router.push(m.triage!.level === 'Red' ? '/emergency' : '/search')}>
                      {m.triage.action} →
                    </button>
                  </div>
                ) : (
                  <div className={styles.msgBubble}>{m.text}</div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className={`${styles.bubble} ${styles.ai}`}>
              <div className={`${styles.avatar} ${styles.ai}`}>⚕️</div>
              <div className={styles.typing}>
                <span className={styles.typingDot} />
                <span className={styles.typingDot} />
                <span className={styles.typingDot} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions (only shown at start) */}
        {messages.length <= 1 && (
          <div className={styles.suggestions}>
            {SUGGESTIONS.map(s => (
              <button key={s} className={styles.suggestion} onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className={styles.inputRow}>
          <input
            type="text"
            className={styles.chatInput}
            placeholder="Describe your symptoms…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={loading}
          />
          <button className={styles.sendBtn} onClick={() => send()} disabled={loading || !input.trim()}>
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
