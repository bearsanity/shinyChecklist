import type { ReactNode } from 'react';
import { useT } from '../i18n';
import type { ViewStats } from '../lib/stats';

const fmt = (n: number) => `${n.toFixed(1)}%`;

export function Header({ stats, actions }: { stats: ViewStats | null; actions?: ReactNode }) {
  const t = useT();
  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-star" aria-hidden="true">
          ★
        </span>
        <h1>{t('app.title')}</h1>
      </div>
      {stats && (
        <dl className="stats" aria-live="polite">
          <div>
            <dt>{t('stats.caught')}</dt>
            <dd>
              {stats.caught}/{stats.total} <span className="pct">{fmt(stats.caughtPct)}</span>
            </dd>
          </div>
          <div>
            <dt>{t('stats.lucky')}</dt>
            <dd>
              {stats.lucky}/{stats.total} <span className="pct">{fmt(stats.luckyPct)}</span>
            </dd>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label={t('stats.caught')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(stats.caughtPct)}
          >
            <span className="progress-caught" style={{ width: `${stats.caughtPct}%` }} />
            <span className="progress-lucky" style={{ width: `${stats.luckyPct}%` }} />
          </div>
        </dl>
      )}
      <div className="header-actions">{actions}</div>
    </header>
  );
}
