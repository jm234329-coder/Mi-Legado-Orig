import { useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { useEvolutionPlanStore } from '../../store/useEvolutionPlanStore';
import { DateRangeCalendar } from './DateRangeCalendar';
import { MAX_DAYS, simulateTiered, totalDaysBetween } from './simulateTiered';
import { TierLadder } from './TierLadder';
import { money, tierSteps } from './planMath';
import { LegalNote } from './LegalNote';

const DURATIONS = [
  { label: '1 semana', days: 7 },
  { label: '1 mes', days: 30 },
  { label: '3 meses', days: 90 },
  { label: '6 meses', days: 180 },
];

export function PlanForm() {
  const createPlan = useEvolutionPlanStore((s) => s.createPlan);
  const loading = useEvolutionPlanStore((s) => s.loading);

  const [name, setName] = useState('');
  const [capital, setCapital] = useState('');
  const [pct, setPct] = useState('2');
  const [target, setTarget] = useState('');
  const [range, setRange] = useState(() => ({ start: new Date(), end: addDays(new Date(), 29) }));
  const [error, setError] = useState<string | null>(null);

  const capitalNum = parseFloat(capital);
  const pctNum = parseFloat(pct);
  const totalDays = totalDaysBetween(format(range.start, 'yyyy-MM-dd'), format(range.end, 'yyyy-MM-dd'));

  const preview = useMemo(() => {
    if (!(capitalNum > 0) || !(pctNum > 0)) return null;
    const days = simulateTiered(capitalNum, pctNum, totalDays, range.start);
    if (!days.length) return null;
    return { days, steps: tierSteps(days, capitalNum, pctNum), truncated: days.length < totalDays };
  }, [capitalNum, pctNum, totalDays, range.start]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const targetNum = target.trim() ? parseFloat(target) : null;

    if (isNaN(capitalNum) || capitalNum <= 0) { setError('Ingresa un capital inicial mayor que cero.'); return; }
    if (isNaN(pctNum) || pctNum <= 0) { setError('Ingresa un porcentaje diario mayor que cero.'); return; }
    if (totalDays > MAX_DAYS) { setError('El plan puede durar como máximo 10 años.'); return; }
    if (simulateTiered(capitalNum, pctNum, totalDays, range.start).length < totalDays) {
      setError('Con ese porcentaje y ese rango la proyección supera 1 billón de dólares. Reduce el porcentaje o acorta el plan.');
      return;
    }

    const { error } = await createPlan({
      name: name.trim() || null,
      initial_capital: capitalNum,
      daily_pct: pctNum,
      start_date: format(range.start, 'yyyy-MM-dd'),
      end_date: format(range.end, 'yyyy-MM-dd'),
      target_capital: targetNum,
    });
    if (error) setError(error);
  };

  return (
    <>
      <section className="ce-cmd ce-cmd--intro">
        <div className="ce-cmd__fx" aria-hidden="true" />
        <div className="ce-cmd__top">
          <div>
          <span className="ce-live ce-live--before"><i aria-hidden="true" />Nuevo plan</span>
          <h2 className="ce-cmd__title">¿Con cuánto empiezas y hasta dónde vas?</h2>
          <p className="ce-cmd__context">
            Define tu capital, tu porcentaje diario y las fechas. Verás cuánto deberías tener cada día y podrás
            compararlo con lo que de verdad lograste.
          </p>
          </div>
        </div>
      </section>

      <div className="ce-columns">
        <form className="ce-panel" onSubmit={submit}>
          <h3 className="section-title ce-mb">Datos del plan</h3>
          {error && <div className="ce-error" role="alert">{error}</div>}

          <div className="ce-row">
            <div className="ce-field">
              <label className="ce-field__label" htmlFor="ce-capital">Capital inicial (USD)</label>
              <input id="ce-capital" className="ce-input ce-input--big" type="number" inputMode="decimal" min={1} step={0.01} value={capital} onChange={(e) => setCapital(e.target.value)} placeholder="20.00" />
            </div>
            <div className="ce-field">
              <label className="ce-field__label" htmlFor="ce-pct">Porcentaje diario</label>
              <input id="ce-pct" className="ce-input ce-input--big" type="number" inputMode="decimal" min={0.01} step={0.01} value={pct} onChange={(e) => setPct(e.target.value)} placeholder="2" />
            </div>
          </div>

          <div className="ce-field">
            <span className="ce-field__label">Fechas del plan</span>
            <div className="ce-chips">
              {DURATIONS.map((d) => (
                <button
                  key={d.days}
                  type="button"
                  className="ce-pill"
                  aria-pressed={totalDays === d.days}
                  onClick={() => setRange({ start: range.start, end: addDays(range.start, d.days - 1) })}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <DateRangeCalendar
              startDate={range.start}
              endDate={range.end}
              minDate={new Date(2000, 0, 1)}
              onConfirm={(start, end) => setRange({ start, end })}
            />
          </div>

          <div className="ce-row">
            <div className="ce-field">
              <label className="ce-field__label" htmlFor="ce-nombre">Nombre (opcional)</label>
              <input id="ce-nombre" className="ce-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Plan de diciembre" />
            </div>
            <div className="ce-field">
              <label className="ce-field__label" htmlFor="ce-objetivo">Capital objetivo (opcional)</label>
              <input id="ce-objetivo" className="ce-input" type="number" inputMode="decimal" min={0} step={0.01} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Ej. 500" />
            </div>
          </div>

          <button type="submit" className="ce-btn ce-btn--primary ce-btn--block" disabled={loading}>
            {loading ? 'Creando plan...' : 'Crear mi plan'}
          </button>
        </form>

        <div className="ce-stack">
          <section className="ce-panel" aria-live="polite">
            <h3 className="section-title ce-mb">Así quedaría</h3>
            {!preview ? (
              <p className="ce-panel__sub">Escribe tu capital y tu porcentaje para ver la proyección.</p>
            ) : preview.truncated ? (
              <p className="ce-error">La proyección supera 1 billón de dólares o 10 años. Reduce el porcentaje o el plazo.</p>
            ) : (
              <>
                <dl className="ce-facts ce-facts--two">
                  <div className="ce-facts__final"><dt>Terminarías con</dt><dd>{money(preview.days[preview.days.length - 1].balance)}</dd></div>
                  <div><dt>En</dt><dd>{preview.days.length} días</dd></div>
                </dl>
                <TierLadder steps={preview.steps} />
              </>
            )}
          </section>
          <LegalNote />
        </div>
      </div>
    </>
  );
}
