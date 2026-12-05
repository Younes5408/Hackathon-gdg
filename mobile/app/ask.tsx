import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Screen, TopBar } from '../src/components/ui';
import { EstimateInput, estimatePrice } from '../src/lib/api';
import { colors } from '../src/theme/colors';

type Cat='hotel'|'restaurant'|'courses'|'taxi';
const categories: {id:Cat;label:string;examples:string[]}[]=[
 {id:'hotel',label:'Hôtel',examples:['Chambre double, 2 nuits, centre-ville','Riad pour 4 personnes, 1 nuit']},
 {id:'restaurant',label:'Restaurant',examples:['Tajine poulet citron pour une personne','Thé à la menthe en terrasse']},
 {id:'courses',label:'Courses',examples:['1 kg de clémentines au marché','Huile d’argan, 250 ml']},
 {id:'taxi',label:'Taxi',examples:['Taxi de Hay Lazaret à la gare','Grand taxi pour l’aéroport']}
];
export default function AskScreen(){
 const params=useLocalSearchParams<{cat?:string;query?:string}>();const initial=(categories.find(c=>c.id===params.cat)?.id||'restaurant') as Cat;
 const [cat,setCat]=useState<Cat>(initial);const [query,setQuery]=useState(String(params.query||''));const [busy,setBusy]=useState(false);
 const selected=categories.find(c=>c.id===cat)!;
 async function submit(){if(query.trim().length<3)return;setBusy(true);try{const input:EstimateInput={kind:'ask',query:query.trim(),cat};if(cat==='taxi'){input.kind='taxi';input.destination=query.toLowerCase().includes('aéroport')?'Aéroport d’Oujda-Angads':"Gare d’Oujda";input.taxiType=query.toLowerCase().includes('grand taxi')?'grand':'petit';input.timeOfDay='jour';}await estimatePrice(input);router.replace('/result');}catch(error){Alert.alert('Analyse impossible',error instanceof Error?error.message:'Vérifiez la connexion puis réessayez.');}finally{setBusy(false);}}
 return <Screen><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"><TopBar title="Demander un prix" onBack={()=>router.back()}/>
 <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pills}>{categories.map(item=><Pressable key={item.id} onPress={()=>setCat(item.id)} style={[s.pill,cat===item.id&&s.pillActive]}><Text style={[s.pillText,cat===item.id&&s.pillTextActive]}>{item.label}</Text></Pressable>)}</ScrollView>
 <Card style={s.inputCard}><TextInput multiline value={query} onChangeText={setQuery} placeholder="Décrivez ce que vous voulez payer…" placeholderTextColor={colors.subtle} style={s.textarea}/><View style={s.inputFooter}><Text style={s.hint}>Écrivez ou dictez en français</Text><Pressable style={s.mic}><Ionicons name="mic-outline" size={20} color={colors.blue800}/></Pressable></View></Card>
 <Text style={s.examplesLabel}>Exemples</Text>{selected.examples.map(example=><Pressable key={example} onPress={()=>setQuery(example)} style={s.example}><Ionicons name="add-circle-outline" size={19} color={colors.blue700}/><Text style={s.exampleText}>{example}</Text></Pressable>)}
 <View style={{height:30}}/><Button title={busy?'Estimation en cours…':'Estimer le juste prix'} disabled={busy||query.trim().length<3} onPress={submit} icon={busy?<ActivityIndicator color="#fff"/>:<Ionicons name="sparkles-outline" size={18} color="#fff"/>}/>
 </ScrollView></Screen>;
}
const s=StyleSheet.create({page:{flexGrow:1,padding:20,paddingBottom:30,gap:17},pills:{gap:8,paddingVertical:3},pill:{paddingHorizontal:16,height:38,borderRadius:19,borderWidth:1,borderColor:colors.line,backgroundColor:'#fff',justifyContent:'center'},pillActive:{backgroundColor:colors.blue900,borderColor:colors.blue900},pillText:{fontSize:13,fontWeight:'600',color:colors.text},pillTextActive:{color:'#fff'},inputCard:{padding:12},textarea:{minHeight:150,textAlignVertical:'top',fontSize:16,color:colors.ink},inputFooter:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderTopWidth:1,borderColor:colors.line,paddingTop:9},hint:{fontSize:12,color:colors.muted},mic:{height:40,width:40,borderRadius:13,backgroundColor:colors.blue100,alignItems:'center',justifyContent:'center'},examplesLabel:{fontSize:15,fontWeight:'700',color:colors.ink},example:{minHeight:46,flexDirection:'row',gap:9,alignItems:'center',borderBottomWidth:1,borderBottomColor:colors.line,paddingVertical:8},exampleText:{fontSize:13,color:colors.text,flex:1}});
