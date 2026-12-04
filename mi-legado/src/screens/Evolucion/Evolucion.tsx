import { useEffect } from 'react';
import { useEvolutionPlanStore } from '../../store/useEvolutionPlanStore';
import { PlanForm } from './PlanForm';
import { TrazaTuMeta } from './TrazaTuMeta';
import './evolucion2.css';

export function Evolucion() {
  const plan = useEvolutionPlanStore((s) => s.plan);
  const records = useEvolutionPlanStore((s) => s.records);
  const initialized = useEvolutionPlanStore((s) => s.initialized);
  const loadPlan = useEvolutionPlanStore((s) => s.loadPlan);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  if (!initialized) {
    return (
      <div className="evo2">
        <div className="evo2-shell" style={{ textAlign: 'center', padding: '60px 0', color: 'var(--evo2-text-dim)' }}>
          Cargando tu plan...
        </div>
      </div>
    );
  }

  return (
    <div className="evo2">
      {plan ? <TrazaTuMeta plan={plan} records={records} /> : <PlanForm />}
    </div>
  );
}
