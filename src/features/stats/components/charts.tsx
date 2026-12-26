import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { Press } from '@/components/ui/press';
import { AppText } from '@/components/ui/text';
import { formatDuration, fromDayKey } from '@/lib/date';
import { alpha, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import type { DayStat } from '../logic';

const BAR_HEIGHT = 140;

function Bar({ ratio, color, index }: { ratio: number; color: string; index: number }) {
  const height = useSharedValue(0);
  useEffect(() => {
    height.set(withDelay(index * 50, withSpring(ratio * BAR_HEIGHT, { damping: 15 })));
  }, [ratio, index, height]);
  const style = useAnimatedStyle(() => ({ height: Math.max(3, height.get()) }));
  return <Animated.View style={[styles.bar, { backgroundColor: color }, style]} />;
}

/** Tasks completed per day. Tap a day to read it. */
export function WeekBars({ data }: { data: DayStat[] }) {
  const theme = useTheme();
  const [selected, setSelected] = useState(data.length - 1);
  const max = Math.max(1, ...data.map((d) => d.tasks));
  const active = data[selected];

  return (
    <View>
      <View style={styles.readout}>
        <AppText variant="hero">{active.tasks}</AppText>
        <AppText tone="dim" style={styles.readoutLabel}>
          {active.tasks === 1 ? 'task' : 'tasks'} · {selected === data.length - 1 ? 'today' : active.label}
        </AppText>
      </View>
      <View style={styles.bars}>
        {data.map((d, i) => (
          <Press
            key={d.day}
            feedback="select"
            accessibilityLabel={`${d.label}: ${d.tasks} tasks`}
            onPress={() => setSelected(i)}
            style={styles.column}>
            <View style={styles.track}>
              <Bar index={i} ratio={d.tasks / max} color={i === selected ? theme.accent : alpha(theme.accent, 0.28)} />
            </View>
            <AppText variant="caption" tone={i === selected ? 'accent' : 'faint'}>{d.label}</AppText>
          </Press>
        ))}
      </View>
    </View>
  );
}

/** Focus minutes over time as a filled line. Touch a point to read it. */
export function FocusArea({ data }: { data: DayStat[] }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(data.length - 1);
  const height = 120;
  const pad = 8;
  const max = Math.max(1, ...data.map((d) => d.minutes));
  const step = (width - pad * 2) / (data.length - 1);
  const points = data.map((d, i) => [pad + i * step, height - pad - (d.minutes / max) * (height - pad * 2)] as const);
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const active = data[selected];
  const day = fromDayKey(active.day);

  const pick = (x: number) => {
    if (step > 0) setSelected(Math.min(data.length - 1, Math.max(0, Math.round((x - pad) / step))));
  };

  return (
    <View>
      <AppText variant="title">{formatDuration(active.minutes)}</AppText>
      <AppText variant="caption" tone="dim">
        {selected === data.length - 1 ? 'Today' : `${active.label} ${day.getDate()}/${day.getMonth() + 1}`} · peak {formatDuration(max === 1 ? 0 : max)}
      </AppText>
      <View
        accessible
        accessibilityLabel={`Focus time for the last ${data.length} days`}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        style={styles.area}>
        {width > 0 && (
          <View pointerEvents="none">
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id="focusFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={theme.accent} stopOpacity={0.35} />
                  <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Line x1={0} y1={height - pad} x2={width} y2={height - pad} stroke={theme.line} />
              <Path d={`${line} L${width - pad} ${height - pad} L${pad} ${height - pad} Z`} fill="url(#focusFill)" />
              <Path d={line} stroke={theme.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
              <Line x1={points[selected][0]} y1={0} x2={points[selected][0]} y2={height - pad} stroke={theme.lineStrong} />
              <Circle cx={points[selected][0]} cy={points[selected][1]} r={5} fill={theme.accent} stroke={theme.bg} strokeWidth={2} />
            </Svg>
          </View>
        )}
      </View>
    </View>
  );
}

/** Twelve weeks of activity, one column per week. */
export function Heatmap({ data }: { data: DayStat[] }) {
  const theme = useTheme();
  const [selected, setSelected] = useState<DayStat | null>(null);
  const weeks = Array.from({ length: Math.ceil(data.length / 7) }, (_, i) => data.slice(i * 7, i * 7 + 7));
  const shade = (n: number) => (n === 0 ? theme.raised : alpha(theme.accent, n >= 4 ? 1 : 0.2 + n * 0.18));
  const chosen = selected && fromDayKey(selected.day);

  return (
    <View style={styles.heat}>
      <View style={styles.heatGrid}>
        {weeks.map((week) => (
          <View key={week[0].day} style={styles.heatWeek}>
            {week.map((d) => (
              <Press
                key={d.day}
                feedback="select"
                accessibilityLabel={`${d.day}: ${d.tasks} tasks`}
                onPress={() => setSelected(d)}
                style={[styles.heatCell, { backgroundColor: shade(d.tasks), borderColor: selected?.day === d.day ? theme.text : 'transparent' }]}
              />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <AppText variant="caption" tone="dim">
          {selected && chosen ? `${selected.tasks} tasks on ${chosen.getDate()}/${chosen.getMonth() + 1}` : 'Tap a square'}
        </AppText>
        <View style={styles.legendScale}>
          <AppText variant="caption" tone="faint">Less</AppText>
          {[0, 1, 2, 3, 4].map((n) => (
            <View key={n} style={[styles.legendCell, { backgroundColor: shade(n) }]} />
          ))}
          <AppText variant="caption" tone="faint">More</AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  readout: { flexDirection: 'row', alignItems: 'flex-end', gap: Space.md },
  readoutLabel: { marginBottom: Space.md },
  bars: { flexDirection: 'row', gap: Space.sm, marginTop: Space.md },
  column: { flex: 1, alignItems: 'center', gap: Space.sm },
  track: { height: BAR_HEIGHT, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '70%', maxWidth: 34, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  area: { height: 120, marginTop: Space.md },
  heat: { gap: Space.md },
  heatGrid: { flexDirection: 'row', gap: 4 },
  heatWeek: { flex: 1, gap: 4 },
  heatCell: { width: '100%', aspectRatio: 1, borderRadius: 5, borderWidth: 1 },
  legend: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  legendScale: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendCell: { width: 10, height: 10, borderRadius: 3 },
});
