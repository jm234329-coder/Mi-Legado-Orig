import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useEvolutionPlanStore, type EvolutionGoal, type EvolutionPlan, type EvolutionRecord } from '../../store/useEvolutionPlanStore';
import { useAppStore } from '../../store/useAppStore';
import { useNotifications } from '../../components/Notifications/NotificationsProvider';
import { Icon, type IconName } from '../../components/Icon/Icon';
import { GOAL_MAX_BALANCE, balanceOn, monthlyRows, projectGoal, realSeries, type GoalGrowth, type GoalMode, type GoalParams } from './goalMath';
import { longDate, money, todayISO } from './planMath';
import { GoalChart, GoalDayTable, GoalLevels, GoalMonths } from './GoalSections';
import { DatePicker } from './DatePicker';
import { useConfirm } from './useConfirm';

interface FormState {
  capital: string;
  mode: GoalMode;
  growth: GoalGrowth;
  pct: string;
  amount: string;
  block: string;
  start: string;
  end: string;
}

const plain = (n: number) => String(+n.toFixed(2));

function formFrom(plan: EvolutionPlan, goal: EvolutionGoal | null): FormState {
  const pct = goal?.daily_pct ?? plan.daily_pct;
  // Monto fijo sugerido: lo que el plan gana el primer día.
  const amount = goal?.daily_amount ?? plan.initial_capital * (plan.daily_pct / 100);
  return {
    capital: plain(plan.initial_capital),
    mode: goal?.goal_mode ?? 'pct',
    growth: goal?.growth ?? 'blocks',
    pct: plain(pct),
    amount: plain(amount),
    block: goal ? plain(goal.block_size) : '100',
    start: goal?.start_date ?? plan.start_date,
    end: goal?.end_date ?? plan.end_date,
  };
}

const num = (s: string) => parseFloat(s.replace(/,/g, '.'));
// Solo cuenta el valor del modo elegido: cambiar el otro no es un cambio de la meta.
const canonical = (f: FormState) => ({
  ...f,
  pct: f.mode === 'pct' ? f.pct : '',
  amount: f.mode === 'fixed' ? f.amount : '',
  growth: f.mode === 'pct' ? f.growth : 'blocks',
});
const sameForm = (a: FormState, b: FormState) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const cents = (n: number) => Math.round(n * 100);

function validate(f: FormState): { params: GoalParams | null; error: string | null } {
  const capital = num(f.capital);
  const pct = num(f.pct);
  const amount = num(f.amount);
  const block = num(f.block);
  if (!(capital > 0)) return { params: null, error: 'Escribe un capital inicial mayor que cero.' };
  if (f.mode === 'pct' && !(pct > 0 && pct <= 100)) return { params: null, error: 'Escribe un porcentaje diario entre 0.01 y 100.' };
  if (f.mode === 'fixed' && !(amount > 0 && amount <= GOAL_MAX_BALANCE)) return { params: null, error: 'Escribe un monto diario mayor que cero.' };
  if (!(block > 0)) return { params: null, error: 'El bloque de recálculo debe ser mayor que cero.' };
  if (!f.start || !f.end) return { params: null, error: 'Elige la fecha de inicio y la fecha final.' };
  if (f.end <= f.start) return { params: null, error: 'La fecha final debe ser posterior a la de inicio.' };
  return {
    params: {
      capital, mode: f.mode, growth: f.mode === 'pct' ? f.growth : 'blocks', pct: f.mode === 'pct' ? pct : 0, amount: f.mode === 'fixed' ? amount : 0,
      block, start: f.start, end: f.end, countStartDay: true, skipWeekends: false,
    },
    error: null,
  };
}

const monthLabel = (key: string) => {
  const s = format(parseISO(`${key}-01`), "MMMM 'de' yyyy", { locale: es });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

interface Props {
  plan: EvolutionPlan;
  records: EvolutionRecord[];
  onClose: () => void;
}

export function TrazaTuMetaModal({ plan, records, onClose }: Props) {
  const goal = useEvolutionPlanStore((s) => s.goal);
  const goalUnavailable = useEvolutionPlanStore((s) => s.goalUnavailable);
  const saveGoal = useEvolutionPlanStore((s) => s.saveGoal);
  const deleteGoal = useEvolutionPlanStore((s) => s.deleteGoal);
  const mode = useAppStore((s) => s.goalTheme);
  const setMode = useAppStore((s) => s.setGoalTheme);
  const notify = useNotifications();
  const { confirm, dialog, isOpen: confirming } = useConfirm();

  const baseline = useMemo(() => formFrom(plan, goal), [plan, goal]);
  const [form, setForm] = useState<FormState>(baseline);
  const [saving, setSaving] = useState(false);
  const [lookup, setLookup] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const today = todayISO();

  const set = (key: Exclude<keyof FormState, 'mode' | 'growth'>, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const setGoalMode = (m: GoalMode) => setForm((f) => ({ ...f, mode: m }));
  const setGrowth = (g: GoalGrowth) => setForm((f) => ({ ...f, growth: g }));
  const compound = form.mode === 'pct' && form.growth === 'compound';

  const { params, error: formError } = validate(form);
  const result = useMemo(() => (params ? projectGoal(params) : null), [JSON.stringify(params)]); // eslint-disable-line react-hooks/exhaustive-deps
  const error =
    formError ??
    (result && !result.days.length ? 'Ese rango no tiene días de profit.' : null) ??
    (result?.truncated ? 'La proyección supera 1 billón de dólares o 10 años. Baja el porcentaje o acorta el rango.' : null);
  const ready = !error && result && result.days.length > 0;

  // Otro capital = simulación: se calcula, pero no se guarda ni se compara con tu saldo real.
  const capital = params?.capital ?? plan.initial_capital;
  const simulating = !!params && cents(params.capital) !== cents(plan.initial_capital);
  const dirty = !sameForm(form, baseline);
  const canSave = !error && !simulating && !goalUnavailable && (dirty || !goal);

  const realAll = useMemo(() => realSeries(records, plan.initial_capital), [records, plan.initial_capital]);
  const real = simulating ? { current: capital, byDate: new Map<string, number>() } : realAll;
  const months = useMemo(() => (ready ? monthlyRows(result.days, capital, monthLabel) : []), [ready, result, capital]);

  const first = ready ? result.days[0].date : form.start;
  const last = ready ? result.days[result.days.length - 1].date : form.end;
  const lookupDate = lookup && lookup >= first && lookup <= last ? lookup : today >= first && today <= last ? today : first;
  const looked = ready ? balanceOn(result.days, lookupDate, capital) : null;

  const close = async () => {
    if (dirty && !simulating && !error) {
      const leave = await confirm({
        title: 'Tienes cambios sin guardar',
        message: 'Si cierras ahora, esta versión de tu meta se pierde. La meta guardada no cambia.',
        confirmLabel: 'Salir sin guardar',
        cancelLabel: 'Seguir editando',
        tone: 'danger',
        mode,
      });
      if (!leave) return;
    }
    onClose();
  };

  // La página de atrás no se desplaza y el foco vuelve a donde estaba.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !confirming) void close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const save = async () => {
    if (!params || !canSave) return;
    setSaving(true);
    const { error: saveError } = await saveGoal({
      goal_mode: params.mode,
      growth: params.growth,
      daily_pct: params.mode === 'pct' ? params.pct : null,
      daily_amount: params.mode === 'fixed' ? params.amount : null,
      block_size: params.block, start_date: params.start, end_date: params.end,
      count_start_day: true, skip_weekends: false,
    });
    setSaving(false);
    if (saveError) { notify('warning', 'Traza tu Meta', saveError); return; }
    notify('check', 'Meta guardada', 'Ya la ves en tu Centro de Evolución.');
  };

  const remove = async () => {
    const ok = await confirm({
      title: '¿Eliminar tu meta?',
      message: 'Dejará de mostrarse en tu Centro de Evolución. Tu plan y tus registros no se tocan.',
      confirmLabel: 'Eliminar meta',
      tone: 'danger',
      mode,
    });
    if (!ok) return;
    const { error: delError } = await deleteGoal();
    if (delError) { notify('warning', 'Traza tu Meta', delError); return; }
    notify('check', 'Meta eliminada', 'Puedes trazar otra cuando quieras.');
  };

  const stats: { icon: IconName; value: string; label: string }[] = ready
    ? [
        { icon: 'flag', value: money(result.final), label: 'Capital final proyectado' },
        { icon: 'trending-up', value: `+${money(result.totalGain)}`, label: 'Ganancia total' },
        { icon: 'calendar', value: `${result.days.length} días`, label: `Duración, unos ${(result.days.length / 30.44).toFixed(1)} meses` },
        { icon: 'ladder', value: result.levels.toLocaleString('en-US'), label: `Niveles de ${money(params!.block).replace('.00', '')} alcanzados` },
      ]
    : [];

  const status = simulating
    ? { cls: ' tm-status--info', icon: 'info' as IconName, text: 'Simulación: no se puede guardar con este capital' }
    : goal && !dirty
      ? { cls: ' tm-status--ok', icon: 'check-circle' as IconName, text: 'Meta guardada, visible en tu Centro de Evolución' }
      : dirty
        ? { cls: '', icon: null, text: 'Tienes cambios sin guardar' }
        : { cls: '', icon: null, text: 'Configura tu meta y presiona Guardar para activarla' };

  return createPortal(
    <div className="tm-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) void close(); }}>
      <div className="tm" data-mode={mode} role="dialog" aria-modal="true" aria-labelledby="tm-title" ref={dialogRef} tabIndex={-1}>
        <div className="tm__tools">
          <button
            type="button"
            className="tm-iconbtn"
            onClick={() => setMode(mode === 'light' ? 'dark' : 'light')}
            aria-label={mode === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'}
            title={mode === 'light' ? 'Tema oscuro' : 'Tema claro'}
          >
            <Icon name={mode === 'light' ? 'moon' : 'sun'} size={17} />
          </button>
          <button type="button" className="tm-iconbtn" onClick={() => void close()} aria-label="Cerrar Traza tu Meta">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="tm__inner">
          <header className="tm-head">
            <span className="tm-pill"><Icon name="bar-chart" size={13} /> Proyecto de crecimiento</span>
            <h2 id="tm-title" className="tm-title">Traza tu <span>Meta</span></h2>
            <p className="tm-lead">Proyecta el crecimiento de tu capital y conviértelo en niveles a desbloquear, igual que tu progreso de guerrero.</p>
          </header>

          <section className="tm-card tm-form" aria-label="Datos de la meta">
            <div className="tm-form__grid">
              <div className="tm-field">
                <label className="tm-label" htmlFor="tm-capital">Capital inicial</label>
                <span className={`tm-input${simulating ? ' tm-input--info' : ''}`}>
                  <span className="tm-input__fix">$</span>
                  <input id="tm-capital" inputMode="decimal" value={form.capital} onChange={(e) => set('capital', e.target.value)} aria-describedby="tm-capital-hint" />
                </span>
                <span className="tm-hint" id="tm-capital-hint">Tu plan: {money(plan.initial_capital)}</span>
              </div>
              <div className="tm-field">
                <label className="tm-label" htmlFor="tm-rate">Meta diaria</label>
                <span className="tm-input tm-input--rate">
                  {form.mode === 'fixed' && <span className="tm-input__fix">$</span>}
                  <input
                    id="tm-rate"
                    inputMode="decimal"
                    value={form.mode === 'pct' ? form.pct : form.amount}
                    onChange={(e) => set(form.mode === 'pct' ? 'pct' : 'amount', e.target.value)}
                    aria-describedby="tm-rate-hint"
                  />
                  <span className="tm-mode" role="group" aria-label="Tipo de meta diaria">
                    <button type="button" aria-pressed={form.mode === 'pct'} onClick={() => setGoalMode('pct')} aria-label="Porcentaje">%</button>
                    <button type="button" aria-pressed={form.mode === 'fixed'} onClick={() => setGoalMode('fixed')} aria-label="Monto fijo en dólares">$</button>
                  </span>
                </span>
                <span className="tm-hint" id="tm-rate-hint">
                  {form.mode === 'pct' ? 'Porcentaje de tu base cada día' : 'La misma cantidad todos los días'}
                </span>
              </div>
              <div className="tm-field">
                <span className="tm-label" id="tm-start-label">Fecha de inicio</span>
                <DatePicker value={form.start || null} onChange={(v) => set('start', v)} ariaLabel="Fecha de inicio" triggerClassName="tm-input tm-input--date" rangeStart={form.start} rangeEnd={form.end} />
              </div>
              <div className="tm-field">
                <span className="tm-label">Fecha final</span>
                <DatePicker value={form.end || null} onChange={(v) => set('end', v)} min={form.start || undefined} ariaLabel="Fecha final" triggerClassName="tm-input tm-input--date" rangeStart={form.start} rangeEnd={form.end} align="end" />
              </div>
            </div>

            <div className="tm-block">
              {form.mode === 'pct' && (
                <div className="tm-growth">
                <div className="tm-growth__track" role="group" aria-label="Cómo crece tu meta">
                  <button type="button" aria-pressed={form.growth === 'blocks'} onClick={() => setGrowth('blocks')}>
                    <Icon name="ladder" size={14} /> Por bloques de {money(num(form.block) > 0 ? num(form.block) : 100).replace('.00', '')}
                  </button>
                  <button type="button" aria-pressed={form.growth === 'compound'} onClick={() => setGrowth('compound')}>
                    <Icon name="trending-up" size={14} /> Compuesto diario
                  </button>
                </div>
                </div>
              )}
              <span className="tm-block__icon" aria-hidden="true"><Icon name="ladder" size={18} /></span>
              <label htmlFor="tm-block" className="tm-block__label">{form.mode === 'pct' && !compound ? 'La base sube cada' : 'Un nivel cada'}</label>
              <span className="tm-input tm-input--block">
                <span className="tm-input__fix">$</span>
                <input id="tm-block" inputMode="decimal" value={form.block} onChange={(e) => set('block', e.target.value)} aria-describedby="tm-block-hint" />
              </span>
              <span className="tm-block__label">de ganancia</span>
              <p className="tm-block__hint" id="tm-block-hint">
                {form.mode === 'fixed'
                  ? 'Con monto fijo tu ganancia diaria no cambia: cada bloque que completas cuenta como un nivel desbloqueado.'
                  : compound
                    ? 'Interés compuesto: cada día ganas el porcentaje sobre todo tu saldo del día anterior. Crece mucho más rápido; cada bloque cuenta como un nivel.'
                    : 'Cada vez que lo ganado completa este bloque, tu ganancia diaria se recalcula sobre la nueva base.'}
              </p>
            </div>
          </section>

          {simulating && (
            <div className="tm-alert tm-alert--info" role="status">
              <Icon name="info" size={18} />
              <span>
                <strong>Estás simulando con {money(capital)}, pero tu plan empezó con {money(plan.initial_capital)}.</strong>
                No tienes esa cantidad en tu plan de trading, así que no puedes guardar una meta con este capital inicial.
                Úsalo para hacer cálculos aparte; para guardar tu meta, vuelve a {money(plan.initial_capital)}.
                <button type="button" className="tm-alert__action" onClick={() => set('capital', plain(plan.initial_capital))}>
                  Volver a {money(plan.initial_capital)}
                </button>
              </span>
            </div>
          )}

          <div className="tm-actions">
            <button type="button" className="tm-btn tm-btn--primary" onClick={save} disabled={saving || !canSave}>
              <Icon name="save" size={16} /> {saving ? 'Guardando...' : 'Guardar meta'}
            </button>
            {goal && (
              <button type="button" className="tm-btn tm-btn--danger" onClick={remove}>
                <Icon name="trash" size={16} /> Eliminar meta
              </button>
            )}
            <span className={`tm-status${status.cls}`} aria-live="polite">
              {status.icon ? <Icon name={status.icon} size={15} /> : <span className="tm-dot" />} {status.text}
            </span>
          </div>

          {goalUnavailable && (
            <div className="tm-alert tm-alert--danger" role="alert">
              <Icon name="info" size={18} />
              <span>
                <strong>Todavía no se pueden guardar metas.</strong>
                Falta crear la tabla de metas en Supabase con el archivo <code>0003_evolution_goals.sql</code>. Mientras
                tanto puedes calcular y explorar todo lo demás.
              </span>
            </div>
          )}

          <div className="tm-alert">
            <Icon name="warning" size={18} />
            <span>
              <strong>Esto es una proyección matemática, no una promesa de resultado real.</strong>
              Con plazos largos y porcentajes altos el capital proyectado crece muy rápido. Ningún mercado real ofrece un
              rendimiento diario sostenido y garantizado: usa esta cifra como referencia de disciplina, no como expectativa.
            </span>
          </div>

          {!ready ? (
            <div className="tm-alert tm-alert--danger" role="alert"><Icon name="warning" size={18} /><span>{error}</span></div>
          ) : (
            <>
              <section className="tm-stats" aria-label="Resumen de la proyección">
                {stats.map((s) => (
                  <div key={s.label} className="tm-stat">
                    <Icon name={s.icon} size={20} className="tm-stat__icon" />
                    <div className="tm-stat__value">{s.value}</div>
                    <div className="tm-stat__label">{s.label}</div>
                  </div>
                ))}
              </section>
              <p className="tm-subline">
                {params!.mode === 'pct' && params!.growth === 'compound' ? (
                  <>
                    Con interés compuesto, al final ganarías <strong>{money(result.finalDailyGain)}</strong> por día
                    ({params!.pct}% sobre un saldo de <strong>{money(result.final)}</strong>).
                  </>
                ) : params!.mode === 'pct' ? (
                  <>
                    Al final ganarías <strong>{money(result.finalDailyGain)}</strong> por día sobre una base de{' '}
                    <strong>{money(result.finalBase)}</strong>. La base sube {result.recalcs} {result.recalcs === 1 ? 'vez' : 'veces'}.
                  </>
                ) : (
                  <>
                    Ganas <strong>{money(params!.amount)}</strong> todos los días, sin recálculo de base: equivale a un{' '}
                    <strong>{((params!.amount / capital) * 100).toFixed(2)}%</strong> de tu capital inicial.
                  </>
                )}
              </p>

              <h3 className="tm-divider">Niveles de capital desbloqueados</h3>
              <GoalLevels days={result.days} capital={capital} block={params!.block} levels={result.levels} realBalance={real.current} />

              <GoalChart days={result.days} capital={capital} realByDate={real.byDate} today={today} selected={lookupDate} onSelect={setLookup} fixed={params!.mode === 'fixed'} />

              <h3 className="tm-divider">¿Cuánto tendré en un día específico?</h3>
              <section className="tm-card tm-lookup">
                <div className="tm-field">
                  <span className="tm-label">Elige una fecha dentro de tu meta</span>
                  <DatePicker value={lookupDate} onChange={setLookup} min={first} max={last} ariaLabel="Fecha a consultar" triggerClassName="tm-input tm-input--date" rangeStart={first} rangeEnd={last} />
                </div>
                {looked && (
                  <div className="tm-lookup__result" aria-live="polite">
                    <span className="tm-label">Capital proyectado, {longDate(lookupDate)}</span>
                    <strong className="tm-lookup__value">{money(looked.balance)}</strong>
                    <span className="tm-muted">
                      +{money(looked.balance - capital)} sobre tu capital inicial de {money(capital)}
                      {looked.day
                        ? ` · día ${looked.day.day} de ${result.days.length}, ese día ganas ${money(looked.day.gain)}${params!.mode === 'pct' ? ` sobre una base de ${money(looked.day.base)}` : ''}`
                        : ' · el primer día de profit es el siguiente'}
                    </span>
                  </div>
                )}
              </section>

              <h3 className="tm-divider">Checklist mensual de seguimiento</h3>
              <p className="tm-muted tm-center">
                {simulating
                  ? 'En una simulación no se marcan meses: tu saldo real corresponde a otro capital.'
                  : `Cada mes se marca solo cuando tu saldo real (${money(real.current)}) supera el capital de cierre.`}
              </p>
              <GoalMonths rows={months} realBalance={real.current} today={today} />

              <GoalDayTable days={result.days} today={today} kind={params!.mode === 'fixed' ? 'fixed' : params!.growth} />
            </>
          )}
        </div>
      </div>
      {dialog}
    </div>,
    document.body
  );
}
