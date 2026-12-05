import { ReactNode } from 'react';
import { Pressable, PressableProps, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

export function Screen({ children }: { children: ReactNode }) {
  return <SafeAreaView edges={['top','bottom']} style={styles.screen}>{children}</SafeAreaView>;
}
export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}
export function Button({ title, onPress, secondary, disabled, icon }: { title: string; onPress: PressableProps['onPress']; secondary?: boolean; disabled?: boolean; icon?: ReactNode }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.button, secondary && styles.secondaryButton, disabled && styles.disabled, pressed && !disabled && styles.pressed]}>
    {icon}{<Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>}
  </Pressable>;
}
export function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return <View style={styles.topbar}>
    <Pressable onPress={onBack} style={styles.topAction} accessibilityLabel="Retour"><Text style={styles.back}>‹</Text></Pressable>
    <Text style={styles.topTitle}>{title}</Text><View style={styles.topAction}>{right}</View>
  </View>;
}
export function Heading({ children, style }: { children: ReactNode; style?: object }) { return <Text style={[styles.heading, style]}>{children}</Text>; }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  card: { backgroundColor: colors.surface, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: colors.line, shadowColor: colors.blue900, shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  button: { height: 52, borderRadius: 14, backgroundColor: colors.blue700, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9, paddingHorizontal: 18 },
  secondaryButton: { backgroundColor: colors.blue100 }, buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' }, secondaryText: { color: colors.blue800 }, disabled: { backgroundColor: colors.blue200 }, pressed: { transform: [{ scale: 0.98 }] },
  topbar: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, topAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, back: { color: colors.ink, fontSize: 32, lineHeight: 36 }, topTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  heading: { color: colors.ink, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
});
