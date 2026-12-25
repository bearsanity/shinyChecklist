import { Toaster, Toast as ChakraToast, createToaster } from '@chakra-ui/react';
import { t, type TFunc } from '../i18n';

const toaster = createToaster({ placement: 'bottom', duration: 4000 });

export function showError(message: Parameters<TFunc>[0]) {
  toaster.create({ type: 'error', description: t(message) });
}

export function Toast() {
  return (
    <Toaster toaster={toaster}>
      {(toast) => (
        <ChakraToast.Root width={{ base: 'full', sm: 'sm' }}>
          <ChakraToast.Indicator />
          <ChakraToast.Description flex="1">{toast.description}</ChakraToast.Description>
          <ChakraToast.CloseTrigger />
        </ChakraToast.Root>
      )}
    </Toaster>
  );
}
