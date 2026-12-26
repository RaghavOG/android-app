import { View } from 'react-native';

import { useTheme } from '@/theme/use-theme';

import { PRIORITY_META, type Priority } from '../types';

/** Signal-strength bars: more bars, higher priority. */
export function PriorityMark({ priority }: { priority: Priority }) {
  const theme = useTheme();
  const weight = PRIORITY_META[priority].weight;
  const color = priority === 'high' ? theme.accent : theme.textDim;
  return (
    <View
      accessible
      accessibilityLabel={`${PRIORITY_META[priority].label} priority`}
      style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 12 }}>
      {[1, 2, 3].map((level) => (
        <View
          key={level}
          style={{ width: 3, height: 3 + level * 3, borderRadius: 2, backgroundColor: level <= weight ? color : theme.lineStrong }}
        />
      ))}
    </View>
  );
}
