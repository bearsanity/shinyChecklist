import { Box, Flex, Heading, Span } from '@chakra-ui/react';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { toStatus, type ShinyGroup, type Sort } from '@shiny/shared';
import { useT } from '../i18n';
import { packRows } from '../lib/layout';
import { useSettings } from '../state/settings';
import { Tile } from './Tile';

const GAP = 4;
const PAD = 4;
const GROUP_GAP = 8;
const ROW_GAP = 8;
const HEADER_H = 40;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

interface GridProps {
  groups: ShinyGroup[];
  sort: Sort;
  statuses: Record<string, number>;
  disabled: boolean;
  onChange: (pid: string, status: number) => void;
}

/**
 * Virtualized grid: groups are packed into fixed-height rows (see packRows) and only rows near the
 * viewport are mounted, so 1,400+ tiles stay cheap. Images also lazy-load.
 */
export function Grid({ groups, sort, statuses, disabled, onChange }: GridProps) {
  const t = useT();
  const { tileSize, showName, showSuffix } = useSettings();
  const [ref, width] = useWidth<HTMLDivElement>();
  // tiles shrink a bit on small screens, like the original
  const tile = width && width < 560 ? Math.round(tileSize * 0.75) : tileSize;

  const rows = useMemo(
    () => (width ? packRows(groups, { width, tile, gap: GAP, pad: PAD, groupGap: GROUP_GAP }, sort !== 'family') : []),
    [groups, width, tile, sort],
  );

  const tileRowH = tile + 2 * PAD + ROW_GAP;
  // server labels are English; localize generation / unknown-year headers
  const headerLabel = (key: string, label: string) => {
    const gen = /^h:gen(\d+)$/.exec(key);
    if (gen) return Number(gen[1]) ? t('group.gen', { n: gen[1] }) : t('group.unknown');
    return label === 'unknown' ? t('group.unknown') : label;
  };
  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: (i) => (rows[i]?.kind === 'header' ? HEADER_H : tileRowH),
    overscan: 6,
    scrollMargin: ref.current?.offsetTop ?? 0,
    getItemKey: (i) => rows[i]?.key ?? i,
  });

  // row sizes depend on tile size / layout: re-measure when they change
  useLayoutEffect(() => {
    virtualizer.measure();
  }, [virtualizer, tileRowH, rows]);

  return (
    <Box ref={ref} id="grid" width="full" style={{ '--tile': `${tile}px` } as React.CSSProperties}>
      <Box position="relative" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((v) => {
          const row = rows[v.index];
          if (!row) return null;
          const isHeader = row.kind === 'header';
          return (
            <Flex
              key={v.key}
              position="absolute"
              top="0"
              left="0"
              width="full"
              align={isHeader ? 'flex-end' : 'flex-start'}
              gap={`${GROUP_GAP}px`}
              // per-row values stay inline so scrolling does not generate new classes
              style={{ height: v.size, transform: `translateY(${v.start - virtualizer.options.scrollMargin}px)` }}
            >
              {row.kind === 'header' ? (
                <Heading as="h2" size="sm" mb="1.5">
                  {headerLabel(row.key, row.label)}{' '}
                  <Span color="fg.muted" fontWeight="normal">
                    ({row.count})
                  </Span>
                </Heading>
              ) : (
                row.segments.map((seg) => (
                  <Flex
                    key={seg.key}
                    role="group"
                    aria-label={seg.label}
                    gap={`${GAP}px`}
                    p={`${PAD}px`}
                    bg="bg.panel"
                    borderRadius="12px"
                    borderLeftRadius={seg.continued ? '2px' : undefined}
                    boxShadow="0 0 0 1px {colors.border}"
                  >
                    {seg.items.map((item) => (
                      <Tile
                        key={item.pid}
                        item={item}
                        status={toStatus(statuses[item.pid])}
                        showName={showName}
                        showSuffix={showSuffix}
                        disabled={disabled}
                        onChange={onChange}
                        t={t}
                      />
                    ))}
                  </Flex>
                ))
              )}
            </Flex>
          );
        })}
      </Box>
    </Box>
  );
}
