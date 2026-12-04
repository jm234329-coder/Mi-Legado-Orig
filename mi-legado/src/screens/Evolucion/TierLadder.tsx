import type { TierStep } from './planMath';
import { money, shortDate } from './planMath';

interface Props {
  steps: TierStep[];
  currentDay?: number;
}

/** Cada peldaño es un tramo: mientras dura, se gana lo mismo cada día. */
export function TierLadder({ steps, currentDay }: Props) {
  const maxGain = steps.length ? steps[steps.length - 1].gain : 1;
  return (
    <ol className="ce-ladder" tabIndex={0} aria-label="Tramos del plan">
      {steps.map((s) => {
        const current = currentDay !== undefined && currentDay >= s.fromDay && currentDay <= s.toDay;
        return (
          <li key={s.fromDay} className={current ? 'ce-step ce-step--current' : 'ce-step'}>
            <div className="ce-step__bar" style={{ height: `${18 + (s.gain / maxGain) * 82}px` }} />
            <strong>+{money(s.gain)}</strong>
            <span>al día</span>
            <span className="ce-step__when">desde {shortDate(s.fromDate)}</span>
            <span className="ce-step__when">tramo {money(s.tier)}</span>
          </li>
        );
      })}
    </ol>
  );
}
