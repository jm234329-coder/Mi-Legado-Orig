import { useEffect, useRef, useState } from 'react';
import {
  addDays, addMonths, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { Icon } from '../../components/Icon/Icon';

const ISO = 'yyyy-MM-dd';
const WEEKDAYS = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'];

interface Props {
  value: string | null; // yyyy-MM-dd
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  ariaLabel: string;
  triggerClassName: string;
  /** Pinta un rango de fondo (por ejemplo, las fechas del plan). */
  rangeStart?: string;
  rangeEnd?: string;
  align?: 'start' | 'end';
}

/** Calendario propio: sigue los colores del módulo en modo claro y oscuro. */
export function DatePicker({ value, onChange, min, max, placeholder = 'Elige una fecha', ariaLabel, triggerClassName, rangeStart, rangeEnd, align = 'start' }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => startOfMonth(parseISO(value ?? min ?? format(new Date(), ISO))));
  const [focus, setFocus] = useState(value ?? min ?? format(new Date(), ISO));
  const wrapRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const allowed = (iso: string) => (!min || iso >= min) && (!max || iso <= max);
  const clamp = (iso: string) => (min && iso < min ? min : max && iso > max ? max : iso);

  const openAt = () => {
    const start = clamp(value ?? format(new Date(), ISO));
    setFocus(start);
    setView(startOfMonth(parseISO(start)));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    if (open) gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focus}"]`)?.focus();
  }, [open, focus, view]);

  const pick = (iso: string) => {
    if (!allowed(iso)) return;
    onChange(iso);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const move = (iso: string) => {
    const next = clamp(iso);
    setFocus(next);
    if (!isSameMonth(parseISO(next), view)) setView(startOfMonth(parseISO(next)));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const d = parseISO(focus);
    const steps: Record<string, () => string> = {
      ArrowLeft: () => format(addDays(d, -1), ISO),
      ArrowRight: () => format(addDays(d, 1), ISO),
      ArrowUp: () => format(addDays(d, -7), ISO),
      ArrowDown: () => format(addDays(d, 7), ISO),
      PageUp: () => format(addMonths(d, -1), ISO),
      PageDown: () => format(addMonths(d, 1), ISO),
    };
    if (steps[e.key]) { e.preventDefault(); move(steps[e.key]()); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); triggerRef.current?.focus(); }
  };

  const cells: string[] = [];
  for (let d = startOfWeek(view, { weekStartsOn: 1 }); d <= endOfWeek(endOfMonth(view), { weekStartsOn: 1 }); d = addDays(d, 1)) {
    cells.push(format(d, ISO));
  }
  const today = format(new Date(), ISO);
  const shift = (months: number) => setView((v) => addMonths(v, months));

  return (
    <div className="dp" ref={wrapRef}>
      <button
        type="button"
        ref={triggerRef}
        className={triggerClassName}
        aria-label={`${ariaLabel}: ${value ? format(parseISO(value), "d 'de' MMMM yyyy", { locale: es }) : 'sin elegir'}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openAt())}
      >
        <span className={value ? 'dp-value' : 'dp-value dp-value--empty'}>
          {value ? format(parseISO(value), "d 'de' MMM yyyy", { locale: es }) : placeholder}
        </span>
        <Icon name="calendar" size={16} />
      </button>

      {open && (
        <div className={`dp-pop dp-pop--${align}`} role="dialog" aria-label={ariaLabel} onKeyDown={onKey}>
          <div className="dp-head">
            <button type="button" className="dp-nav" onClick={() => shift(-12)} aria-label="Año anterior">«</button>
            <button type="button" className="dp-nav" onClick={() => shift(-1)} aria-label="Mes anterior"><Icon name="chevron-left" size={16} /></button>
            <span className="dp-title" aria-live="polite">{format(view, 'MMMM yyyy', { locale: es })}</span>
            <button type="button" className="dp-nav" onClick={() => shift(1)} aria-label="Mes siguiente"><Icon name="chevron-right" size={16} /></button>
            <button type="button" className="dp-nav" onClick={() => shift(12)} aria-label="Año siguiente">»</button>
          </div>
          <div className="dp-week" aria-hidden="true">{WEEKDAYS.map((w) => <span key={w}>{w}</span>)}</div>
          <div className="dp-grid" ref={gridRef} role="grid">
            {cells.map((iso) => {
              const inRange = rangeStart && rangeEnd && iso >= rangeStart && iso <= rangeEnd;
              const cls = [
                'dp-day',
                !isSameMonth(parseISO(iso), view) && 'is-outside',
                !allowed(iso) && 'is-disabled',
                iso === today && 'is-today',
                iso === value && 'is-selected',
                inRange && 'is-range',
                iso === rangeStart && 'is-range-start',
                iso === rangeEnd && 'is-range-end',
              ].filter(Boolean).join(' ');
              return (
                <button
                  key={iso}
                  type="button"
                  data-date={iso}
                  className={cls}
                  tabIndex={iso === focus ? 0 : -1}
                  disabled={!allowed(iso)}
                  aria-pressed={iso === value}
                  aria-label={format(parseISO(iso), "EEEE d 'de' MMMM yyyy", { locale: es })}
                  onClick={() => pick(iso)}
                >
                  {Number(iso.slice(8))}
                </button>
              );
            })}
          </div>
          <div className="dp-foot">
            {allowed(today) ? (
              <button type="button" className="dp-link" onClick={() => pick(today)}>Hoy</button>
            ) : (
              <span />
            )}
            <button type="button" className="dp-link dp-link--muted" onClick={() => { setOpen(false); triggerRef.current?.focus(); }}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}
