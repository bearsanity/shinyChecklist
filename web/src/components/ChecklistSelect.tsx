import { NativeSelect } from '@chakra-ui/react';
import { CHECKLISTS, type Checklist } from '@shiny/shared';
import { CHECKLIST_LABELS } from '../labels';
import { useSettings } from '../state/settings';

/** Switches between the normal, XXS and XXL checklists. The choice is remembered in this browser. */
export function ChecklistSelect() {
  const checklist = useSettings((s) => s.checklist);
  const set = useSettings((s) => s.set);
  return (
    <NativeSelect.Root size="sm" width="auto">
      <NativeSelect.Field
        aria-label="Checklist"
        value={checklist}
        onChange={(e) => set({ checklist: e.target.value as Checklist })}
        color="white"
        bg="whiteAlpha.200"
        borderColor="whiteAlpha.300"
        fontWeight="semibold"
        css={{ '& option': { color: 'fg', bg: 'bg.panel' } }}
      >
        {CHECKLISTS.map((c) => (
          <option key={c} value={c}>
            {CHECKLIST_LABELS[c]}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator color="white" />
    </NativeSelect.Root>
  );
}
