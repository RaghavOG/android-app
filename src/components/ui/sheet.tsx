import { useEffect, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { AppText } from './text';

type Props = { visible: boolean; onClose: () => void; title: string; children: ReactNode };

/** Bottom sheet. Drag the handle down, tap the backdrop or use Back to dismiss. */
export function Sheet({ visible, onClose, title, children }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      {visible && (
        <SheetBody onClose={onClose} title={title}>
          {children}
        </SheetBody>
      )}
    </Modal>
  );
}

function SheetBody({ onClose, title, children }: Omit<Props, 'visible'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(height * 0.5);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  useEffect(() => {
    offset.set(withSpring(0, { damping: 24, stiffness: 240 }));
  }, [offset]);

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      offset.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 90 || e.velocityY > 800) {
        offset.set(withTiming(height, { duration: 180 }));
        scheduleOnRN(onClose);
      } else {
        offset.set(withSpring(0, { damping: 24, stiffness: 240 }));
      }
    },
  });

  return (
    <GestureHandlerRootView style={styles.fill}>
      <KeyboardAvoidingView behavior="padding" style={styles.anchor}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.lineStrong,
              maxHeight: height - insets.top - Space.xl,
              paddingBottom: insets.bottom + Space.lg,
            },
            animated,
          ]}>
          <GestureDetector gesture={pan}>
            <View style={styles.header}>
              <View style={[styles.handle, { backgroundColor: theme.lineStrong }]} />
              <AppText variant="title">{title}</AppText>
            </View>
          </GestureDetector>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  anchor: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.7)' },
  sheet: {
    width: '100%',
    maxWidth: MaxWidth,
    alignSelf: 'center',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  header: { paddingHorizontal: Space.xl, paddingTop: Space.md, paddingBottom: Space.lg, gap: Space.lg },
  handle: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center' },
  content: { paddingHorizontal: Space.xl, gap: Space.lg },
});
