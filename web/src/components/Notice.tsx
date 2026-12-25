import { Alert, Button } from '@chakra-ui/react';
import { useT } from '../i18n';

export function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useT();
  return (
    <Alert.Root status="error" role="alert" mb="3" alignItems="center">
      <Alert.Indicator />
      <Alert.Title flex="1">{message}</Alert.Title>
      <Button size="xs" variant="outline" onClick={onRetry}>
        {t('app.retry')}
      </Button>
    </Alert.Root>
  );
}
