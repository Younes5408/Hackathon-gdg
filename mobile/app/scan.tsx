import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { estimatePrice } from '../src/lib/api';
import { getUserLocation } from '../src/lib/location';
import { colors } from '../src/theme/colors';

export default function ScanScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [menu, setMenu] = useState(params.mode === 'menu');
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);

  async function analyze(uri?: string) {
    if (busy) return;
    if (!uri) {
      const capture = await camera.current?.takePictureAsync({ quality: 0.82 });
      uri = capture?.uri;
    }
    if (!uri) { Alert.alert('Analyse impossible', 'La caméra n’a pas fourni d’image.'); return; }
    setBusy(true);
    try {
      const location = await getUserLocation();
      await estimatePrice({ kind: menu ? 'menu' : 'scan', imageUri: uri, city: location?.city });
      router.replace('/result');
    } catch (error) {
      Alert.alert('Analyse impossible', error instanceof Error ? error.message : 'Vérifiez la connexion puis réessayez.');
    } finally { setBusy(false); }
  }
  async function pickImage() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!picked.canceled) await analyze(picked.assets[0]?.uri);
  }

  if (!permission) return <View style={s.permission}><ActivityIndicator color="#fff" /></View>;
  if (!permission.granted) return <View style={s.permission}><StatusBar style="light" /><Text style={s.permissionTitle}>Autoriser la caméra</Text><Text style={s.hint}>La caméra sert à identifier le produit ou à lire le menu.</Text><Pressable onPress={requestPermission} style={s.allow}><Text style={s.allowText}>Continuer</Text></Pressable><Pressable onPress={() => router.back()}><Text style={s.hint}>Retour</Text></Pressable></View>;

  return <View style={s.root}><StatusBar style="light" /><CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} />
    <View style={s.shadeTop} />
    <View style={s.top}><Pressable onPress={() => router.back()} style={s.circle}><Ionicons name="close" size={23} color="#fff" /></Pressable><View style={s.segment}><Pressable onPress={() => setMenu(false)} style={[s.segmentItem, !menu && s.segmentActive]}><Text style={[s.segmentText, !menu && s.segmentTextActive]}>Produit</Text></Pressable><Pressable onPress={() => setMenu(true)} style={[s.segmentItem, menu && s.segmentActive]}><Text style={[s.segmentText, menu && s.segmentTextActive]}>Menu</Text></Pressable></View><Pressable onPress={() => setTorch(!torch)} style={s.circle}><Ionicons name={torch ? 'flash' : 'flash-outline'} size={20} color="#fff" /></Pressable></View>
    <View style={s.focus}><View style={s.corners}><View style={[s.corner,s.tl]} /><View style={[s.corner,s.tr]} /><View style={[s.corner,s.bl]} /><View style={[s.corner,s.br]} /><View style={s.beam} /></View><Text style={s.hint}>{menu ? 'Cadrez le menu en entier' : 'Cadrez l’article et son prix'}</Text></View>
    <View style={s.bottom}><View style={s.actionRow}><Pressable onPress={pickImage} style={s.sideAction}><Ionicons name="image-outline" size={23} color="#fff" /><Text style={s.sideLabel}>Importer</Text></Pressable><Pressable disabled={busy} onPress={() => analyze()} style={s.shutterOuter}><View style={s.shutterInner}>{busy ? <ActivityIndicator color={colors.blue900} /> : <Ionicons name="scan-outline" size={28} color={colors.blue900} />}</View></Pressable><Pressable onPress={() => router.push('/ask')} style={s.sideAction}><Ionicons name="create-outline" size={23} color="#fff" /><Text style={s.sideLabel}>Écrire</Text></Pressable></View><Text style={s.shutterLabel}>{busy ? 'Analyse en cours…' : 'Analyser'}</Text></View>
    {busy && <View style={s.loading}><ActivityIndicator color={colors.blue700} /><Text style={s.loadingText}>Identification de l’article…</Text></View>}
  </View>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:'#0b1725',justifyContent:'space-between'},permission:{flex:1,backgroundColor:'#0b1725',alignItems:'center',justifyContent:'center',padding:30,gap:14},permissionTitle:{color:'#fff',fontSize:22,fontWeight:'700'},hint:{color:'rgba(255,255,255,.78)',fontSize:14,textAlign:'center'},allow:{backgroundColor:'#fff',paddingHorizontal:24,paddingVertical:14,borderRadius:14},allowText:{color:colors.blue900,fontWeight:'700'},
 shadeTop:{position:'absolute',left:0,right:0,top:0,height:150,backgroundColor:'rgba(0,0,0,.28)'},top:{paddingTop:58,paddingHorizontal:20,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},circle:{width:44,height:44,borderRadius:14,backgroundColor:'rgba(0,0,0,.4)',alignItems:'center',justifyContent:'center'},segment:{flexDirection:'row',padding:4,borderRadius:16,backgroundColor:'rgba(0,0,0,.45)'},segmentItem:{height:36,minWidth:82,alignItems:'center',justifyContent:'center',borderRadius:12},segmentActive:{backgroundColor:'#fff'},segmentText:{color:'#fff',fontWeight:'600'},segmentTextActive:{color:colors.blue900},
 focus:{alignItems:'center',gap:20},corners:{width:250,height:250,position:'relative'},corner:{position:'absolute',width:36,height:36,borderColor:'#fff'},tl:{left:0,top:0,borderLeftWidth:4,borderTopWidth:4,borderTopLeftRadius:16},tr:{right:0,top:0,borderRightWidth:4,borderTopWidth:4,borderTopRightRadius:16},bl:{left:0,bottom:0,borderLeftWidth:4,borderBottomWidth:4,borderBottomLeftRadius:16},br:{right:0,bottom:0,borderRightWidth:4,borderBottomWidth:4,borderBottomRightRadius:16},beam:{position:'absolute',top:'50%',left:10,right:10,height:1,backgroundColor:'rgba(255,255,255,.55)'},
 bottom:{paddingHorizontal:28,paddingBottom:36},actionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},sideAction:{width:76,alignItems:'center',gap:6},sideLabel:{color:'#fff',fontSize:12,fontWeight:'600'},shutterOuter:{width:82,height:82,borderRadius:41,borderWidth:4,borderColor:'#fff',alignItems:'center',justifyContent:'center'},shutterInner:{width:68,height:68,borderRadius:34,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},shutterLabel:{color:'#fff',textAlign:'center',fontWeight:'700',marginTop:7},loading:{position:'absolute',bottom:150,left:24,right:24,padding:18,borderRadius:20,backgroundColor:'#fff',alignItems:'center',gap:9},loadingText:{color:colors.ink,fontWeight:'600'}
});

