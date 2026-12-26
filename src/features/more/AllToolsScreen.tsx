import { type Href, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { goBack } from '@/features/results/ResultLayout';
import { colors, size, space } from '@/theme';

type Tool = { label: string; icon: IconName; href?: Href };

/** Give a tool its `href` when its screen is built. Until then it shows but does nothing. */
const GROUPS: { title: string; tools: Tool[] }[] = [
  {
    title: 'Selling',
    tools: [
      { label: 'Transactions', icon: 'cart', href: '/transactions' },
      { label: 'Drafts', icon: 'document', href: { pathname: '/transactions', params: { state: 'draft' } } },
      { label: 'Carts', icon: 'cartAdd', href: '/carts' },
      { label: 'Offers', icon: 'tag' },
      { label: 'Approvals', icon: 'checklist' },
    ],
  },
  {
    title: 'Visits and leads',
    tools: [
      { label: 'Leads', icon: 'person' },
      { label: 'Tasks', icon: 'checklist' },
      { label: 'Near me', icon: 'pin' },
      { label: 'Visits', icon: 'route' },
    ],
  },
  {
    title: 'My results',
    tools: [
      { label: 'Reports', icon: 'chart', href: '/results/reports' },
      { label: 'Targets', icon: 'target', href: '/results/targets' },
      { label: 'Incentive', icon: 'gift', href: '/results/incentives' },
      { label: 'Ranking', icon: 'trophy', href: '/results/leaderboard' },
    ],
  },
  {
    title: 'My work',
    tools: [
      { label: 'Attendance', icon: 'calendar' },
      { label: 'Expenses', icon: 'coins' },
      { label: 'Leave', icon: 'calendar' },
      { label: 'Sync', icon: 'retry' },
    ],
  },
];

export function AllToolsScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      >
        <View style={styles.title}>
          <Text variant="title" accessibilityRole="header">
            More
          </Text>
          <Text variant="detail" color={colors.grey}>
            Everything in one place
          </Text>
        </View>
        {GROUPS.map((group) => (
          <Card key={group.title} style={styles.card}>
            <Text variant="row" accessibilityRole="header">
              {group.title}
            </Text>
            <View style={styles.grid}>
              {group.tools.map((tool) => (
                <Pressable
                  key={tool.label}
                  accessibilityRole="button"
                  accessibilityLabel={tool.label}
                  accessibilityState={{ disabled: !tool.href }}
                  disabled={!tool.href}
                  onPress={() => tool.href && router.push(tool.href)}
                  style={({ pressed }) => [styles.tool, pressed && styles.pressed]}
                >
                  <View style={[styles.icon, !tool.href && styles.iconLater]}>
                    <Icon name={tool.icon} color={tool.href ? colors.blue : colors.grey} />
                  </View>
                  <Text variant="label" color={tool.href ? colors.black : colors.grey} numberOfLines={1}>
                    {tool.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Card>
        ))}
      </ScrollView>
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
        <RoundButton icon="help" accessibilityLabel="Help" />
        <RoundButton icon="sliders" accessibilityLabel="Settings" />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
    gap: space.md,
  },
  title: { gap: 4, paddingHorizontal: space.xs, marginBottom: space.xs },
  card: { padding: space.xl, gap: space.md },
  grid: { flexDirection: 'row' },
  tool: { flex: 1, alignItems: 'center', gap: 6, minHeight: size.touch },
  pressed: { opacity: 0.6 },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightBlue,
  },
  iconLater: { backgroundColor: colors.mist },
});
