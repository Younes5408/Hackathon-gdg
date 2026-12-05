import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button, Card, Heading, Screen, TopBar } from '../../src/components/ui';
import { estimatePrice } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';

export default function TaxiScreen() {
  const [from, setFrom] = useState('Hay Lazaret, Oujda');
  const [destination, setDestination] = useState('Gare d’Oujda');
  const [type, setType] = useState<'petit'|'grand'>('petit');
  const [time, setTime] = useState<'jour'|'nuit'>('jour');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try { await estimatePrice({ kind: 'taxi', query: from + ' vers ' + destination, destination, taxiType: type, timeOfDay: time }); router.push('/result'); }
    catch (error) { Alert.alert('Analyse impossible', error instanceof Error ? error.message : 'Vérifiez la connexion puis réessayez.'); }
    finally { setBusy(false); }
  }
  return <Screen><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <TopBar title="Taxi" />
    <Text style={s.title}>Le juste prix de votre course, avant de monter.</Text>
    <Card style={s.trip}><Text style={s.label}>DÉPART</Text><TextInput value={from} onChangeText={setFrom} style={s.input} /><View style={s.separator} /><Text style={s.label}>DESTINATION</Text><TextInput value={destination} onChangeText={setDestination} style={s.input} placeholder="Saisissez la destination" /><View style={s.rail}><View style={s.dot} /><View style={s.dotted} /><View style={[s.dot,{backgroundColor:colors.blue700}]} /></View></Card>
    <View style={s.map}><View style={s.road1} /><View style={s.road2} /><View style={s.road3} /><View style={s.route}><View style={s.pinA} /><View style={s.routeLine} /><View style={s.pinB} /></View><View style={s.mapCaption}><Ionicons name="navigate-outline" size={15} color={colors.blue800} /><Text style={s.mapText}>Aperçu du trajet</Text></View></View>
    <Heading style={s.heading}>Type de taxi</Heading><View style={s.segment}>{(['petit','grand'] as const).map((v) => <Pressable key={v} onPress={() => setType(v)} style={[s.segmentItem,type===v&&s.segmentActive]}><Text style={[s.segmentText,type===v&&s.segmentTextActive]}>{v==='petit'?'Petit taxi':'Grand taxi'}</Text></Pressable>)}</View>
    <Heading style={s.heading}>Moment du trajet</Heading><View style={s.segment}>{(['jour','nuit'] as const).map((v) => <Pressable key={v} onPress={() => setTime(v)} style={[s.segmentItem,time===v&&s.segmentActive]}><Text style={[s.segmentText,time===v&&s.segmentTextActive]}>{v==='jour'?'Jour':'Nuit'}</Text></Pressable>)}</View>
    <Button title={busy ? 'Analyse en cours…' : 'Analyser le prix'} disabled={busy || !destination.trim()} onPress={submit} icon={busy?<ActivityIndicator color="#fff" />:<Ionicons name="sparkles-outline" size={18} color="#fff" />} />
    <Text style={s.note}>Estimation indicative basée sur le trajet et le type de taxi sélectionnés.</Text>
  </ScrollView></Screen>;
}
const s=StyleSheet.create({page:{padding:20,paddingBottom:34,gap:16},title:{fontSize:23,fontWeight:'700',color:colors.ink,lineHeight:29,marginBottom:4},trip:{position:'relative',paddingLeft:22},label:{fontSize:10,fontWeight:'800',letterSpacing:1,color:colors.subtle},input:{height:39,color:colors.ink,fontSize:15,fontWeight:'600'},separator:{height:1,backgroundColor:colors.line,marginVertical:3},rail:{position:'absolute',left:11,top:46,alignItems:'center',gap:2},dot:{width:8,height:8,borderRadius:4,backgroundColor:colors.blue300},dotted:{height:34,borderLeftWidth:1,borderColor:colors.blue300,borderStyle:'dashed'},map:{height:165,borderRadius:20,backgroundColor:'#E8EEF2',overflow:'hidden',position:'relative',justifyContent:'center',alignItems:'center'},road1:{position:'absolute',height:16,width:'140%',backgroundColor:'#fff',transform:[{rotate:'-18deg'}]},road2:{position:'absolute',height:14,width:'140%',backgroundColor:'#fff',transform:[{rotate:'32deg'}]},road3:{position:'absolute',height:10,width:'140%',backgroundColor:'#DDE5E8',transform:[{rotate:'72deg'}]},route:{position:'absolute',left:'27%',top:'42%',width:'45%',height:28,flexDirection:'row',alignItems:'center'},pinA:{width:12,height:12,borderRadius:6,backgroundColor:colors.blue700,borderWidth:3,borderColor:'#fff'},routeLine:{height:3,flex:1,backgroundColor:colors.blue500},pinB:{width:12,height:12,borderRadius:6,backgroundColor:colors.blue900,borderWidth:3,borderColor:'#fff'},mapCaption:{position:'absolute',bottom:12,right:12,backgroundColor:'#fff',paddingHorizontal:11,paddingVertical:8,borderRadius:12,flexDirection:'row',alignItems:'center',gap:6},mapText:{color:colors.blue800,fontWeight:'700',fontSize:12},heading:{fontSize:15},segment:{backgroundColor:colors.blue100,borderRadius:15,padding:4,flexDirection:'row'},segmentItem:{height:43,flex:1,alignItems:'center',justifyContent:'center',borderRadius:12},segmentActive:{backgroundColor:'#fff'},segmentText:{color:colors.muted,fontWeight:'600'},segmentTextActive:{color:colors.blue900},note:{textAlign:'center',fontSize:12,color:colors.muted,lineHeight:18,paddingHorizontal:8}});

