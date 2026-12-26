import { useState } from 'react';
import { jd, niceScale, fmtWeek } from '../utils/format.js';

// Planned cost per week as columns, with that week's budget as a marker line.
export default function SpendingChart({ weeks }) {
  const [active, setActive] = useState(null);
  const { max, ticks } = niceScale(Math.max(...weeks.flatMap((w) => [w.planned, w.budget])));
  const height = (v) => (v / max) * 100 + '%';

  return (
    <figure className="spend-chart">
      <figcaption className="legend">
        <span><i className="key-bar" />Planned cost</span>
        <span><i className="key-line" />Budget</span>
      </figcaption>
      <div className="spend-plot">
        {ticks.map((t) => <div key={t} className="spend-grid" style={{ bottom: height(t) }}><span>{t}</span></div>)}
        <div className="spend-cols">
          {weeks.map((w, i) => (
            <button
              type="button"
              key={w.week}
              className="spend-col"
              aria-label={'Week of ' + fmtWeek(w.week) + ': ' + (w.plans ? 'planned ' + jd(w.planned) + ', budget ' + jd(w.budget) : 'no plans')}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              {w.plans > 0 && <span className="spend-bar" style={{ height: height(w.planned) }} />}
              {w.plans > 0 && <span className="spend-budget" style={{ bottom: height(w.budget) }} />}
              {active === i && (
                <span className={'spend-tip' + (i < weeks.length / 2 ? '' : ' tip-left')} role="presentation">
                  <span className="muted">Week of {fmtWeek(w.week)}</span>
                  {w.plans > 0 ? (
                    <>
                      <span><i className="key-bar" /><strong>{jd(w.planned)}</strong> planned</span>
                      <span><i className="key-line" /><strong>{jd(w.budget)}</strong> budget</span>
                      <span className="muted">{w.plans} {w.plans === 1 ? 'plan' : 'plans'}</span>
                    </>
                  ) : <span>No plans</span>}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="spend-labels" aria-hidden="true">{weeks.map((w) => <span key={w.week}>{fmtWeek(w.week)}</span>)}</div>
    </figure>
  );
}
