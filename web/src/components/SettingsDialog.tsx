import { Box, Slider, Stack, Text } from '@chakra-ui/react';
import { THEME_LABELS } from '../labels';
import { useSettings, type Theme } from '../state/settings';
import { CheckRow, Segmented } from './controls';
import { Dialog } from './Dialog';

const THEMES: Theme[] = ['system', 'light', 'dark'];

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings();
  return (
    <Dialog open={open} onClose={onClose} title="Settings">
      <Stack gap="4">
        {/* Tile size */}
        <Slider.Root
          size="sm"
          min={64}
          max={144}
          step={8}
          value={[s.tileSize]}
          onValueChange={(e) => s.set({ tileSize: e.value[0] })}
        >
          <Slider.Label>
            Tile size{' '}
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
        {/* Tile captions */}
        <CheckRow checked={s.showName} onChange={(showName) => s.set({ showName })}>
          Show names
        </CheckRow>
        <CheckRow checked={s.showSuffix} onChange={(showSuffix) => s.set({ showSuffix })}>
          Show form / costume label
        </CheckRow>
        {/* Theme */}
        <Box>
          <Text fontSize="sm" fontWeight="medium" mb="1">
            Theme
          </Text>
          <Segmented
            label="Theme"
            value={s.theme}
            options={THEMES.map((value) => ({ value, label: THEME_LABELS[value] }))}
            onChange={(theme) => s.set({ theme })}
          />
        </Box>
      </Stack>
    </Dialog>
  );
}
