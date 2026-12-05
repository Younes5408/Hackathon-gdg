import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { Card, Heading, Screen } from '../../src/components/ui';
import { getHistory, Estimate } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';
import { getUserLocation } from '../../src/lib/location';
import { ScamHeatMap } from '../../src/components/ScamHeatMap';

const categories = [
  { name: 'Taxi', icon: 'car-outline' as const, tint: '#FFF4D6', ink: '#9A6B00', to: '/(tabs)/taxi' },
  { name: 'Restaurant', icon: 'restaurant-outline' as const, tint: '#FDEBE3', ink: '#B4532A', to: '/scan?mode=menu' },
  { name: 'Hôtel', icon: 'bed-outline' as const, tint: '#EDE9FB', ink: '#5B47B8', to: '/ask?cat=hotel' },
  { name: 'Courses', icon: 'basket-outline' as const, tint: '#E3F4EC', ink: '#1C7A50', to: '/ask?cat=courses' },
  { name: 'Activité', icon: 'bicycle-outline' as const, tint: '#E5F2F7', ink: '#26708A', to: '/activities' },
];
export default function HomeScreen() {
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<Estimate[]>([]);
  const [location, setLocation] = useState('Localisation en cours…');
  useEffect(() => { getUserLocation().then((value) => setLocation(value?.label || 'Localisation indisponible')); }, []);
  useFocusEffect(useCallback(() => {
    let active = true;
    getHistory().then((items) => { if (active) setRecent(items.slice(0, 3)); }).catch(() => {});
    return () => { active = false; };
  }, []));
  const goAsk = () => router.push({ pathname: '/ask', params: query ? { query } : {} });
  return <Screen><ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
    <View style={s.locationRow}><View><Text style={s.location}><Ionicons name="location-outline" size={15} color={colors.blue600} />  {location}</Text><Text style={s.greeting}>Bonjour, explorateur</Text></View><Pressable onPress={() => router.push('/(tabs)/profile')} style={s.avatar}><Text style={s.avatarText}>E</Text></Pressable></View>
    <View style={s.hero}><Text style={s.heroTitle}>Combien ça coûte, vraiment ?</Text><Text style={s.heroSub}>Un produit, un menu, une étiquette</Text><Pressable style={s.scanCta} onPress={() => router.push('/scan')}><Ionicons name="scan-outline" size={22} color={colors.blue900} /><Text style={s.scanCtaText}>Scanner un prix</Text></Pressable></View>
    <Pressable onPress={goAsk} style={s.search}><Ionicons name="search-outline" size={20} color={colors.muted} /><TextInput value={query} onChangeText={setQuery} onSubmitEditing={goAsk} returnKeyType="go" placeholder="Ou décrivez-le…" placeholderTextColor={colors.muted} style={s.searchInput} /><Ionicons name="mic-outline" size={19} color={colors.blue800} /></Pressable>
    <Heading style={s.section}>Que voulez-vous vérifier ?</Heading><View style={s.tiles}>{categories.map((item) => <Pressable key={item.name} onPress={() => router.push(item.to as never)} style={s.tile}><View style={[s.tileIcon, { backgroundColor: item.tint }]}><Ionicons name={item.icon} size={21} color={item.ink} /></View><Text style={s.tileLabel}>{item.name}</Text></Pressable>)}</View>
    <Card style={s.heatCard}><View style={s.heatHead}><View style={{ flex: 1 }}><Text style={s.heatTitle}>Vigilance touristique</Text><Text style={s.heatSub}>Carte OpenStreetMap · Marrakech</Text></View><Pressable onPress={() => router.push('/map')} accessibilityRole="button" accessibilityLabel="Ouvrir la carte détaillée"><Ionicons name="arrow-forward-circle" size={27} color={colors.blue700} /></Pressable></View><Pressable onPress={() => router.push('/map')}><ScamHeatMap detailed compact /></Pressable><Text style={s.heatNote}>Niveaux qualitatifs · signalements non vérifiés</Text></Card>
    <Card style={s.weekCard}><View style={s.weekHeader}><View><Text style={s.weekLabel}>Économisé cette semaine</Text><Text style={s.weekAmount}>— DH</Text><Text style={s.weekMeta}>{recent.length} vérification{recent.length > 1 ? 's' : ''} enregistrée{recent.length > 1 ? 's' : ''}</Text></View><Pressable onPress={() => router.push('/(tabs)/history')}><Text style={s.link}>Voir tout</Text></Pressable></View><View style={s.bars}>{['L','M','M','J','V','S','D'].map((d, i) => <View key={i} style={s.barItem}><View style={[s.bar, i === 6 && s.barToday]} /><Text style={s.barDay}>{d}</Text></View>)}</View></Card>
    <View style={s.recentHead}><Heading style={s.section}>Analyses récentes</Heading><Pressable onPress={() => router.push('/(tabs)/history')}><Text style={s.link}>Historique</Text></Pressable></View>
    {recent.length ? recent.map((item) => <Pressable key={item.id} style={s.recentRow} onPress={() => router.push({ pathname: '/result', params: { id: item.id } })}><View style={s.recentIcon}><Ionicons name="pricetag-outline" size={19} color={colors.blue700} /></View><View style={{ flex: 1 }}><Text style={s.recentTitle}>{item.title}</Text><Text style={s.recentMeta}>{item.cat} · {item.min}–{item.max} DH</Text></View><Ionicons name="chevron-forward" size={17} color={colors.subtle} /></Pressable>) : <Text style={s.empty}>Les vérifications enregistrées apparaîtront ici.</Text>}
  </ScrollView></Screen>;
}
const s = StyleSheet.create({
  page:{padding:20,paddingBottom:34,gap:16},locationRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},location:{fontSize:13,fontWeight:'600',color:colors.text},greeting:{fontSize:15,color:colors.muted,marginTop:7},avatar:{width:40,height:40,borderRadius:20,backgroundColor:colors.blue900,alignItems:'center',justifyContent:'center'},avatarText:{color:'#fff',fontWeight:'700'},
  hero:{backgroundColor:'#E4EEFB',borderRadius:26,padding:20,minHeight:188,justifyContent:'center'},heroTitle:{fontSize:29,fontWeight:'800',lineHeight:32,color:colors.ink,letterSpacing:-0.8},heroSub:{fontSize:14,color:colors.muted,marginTop:8},scanCta:{height:46,alignSelf:'flex-start',backgroundColor:'#fff',borderRadius:15,marginTop:17,paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:8},scanCtaText:{fontWeight:'700',color:colors.blue900},
  search:{height:54,borderRadius:17,borderWidth:1,borderColor:colors.line,backgroundColor:'#fff',paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:10},searchInput:{flex:1,color:colors.ink,fontSize:15},section:{fontSize:17,marginTop:3},tiles:{flexDirection:'row',flexWrap:'wrap',gap:10},tile:{width:'30%',backgroundColor:'#fff',borderRadius:16,borderWidth:1,borderColor:colors.line,padding:12,alignItems:'center',gap:8},tileIcon:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},tileLabel:{fontSize:12,fontWeight:'600',color:colors.text},
  weekCard:{padding:16},weekHeader:{flexDirection:'row',justifyContent:'space-between'},weekLabel:{color:colors.muted,fontSize:13,fontWeight:'600'},weekAmount:{fontSize:27,fontWeight:'800',color:colors.ink,marginTop:4},weekMeta:{fontSize:12,color:colors.muted,marginTop:3},link:{color:colors.blue700,fontWeight:'700',fontSize:13},bars:{height:60,flexDirection:'row',justifyContent:'space-around',alignItems:'flex-end',marginTop:10},barItem:{alignItems:'center',gap:4},bar:{width:13,height:24,borderRadius:8,backgroundColor:colors.blue100},barToday:{backgroundColor:colors.blue700},barDay:{fontSize:10,color:colors.subtle},
  heatCard:{padding:14,gap:10},heatHead:{flexDirection:'row',alignItems:'center'},heatTitle:{fontSize:15,fontWeight:'700',color:colors.ink},heatSub:{fontSize:12,color:colors.muted,marginTop:3},heatNote:{fontSize:10,color:colors.muted},
  recentHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:2},recentRow:{minHeight:64,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderBottomColor:colors.line},recentIcon:{width:40,height:40,borderRadius:13,backgroundColor:colors.blue50,alignItems:'center',justifyContent:'center'},recentTitle:{fontSize:14,fontWeight:'700',color:colors.ink},recentMeta:{fontSize:12,color:colors.muted,marginTop:3},empty:{color:colors.muted,fontSize:13,paddingVertical:12}
});


