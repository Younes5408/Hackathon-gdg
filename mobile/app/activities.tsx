import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Card, Screen, TopBar } from '../src/components/ui';
import { estimatePrice } from '../src/lib/api';
import { getUserLocation } from '../src/lib/location';
import { colors } from '../src/theme/colors';

const activities = [
  { name: 'Équitation', icon: 'bicycle-outline' as const, description: 'Séance ou promenade à cheval' },
  { name: 'Balade à cheval', icon: 'trail-sign-outline' as const, description: 'Balade guidée à cheval' },
  { name: 'Quad', icon: 'speedometer-outline' as const, description: 'Location et sortie en quad' },
  { name: 'Balade à dos de chameau', icon: 'walk-outline' as const, description: 'Promenade guidée' },
  { name: 'Jet-ski', icon: 'boat-outline' as const, description: 'Location de jet-ski' },
  { name: 'Parapente', icon: 'airplane-outline' as const, description: 'Vol accompagné' },
];

export default function ActivitiesScreen() {
  const [city, setCity] = useState('');
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { getUserLocation().then((location) => { if (location?.city) setCity(location.city); }); }, []);

  async function estimate(activity: string) {
    if (city.trim().length < 2) {
      Alert.alert('Ville requise', 'Saisissez la ville pour obtenir une estimation locale.');
      return;
    }
    setSelected(activity);
    setBusy(true);
    try {
      await estimatePrice({ kind: 'ask', cat: 'activity', city: city.trim(), query: `${activity}, pour une personne, dans la ville de ${city.trim()}` });
      router.push('/result');
    } catch (error) {
      Alert.alert('Estimation impossible', error instanceof Error ? error.message : 'Vérifiez la connexion puis réessayez.');
    } finally {
      setBusy(false);
      setSelected('');
    }
  }

  return <Screen><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <TopBar title="Activités" onBack={() => router.back()} />
    <Text style={s.title}>Quel est le prix de cette activité dans votre ville ?</Text>
    <Card><Text style={s.label}>VILLE</Text><View style={s.cityRow}><Ionicons name="location-outline" size={19} color={colors.blue700} /><TextInput value={city} onChangeText={setCity} placeholder="Ex. Marrakech" style={s.cityInput} /></View><Text style={s.hint}>La ville sert à adapter l’estimation locale.</Text></Card>
    <Text style={s.section}>Choisissez une activité</Text>
    {activities.map((activity) => <Pressable key={activity.name} disabled={busy} onPress={() => estimate(activity.name)} style={s.row}><View style={s.icon}><Ionicons name={activity.icon} size={21} color={colors.blue800} /></View><View style={s.info}><Text style={s.name}>{activity.name}</Text><Text style={s.description}>{activity.description}</Text></View>{busy && selected === activity.name ? <ActivityIndicator color={colors.blue700} /> : <Ionicons name="chevron-forward" size={19} color={colors.subtle} />}</Pressable>)}
  </ScrollView></Screen>;
}

const s = StyleSheet.create({
  page: { padding: 20, paddingBottom: 32, gap: 16 },
  title: { color: colors.ink, fontSize: 23, lineHeight: 30, fontWeight: '700' },
  label: { color: colors.subtle, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  cityInput: { flex: 1, height: 44, color: colors.ink, fontSize: 16, fontWeight: '600' },
  hint: { color: colors.muted, fontSize: 12, marginTop: 9 },
  section: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: 4 },
  row: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.blue50 },
  info: { flex: 1 },
  name: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  description: { color: colors.muted, fontSize: 12, marginTop: 4 },
});
