import { useState } from 'react';
import { exportCsv, exportXlsx } from './exportPlan';
import type { EvolutionPlan } from '../../store/useEvolutionPlanStore';
import type { SimDay } from './simulateTiered';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  plan: EvolutionPlan;
  days: SimDay[];
}

export function ExportButtons({ plan, days }: Props) {
  const [exporting, setExporting] = useState<'csv' | 'xlsx' | null>(null);

  const handleCsv = () => {
    setExporting('csv');
    setTimeout(() => {
      exportCsv(plan, days);
      setExporting(null);
    }, 250);
  };

  const handleXlsx = async () => {
    setExporting('xlsx');
    await exportXlsx(plan, days);
    setExporting(null);
  };

  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <button className="evo2-btn evo2-btn--ghost evo2-btn--sm" onClick={handleCsv} disabled={exporting !== null}>
        <Icon name="bar-chart" size={13} /> {exporting === 'csv' ? 'Exportando...' : 'CSV'}
      </button>
      <button className="evo2-btn evo2-btn--ghost evo2-btn--sm" onClick={handleXlsx} disabled={exporting !== null}>
        <Icon name="bar-chart" size={13} /> {exporting === 'xlsx' ? 'Exportando...' : 'Excel'}
      </button>
    </div>
  );
}
