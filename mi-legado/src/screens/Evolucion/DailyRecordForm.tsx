import { useMemo, useState } from 'react';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';
import { useEvolutionPlanStore, type EvolutionOperation, type EvolutionPlan } from '../../store/useEvolutionPlanStore';
import { longDate, money, signedMoney } from './planMath';
import { periodProgress, trackerSummary, type TargetSeries } from './trackMath';
import { Icon } from '../../components/Icon/Icon';
import { useNotifications } from '../../components/Notifications/NotificationsProvider';
import { DatePicker } from './DatePicker';
import { useConfirm } from './useConfirm';

interface Props {
  plan: EvolutionPlan;
  series: TargetSeries;
  operations: EvolutionOperation[];
  today: string;
}

const nowTime = () => format(new Date(), 'HH:mm');
const clockLabel = (hhmm: string) => format(parse(hhmm, 'HH:mm', new Date()), 'h:mm a', { locale: es });

interface DayGroup {
  date: string;
  ops: { op: EvolutionOperation; running: number }[];
  total: number;
}

function groupByDay(ops: EvolutionOperation[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const op of ops) {
    let g = groups[groups.length - 1];
    if (!g || g.date !== op.op_date) {
      g = { date: op.op_date, ops: [], total: 0 };
      groups.push(g);
    }
    g.total = Math.round((g.total + op.amount) * 100) / 100;
    g.ops.push({ op, running: g.total });
  }
  return groups.reverse();
}

/** Registrar operaciones (varias por día) y ver el historial. */
export function DailyRecordForm({ plan, series, operations, today }: Props) {
  const addOperation = useEvolutionPlanStore((s) => s.addOperation);
  const updateOperation = useEvolutionPlanStore((s) => s.updateOperation);
  const deleteOperation = useEvolutionPlanStore((s) => s.deleteOperation);
  const opsUnavailable = useEvolutionPlanStore((s) => s.opsUnavailable);
  const notify = useNotifications();
  const { confirm, dialog } = useConfirm();

  const maxISO = today < plan.end_date ? today : plan.end_date;
  const planStarted = plan.start_date <= maxISO;

  const [date, setDate] = useState(maxISO);
  const [time, setTime] = useState(nowTime);
  const [isLoss, setIsLoss] = useState(false);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState<EvolutionOperation | null>(null);
  const [saving, setSaving] = useState(false);

  const groups = useMemo(() => groupByDay(operations), [operations]);
  const dayOf = (iso: string) => periodProgress(series, operations, iso, iso);
  const selected = dayOf(date);

  const typed = parseFloat(amount.replace(/,/g, '.'));
  // Si escriben el signo menos, cuenta como pérdida aunque esté marcada ganancia.
  const signed = Number.isNaN(typed) ? NaN : typed < 0 || isLoss ? -Math.abs(typed) : typed;
  const valid = !Number.isNaN(signed) && signed !== 0;
  // Al editar, la operación vieja deja de contar en la vista previa.
  const madeWithout = (selected?.made ?? 0) - (editing && editing.op_date === date ? editing.amount : 0);

  const resetForm = () => {
    setEditing(null);
    setAmount('');
    setNote('');
    setIsLoss(false);
    setTime(nowTime());
  };

  const startEdit = (op: EvolutionOperation) => {
    setEditing(op);
    setDate(op.op_date);
    setTime(op.op_time);
    setIsLoss(op.amount < 0);
    setAmount(String(Math.abs(op.amount)));
    setNote(op.note ?? '');
    document.getElementById('ce-registro')?.scrollIntoView({ block: 'start' });
    document.getElementById('ce-monto')?.focus({ preventScroll: true });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) { notify('warning', 'Operación', 'Ingresa un monto distinto de cero.'); return; }
    if (!/^\d{2}:\d{2}$/.test(time)) { notify('warning', 'Operación', 'Elige la hora de la operación.'); return; }

    const before = dayOf(date);
    const input = { op_date: date, op_time: time, amount: signed, note: note.trim().slice(0, 280) || null };
    setSaving(true);
    const { error } = editing ? await updateOperation(editing.id, input) : await addOperation(input);
    setSaving(false);
    if (error) { notify('warning', 'Operación', error); return; }

    const ops = useEvolutionPlanStore.getState().operations;
    const after = periodProgress(series, ops, date, date);
    const tomorrow = date === today ? trackerSummary(series, ops, today).tomorrow : null;
    const tomorrowText = tomorrow && tomorrow.normal > 0
      ? tomorrow.need === 0 ? ' Mañana ya lo tienes cubierto.' : ` Mañana solo necesitarás ${money(tomorrow.need)}.`
      : '';

    if (after && after.target > 0 && after.met && !before?.met) {
      notify('check', '¡Meta del día cumplida!', `${after.extra > 0 ? `Hiciste ${money(after.extra)} de más.` : 'Justo en la meta.'}${tomorrowText}`);
    } else {
      const status = !after || after.target <= 0
        ? longDate(date)
        : after.met
          ? `meta del día cumplida, llevas ${money(after.made)}`
          : `te faltan ${money(after.remaining)} para la meta del día`;
      notify('check', editing ? 'Operación actualizada' : 'Operación registrada', `${signedMoney(signed)} · ${status}`);
    }
    resetForm();
  };

  const removeOp = async (op: EvolutionOperation) => {
    const ok = await confirm({
      title: '¿Borrar esta operación?',
      message: `${signedMoney(op.amount)} del ${longDate(op.op_date)} a las ${clockLabel(op.op_time)}. Tus metas y tu saldo se recalculan sin ella.`,
      confirmLabel: 'Borrar operación',
      tone: 'danger',
    });
    if (!ok) return;
    const { error } = await deleteOperation(op.id);
    if (error) { notify('warning', 'Operación', error); return; }
    if (editing?.id === op.id) resetForm();
    notify('check', 'Eliminada', 'La operación se borró de tu historial.');
  };

  return (
    <section className="ce-panel" id="ce-registro">
      <div className="ce-panel__head">
        <div>
          <h3 className="section-title">{editing ? 'Editar operación' : 'Registrar operación'}</h3>
          <p className="ce-panel__sub">Anota cada operación por separado: el día se suma solo.</p>
        </div>
      </div>

      {opsUnavailable && (
        <div className="ce-error" role="alert">
          Para registrar varias operaciones por día falta correr el archivo <code>0004_operations_and_fixed_goal.sql</code> en
          Supabase. Mientras tanto ves tus registros anteriores.
        </div>
      )}

      {!planStarted ? (
        <p className="ce-panel__sub">Tu plan empieza el {longDate(plan.start_date)}. Desde ese día podrás anotar tus operaciones.</p>
      ) : (
        <form onSubmit={submit}>
          <div className="ce-row ce-row--date">
            <div className="ce-field">
              <span className="ce-field__label">Fecha</span>
              <DatePicker
                value={date}
                onChange={setDate}
                min={plan.start_date}
                max={maxISO}
                ariaLabel="Fecha de la operación"
                triggerClassName="ce-date__trigger"
                rangeStart={plan.start_date}
                rangeEnd={plan.end_date}
              />
            </div>
            <div className="ce-field">
              <label className="ce-field__label" htmlFor="ce-hora">Hora</label>
              <input id="ce-hora" className="ce-input ce-input--time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
            </div>
          </div>

          {selected && selected.target > 0 && (
            <div className={`ce-daybar${selected.met ? ' is-met' : ''}`} aria-live="polite">
              <div className="ce-daybar__row">
                <span>Meta de ese día <strong>{money(selected.target)}</strong></span>
                <span>
                  {selected.met
                    ? <><Icon name="check" size={13} /> Cumplida{selected.extra > 0 ? `, +${money(selected.extra)}` : ''}</>
                    : `Faltan ${money(selected.remaining)}`}
                </span>
              </div>
              <span className="ce-daybar__track"><span style={{ width: `${Math.min(100, selected.ratio * 100)}%` }} /></span>
              <span className="ce-daybar__meta">
                Llevas {money(selected.made)} en {selected.count} {selected.count === 1 ? 'operación' : 'operaciones'}
              </span>
            </div>
          )}

          <div className="ce-outcome" role="group" aria-label="Tipo de resultado">
            <button type="button" className="ce-outcome__btn ce-outcome__btn--up" aria-pressed={!isLoss} onClick={() => setIsLoss(false)}>
              <Icon name="trending-up" size={15} /> Gané
            </button>
            <button type="button" className="ce-outcome__btn ce-outcome__btn--down" aria-pressed={isLoss} onClick={() => setIsLoss(true)}>
              <Icon name="trending-down" size={15} /> Perdí
            </button>
          </div>

          <div className="ce-field">
            <label className="ce-field__label" htmlFor="ce-monto">Monto de la operación</label>
            <input id="ce-monto" className="ce-input ce-input--big" type="number" inputMode="decimal" step={0.01} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            {selected && !selected.met && !editing && (
              <button type="button" className="ce-fill" onClick={() => { setIsLoss(false); setAmount(String(selected.remaining)); }}>
                <Icon name="target" size={13} /> Completar la meta del día: +{money(selected.remaining)}
              </button>
            )}
          </div>

          <div className="ce-field">
            <label className="ce-field__label" htmlFor="ce-nota">Nota (opcional)</label>
            <input id="ce-nota" className="ce-input" value={note} maxLength={280} onChange={(e) => setNote(e.target.value)} placeholder="Activo, estrategia, qué hiciste bien o mal" />
          </div>

          {valid && selected && selected.target > 0 && (
            <p className="ce-preview" aria-live="polite">
              Con esta operación ese día sumarías <strong>{money(madeWithout + signed)}</strong> de {money(selected.target)}
              {madeWithout + signed + 0.005 >= selected.target
                ? <>: <span className="ce-pos">meta cumplida{madeWithout + signed - selected.target > 0.005 ? `, ${money(madeWithout + signed - selected.target)} de más` : ''}</span>.</>
                : <>: te faltarían {money(selected.target - madeWithout - signed)}.</>}
            </p>
          )}

          <div className={editing ? 'ce-form-actions' : undefined}>
            <button type="submit" className="ce-btn ce-btn--primary ce-btn--block" disabled={saving || opsUnavailable}>
              {saving ? 'Guardando...' : editing ? 'Actualizar operación' : 'Guardar operación'}
            </button>
            {editing && (
              <button type="button" className="ce-btn ce-btn--ghost ce-btn--block" onClick={resetForm}>Cancelar</button>
            )}
          </div>
        </form>
      )}

      <div className="ce-history">
        <div className="ce-history__head">
          <h4 className="ce-history__title">Historial de operaciones</h4>
          <span className="ce-history__count">{operations.length}</span>
        </div>
        {groups.length === 0 ? (
          <p className="ce-panel__sub">Todavía no registras operaciones. Cada una aparecerá aquí con su fecha y hora.</p>
        ) : (
          <div className="ce-ops" tabIndex={0} aria-label="Historial de operaciones, desplázate para ver más">
            {groups.map((g) => {
              const p = dayOf(g.date);
              return (
                <section key={g.date} className="ce-ops__day" aria-label={longDate(g.date)}>
                  <header className="ce-ops__dayhead">
                    <span className="ce-ops__date">
                      {longDate(g.date)}
                      {g.date === today && <em>Hoy</em>}
                    </span>
                    <span className={`ce-ops__total ${g.total >= 0 ? 'ce-pos' : 'ce-neg'}`}>{signedMoney(g.total)}</span>
                    {p && p.target > 0 && (
                      <span className={`ce-ops__status${p.met ? ' is-met' : ''}`}>
                        {p.met ? <><Icon name="check" size={11} /> Meta {money(p.target)}</> : `Faltan ${money(p.remaining)} de ${money(p.target)}`}
                      </span>
                    )}
                  </header>
                  <ul>
                    {g.ops.map(({ op, running }) => (
                      <li key={op.id} className={editing?.id === op.id ? 'is-editing' : undefined}>
                        <span className="ce-ops__time">{clockLabel(op.op_time)}</span>
                        <span className="ce-ops__body">
                          <span className={op.amount >= 0 ? 'ce-pos' : 'ce-neg'}>{signedMoney(op.amount)}</span>
                          <small>{op.note ? `${op.note} · ` : ''}acumulado {signedMoney(running)}</small>
                        </span>
                        {!opsUnavailable && (
                          <span className="ce-ops__actions">
                            <button type="button" className="ce-icon-btn" aria-label={`Editar operación de las ${clockLabel(op.op_time)}`} onClick={() => startEdit(op)}>
                              <Icon name="edit" size={14} />
                            </button>
                            <button type="button" className="ce-icon-btn" aria-label={`Borrar operación de las ${clockLabel(op.op_time)}`} onClick={() => removeOp(op)}>
                              <Icon name="trash" size={14} />
                            </button>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>
      {dialog}
    </section>
  );
}
