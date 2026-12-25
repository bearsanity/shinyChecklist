import { Toaster, Toast as ChakraToast, createToaster } from '@chakra-ui/react';

const toaster = createToaster({ placement: 'bottom', duration: 4000 });

export function showError(message: string) {
  toaster.create({ type: 'error', description: message });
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
