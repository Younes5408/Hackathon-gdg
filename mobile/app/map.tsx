import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, Heading, Screen, TopBar } from '../src/components/ui';
import { HeatLegend, ScamHeatMap } from '../src/components/ScamHeatMap';
import { colors } from '../src/theme/colors';

const zones = [
  { city: 'Jemaa el-Fna', area: 'Place · arnaques indiquées comme les plus fréquentes', level: 'Priorité', color: '#E54F45' },
  { city: 'Souk Semmarine', area: 'Accès nord depuis la place', level: 'Zone touristique', color: '#E98245' },
  { city: 'Place des Épices', area: 'Souks · au nord de Jemaa el-Fna', level: 'Zone touristique', color: '#E98245' },
  { city: 'Mouassine', area: 'Quartier et rue au nord-est de la place', level: 'À surveiller', color: '#F2A33A' },
  { city: 'Rue des Banques', area: 'Côté ouest de Jemaa el-Fna', level: 'À surveiller', color: '#F2A33A' },
  { city: 'Rue Riad Zitoun el Jdid', area: 'Axe sud vers le palais de la Bahia', level: 'À surveiller', color: '#F2A33A' },
  { city: 'Rue Bab Agnaou', area: 'Axe sud-ouest · porte Bab Agnaou', level: 'Zone touristique', color: '#E98245' },
  { city: 'Mosquée Koutoubia', area: 'Repère à l’ouest de la place', level: 'Repère', color: '#49A981' },
  { city: 'Place des Ferblantiers', area: 'Au sud-est, sur la route de la Bahia', level: 'Repère', color: '#49A981' },
  { city: 'Palais El Badi', area: 'Kasbah · au sud de la place des Ferblantiers', level: 'Repère', color: '#49A981' },
  { city: 'Mellah', area: 'Ancien quartier juif, au sud-est de la médina', level: 'Repère', color: '#49A981' },
];

export default function ScamMapScreen() {
  return <Screen><TopBar title="Vigilance touristique" onBack={() => router.back()} />
    <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <View><Heading>Médina de Marrakech</Heading><Text style={s.subtitle}>Les taches colorées montrent les zones de vigilance autour de Jemaa el-Fna, des souks et des axes voisins.</Text></View>
      <ScamHeatMap detailed />
      <HeatLegend />
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/?mlat=31.6258&mlon=-7.9891#map=17/31.6258/-7.9891')} style={s.mapLink}><Ionicons name="map-outline" size={18} color={colors.blue700} /><Text style={s.mapLinkText}>Voir le plan réel des rues dans OpenStreetMap</Text><Ionicons name="open-outline" size={15} color={colors.blue700} /></Pressable>
      <Card style={s.notice}><Ionicons name="information-circle-outline" size={20} color={colors.blue700} /><Text style={s.noticeText}>Ces niveaux sont qualitatifs et indiquent des zones touristiques de vigilance; ils ne représentent pas un comptage de signalements vérifiés. Le fond de carte et les rues proviennent d’OpenStreetMap.</Text></Card>
      <Heading style={s.section}>Rues et lieux à proximité</Heading>
      <Card style={s.list}>{zones.map((zone, index) => <View key={zone.city} style={[s.row, index < zones.length - 1 && s.divider]}>
        <View style={[s.zoneDot, { backgroundColor: zone.color }]} /><View style={s.zoneInfo}><Text style={s.city}>{zone.city}</Text><Text style={s.area}>{zone.area}</Text></View><Text style={[s.level, { color: zone.color }]}>{zone.level}</Text>
      </View>)}</Card>
      <Text style={s.footer}>Les grands axes relient la place aux souks au nord, à Mouassine au nord-est, à la Koutoubia à l’ouest et aux rues Riad Zitoun vers la Bahia au sud.</Text>
    </ScrollView>
  </Screen>;
}

const s = StyleSheet.create({
  page: { padding: 20, paddingBottom: 36, gap: 15 }, subtitle: { color: colors.muted, marginTop: 5, fontSize: 14, lineHeight: 20 },
  mapLink: { minHeight: 46, paddingHorizontal: 13, borderRadius: 12, backgroundColor: colors.blue50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, mapLinkText: { color: colors.blue700, fontSize: 13, fontWeight: '700' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, backgroundColor: colors.blue50 }, noticeText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 18 },
  section: { fontSize: 17, marginTop: 3 }, list: { paddingVertical: 4, paddingHorizontal: 14 }, row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10 }, divider: { borderBottomWidth: 1, borderBottomColor: colors.line }, zoneDot: { width: 10, height: 10, borderRadius: 5 }, zoneInfo: { flex: 1 }, city: { fontSize: 14, color: colors.ink, fontWeight: '700' }, area: { color: colors.muted, fontSize: 12, marginTop: 2 }, level: { fontSize: 12, fontWeight: '700' }, footer: { color: colors.muted, fontSize: 12, lineHeight: 18, paddingHorizontal: 2 },
});
