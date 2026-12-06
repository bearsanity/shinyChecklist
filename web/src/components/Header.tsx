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
            <dt>{t('stats.seen')}</dt>
            <dd>
              {stats.seen}/{stats.total} <span className="pct">{fmt(stats.seenPct)}</span>
            </dd>
          </div>
          <div>
            <dt>{t('stats.captured')}</dt>
            <dd>
              {stats.captured}/{stats.total} <span className="pct">{fmt(stats.capturedPct)}</span>
            </dd>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label={t('stats.captured')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(stats.capturedPct)}
          >
            <span className="progress-seen" style={{ width: `${stats.seenPct}%` }} />
            <span className="progress-captured" style={{ width: `${stats.capturedPct}%` }} />
          </div>
        </dl>
      )}
      <div className="header-actions">{actions}</div>
    </header>
  );
}
