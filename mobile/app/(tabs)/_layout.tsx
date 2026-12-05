import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../src/theme/colors';

const entries = [
  { name: 'index', label: 'Accueil', icon: 'home-outline' },
  { name: 'taxi', label: 'Taxi', icon: 'car-outline' },
  { name: 'history', label: 'Historique', icon: 'time-outline' },
  { name: 'profile', label: 'Profil', icon: 'person-outline' },
] as const;
function AppTabBar({ state }: any) {
  return <View style={s.bar}>{entries.slice(0,2).map((item) => tabItem(item, state))}<Pressable onPress={() => router.push('/scan')} style={s.scanButton}><View style={s.scanCircle}><Ionicons name="scan-outline" size={24} color="#fff"/></View></Pressable>{entries.slice(2).map((item) => tabItem(item, state))}</View>;
}
function tabItem(item: typeof entries[number], state: any) {
  const focused = state.routes[state.index]?.name === item.name;
  const color = focused ? colors.blue700 : colors.subtle;
  const href = item.name === 'index' ? '/' : `/${item.name}`;
  return <Pressable key={item.name} accessibilityRole="button" onPress={() => router.navigate(href as never)} style={s.item}><Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={21} color={color}/><Text style={[s.label,{color}]}>{item.label}</Text></Pressable>;
}
export default function TabLayout() {
  return <Tabs tabBar={(props) => <AppTabBar {...props}/>} screenOptions={{headerShown:false}}>
    <Tabs.Screen name="index"/><Tabs.Screen name="taxi"/><Tabs.Screen name="history"/><Tabs.Screen name="profile"/>
  </Tabs>;
}
const s=StyleSheet.create({bar:{height:76,paddingTop:8,paddingBottom:10,borderTopColor:colors.line,borderTopWidth:1,backgroundColor:'#fff',flexDirection:'row',alignItems:'center',justifyContent:'space-around',elevation:12},item:{flex:1,alignItems:'center',justifyContent:'center',gap:3},label:{fontSize:10,fontWeight:'600'},scanButton:{flex:1,alignItems:'center',justifyContent:'flex-start',marginTop:-28},scanCircle:{width:56,height:56,borderRadius:20,backgroundColor:colors.blue700,alignItems:'center',justifyContent:'center',borderWidth:5,borderColor:colors.bg}});
