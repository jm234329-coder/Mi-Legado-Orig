import { useState } from 'react';
import { addDays, format } from 'date-fns';
import { useEvolutionPlanStore } from '../../store/useEvolutionPlanStore';
import { DateRangeCalendar } from './DateRangeCalendar';
import { LegalNote } from './LegalNote';
import { Icon } from '../../components/Icon/Icon';

export function PlanForm() {
  const createPlan = useEvolutionPlanStore((s) => s.createPlan);
  const loading = useEvolutionPlanStore((s) => s.loading);

  const [name, setName] = useState('');
  const [capital, setCapital] = useState('');
  const [pct, setPct] = useState('2');
  const [target, setTarget] = useState('');
  const [range, setRange] = useState(() => ({ start: new Date(), end: addDays(new Date(), 29) }));
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    const capitalNum = parseFloat(capital);
    const pctNum = parseFloat(pct);
    const targetNum = target.trim() ? parseFloat(target) : null;

    if (isNaN(capitalNum) || capitalNum <= 0) { setError('Ingresá un capital inicial válido.'); return; }
    if (isNaN(pctNum) || pctNum <= 0) { setError('Ingresá un porcentaje diario válido.'); return; }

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
    <div className="evo2-shell">
      <div className="evo2-empty">
        <div className="evo2-empty__icon"><Icon name="target" size={26} /></div>
        <div className="evo2-empty__title">Trazá tu meta</div>
        <div className="evo2-empty__desc">
          Definí tu capital inicial, tu porcentaje diario y el rango de fechas de tu plan. El sistema construye la
          proyección día a día — vas a poder compararla contra tu avance real y exportarla cuando quieras.
        </div>
      </div>

      <div className="evo2-card" style={{ maxWidth: 480, margin: '0 auto' }}>
        {error && <div className="evo2-error">{error}</div>}

        <div className="evo2-field">
          <label className="evo2-field__label">Nombre del plan (opcional)</label>
          <input className="evo2-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Plan Q1 2027" />
        </div>

        <div className="evo2-field__row">
          <div className="evo2-field">
            <label className="evo2-field__label">Capital inicial (USD)</label>
            <input className="evo2-input" type="number" min={1} step={0.01} value={capital} onChange={(e) => setCapital(e.target.value)} placeholder="1000.00" />
          </div>
          <div className="evo2-field">
            <label className="evo2-field__label">% diario</label>
            <input className="evo2-input" type="number" min={0.01} step={0.01} value={pct} onChange={(e) => setPct(e.target.value)} placeholder="2" />
          </div>
        </div>

        <div className="evo2-field">
          <label className="evo2-field__label">Capital objetivo (opcional)</label>
          <input className="evo2-input" type="number" min={0} step={0.01} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Ej. 5000.00" />
        </div>

        <div className="evo2-field">
          <label className="evo2-field__label">Rango del plan</label>
          <DateRangeCalendar
            startDate={range.start}
            endDate={range.end}
            minDate={new Date(2000, 0, 1)}
            onConfirm={(start, end) => setRange({ start, end })}
          />
        </div>

        <button className="evo2-btn evo2-btn--primary evo2-btn--block" onClick={submit} disabled={loading}>
          {loading ? 'Creando plan...' : 'Generar mi plan'}
        </button>

        <div style={{ marginTop: 16 }}>
          <LegalNote />
        </div>
      </div>
    </div>
  );
}
