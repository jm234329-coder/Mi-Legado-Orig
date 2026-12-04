import { useEffect, useRef, useState } from 'react';
import { content } from '../../data/content';
import { useAppStore } from '../../store/useAppStore';
import { Icon } from '../../components/Icon/Icon';

const WELCOME = '¡Bienvenido, Guerrero. Soy tu Mentor IA. Estoy aquí para guiarte en tu proceso de evolución. Puedo ayudarte con disciplina, mentalidad, gestión del conocimiento y análisis de tu progreso. ¿Por dónde comenzamos?';

export function Mentor() {
  const chatHistory = useAppStore((s) => s.chatHistory);
  const addChatMessage = useAppStore((s) => s.addChatMessage);
  const [input, setInput] = useState('');
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (areaRef.current) areaRef.current.scrollTop = areaRef.current.scrollHeight;
  }, [chatHistory]);

  const send = (text?: string) => {
    const value = (text ?? input).trim();
    if (!value) return;
    addChatMessage({ type: 'user', text: value });
    setInput('');

    setTimeout(() => {
      const lower = value.toLowerCase();
      const key = Object.keys(content.mentorResponses).find((k) => lower.includes(k));
      const response = content.mentorResponses[key ?? 'default'];
      addChatMessage({ type: 'ai', text: response });
    }, 700);
  };

  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase"><Icon name="bot" size={13} /> Inteligencia Artificial · 24/7</div>
        <div className="hero__title">Mentor <span>IA</span></div>
        <div className="hero__desc">Tu asistente de evolución personal. Pregunta, aprende, reflexiona. Disponible siempre.</div>
      </div>
      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <div className="section-title">Conversación</div>
          <div className="chat-area" ref={areaRef}>
            {chatHistory.length === 0 ? (
              <div className="msg msg--ai">{WELCOME}</div>
            ) : (
              chatHistory.map((m, i) => <div className={`msg msg--${m.type}`} key={i}>{m.text}</div>)
            )}
          </div>
          <div className="chat-input-row">
            <input
              className="chat-input"
              placeholder="Escribe tu pregunta..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
            />
            <button className="btn btn--gold" onClick={() => send()}>ENVIAR</button>
          </div>
        </div>
        <div>
          <div className="section-head"><div className="section-title">Preguntas Sugeridas</div></div>
          {content.mentorQuickQuestions.map((q) => (
            <button className="quick-q" key={q} onClick={() => send(q)}>{q}</button>
          ))}
        </div>
      </div>
    </>
  );
}
