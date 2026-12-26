import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ApiError } from '@/lib/api';
import { colors } from '@/theme';

import { BottomBar } from './BottomBar';
import { Button } from './Button';
import { Message } from './Message';

const problems = {
  offline: { icon: 'offline', title: 'No internet', detail: 'Check your connection and try again.' },
  failed: {
    icon: 'warning',
    title: 'Something went wrong',
    detail: 'Nothing is lost. Try again, or call support if it keeps happening.',
  },
  notAllowed: { icon: 'warning', title: 'Not allowed', detail: 'Your account cannot see this. Ask your manager.' },
  notFound: { icon: 'warning', title: 'Not found', detail: 'It may have been removed. Go back and try another.' },
  // Only shows for a moment: the sign in screen takes over.
  signedOut: { icon: 'warning', title: 'Sign in again', detail: 'You are signed out of this phone.' },
} as const;

type Props = {
  error: ApiError;
  retrying: boolean;
  onRetry: () => void;
  /** Something before Try again, such as a back button. */
  lead?: ReactNode;
};

/** Whole-screen problem with a Try again button. */
export function ProblemView({ error, retrying, onRetry, lead }: Props) {
  const { icon, title, detail } = problems[error.kind as keyof typeof problems] ?? problems.failed;
  return (
    <View style={styles.screen}>
      <Message icon={icon} title={title} detail={error.serverMessage ?? detail} />
      {error.kind !== 'signedOut' && (
        <BottomBar>
          {lead}
          {error.kind !== 'notFound' && (
            <Button icon="retry" label="Try again" onPress={onRetry} disabled={retrying} />
          )}
        </BottomBar>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
});
