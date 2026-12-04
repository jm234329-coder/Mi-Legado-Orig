import { useEffect, useRef, useState } from 'react';
import { DateRange, type RangeKeyDict } from 'react-date-range';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  startDate: Date;
  endDate: Date;
  onConfirm: (startDate: Date, endDate: Date) => void;
  minDate?: Date;
}

export function DateRangeCalendar({ startDate, endDate, onConfirm, minDate }: Props) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState({ startDate, endDate, key: 'selection' });
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRange({ startDate, endDate, key: 'selection' });
  }, [startDate, endDate]);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const handleChange = (item: RangeKeyDict) => {
    const sel = item.selection;
    setRange({ startDate: sel.startDate ?? startDate, endDate: sel.endDate ?? endDate, key: 'selection' });
  };

  const confirm = () => {
    onConfirm(range.startDate, range.endDate);
    setOpen(false);
  };

  const totalDays = Math.round((range.endDate.getTime() - range.startDate.getTime()) / 86400000) + 1;

  return (
    <div className="evo2-daterange" ref={wrapRef}>
      <button type="button" className="evo2-daterange__trigger" onClick={() => setOpen((v) => !v)}>
        <span>
          {format(startDate, "d 'de' MMM yyyy", { locale: es })} — {format(endDate, "d 'de' MMM yyyy", { locale: es })}
        </span>
        <Icon name="compass" size={15} />
      </button>

      {open && (
        <div className="evo2-daterange__popover">
          <DateRange
            ranges={[range]}
            onChange={handleChange}
            months={2}
            direction="horizontal"
            moveRangeOnFirstSelection={false}
            minDate={minDate}
            locale={es}
            rangeColors={['#C9DA3A']}
            showDateDisplay={false}
          />
          <div className="evo2-daterange__footer">
            <span className="evo2-hint" style={{ marginRight: 'auto', alignSelf: 'center' }}>
              {totalDays} día{totalDays !== 1 ? 's' : ''} seleccionados
            </span>
            <button type="button" className="evo2-btn evo2-btn--ghost evo2-btn--sm" onClick={() => setOpen(false)}>Cancelar</button>
            <button type="button" className="evo2-btn evo2-btn--primary evo2-btn--sm" onClick={confirm}>Confirmar rango</button>
          </div>
        </div>
      )}
    </div>
  );
}
