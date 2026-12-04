const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

interface Props {
  data: number[];
  highlightIndex?: number;
}

export function WeekBarChart({ data, highlightIndex = 4 }: Props) {
  const max = Math.max(...data) || 1;
  const today = new Date().getDay();
  const todayIdx = today === 0 ? 6 : today - 1;

  return (
    <div className="wc-wrap">
      <div className="wc-grid">
        {[25, 50, 75, 100].map((v) => (
          <div className="wc-gridline" style={{ bottom: `${v}%` }} key={v}>
            <span className="wc-gridline__label">{v}%</span>
          </div>
        ))}
      </div>
      <div className="wc-bars">
        {data.map((val, i) => {
          const pct = Math.round((val / max) * 100);
          const isToday = i === todayIdx;
          const isHigh = i === highlightIndex;
          return (
            <div className="wc-col" key={i}>
              <div className="wc-val">{val}%</div>
              <div className="wc-bar-track">
                <div
                  className={'wc-bar' + (isToday ? ' wc-bar--today' : isHigh ? ' wc-bar--high' : '')}
                  style={{ '--h': `${pct}%`, animationDelay: `${i * 0.07}s` } as React.CSSProperties}
                  title={`${DAYS[i]}: ${val}%`}
                >
                  <div className="wc-bar__fill" />
                </div>
              </div>
              <div className={'wc-day' + (isToday ? ' wc-day--today' : '')}>{DAYS[i]}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
