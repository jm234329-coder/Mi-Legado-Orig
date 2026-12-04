import type { SimDay } from './simulateTiered';

interface Props {
  days: SimDay[];
}

export function SimulationTable({ days }: Props) {
  return (
    <div className="evo2-table-wrap">
      <table className="evo2-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Día</th>
            <th>Saldo</th>
            <th>Ganancia del día</th>
            <th>Tramo activo</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{d.date}</td>
              <td>{d.day}</td>
              <td>${d.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              <td>${d.dailyGain.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              <td>${d.tierBase.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
