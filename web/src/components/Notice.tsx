import { Alert, Button } from '@chakra-ui/react';

export function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert.Root status="error" role="alert" mb="3" alignItems="center">
      <Alert.Indicator />
      <Alert.Title flex="1">{message}</Alert.Title>
      <Button size="xs" variant="outline" onClick={onRetry}>
        Retry
      </Button>
    </Alert.Root>
  );
}
