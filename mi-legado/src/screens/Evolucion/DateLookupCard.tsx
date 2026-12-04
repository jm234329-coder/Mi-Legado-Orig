import { useEffect, useRef, useState } from 'react';
import { Calendar } from 'react-date-range';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { SimDay } from './simulateTiered';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  days: SimDay[];
  startDate: Date;
  endDate: Date;
}

export function DateLookupCard({ days, startDate, endDate }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Date | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const selectedISO = selected ? format(selected, 'yyyy-MM-dd') : null;
  const match = selectedISO ? days.find((d) => d.date === selectedISO) : null;

  return (
    <div className="evo2-card">
      <div className="evo2-card__head">
        <div>
          <div className="evo2-card__title">Consultar una fecha</div>
          <div className="evo2-card__sub">Mirá tu saldo proyectado sin perder la vista general</div>
        </div>
      </div>

      <div className="evo2-daterange" ref={wrapRef}>
        <button type="button" className="evo2-daterange__trigger" onClick={() => setOpen((v) => !v)}>
          <span>{selected ? format(selected, "d 'de' MMMM yyyy", { locale: es }) : 'Elegí una fecha del plan'}</span>
          <Icon name="compass" size={15} />
        </button>

        {open && (
          <div className="evo2-daterange__popover">
            <Calendar
              date={selected ?? startDate}
              onChange={(d) => { setSelected(d); setOpen(false); }}
              minDate={startDate}
              maxDate={endDate}
              locale={es}
              color="#C9DA3A"
            />
          </div>
        )}
      </div>

      {match && (
        <div className="evo2-lookup__result">
          <div>
            <div className="evo2-stat__label">Saldo proyectado</div>
            <div className="evo2-stat__val evo2-stat__val--accent">${match.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
          <div>
            <div className="evo2-stat__label">Ganancia diaria vigente</div>
            <div className="evo2-stat__val">${match.dailyGain.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
          <div>
            <div className="evo2-stat__label">Días transcurridos</div>
            <div className="evo2-stat__val">{match.day}</div>
          </div>
          <div>
            <div className="evo2-stat__label">Días restantes</div>
            <div className="evo2-stat__val">{days.length - match.day}</div>
          </div>
        </div>
      )}
    </div>
  );
}
