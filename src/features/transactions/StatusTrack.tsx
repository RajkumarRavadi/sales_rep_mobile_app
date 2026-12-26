import { ScrollView, StyleSheet, View } from 'react-native';

import { IconTile } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { colors, space } from '@/theme';

import { toneColors } from './TransactionRowView';
import type { Step, Track } from './useTransactions';

const FIT = 4;
const STEP_WIDTH = 84;

/**
 * The status card at the top of a detail page, drawn from whatever the server sent: the steps of the
 * document's ERPNext Workflow, or its own progress when there is no workflow.
 */
export function StatusTrack({ track }: { track: Track }) {
  return (
    <Card style={styles.card}>
      {track.stopped ? (
        <View style={styles.stopped}>
          <IconTile icon={track.stopped.tone === 'grey' ? 'clock' : 'close'} tone={track.stopped.tone === 'grey' ? 'grey' : 'orange'} />
          <View style={styles.stoppedText}>
            <Text variant="row">{track.stopped.label}</Text>
            {track.stopped.detail ? (
              <Text variant="detail" color={colors.grey}>
                {track.stopped.detail}
              </Text>
            ) : null}
          </View>
        </View>
      ) : (
        <Steps steps={track.steps} />
      )}
      {track.alert ? (
        <Text variant="detailStrong" color={toneColors[track.alert.tone].ink}>
          {track.alert.label}
        </Text>
      ) : null}
      {track.next.length > 0 ? (
        <View style={styles.next}>
          {track.next.map((move) => (
            <Text key={`${move.action}-${move.next_state}`} variant="detail" color={colors.grey}>
              {move.mine ? 'You can ' : `Waiting for ${move.role} to `}
              <Text variant="detailStrong">{move.action.toLowerCase()}</Text>
              {` (moves it to ${move.next_state})`}
            </Text>
          ))}
        </View>
      ) : null}
      {track.source === 'workflow' && track.name ? (
        <Text variant="label" color={colors.grey}>
          Workflow: {track.name}
        </Text>
      ) : null}
    </Card>
  );
}

function Steps({ steps }: { steps: Step[] }) {
  const row = (
    <View style={[styles.steps, steps.length > FIT && { width: steps.length * STEP_WIDTH }]}>
      {steps.map((step, index) => (
        <StepView key={step.id} step={step} first={index === 0} last={index === steps.length - 1} next={steps[index + 1]} />
      ))}
    </View>
  );
  // More steps than fit on a phone scroll sideways.
  return steps.length > FIT ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {row}
    </ScrollView>
  ) : (
    row
  );
}

function StepView({ step, first, last, next }: { step: Step; first: boolean; last: boolean; next?: Step }) {
  const ink = step.tone ? toneColors[step.tone].ink : colors.blue;
  const done = step.state === 'done';
  const current = step.state === 'current';
  const lineIn = done || current ? colors.blue : colors.bone;
  const lineOut = done && next && next.state !== 'todo' ? colors.blue : colors.bone;
  return (
    <View
      accessible
      accessibilityLabel={`${step.label}, ${done ? 'done' : current ? 'now' : 'not yet'}`}
      style={styles.step}
    >
      <View style={styles.track}>
        <View style={[styles.line, { backgroundColor: first ? 'transparent' : lineIn }]} />
        <View
          style={[
            styles.dot,
            done && { backgroundColor: colors.blue },
            current && { backgroundColor: colors.white, borderWidth: 3, borderColor: ink },
          ]}
        >
          {done ? <Icon name="check" size={18} color={colors.white} /> : null}
        </View>
        <View style={[styles.line, { backgroundColor: last ? 'transparent' : lineOut }]} />
      </View>
      <Text variant="label" color={done || current ? colors.black : colors.grey} numberOfLines={2} style={styles.label}>
        {step.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.xl, gap: space.md },
  steps: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  track: { width: '100%', flexDirection: 'row', alignItems: 'center' },
  line: { flex: 1, height: 4 },
  dot: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.bone, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center', paddingHorizontal: 2 },
  stopped: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 },
  stoppedText: { flex: 1, minWidth: 0 },
  next: { gap: 2 },
});
