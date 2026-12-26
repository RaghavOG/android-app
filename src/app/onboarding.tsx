import { ArrowRight, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NexusMark } from '@/components/nexus-mark';
import { Ambient } from '@/components/ui/ambient';
import { Button, Field } from '@/components/ui/controls';
import { DotMatrix } from '@/components/ui/dot-matrix';
import { AppText } from '@/components/ui/text';
import { createDemoData } from '@/features/demo';
import { useFocus } from '@/features/focus/store';
import { useSettings } from '@/features/settings/store';
import { useTasks } from '@/features/tasks/store';
import { useNow } from '@/hooks/use-now';
import { toTimeString } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { MaxWidth, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function Onboarding() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const enter = (demo: boolean) => {
    if (!name.trim()) {
      setError('Tell us what to call you.');
      haptic.warning();
      return;
    }
    if (demo) {
      const data = createDemoData();
      useTasks.getState().replaceAll(data.tasks);
      useFocus.getState().replaceSessions(data.sessions);
    }
    haptic.success();
    useSettings.getState().set({ name: name.trim(), onboarded: true });
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Ambient intensity={0.34} />
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Space.xl, paddingBottom: insets.bottom + Space.xl },
          ]}>
          <View style={styles.column}>
            <View style={styles.brand}>
              <NexusMark size={36} />
              <AppText variant="eyebrow">Nexus</AppText>
            </View>

            <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.hero}>
              <DotMatrix value={toTimeString(new Date(now))} dot={9} color={theme.accent} />
              <AppText variant="display" style={styles.headline}>
                Your day,{'\n'}under command.
              </AppText>
              <AppText tone="dim">Tasks, deep focus and progress in one quiet place. Everything stays on this device.</AppText>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.form}>
              <Field
                label="Your name"
                placeholder="What should we call you?"
                value={name}
                maxLength={24}
                autoComplete="given-name"
                returnKeyType="go"
                onSubmitEditing={() => enter(false)}
                onChangeText={(text) => {
                  setName(text);
                  setError(undefined);
                }}
                error={error}
              />
              <Button label="Start fresh" icon={ArrowRight} onPress={() => enter(false)} />
              <Button label="Explore with sample data" icon={Sparkles} variant="ghost" onPress={() => enter(true)} />
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: Space.xl, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: MaxWidth, justifyContent: 'space-between', gap: Space.xxl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  hero: { gap: Space.lg },
  headline: { marginTop: Space.lg },
  form: { gap: Space.md },
});
