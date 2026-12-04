import { useEffect, useRef, useState } from 'react';
import { Calendar } from 'react-date-range';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useEvolutionPlanStore, type EvolutionRecord } from '../../store/useEvolutionPlanStore';
import { Icon } from '../../components/Icon/Icon';
import { useNotifications } from '../../components/Notifications/NotificationsProvider';

interface Props {
  startDate: Date;
  endDate: Date;
  records: EvolutionRecord[];
}

export function DailyRecordForm({ startDate, endDate, records }: Props) {
  const upsertRecord = useEvolutionPlanStore((s) => s.upsertRecord);
  const deleteRecord = useEvolutionPlanStore((s) => s.deleteRecord);
  const notify = useNotifications();

  const today = new Date();
  const maxDate = today < endDate ? today : endDate;
  const planStarted = startDate <= maxDate;

  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Date>(maxDate);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const dateISO = format(date, 'yyyy-MM-dd');
  const existing = records.find((r) => r.record_date === dateISO);

  useEffect(() => {
    setAmount(existing ? String(existing.amount) : '');
    setNote(existing?.note ?? '');
  }, [dateISO]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    const num = parseFloat(amount);
    if (isNaN(num) || num === 0) { notify('warning', 'Registro', 'Ingresá un monto distinto de cero (puede ser negativo).'); return; }
    setSaving(true);
    const { error } = await upsertRecord(dateISO, num, note.trim() || null);
    setSaving(false);
    if (error) { notify('warning', 'Registro', error); return; }
    notify('check', 'Registrado', `${num >= 0 ? '+' : ''}$${num.toFixed(2)} el ${dateISO}`);
  };

  const editRow = (r: EvolutionRecord) => {
    setDate(parseISO(r.record_date));
  };

  const removeRow = async (r: EvolutionRecord) => {
    await deleteRecord(r.record_date);
    notify('check', 'Eliminado', `Registro del ${r.record_date} eliminado`);
  };

  return (
    <div className="evo2-card">
      <div className="evo2-card__head">
        <div>
          <div className="evo2-card__title">Registrar avance real</div>
          <div className="evo2-card__sub">Ganancia o pérdida real del día — podés editar días pasados</div>
        </div>
      </div>

      {!planStarted ? (
        <div className="evo2-hint">
          Tu plan empieza el {format(startDate, "d 'de' MMMM yyyy", { locale: es })}. Vas a poder registrar tu avance
          real a partir de ese día.
        </div>
      ) : (
        <>
          <div className="evo2-field">
            <label className="evo2-field__label">Fecha</label>
            <div className="evo2-daterange" ref={wrapRef}>
              <button type="button" className="evo2-daterange__trigger" onClick={() => setOpen((v) => !v)}>
                <span>{format(date, "d 'de' MMMM yyyy", { locale: es })}</span>
                <Icon name="compass" size={15} />
              </button>
              {open && (
                <div className="evo2-daterange__popover">
                  <Calendar
                    date={date}
                    onChange={(d) => { setDate(d); setOpen(false); }}
                    minDate={startDate}
                    maxDate={maxDate}
                    locale={es}
                    color="#C9DA3A"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="evo2-field__row">
            <div className="evo2-field">
              <label className="evo2-field__label">Resultado del día (USD)</label>
              <input className="evo2-input" type="number" step={0.01} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Ej. 24.50 o -12.00" />
            </div>
            <div className="evo2-field">
              <label className="evo2-field__label">Nota (opcional)</label>
              <input className="evo2-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opcional" />
            </div>
          </div>

          <button className="evo2-btn evo2-btn--primary evo2-btn--block" onClick={submit} disabled={saving}>
            {saving ? 'Guardando...' : existing ? 'Actualizar registro' : 'Guardar registro'}
          </button>
        </>
      )}

      {records.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div className="evo2-field__label" style={{ marginBottom: 8 }}>Historial ({records.length})</div>
          {[...records].reverse().slice(0, 8).map((r) => (
            <div className="evo2-record-row" key={r.id}>
              <span>{r.record_date}</span>
              <span className={r.amount >= 0 ? 'evo2-record-row__amount--pos' : 'evo2-record-row__amount--neg'}>
                {r.amount >= 0 ? '+' : ''}${r.amount.toFixed(2)}
              </span>
              <span style={{ display: 'flex', gap: 6 }}>
                <button className="evo2-btn evo2-btn--ghost evo2-btn--sm" onClick={() => editRow(r)}><Icon name="settings" size={12} /></button>
                <button className="evo2-btn evo2-btn--ghost evo2-btn--sm" onClick={() => removeRow(r)}><Icon name="x" size={12} /></button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
