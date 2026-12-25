import { Button, CloseButton, Flex, HStack, Input, Text } from '@chakra-ui/react';
import { useState, type FormEvent } from 'react';
import { parseFiltersLenient, serializeFilters, type Filters } from '@shiny/shared';
import { usePresets } from '../hooks/usePresets';
import { useT } from '../i18n';
import { Section } from './controls';

/** Presets saved by older versions may not be in the current canonical form. */
const canonical = (query: string) => serializeFilters(parseFiltersLenient(query)).toString();

export function Presets({ filters, onApply }: { filters: Filters; onApply: (f: Filters) => void }) {
  const t = useT();
  const { presets, upsert, remove } = usePresets();
  const [name, setName] = useState('');
  const current = serializeFilters(filters).toString();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    upsert(n.slice(0, 60), current);
    setName('');
  };

  return (
    <Section title={t('presets.title')}>
      {presets.length === 0 && (
        <Text fontSize="xs" color="fg.muted">
          {t('presets.none')}
        </Text>
      )}
      {presets.map((p) => (
        <HStack key={p.name} gap="1">
          <Text
            flex="1"
            truncate
            fontSize="sm"
            title={p.query || '—'}
            fontWeight={canonical(p.query) === current ? 'bold' : 'normal'}
          >
            {p.name}
          </Text>
          <Button size="xs" variant="outline" onClick={() => onApply(parseFiltersLenient(p.query))}>
            {t('presets.apply')}
          </Button>
          <CloseButton size="xs" aria-label={`${t('presets.delete')} ${p.name}`} onClick={() => remove(p.name)} />
        </HStack>
      ))}
      <Flex as="form" wrap="wrap" gap="1.5" onSubmit={submit}>
        <Input
          size="xs"
          flex="1"
          minW="120px"
          aria-label={t('presets.name')}
          placeholder={t('presets.name')}
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" size="xs" variant="outline" disabled={!name.trim()}>
          {t('presets.save')}
        </Button>
      </Flex>
    </Section>
  );
}
