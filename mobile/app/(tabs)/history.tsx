import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Card, Screen, TopBar } from '../../src/components/ui';
import { Estimate, setLatestEstimate } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';

const historyItems: Estimate[] = [
  { id: 'demo-taxi', cat: 'Taxi', title: 'Gare d’Oujda → Centre-ville', detail: 'Petit taxi · trajet de jour', min: 15, max: 25, unit: 'la course', asked: 30, samples: 0, why: ['Exemple de démonstration'], tip: 'Demandez le compteur ou convenez du prix avant le départ.', phrase: null, distance: 'Trajet local', duration: null, dishes: null, savedAt: '2026-12-04T10:30:00.000Z' },
  { id: 'demo-restaurant', cat: 'Restaurant', title: 'Tajine de poulet', detail: 'Exemple de prix au restaurant', min: 55, max: 85, unit: 'par plat', asked: null, samples: 0, why: ['Exemple de démonstration'], tip: 'Vérifiez le prix sur le menu avant de commander.', phrase: null, distance: null, duration: null, dishes: null, savedAt: '2026-12-03T16:00:00.000Z' },
  { id: 'demo-courses', cat: 'Courses', title: 'Eau minérale · 1,5 L', detail: 'Exemple de produit du quotidien', min: 5, max: 8, unit: 'la bouteille', asked: 10, samples: 0, why: ['Exemple de démonstration'], tip: 'Comparez avec le prix affiché en rayon.', phrase: null, distance: null, duration: null, dishes: null, savedAt: '2026-12-02T12:15:00.000Z' },
  { id: 'demo-hotel', cat: 'Hôtel', title: 'Chambre double', detail: 'Exemple pour une nuit', min: 350, max: 650, unit: 'la nuit', asked: null, samples: 0, why: ['Exemple de démonstration'], tip: 'Confirmez le tarif total et les frais avant réservation.', phrase: null, distance: null, duration: null, dishes: null, savedAt: '2026-11-29T09:00:00.000Z' },
  { id: 'demo-activity', cat: 'Activité', title: 'Visite guidée de la médina', detail: 'Exemple d’activité touristique', min: 100, max: 250, unit: 'par personne', asked: null, samples: 0, why: ['Exemple de démonstration'], tip: 'Demandez ce qui est inclus et la durée de la visite.', phrase: null, distance: null, duration: null, dishes: null, savedAt: '2026-11-27T14:00:00.000Z' },
];

const filters = [['Tout', ''], ['Taxi', 'Taxi'], ['Restaurant', 'Restaurant'], ['Hôtel', 'Hôtel'], ['Courses', 'Courses'], ['Activité', 'Activité']];
const normalizeCategory = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export default function HistoryScreen() {
  const [filter, setFilter] = useState('');
  const filtered = historyItems.filter((item) => !filter || normalizeCategory(item.cat) === normalizeCategory(filter));

  return <Screen><ScrollView contentContainerStyle={s.page}>
    <TopBar title="Historique" />
    <Text style={s.subtitle}>Vos vérifications et vos économies.</Text>
    <Card>
      <Text style={s.label}>VÉRIFICATIONS</Text>
      <Text style={s.total}>{historyItems.length}</Text>
      <Text style={s.caption}>Exemples fixes pour la démonstration. Ils ne proviennent pas de vérifications enregistrées.</Text>
      <View style={s.chart}>{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <View key={`${day}-${index}`} style={s.chartCol}><View style={[s.chartBar, index === 6 && s.chartBarActive]} /><Text style={s.day}>{day}</Text></View>)}</View>
      <View style={s.metrics}><View><Text style={s.metricValue}>{historyItems.length}</Text><Text style={s.metricLabel}>exemples</Text></View><View><Text style={s.metricValue}>—</Text><Text style={s.metricLabel}>prix justes</Text></View><View><Text style={s.metricValue}>—</Text><Text style={s.metricLabel}>économies</Text></View></View>
    </Card>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{filters.map(([label, value]) => <Pressable key={label} onPress={() => setFilter(value)} style={[s.filter, filter === value && s.filterActive]}><Text style={[s.filterText, filter === value && s.filterTextActive]}>{label}</Text></Pressable>)}</ScrollView>
    {filtered.map((item) => <Pressable key={item.id} onPress={() => { setLatestEstimate(item); router.push('/result'); }} style={s.row}>
      <View style={s.rowIcon}><Ionicons name="pricetag-outline" color={colors.blue700} size={20} /></View>
      <View style={{ flex: 1 }}><Text style={s.name}>{item.title}</Text><Text style={s.meta}>{item.cat} · {item.min}–{item.max} DH</Text></View>
      <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
    </Pressable>)}
  </ScrollView></Screen>;
}

const s = StyleSheet.create({
  page: { padding: 20, paddingBottom: 32, gap: 15 }, subtitle: { color: colors.muted, fontSize: 14, marginTop: -8 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }, total: { fontSize: 34, fontWeight: '800', color: colors.ink, marginTop: 8 },
  caption: { fontSize: 12, color: colors.muted, marginTop: 4, lineHeight: 18 }, chart: { height: 75, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', marginTop: 18 },
  chartCol: { alignItems: 'center', gap: 5 }, chartBar: { height: 40, width: 22, borderRadius: 7, backgroundColor: colors.blue100 }, chartBarActive: { backgroundColor: colors.blue700 }, day: { color: colors.subtle, fontSize: 10 },
  metrics: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, marginTop: 10 }, metricValue: { fontWeight: '800', color: colors.ink, fontSize: 16 }, metricLabel: { fontSize: 10, color: colors.muted, marginTop: 3 },
  filters: { gap: 8, paddingVertical: 2 }, filter: { paddingHorizontal: 15, height: 38, borderRadius: 19, backgroundColor: '#fff', borderColor: colors.line, borderWidth: 1, justifyContent: 'center' },
  filterActive: { backgroundColor: colors.blue900, borderColor: colors.blue900 }, filterText: { fontSize: 12, fontWeight: '600', color: colors.text }, filterTextActive: { color: '#fff' },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line }, rowIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.blue50, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '700', color: colors.ink, fontSize: 14 }, meta: { fontSize: 12, color: colors.muted, marginTop: 3 },
});
