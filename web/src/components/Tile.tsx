import { memo, useState, type KeyboardEvent } from 'react';
import { shinyImageUrl, type ShinyItem } from '@shiny/shared';
import type { TFunc } from '../i18n';
import { parseTileStyle } from '../lib/tileStyle';

export function displayName(item: ShinyItem): string {
  return item.names.en || `#${item.dex}`;
}

interface TileProps {
  item: ShinyItem;
  status: number;
  showName: boolean;
  showSuffix: boolean;
  /** true until the collection is loaded: editing before that would overwrite saved data */
  disabled: boolean;
  onChange: (pid: string, status: number) => void;
  t: TFunc;
}

/** One shiny. Click / Enter / Space cycles 0→1→2→3→0; digit keys 0–3 set a status directly. */
export const Tile = memo(function Tile({ item, status, showName, showSuffix, disabled, onChange, t }: TileProps) {
  const [broken, setBroken] = useState(false);
  const name = displayName(item);
  const suffix = item.suffix?.replace(/\n/g, ' ');
  const statusLabel = t(`status.${status}` as 'status.0');
  const label = t('tile.label', { name, dex: item.dex, suffix: suffix ? ` (${suffix})` : '', status: statusLabel });

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (/^[0-3]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onChange(item.pid, Number(e.key));
    }
  };

  return (
    <button
      type="button"
      className={`tile status-${status}`}
      data-pid={item.pid}
      disabled={disabled}
      aria-label={label}
      title={`#${item.dex} ${name}${suffix ? ` · ${suffix}` : ''}${item.debut ? `\n@${item.debut}` : ''}`}
      onClick={() => onChange(item.pid, (status + 1) % 4)}
      onKeyDown={onKeyDown}
    >
      <span className="tile-img" style={parseTileStyle(item.style)} aria-hidden="true">
        {broken ? (
          <span className="tile-broken">{item.pid}</span>
        ) : (
          <img
            src={shinyImageUrl(item.pid, item.src)}
            alt=""
            width={96}
            height={96}
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
          />
        )}
      </span>
      <span className="tile-caption" aria-hidden="true">
        {showName && <span className="tile-name">{name}</span>}
        {showSuffix && item.suffix && <span className="tile-suffix">{item.suffix}</span>}
      </span>
      <span className="tile-dex" aria-hidden="true">
        #{item.dex}
      </span>
      {status > 0 && (
        <span className="tile-badge" aria-hidden="true">
          {['', '◐', '●', '✚'][status]}
        </span>
      )}
    </button>
  );
});
