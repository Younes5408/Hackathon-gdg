import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Heading, Screen, TopBar } from '../src/components/ui';
import { Estimate, EstimateResult, getHistory, getLatestEstimate, saveHistory, setLatestEstimate } from '../src/lib/api';
import { colors } from '../src/theme/colors';

function verdict(asked: number, min: number, max: number) {
  if (asked < min) return { label: 'Bonne affaire', text: (min - asked) + ' DH sous le juste prix. Vous pouvez accepter.', color: colors.fair, bg: colors.fairBg };
  if (asked <= max) return { label: 'Juste prix', text: 'Ce prix est dans la fourchette habituelle.', color: colors.fair, bg: colors.fairBg };
  if (asked <= max * 1.2) return { label: 'Un peu cher', text: Math.round(asked - max) + ' DH au-dessus. Négociez un peu.', color: colors.warn, bg: colors.warnBg };
  return { label: 'Trop cher', text: Math.round(asked - max) + ' DH au-dessus du juste prix.', color: colors.over, bg: colors.overBg };
}
export default function ResultScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const [data, setData] = useState<EstimateResult | null>(getLatestEstimate());
  const [price, setPrice] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(!getLatestEstimate());
  const [showWhy, setShowWhy] = useState(true);
  useEffect(() => {
    if (params.id) {
      getHistory().then((items) => { const found = items.find((item) => item.id === params.id); if (found) { setData(found); setLatestEstimate(found); setPrice(found.asked?.toString() || ''); } }).catch(() => {}).finally(() => setLoading(false));
    } else { const current = getLatestEstimate(); if (current) { setData(current); setPrice('asked' in current ? current.asked?.toString() || '' : ''); setLoading(false); } }
  }, [params.id]);
  const amount = Number(price);
  const priceData = data && 'min' in data ? data : null;
  const opinion = useMemo(() => priceData && Number.isFinite(amount) && amount > 0 ? verdict(amount, priceData.min, priceData.max) : null, [amount, priceData]);
  const scaleMin = priceData ? Math.floor(priceData.min * 0.5) : 0;
  const scaleMax = priceData ? Math.ceil(Math.max(priceData.max * 1.6, (amount || priceData.max) * 1.1)) : 1;
  const pricePosition = priceData && amount > 0 ? Math.min(97, Math.max(3, ((amount - scaleMin) / (scaleMax - scaleMin)) * 100)) : null;
  const fairStart = priceData ? ((priceData.min - scaleMin) / (scaleMax - scaleMin)) * 100 : 0;
  const fairWidth = priceData ? ((priceData.max - priceData.min) / (scaleMax - scaleMin)) * 100 : 0;
  if (loading) return <Screen><View style={s.center}><ActivityIndicator color={colors.blue700} /></View></Screen>;
  if (!data) return <Screen><TopBar title="Résultat" onBack={() => router.back()} /><View style={s.center}><Text style={s.muted}>Aucune analyse à afficher.</Text><Button title="Nouvelle vérification" onPress={() => router.replace('/')} /></View></Screen>;
  if (data && 'kind' in data && data.kind === 'identification') return <Screen><View style={{ flex: 1, padding: 20, justifyContent: 'space-between' }}><TopBar title="Objet identifié" onBack={() => router.back()} /><View style={{ flex: 1, justifyContent: 'center' }}><Card><Text style={s.cardLabel}>Nature</Text><Text style={{ color: colors.ink, fontSize: 20, fontWeight: '700', marginTop: 8 }}>{data.nature}</Text><Text style={[s.cardLabel, { marginTop: 24 }]}>Nom identifié</Text><Text style={{ color: colors.ink, fontSize: 25, fontWeight: '800', marginTop: 8 }}>{data.name}</Text></Card><Card><Text style={s.cardLabel}>Estimation pour le Maroc</Text>{data.pricePrediction ? <><Text style={{ color: colors.ink, fontSize: 27, fontWeight: '800', marginTop: 8 }}>{data.pricePrediction.minPrice ?? '—'}–{data.pricePrediction.maxPrice ?? '—'} DH</Text><Text style={s.muted}>Prix moyen estimé : {data.pricePrediction.averagePrice ?? '—'} DH</Text>{data.pricePrediction.matchedProducts.length > 0 && <Text style={s.muted}>Produit rapproché : {data.pricePrediction.matchedProducts.join(', ')}</Text>}</> : <Text style={s.muted}>{data.pricePredictionError || 'Aucune estimation trouvée dans le catalogue.'}</Text>}</Card></View><Button title="Scanner un autre objet" onPress={() => router.replace('/scan')} /></View></Screen>;
  if (!('min' in data)) return <Screen><View style={s.center}><Text style={s.muted}>Aucune estimation disponible.</Text><Button title="Nouvelle vérification" onPress={() => router.replace('/')} /></View></Screen>;
  async function save() {
    try { const value = { ...data!, ...(Number(price) > 0 ? { asked: Number(price) } : {}) }; await saveHistory(value as Estimate); setSaved(true); Alert.alert('Enregistré', 'Ajouté à votre historique.'); }
    catch (error) { Alert.alert('Enregistrement impossible', error instanceof Error ? error.message : 'Vérifiez la connexion.'); }
  }
  return <Screen><ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
    <TopBar title={data.cat} onBack={() => router.back()} right={<Pressable accessibilityRole="button" onPress={save}><Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={21} color={colors.blue800} /></Pressable>} />
    <View style={s.product}><View style={s.productIcon}><Ionicons name="pricetag-outline" size={24} color={colors.blue700} /></View><View style={{flex:1}}><Text style={s.title}>{data.title}</Text><Text style={s.detail}>{data.detail}</Text></View></View>
    {data.dishes?.length ? <Card><Text style={s.cardLabel}>Menu · {data.dishes.length} plats analysés</Text>{data.dishes.map((dish) => <View key={dish.name} style={s.dish}><View style={{flex:1}}><Text style={s.dishName}>{dish.name}</Text><Text style={s.dishMeta}>Juste prix {dish.min}–{dish.max} DH</Text></View><Text style={s.dishPrice}>{dish.asked} DH</Text></View>)}</Card> : null}
    <Card><Text style={s.cardLabel}>Juste prix estimé</Text><Text style={s.range}>{data.min} – {data.max}<Text style={s.currency}> DH</Text></Text><Text style={s.unit}>{data.unit}</Text><View style={s.track}><View style={[s.fairZone, { left: fairStart + '%', width: fairWidth + '%' }]} />{pricePosition !== null && <View style={[s.marker, { left: pricePosition + '%', backgroundColor: opinion?.color || colors.blue700 }]} />}</View><View style={s.rangeEnds}><Text>{data.min} DH</Text><Text>{data.max} DH</Text></View>{data.distance && <View style={s.stats}><Text style={s.stat}>{data.distance}</Text><Text style={s.stat}>{data.duration}</Text></View>}</Card>
    <Text style={s.fieldLabel}>Prix annoncé par le vendeur</Text><View style={s.inputWrap}><TextInput value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="Entrez le prix annoncé" style={s.input} /><Text style={s.dh}>DH</Text></View>
    <View style={[s.banner, { backgroundColor: opinion?.bg || colors.blue50 }]}><Ionicons name={opinion ? 'checkmark-circle' : 'information-circle-outline'} size={22} color={opinion?.color || colors.blue700} /><View style={{flex:1}}><Text style={[s.bannerTitle, {color:opinion?.color || colors.blue800}]}>{opinion?.label || 'À vérifier'}</Text><Text style={[s.bannerText, {color:colors.text}]}>{opinion?.text || 'Entrez le prix annoncé pour savoir s’il est juste.'}</Text></View></View>
    <Card><Heading style={s.section}>Conseil de négociation</Heading><Text style={s.body}>{data.tip}</Text></Card>
    {data.phrase && <Card><View style={s.inline}><Heading style={s.section}>Phrase utile en darija</Heading><Ionicons name="volume-high-outline" size={20} color={colors.blue700} /></View><Text style={s.darija}>{data.phrase.darija}</Text><Text style={s.body}>{data.phrase.fr}</Text></Card>}
    <Card><Text onPress={() => setShowWhy(!showWhy)} style={s.whyTitle}>Pourquoi ce prix ?  {showWhy ? '⌃' : '⌄'}</Text>{showWhy && <>{data.why.map((item) => <Text key={item} style={s.whyItem}>✓  {item}</Text>)}<Text style={s.samples}>Estimation de l’agent · prix indicatif, sans relevés vérifiés</Text></>}</Card>
    <View style={s.actions}><Button title="Nouvelle vérification" secondary onPress={() => router.replace('/')} /><Button title={saved ? 'Enregistré' : 'Enregistrer'} onPress={save} /></View>
  </ScrollView></Screen>;
}
const s=StyleSheet.create({
 page:{padding:20,paddingBottom:32,gap:14},center:{flex:1,alignItems:'center',justifyContent:'center',padding:30,gap:16},muted:{color:colors.muted},product:{flexDirection:'row',alignItems:'center',gap:13,paddingVertical:6},productIcon:{width:48,height:48,borderRadius:16,backgroundColor:colors.blue100,alignItems:'center',justifyContent:'center'},title:{fontSize:21,fontWeight:'700',color:colors.ink},detail:{fontSize:13,color:colors.muted,marginTop:4},cardLabel:{fontSize:13,fontWeight:'600',color:colors.muted},range:{fontSize:42,fontWeight:'800',letterSpacing:-1.5,color:colors.ink,marginTop:6},currency:{fontSize:18,fontWeight:'700'},unit:{color:colors.muted,fontSize:13},track:{height:10,borderRadius:5,backgroundColor:colors.line,marginTop:27,position:'relative'},fairZone:{position:'absolute',top:0,bottom:0,borderRadius:5,backgroundColor:colors.fair},marker:{position:'absolute',top:-7,width:4,height:24,borderRadius:2,marginLeft:-2},rangeEnds:{flexDirection:'row',justifyContent:'space-between',marginTop:8},stats:{flexDirection:'row',gap:10,marginTop:15},stat:{flex:1,textAlign:'center',backgroundColor:colors.blue50,padding:10,borderRadius:12,color:colors.blue800,fontWeight:'700'},fieldLabel:{fontSize:14,fontWeight:'700',color:colors.ink,marginBottom:-8},inputWrap:{height:56,backgroundColor:'#fff',borderWidth:1,borderColor:colors.lineStrong,borderRadius:14,flexDirection:'row',alignItems:'center',paddingHorizontal:16},input:{flex:1,fontSize:19,fontWeight:'700',color:colors.ink},dh:{fontWeight:'700',color:colors.muted},banner:{borderRadius:14,padding:14,flexDirection:'row',gap:10,alignItems:'flex-start'},bannerTitle:{fontWeight:'800',fontSize:15},bannerText:{fontSize:13,lineHeight:19,marginTop:3},section:{fontSize:16},body:{color:colors.text,fontSize:14,lineHeight:21,marginTop:8},inline:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},darija:{fontSize:17,fontWeight:'700',color:colors.ink,marginTop:13},whyTitle:{fontSize:16,fontWeight:'700',color:colors.ink},whyItem:{fontSize:13,color:colors.text,marginTop:12},samples:{fontSize:11,color:colors.subtle,marginTop:13},actions:{flexDirection:'row',gap:10},dish:{flexDirection:'row',alignItems:'center',paddingVertical:12,borderTopWidth:1,borderTopColor:colors.line},dishName:{fontWeight:'700',color:colors.ink},dishMeta:{fontSize:12,color:colors.muted,marginTop:3},dishPrice:{fontWeight:'700',color:colors.text}
});


