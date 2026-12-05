import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Heading, Screen, TopBar } from '../../src/components/ui';
import { colors } from '../../src/theme/colors';

type Coordinates = { latitude: number; longitude: number };
type Trip = { distanceKm: number; durationMinutes: number; price: number; rate: number };

export default function TaxiScreen() {
  const [from, setFrom] = useState('');
  const [destination, setDestination] = useState('');
  const [originCoordinates, setOriginCoordinates] = useState<Coordinates | null>(null);
  const [time, setTime] = useState<'jour' | 'nuit'>('jour');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [trip, setTrip] = useState<Trip | null>(null);

  async function useCurrentLocation() {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Localisation désactivée', 'Autorisez l’accès à votre position ou saisissez votre départ.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setOriginCoordinates(coordinates);
      const [place] = await Location.reverseGeocodeAsync(coordinates);
      const label = place
        ? [place.street, place.name, place.district, place.city || place.subregion]
            .filter((part, index, all): part is string => Boolean(part) && all.indexOf(part) === index)
            .join(', ')
        : '';
      setFrom(label || `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`);
      setTrip(null);
    } catch {
      Alert.alert('Position indisponible', 'Vérifiez que la localisation est activée puis réessayez.');
    } finally {
      setLocating(false);
    }
  }

  async function geocodePlace(query: string): Promise<Coordinates> {
    const search = /maroc|morocco/i.test(query) ? query : `${query}, Maroc`;
    const [place] = await Location.geocodeAsync(search);
    if (!place) throw new Error(`Lieu introuvable : ${query}`);
    return { latitude: place.latitude, longitude: place.longitude };
  }

  async function calculateTrip() {
    if (!from.trim() || !destination.trim()) {
      Alert.alert('Itinéraire incomplet', 'Indiquez un départ et une destination.');
      return;
    }
    setBusy(true);
    setTrip(null);
    try {
      const start = originCoordinates ?? await geocodePlace(from.trim());
      const end = await geocodePlace(destination.trim());
      const routeUrl = `https://router.project-osrm.org/route/v1/driving/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?overview=false`;
      const response = await fetch(routeUrl);
      if (!response.ok) throw new Error('Le calcul de l’itinéraire a échoué.');
      const result = await response.json() as {
        routes?: Array<{ distance: number; duration: number }>;
      };
      const route = result.routes?.[0];
      if (!route) throw new Error('Aucun itinéraire routier trouvé pour ces lieux.');

      const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
      const rate = time === 'jour' ? 0.20 : 0.30;
      const price = Math.round(distanceKm * rate * 100) / 100;
      setTrip({ distanceKm, durationMinutes: Math.round(route.duration / 60), price, rate });
    } catch (error) {
      Alert.alert('Itinéraire impossible', error instanceof Error ? error.message : 'Vérifiez les lieux saisis et réessayez.');
    } finally {
      setBusy(false);
    }
  }

  return <Screen><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <TopBar title="Taxi" />
    <Text style={s.title}>Préparez votre itinéraire et estimez son prix.</Text>
    <Card style={s.trip}>
      <Text style={s.label}>DÉPART</Text>
      <View style={s.inputRow}>
        <TextInput value={from} onChangeText={(value) => { setFrom(value); setOriginCoordinates(null); setTrip(null); }} style={[s.input, { flex: 1 }]} placeholder="Votre position ou adresse" />
        <Pressable accessibilityRole="button" accessibilityLabel="Utiliser ma position" onPress={useCurrentLocation} style={s.locationButton}>
          {locating ? <ActivityIndicator color={colors.blue700} size="small" /> : <Ionicons name="locate-outline" size={21} color={colors.blue700} />}
        </Pressable>
      </View>
      <View style={s.separator} />
      <Text style={s.label}>DESTINATION</Text>
      <TextInput value={destination} onChangeText={(value) => { setDestination(value); setTrip(null); }} style={s.input} placeholder="Saisissez la destination" />
      <View style={s.rail}><View style={s.dot} /><View style={s.dotted} /><View style={[s.dot, { backgroundColor: colors.blue700 }]} /></View>
    </Card>

    <Heading style={s.heading}>Moment du trajet</Heading>
    <View style={s.segment}>{(['jour', 'nuit'] as const).map((value) => <Pressable key={value} onPress={() => { setTime(value); setTrip(null); }} style={[s.segmentItem, time === value && s.segmentActive]}><Text style={[s.segmentText, time === value && s.segmentTextActive]}>{value === 'jour' ? 'Matin · 0,20 DH/km' : 'Nuit · 0,30 DH/km'}</Text></Pressable>)}</View>

    {trip && <Card style={s.result}>
      <Text style={s.label}>DISTANCE ROUTIÈRE</Text>
      <Text style={s.distance}>{trip.distanceKm.toFixed(1)} km</Text>
      <View style={s.resultLine}><Text style={s.resultLabel}>Durée estimée</Text><Text style={s.resultValue}>{trip.durationMinutes} min</Text></View>
      <View style={s.resultLine}><Text style={s.resultLabel}>Tarif appliqué</Text><Text style={s.resultValue}>{trip.rate.toFixed(2).replace('.', ',')} DH/km</Text></View>
      <View style={s.priceLine}><Text style={s.priceLabel}>Prix estimé</Text><Text style={s.price}>{trip.price.toFixed(2).replace('.', ',')} DH</Text></View>
    </Card>}

    <Button title={busy ? 'Calcul de l’itinéraire…' : 'Calculer les kilomètres et le prix'} disabled={busy || locating || !from.trim() || !destination.trim()} onPress={calculateTrip} icon={busy ? <ActivityIndicator color="#fff" /> : <Ionicons name="navigate-outline" size={18} color="#fff" />} />
    <Text style={s.note}>Distance routière calculée par itinéraire. Prix = kilomètres × tarif choisi.</Text>
  </ScrollView></Screen>;
}

const s = StyleSheet.create({
  page: { padding: 20, paddingBottom: 34, gap: 16 },
  title: { fontSize: 23, fontWeight: '700', color: colors.ink, lineHeight: 29, marginBottom: 4 },
  trip: { position: 'relative', paddingLeft: 22 },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: colors.subtle },
  input: { minHeight: 44, color: colors.ink, fontSize: 15, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  locationButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  separator: { height: 1, backgroundColor: colors.line, marginVertical: 3 },
  rail: { position: 'absolute', left: 11, top: 54, alignItems: 'center', gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue300 },
  dotted: { height: 40, borderLeftWidth: 1, borderColor: colors.blue300, borderStyle: 'dashed' },
  heading: { fontSize: 15 },
  segment: { backgroundColor: colors.blue100, borderRadius: 15, padding: 4, flexDirection: 'row' },
  segmentItem: { minHeight: 43, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingHorizontal: 4 },
  segmentActive: { backgroundColor: '#fff' },
  segmentText: { color: colors.muted, fontWeight: '600', fontSize: 12 },
  segmentTextActive: { color: colors.blue900 },
  result: { gap: 10 },
  distance: { fontSize: 34, fontWeight: '800', color: colors.ink },
  resultLine: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  resultLabel: { color: colors.muted },
  resultValue: { color: colors.ink, fontWeight: '700' },
  priceLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line, marginTop: 5, paddingTop: 14 },
  priceLabel: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  price: { color: colors.blue800, fontWeight: '800', fontSize: 24 },
  note: { textAlign: 'center', fontSize: 12, color: colors.muted, lineHeight: 18, paddingHorizontal: 8 },
});
