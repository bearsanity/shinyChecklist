import { Button, Flex, Input, Stack, VisuallyHidden } from '@chakra-ui/react';
import { useState } from 'react';
import type { ShinyItem } from '@shiny/shared';
import { useT } from '../i18n';
import { downloadText, toCsv } from '../lib/csv';
import { Dialog } from './Dialog';

export function ShareDialog({
  open,
  onClose,
  items,
  statuses,
}: {
  open: boolean;
  onClose: () => void;
  items: ShinyItem[];
  statuses: Record<string, number>;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const url = window.location.href;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // clipboard API unavailable (http, old browser): select the field instead
      (document.getElementById('share-url') as HTMLInputElement | null)?.select();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('share.title')}>
      <Stack gap="3">
        <Input id="share-url" size="sm" aria-label="URL" readOnly value={url} onFocus={(e) => e.target.select()} />
        <Flex wrap="wrap" gap="2">
          <Button size="sm" onClick={copy}>
            {copied ? t('share.copied') : t('share.copy')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              downloadText(`shinies-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(items, statuses))
            }
          >
            {t('share.csv')} ({items.length})
          </Button>
        </Flex>
        <VisuallyHidden aria-live="polite">{copied ? t('share.copied') : ''}</VisuallyHidden>
      </Stack>
    </Dialog>
  );
}
