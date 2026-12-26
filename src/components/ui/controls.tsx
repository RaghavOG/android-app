import type { LucideIcon } from 'lucide-react-native';
import { Minus, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { alpha, Fonts, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Press } from './press';
import { AppText } from './text';

export function Chip({
  label,
  selected,
  onPress,
  dot,
  icon: Icon,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  dot?: string;
  icon?: LucideIcon;
}) {
  const theme = useTheme();
  return (
    <Press
      onPress={onPress}
      feedback="select"
      accessibilityState={{ selected: !!selected }}
      hitSlop={4}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? alpha(theme.accent, 0.14) : theme.surface,
          borderColor: selected ? alpha(theme.accent, 0.7) : theme.line,
        },
      ]}>
      {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
      {Icon && <Icon size={14} color={selected ? theme.accent : theme.textDim} />}
      <AppText variant="label" tone={selected ? 'accent' : 'dim'}>
        {label}
      </AppText>
    </Press>
  );
}

export function Button({
  label,
  onPress,
  icon: Icon,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
}) {
  const theme = useTheme();
  const color = { primary: theme.accentInk, ghost: theme.text, danger: theme.danger }[variant];
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        variant === 'primary'
          ? { backgroundColor: theme.accent, boxShadow: `0 8px 28px ${alpha(theme.accent, 0.35)}` }
          : { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line },
      ]}>
      {Icon && <Icon size={18} color={color} strokeWidth={2.4} />}
      <AppText variant="heading" style={{ color, fontSize: 16 }}>
        {label}
      </AppText>
    </Press>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onPress,
  color,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  const theme = useTheme();
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.iconButton, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Icon size={20} color={color ?? theme.text} />
    </Press>
  );
}

export function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  const theme = useTheme();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.set(withSpring(value ? 1 : 0, { damping: 16, stiffness: 220 }));
  }, [value, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * 20 }] }));

  return (
    <Press
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      feedback="select"
      hitSlop={10}
      onPress={() => onChange(!value)}
      style={[styles.track, { backgroundColor: value ? theme.accent : theme.raised }]}>
      <Animated.View
        style={[styles.thumb, { backgroundColor: value ? theme.accentInk : theme.textDim }, thumb]}
      />
    </Press>
  );
}

export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix = '',
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  label: string;
}) {
  const theme = useTheme();
  const button = (Icon: LucideIcon, next: number, name: string, disabled: boolean) => (
    <Press
      accessibilityLabel={`${name} ${label}`}
      disabled={disabled}
      feedback="select"
      hitSlop={8}
      onPress={() => onChange(next)}
      style={[styles.step, { backgroundColor: theme.raised }]}>
      <Icon size={16} color={theme.text} />
    </Press>
  );
  return (
    <View style={styles.stepper}>
      {button(Minus, Math.max(min, value - step), 'Decrease', value <= min)}
      <AppText variant="label" style={styles.stepValue}>
        {value}
        {suffix}
      </AppText>
      {button(Plus, Math.min(max, value + step), 'Increase', value >= max)}
    </View>
  );
}

export function Field({
  label,
  error,
  style,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="eyebrow" tone="faint">
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textFaint}
        selectionColor={theme.accent}
        cursorColor={theme.accent}
        keyboardAppearance="dark"
        {...props}
        style={[
          styles.input,
          { color: theme.text, backgroundColor: theme.surface, borderColor: error ? theme.danger : theme.line },
          style,
        ]}
      />
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <AppText variant="eyebrow" tone="faint">
        {title}
      </AppText>
      {action && onAction && (
        <Press onPress={onAction} hitSlop={12}>
          <AppText variant="label" tone="accent">
            {action}
          </AppText>
        </Press>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    height: 56,
    paddingHorizontal: Space.xl,
    borderRadius: Radius.pill,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  thumb: { width: 24, height: 24, borderRadius: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  step: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 44, textAlign: 'center' },
  field: { gap: Space.sm },
  input: {
    minHeight: 52,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    fontFamily: Fonts.regular,
    fontSize: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Space.xxl,
    marginBottom: Space.md,
  },
});
