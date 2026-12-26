import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomMenu } from '@/components/BottomMenu';
import { Icon } from '@/components/Icon';
import { Bone } from '@/components/Loading';
import { Notice } from '@/components/Notice';
import { ProblemView } from '@/components/ProblemView';
import { Text } from '@/components/Text';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { signOut } from '@/features/auth/auth';
import type { ApiError } from '@/lib/api';
import { formatMonth, plural } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors, radius, size, space } from '@/theme';

import { OverviewTab } from './OverviewTab';
import { SellingTab } from './SellingTab';
import { TargetsTab } from './TargetsTab';
import { type Header, useMyWork, useOverview, useSelling, useTargets } from './useHome';
import { WorkTab } from './WorkTab';

type Tab = 'overview' | 'targets' | 'selling' | 'work';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'targets', label: 'Targets' },
  { id: 'selling', label: 'Selling' },
  { id: 'work', label: 'My work' },
];

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('overview');
  const [group, setGroup] = useState<string>();
  const [pulling, setPulling] = useState(false);

  // Each tab loads when it is first opened, then stays cached.
  const overview = useOverview(tab === 'overview');
  const targets = useTargets(tab === 'targets');
  const selling = useSelling(group, tab === 'selling');
  const work = useMyWork(tab === 'work');
  const current = { overview, targets, selling, work }[tab];

  // The greeting comes with every tab; use whichever has loaded.
  const header = current.data?.header ?? overview.data?.header ?? targets.data?.header ?? selling.data?.header;

  if (current.error && !current.data) {
    return (
      <View style={styles.screen}>
        <ProblemView error={current.error} retrying={current.isFetching} onRetry={() => current.refetch()} />
        <BottomMenu current="home" />
      </View>
    );
  }

  const refresh = async () => {
    setPulling(true);
    await current.refetch();
    setPulling(false);
  };

  const subtitle = (() => {
    if (!header) return undefined;
    if (tab === 'selling' && selling.data) {
      const { compare_from: from, compare_to: to } = selling.data.period;
      return `Compared with ${Number(from.slice(8))} to ${Number(to.slice(8))} ${formatMonth(from.slice(0, 7), true)}`;
    }
    if (tab === 'work' && work.data) {
      const { from, to } = work.data.period;
      return `${Number(from.slice(8))} to ${Number(to.slice(8))} ${formatMonth(to.slice(0, 7), true)}`;
    }
    return `${formatMonth(header.month, true)}, ${plural(header.days_left, 'day')} left`;
  })();

  return (
    <View style={styles.screen}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.blue} colors={[colors.blue]} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      >
        <Greeting header={header} subtitle={subtitle} />
        <UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />
        {current.data?.warning ? <Notice text={current.data.warning} /> : null}
        {current.isRefetchError && current.error ? <Notice text={staleText(current.error)} /> : null}

        {tab === 'overview' && <OverviewTab data={overview.data} />}
        {tab === 'targets' && <TargetsTab data={targets.data} />}
        {tab === 'selling' && (
          <SellingTab
            data={selling.data}
            group={group}
            onGroup={(name) => setGroup(name === group ? undefined : name)}
            loadingList={selling.isFetching && selling.isPlaceholderData}
          />
        )}
        {tab === 'work' && <WorkTab data={work.data} />}
      </ScrollView>
      <BottomMenu current="home" />
    </View>
  );
}

const staleText = (error: ApiError) =>
  error.kind === 'offline' ? 'No internet. Showing what we loaded before.' : 'Could not refresh. Showing what we loaded before.';

function Greeting({ header, subtitle }: { header?: Header; subtitle?: string }) {
  const { profile } = useSession();
  const name = header?.full_name ?? profile?.full_name ?? '';
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
  const unread = header?.alerts_unread ?? 0;

  return (
    <View style={styles.greeting}>
      <View style={styles.greetingText}>
        {header ? (
          <>
            <Text variant="title" accessibilityRole="header" numberOfLines={1}>
              Hello, {header.first_name}
            </Text>
            <Text variant="detail" color={colors.grey}>
              {subtitle}
            </Text>
          </>
        ) : (
          <>
            <Bone width={180} height={30} radius={10} />
            <Bone width={130} height={14} />
          </>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unread ? `Alerts, ${unread} new` : 'Alerts'}
        onPress={() => router.push('/alerts')}
        style={({ pressed }) => [styles.round, pressed && styles.pressed]}
      >
        <Icon name="bell" color={colors.black} />
        {unread > 0 && (
          <View style={styles.badge}>
            <Text variant="labelStrong" color={colors.white} maxFontSizeMultiplier={1.2}>
              {unread > 9 ? '9+' : unread}
            </Text>
          </View>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="My profile"
        onPress={() => profileMenu(name)}
        style={({ pressed }) => [styles.round, styles.profile, pressed && styles.pressed]}
      >
        <Text variant="detailStrong" color={colors.white} maxFontSizeMultiplier={1.2}>
          {initials || '?'}
        </Text>
      </Pressable>
    </View>
  );
}

/** Until the Profile screen exists: who is signed in, and sign out. */
function profileMenu(name: string) {
  Alert.alert(name || 'Signed in', 'You will need your password to sign in again on this phone.', [
    { text: 'Close', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
  ]);
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingBottom: space.xxl,
    gap: space.md,
  },
  greeting: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  greetingText: { flex: 1, minWidth: 0, gap: 4 },
  round: {
    width: size.button,
    height: size.button,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  profile: { backgroundColor: colors.blue },
  pressed: { opacity: 0.6 },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.orange,
  },
});
