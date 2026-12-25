import { Button, type ButtonProps } from '@chakra-ui/react';

/** Button on the dark header gradient. */
export function HeaderButton(props: ButtonProps) {
  return (
    <Button
      size="sm"
      variant="outline"
      color="white"
      bg="whiteAlpha.200"
      borderColor="whiteAlpha.300"
      _hover={{ bg: 'whiteAlpha.300' }}
      _expanded={{ bg: 'whiteAlpha.300' }}
      {...props}
    />
  );
}
