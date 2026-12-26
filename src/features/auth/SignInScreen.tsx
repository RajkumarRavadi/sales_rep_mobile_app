import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, ScrollView, StyleSheet, type TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BottomBar } from '@/components/BottomBar';
import { Button, RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { FormField } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { TextButton } from '@/components/TextButton';
import { colors, fonts, size, space } from '@/theme';

import { sendResetLink, signIn, signInProblem } from './auth';

/** The design's steps, without choosing a company: the server uses the user's default company. */
type Step = 'welcome' | 'user' | 'password' | 'forgot' | 'sent';

const BACK: Partial<Record<Step, Step>> = { user: 'welcome', password: 'user', forgot: 'password', sent: 'password' };

const looksLikeEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

export function SignInScreen() {
  const [step, setStep] = useState<Step>('welcome');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = (next: Step) => {
    setError('');
    setStep(next);
  };

  // The Android back button walks back through the steps.
  useEffect(() => {
    const previous = BACK[step];
    if (!previous || busy) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      go(previous);
      return true;
    });
    return () => subscription.remove();
  }, [step, busy]);

  if (step === 'welcome') return <Welcome onStart={() => go('user')} />;

  const name = user.trim();

  const toPassword = () => {
    if (!name) return setError('Type your username or email');
    go('password');
  };

  const submit = async () => {
    if (!password) return setError('Type your password');
    setBusy(true);
    setError('');
    try {
      // On success the session changes and the app moves to the customers screen by itself.
      await signIn(name, password);
    } catch (problem) {
      setError(signInProblem(problem));
      setBusy(false);
    }
  };

  const toForgot = () => {
    setResetEmail(looksLikeEmail(name) ? name : '');
    go('forgot');
  };

  const sendLink = async () => {
    const email = resetEmail.trim();
    if (!looksLikeEmail(email)) return setError('Type the email of your account');
    setBusy(true);
    setError('');
    try {
      await sendResetLink(email);
      go('sent');
    } catch (problem) {
      setError(signInProblem(problem));
    } finally {
      setBusy(false);
    }
  };

  const back = BACK[step];
  const onBack = back && !busy ? () => go(back) : undefined;

  return (
    <Form
      bottom={
        step === 'sent' ? (
          <Button label="Back to sign in" onPress={() => go('password')} />
        ) : (
          <>
            <RoundButton icon="back" accessibilityLabel="Back" onPress={onBack} />
            {step === 'user' && <Button label="Continue" onPress={toPassword} />}
            {step === 'password' && (
              <Button label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={busy || !password} />
            )}
            {step === 'forgot' && <Button label={busy ? 'Sending…' : 'Send link'} onPress={sendLink} disabled={busy} />}
          </>
        )
      }
    >
      {step === 'user' && (
        <>
          <Heading title="Sign in" detail="Use your username, work email or mobile number." />
          <FormField
            label="Username or email"
            value={user}
            onChangeText={(text) => {
              setUser(text);
              setError('');
            }}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={toPassword}
            maxLength={140}
          />
          <Problem text={error} />
        </>
      )}

      {step === 'password' && (
        <PasswordStep
          name={name}
          password={password}
          error={error}
          busy={busy}
          onChange={(text) => {
            setPassword(text);
            setError('');
          }}
          onChangeUser={() => {
            setPassword('');
            go('user');
          }}
          onSubmit={submit}
          onForgot={toForgot}
        />
      )}

      {step === 'forgot' && (
        <>
          <Heading title="Reset password" detail="We will email you a link to make a new one." />
          <FormField
            label="Email"
            value={resetEmail}
            onChangeText={(text) => {
              setResetEmail(text);
              setError('');
            }}
            autoFocus={!resetEmail}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={sendLink}
            editable={!busy}
          />
          <Problem text={error} />
        </>
      )}

      {step === 'sent' && (
        <Heading title="Check your email" detail="If this account exists, the link is on its way." />
      )}
    </Form>
  );
}

type PasswordStepProps = {
  name: string;
  password: string;
  error: string;
  busy: boolean;
  onChange: (text: string) => void;
  onChangeUser: () => void;
  onSubmit: () => void;
  onForgot: () => void;
};

function PasswordStep({ name, password, error, busy, onChange, onChangeUser, onSubmit, onForgot }: PasswordStepProps) {
  const [shown, setShown] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <>
      <Heading title="Enter your password" />
      <Card style={styles.who}>
        <View style={styles.whoIcon}>
          <Icon name="person" size={22} color={colors.blue} />
        </View>
        <Text variant="row" numberOfLines={1} style={styles.whoName}>
          {name}
        </Text>
        <TextButton label="Change" onPress={onChangeUser} disabled={busy} />
      </Card>
      <FormField
        ref={input}
        label="Password"
        value={password}
        onChangeText={onChange}
        secureTextEntry={!shown}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        editable={!busy}
        right={
          <TextButton
            label={shown ? 'Hide' : 'Show'}
            onPress={() => {
              setShown(!shown);
              input.current?.focus();
            }}
          />
        }
      />
      <Problem text={error} />
      <View style={styles.forgot}>
        <TextButton label="Forgot password?" onPress={onForgot} disabled={busy} />
      </View>
    </>
  );
}

function Form({ children, bottom }: { children: ReactNode; bottom: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.form, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      >
        {children}
      </ScrollView>
      <BottomBar>{bottom}</BottomBar>
    </KeyboardAvoidingView>
  );
}

function Heading({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={styles.heading}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {detail && (
        <Text variant="body" color={colors.grey}>
          {detail}
        </Text>
      )}
    </View>
  );
}

function Problem({ text }: { text: string }) {
  if (!text) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.problem}>
      <Icon name="warning" size={18} color={colors.orange} />
      <Text variant="detailStrong" color={colors.orange} style={styles.problemText}>
        {text}
      </Text>
    </View>
  );
}

/** Plusone mark: a plus and a one. */
function Mark({ size: side, color }: { size: number; color: string }) {
  return (
    <Svg width={side} height={side} viewBox="0 0 100 100" accessible={false}>
      <Path d="M8 46H92V66H8Z" fill={color} />
      <Path d="M44 8H60V92H40V30L24 38V19Z" fill={color} />
    </Svg>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.welcome, { paddingTop: insets.top + 36, paddingBottom: Math.max(28, insets.bottom + 12) }]}>
      <StatusBar style="light" />
      <View style={styles.bigMark} pointerEvents="none">
        <Mark size={560} color={colors.blueShade} />
      </View>
      <View style={styles.welcomeInner}>
        <View style={styles.brand}>
          <Mark size={32} color={colors.white} />
          <Text variant="button" color={colors.white}>
            Plusone Sales
          </Text>
        </View>
        <View style={styles.spacer} />
        <Text accessibilityRole="header" color={colors.white} style={styles.welcomeTitle}>
          {'Your customers.\nYour orders.\nYour targets.'}
        </Text>
        <View style={styles.start}>
          <Button kind="light" label="Get started" onPress={onStart} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  form: {
    flexGrow: 1,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
    gap: space.lg,
  },
  heading: { gap: 6, paddingHorizontal: space.xs, marginBottom: space.sm },
  who: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, paddingLeft: space.md, paddingRight: space.xs },
  whoIcon: {
    width: size.touch,
    height: size.touch,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightBlue,
  },
  whoName: { flex: 1, minWidth: 0 },
  problem: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingHorizontal: space.xs },
  problemText: { flex: 1 },
  forgot: { alignItems: 'flex-start', marginLeft: -6 },
  welcome: { flex: 1, backgroundColor: colors.blue, overflow: 'hidden' },
  bigMark: { position: 'absolute', left: -8, top: 64 },
  welcomeInner: {
    flex: 1,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spacer: { flex: 1 },
  welcomeTitle: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 43.2, letterSpacing: -1.2 },
  start: { flexDirection: 'row', marginTop: 36 },
});
