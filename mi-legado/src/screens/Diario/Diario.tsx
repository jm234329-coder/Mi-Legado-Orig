import { useEffect, useRef, useState } from 'react';
import { content } from '../../data/content';
import { useAppStore } from '../../store/useAppStore';
import { useNotifications } from '../../components/Notifications/NotificationsProvider';
import { Icon, type IconName } from '../../components/Icon/Icon';

const MOODS: { icon: IconName; label: string }[] = [
  { icon: 'flame', label: 'Motivado' },
  { icon: 'dumbbell', label: 'Fuerte' },
  { icon: 'moon', label: 'Reflexivo' },
  { icon: 'target', label: 'Enfocado' },
  { icon: 'bolt', label: 'Energético' },
  { icon: 'shield', label: 'Determinado' },
];
const ENTRY_COLORS = ['var(--gold)', 'var(--accent)', 'var(--teal)', 'var(--red)', 'var(--blue)'];
const BASE_PLACEHOLDER = '¿Qué aprendiste hoy?';
const SUGGESTIONS = [
  ' ¿Qué victoria obtuviste?',
  ' ¿Qué debes mejorar?',
  ' ¿Qué te desafió?',
  ' ¿Qué dejarás atrás?',
  ' ¿A qué te comprometes mañana?',
];

export function Diario() {
  const diaryEntries = useAppStore((s) => s.diaryEntries);
  const addDiaryEntry = useAppStore((s) => s.addDiaryEntry);
  const currentMood = useAppStore((s) => s.currentMood);
  const setCurrentMood = useAppStore((s) => s.setCurrentMood);
  const addXP = useAppStore((s) => s.addXP);
  const notify = useNotifications();

  const [text, setText] = useState('');
  const [placeholder, setPlaceholder] = useState(BASE_PLACEHOLDER);
  const [focused, setFocused] = useState(false);
  const [saving, setSaving] = useState(false);
  const phRef = useRef({ idx: 0, char: 0, del: false });
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (focused || text) return;
    const tick = () => {
      const { idx, char, del } = phRef.current;
      const sug = SUGGESTIONS[idx % SUGGESTIONS.length];
      if (!del) {
        const nextChar = char + 1;
        phRef.current.char = nextChar;
        setPlaceholder(BASE_PLACEHOLDER + sug.slice(0, nextChar));
        if (nextChar >= sug.length) {
          timerRef.current = setTimeout(() => { phRef.current.del = true; tick(); }, 1400);
          return;
        }
        timerRef.current = setTimeout(tick, 65);
      } else {
        const nextChar = Math.max(0, char - 1);
        phRef.current.char = nextChar;
        setPlaceholder(BASE_PLACEHOLDER + sug.slice(0, nextChar));
        if (nextChar <= 0) {
          phRef.current.del = false;
          phRef.current.idx = idx + 1;
          timerRef.current = setTimeout(tick, 400);
          return;
        }
        timerRef.current = setTimeout(tick, 38);
      }
    };
    timerRef.current = setTimeout(tick, 800);
    return () => clearTimeout(timerRef.current);
  }, [focused, text]);

  const dateLabel = new Date().toLocaleDateString('es-ES', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  }).toUpperCase();

  const save = () => {
    const value = text.trim();
    if (!value) { notify('warning', 'Diario', 'Escribe algo primero'); return; }
    setSaving(true);
    setTimeout(() => {
      addDiaryEntry({
        date: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
        mood: currentMood.icon,
        moodLabel: currentMood.label,
        text: `"${value}"`,
        color: ENTRY_COLORS[Math.floor(Math.random() * ENTRY_COLORS.length)],
      });
      setText('');
      addXP(80);
      notify('check', 'Diario del Guerrero', 'Entrada guardada. +80 XP');
      setSaving(false);
    }, 320);
  };

  const allEntries = [...diaryEntries, ...content.diaryEntries];

  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase">ESPACIO PRIVADO</div>
        <div className="hero__title">Diario del <span>Guerrero</span></div>
        <div className="hero__desc">Registra tus reflexiones, victorias, aprendizajes y errores. Tu evolución documentada.</div>
      </div>

      <div className="grid-2">
        <div>
          <div className="section-head">
            <div className="section-title">Nueva Entrada</div>
            <span className="diary-char-count">{text.length} / 800</span>
          </div>

          <div className="diary-wave-wrap">
            <div className="diary-form">
              <div className="diary-form__label">{dateLabel}</div>

              <textarea
                className="diary-textarea"
                maxLength={800}
                placeholder={placeholder}
                rows={6}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />

              <div className="diary-mood-row">
                <span className="diary-mood-label">ESTADO</span>
                <div className="diary-mood-pills">
                  {MOODS.map((m) => (
                    <button
                      key={m.label}
                      className={'diary-mood-pill' + (currentMood.label === m.label ? ' active' : '')}
                      title={m.label}
                      aria-label={m.label}
                      onClick={() => setCurrentMood({ icon: m.icon, label: m.label })}
                    >
                      <Icon name={m.icon} />
                    </button>
                  ))}
                </div>
                <span className="diary-mood-selected"><Icon name={currentMood.icon} /> {currentMood.label}</span>
              </div>

              <button className={'diary-save-btn' + (saving ? ' diary-save-btn--loading' : '')} disabled={saving} onClick={save}>
                <span className="diary-save-btn__text">GUARDAR ENTRADA</span>
                <span className="diary-save-btn__xp">+80 XP</span>
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="section-head">
            <div className="section-title">Entradas Recientes</div>
            <span className="section-action">{allEntries.length} entradas</span>
          </div>
          <div className="diary-entries-list">
            {allEntries.map((e, i) => (
              <div className="diary-entry-card" style={{ animationDelay: `${i * 60}ms`, '--entry-color': e.color } as React.CSSProperties} key={i}>
                <div className="diary-entry-card__bar" />
                <div className="diary-entry-card__body">
                  <div className="diary-entry-card__header">
                    <div className="diary-entry-card__date">{e.date}</div>
                    <div className="diary-entry-card__mood"><Icon name={e.mood} /> <span>{e.moodLabel.toUpperCase()}</span></div>
                  </div>
                  <div className="diary-entry-card__text">{e.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
