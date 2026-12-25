import { Checkbox, Fieldset, SegmentGroup } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** Radio group drawn as a row of segments. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
}) {
  return (
    <SegmentGroup.Root
      size="xs"
      aria-label={label}
      value={value}
      onValueChange={(e) => e.value && onChange(e.value as T)}
    >
      <SegmentGroup.Indicator bg="colorPalette.solid" />
      <SegmentGroup.Items
        items={options}
        px="2"
        cursor="pointer"
        _checked={{ color: 'colorPalette.contrast' }}
      />
    </SegmentGroup.Root>
  );
}

/** Checkbox drawn as a pill. */
export function Chip({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <Checkbox.Root checked={checked} onCheckedChange={onChange}>
      <Checkbox.HiddenInput />
      <Checkbox.Label
        px="2"
        py="0.5"
        borderWidth="1px"
        borderRadius="full"
        fontSize="xs"
        fontWeight="normal"
        textTransform="capitalize"
        cursor="pointer"
        _checked={{ bg: 'colorPalette.solid', borderColor: 'colorPalette.solid', color: 'colorPalette.contrast' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'colorPalette.focusRing', outlineOffset: '1px' }}
      >
        {children}
      </Checkbox.Label>
    </Checkbox.Root>
  );
}

export function CheckRow({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Checkbox.Root size="sm" checked={checked} onCheckedChange={(e) => onChange(e.checked === true)}>
      <Checkbox.HiddenInput />
      <Checkbox.Control />
      <Checkbox.Label>{children}</Checkbox.Label>
    </Checkbox.Root>
  );
}

/** Titled block of the filter panel. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Fieldset.Root borderTopWidth="1px" pt="2" mt="3">
      <Fieldset.Legend float="left" width="full" fontWeight="semibold" fontSize="sm">
        {title}
      </Fieldset.Legend>
      <Fieldset.Content mt="1" gap="1.5">
        {children}
      </Fieldset.Content>
    </Fieldset.Root>
  );
}
