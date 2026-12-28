import { Box, Flex, Heading, HStack, Progress, Span, chakra } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import type { ViewStats } from '../lib/stats';
import { ChecklistSelect } from './ChecklistSelect';

function Stat({ label, count, total, pct }: { label: string; count: number; total: number; pct: number }) {
  return (
    <HStack gap="1.5">
      <chakra.dt opacity={0.8}>{label}</chakra.dt>
      <chakra.dd fontWeight="semibold" fontVariantNumeric="tabular-nums">
        {count}/{total}{' '}
        <Span fontWeight="normal" opacity={0.85}>
          {pct.toFixed(1)}%
        </Span>
      </chakra.dd>
    </HStack>
  );
}

export function Header({ stats, actions }: { stats: ViewStats | null; actions?: ReactNode }) {
  return (
    <Flex
      as="header"
      position={{ base: 'static', sm: 'sticky' }}
      top="0"
      zIndex="docked"
      wrap="wrap"
      align="center"
      columnGap="5"
      rowGap="2"
      px={{ base: '2', sm: '4' }}
      py={{ base: '8', sm: '2.5' }}
      color="white"
      bgImage="linear-gradient(110deg, {colors.header.from}, {colors.header.to})"
      boxShadow="md"
      marginBottom='2'
    >
      {/* App title and checklist */}
      <HStack gap="3">
        {/* <Span color="gold" fontSize="xl" aria-hidden="true">
          ★
        </Span> */}
        <Heading as="h1" size="md" color="inherit">
          Checklist
        </Heading>
        <ChecklistSelect />
      </HStack>
      {/* Collection progress */}
      {stats && (
        <Flex
          wrap="wrap"
          align="center"
          columnGap="4"
          rowGap="1"
          fontSize="sm"
          order={{ base: 3, lg: 0 }}
          width={{ base: 'full', lg: 'auto' }}
        >
          <chakra.dl display="contents" aria-live="polite">
            <Stat label="Caught" count={stats.caught} total={stats.total} pct={stats.caughtPct} />
            <Stat label="Lucky" count={stats.lucky} total={stats.total} pct={stats.luckyPct} />
          </chakra.dl>
          <Progress.Root value={stats.caughtPct} width="140px" size="sm">
            <Progress.Track aria-label="Caught" bg="whiteAlpha.300" borderRadius="full" boxShadow="none">
              <Progress.Range bg="gold" />
              {/* lucky is part of caught, so it is drawn on top */}
              <Box position="absolute" insetY="0" left="0" bg="clover" style={{ width: `${stats.luckyPct}%` }} />
            </Progress.Track>
          </Progress.Root>
        </Flex>
      )}
      {/* Buttons */}
      <Flex wrap="wrap" gap="1.5" ml="auto">
        {actions}
      </Flex>
    </Flex>
  );
}
