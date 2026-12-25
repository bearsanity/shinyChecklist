import { chakra } from '@chakra-ui/react';
import { memo, useState, type KeyboardEvent } from 'react';
import { STATUS_SYMBOLS, nextStatus, shinyImageUrl, statusForKey, type ShinyItem, type Status } from '@shiny/shared';
import type { TFunc } from '../i18n';
import { parseTileStyle } from '../lib/tileStyle';
import { tileStyles } from '../theme';

export function displayName(item: ShinyItem): string {
  return item.names.en || `#${item.dex}`;
}

interface TileProps {
  item: ShinyItem;
  status: Status;
  showName: boolean;
  showSuffix: boolean;
  /** true until the collection is loaded: editing before that would overwrite saved data */
  disabled: boolean;
  onChange: (pid: string, status: number) => void;
  t: TFunc;
}

/** One shiny. Click / Enter / Space cycles none → caught → lucky; keys 0–2 set one directly. */
export const Tile = memo(function Tile({ item, status, showName, showSuffix, disabled, onChange, t }: TileProps) {
  const [broken, setBroken] = useState(false);
  const name = displayName(item);
  const suffix = item.suffix?.replace(/\n/g, ' ');
  const statusLabel = t(`status.${status}`);
  const label = t('tile.label', { name, dex: item.dex, suffix: suffix ? ` (${suffix})` : '', status: statusLabel });

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const picked = statusForKey(e.key);
    if (picked !== null && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onChange(item.pid, picked);
    }
  };

  return (
    <chakra.button
      type="button"
      css={tileStyles[status]}
      data-pid={item.pid}
      data-status={status}
      disabled={disabled}
      aria-label={label}
      title={`#${item.dex} ${name}${suffix ? ` · ${suffix}` : ''}${item.debut ? `\n@${item.debut}` : ''}`}
      onClick={() => onChange(item.pid, nextStatus(status))}
      onKeyDown={onKeyDown}
    >
      <span data-part="image" style={parseTileStyle(item.style)} aria-hidden="true">
        {broken ? (
          <span data-part="fallback">{item.pid}</span>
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
      <span data-part="caption" aria-hidden="true">
        {showName && <span data-part="name">{name}</span>}
        {showSuffix && item.suffix && <span data-part="suffix">{item.suffix}</span>}
      </span>
      <span data-part="dex" aria-hidden="true">
        #{item.dex}
      </span>
      {status > 0 && (
        <span data-part="badge" aria-hidden="true">
          {STATUS_SYMBOLS[status]}
        </span>
      )}
    </chakra.button>
  );
});
