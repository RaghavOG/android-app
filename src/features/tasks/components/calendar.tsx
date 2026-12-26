import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Press } from '@/components/ui/press';
import { AppText } from '@/components/ui/text';
import { fromDayKey, MONTHS, toDayKey, WEEKDAYS, type DayKey } from '@/lib/date';
import { Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** Compact month picker. */
export function Calendar({ value, today, onSelect }: { value: DayKey | null; today: DayKey; onSelect: (day: DayKey) => void }) {
  const theme = useTheme();
  const [month, setMonth] = useState(() => {
    const d = fromDayKey(value ?? today);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const year = month.getFullYear();
  const index = month.getMonth();
  const blanks = month.getDay();
  const days = new Date(year, index + 1, 0).getDate();
  const shift = (by: number) => setMonth(new Date(year, index + by, 1));

  return (
    <View>
      <View style={styles.header}>
        <Press accessibilityLabel="Previous month" hitSlop={12} onPress={() => shift(-1)}>
          <ChevronLeft size={22} color={theme.text} />
        </Press>
        <AppText variant="heading">
          {MONTHS[index]} {year}
        </AppText>
        <Press accessibilityLabel="Next month" hitSlop={12} onPress={() => shift(1)}>
          <ChevronRight size={22} color={theme.text} />
        </Press>
      </View>
      <View style={styles.grid}>
        {WEEKDAYS.map((d) => (
          <View key={d} style={styles.cell}>
            <AppText variant="caption" tone="faint">{d.charAt(0)}</AppText>
          </View>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`blank-${i}`} style={styles.cell} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = toDayKey(new Date(year, index, i + 1));
          const selected = day === value;
          return (
            <Press key={day} feedback="select" accessibilityLabel={day} onPress={() => onSelect(day)} style={styles.cell}>
              <View style={[styles.day, selected && { backgroundColor: theme.accent }, !selected && day === today && { borderWidth: 1, borderColor: theme.accent }]}>
                <AppText variant="label" tone={selected ? 'ink' : day < today ? 'faint' : 'text'}>{i + 1}</AppText>
              </View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
