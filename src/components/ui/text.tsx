import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

type Variant = 'hero' | 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'eyebrow';
type Tone = 'text' | 'dim' | 'faint' | 'accent' | 'ink' | 'danger';

export function AppText({
  variant = 'body',
  tone = 'text',
  style,
  ...props
}: TextProps & { variant?: Variant; tone?: Tone }) {
  const theme = useTheme();
  const color = {
    text: theme.text,
    dim: theme.textDim,
    faint: theme.textFaint,
    accent: theme.accent,
    ink: theme.accentInk,
    danger: theme.danger,
  }[tone];
  return <Text maxFontSizeMultiplier={1.3} {...props} style={[styles[variant], { color }, style]} />;
}

const styles = StyleSheet.create({
  hero: { fontFamily: Fonts.light, fontSize: 72, lineHeight: 78, letterSpacing: -3 },
  display: { fontFamily: Fonts.bold, fontSize: 44, lineHeight: 48, letterSpacing: -1.8 },
  title: { fontFamily: Fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  heading: { fontFamily: Fonts.medium, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
  body: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 16 },
  eyebrow: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
