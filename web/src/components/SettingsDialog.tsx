import { Box, Slider, Stack, Text } from '@chakra-ui/react';
import { useT } from '../i18n';
import { useSettings, type Theme } from '../state/settings';
import { CheckRow, Segmented } from './controls';
import { Dialog } from './Dialog';

const THEMES: Theme[] = ['system', 'light', 'dark'];

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useSettings();
  return (
    <Dialog open={open} onClose={onClose} title={t('settings.title')}>
      <Stack gap="4">
        <Slider.Root
          size="sm"
          min={64}
          max={144}
          step={8}
          value={[s.tileSize]}
          onValueChange={(e) => s.set({ tileSize: e.value[0] })}
        >
          <Slider.Label>
            {t('settings.tileSize')}{' '}
            <Text as="span" color="fg.muted" fontWeight="normal">
              {s.tileSize}px
            </Text>
          </Slider.Label>
          <Slider.Control>
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumbs />
          </Slider.Control>
        </Slider.Root>
        <CheckRow checked={s.showName} onChange={(showName) => s.set({ showName })}>
          {t('settings.showName')}
        </CheckRow>
        <CheckRow checked={s.showSuffix} onChange={(showSuffix) => s.set({ showSuffix })}>
          {t('settings.showSuffix')}
        </CheckRow>
        <Box>
          <Text fontSize="sm" fontWeight="medium" mb="1">
            {t('settings.theme')}
          </Text>
          <Segmented
            label={t('settings.theme')}
            value={s.theme}
            options={THEMES.map((value) => ({ value, label: t(`settings.theme.${value}`) }))}
            onChange={(theme) => s.set({ theme })}
          />
        </Box>
      </Stack>
    </Dialog>
  );
}
