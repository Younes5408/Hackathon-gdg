import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../theme/colors';

type Hotspot = { name: string; x: number; y: number; level: 'high' | 'medium' | 'low' };

const hotspots: Hotspot[] = [
  { name: 'Tanger', x: 67, y: 13, level: 'low' },
  { name: 'Fès', x: 70, y: 31, level: 'medium' },
  { name: 'Casablanca', x: 43, y: 39, level: 'medium' },
  { name: 'Marrakech', x: 48, y: 60, level: 'high' },
  { name: 'Agadir', x: 31, y: 80, level: 'medium' },
];

const levelStyle = {
  high: { color: '#E54F45', label: 'Élevée' },
  medium: { color: '#F2A33A', label: 'Modérée' },
  low: { color: '#49A981', label: 'Faible' },
} as const;

export function ScamHeatMap({ compact = false, detailed = false }: { compact?: boolean; detailed?: boolean }) {
  if (detailed) return <MarrakechMedinaMap compact={compact} />;
  return <View style={[styles.map, compact && styles.compact]}>
    <View style={styles.gridVertical} />
    <View style={styles.gridHorizontal} />
    <View style={[styles.land, compact && styles.landCompact]} />
    <View style={[styles.ridge, styles.ridgeOne]} />
    <View style={[styles.ridge, styles.ridgeTwo]} />
    {hotspots.map((spot) => {
      const level = levelStyle[spot.level];
      return <View key={spot.name} style={[styles.marker, { left: `${spot.x}%`, top: `${spot.y}%` }]}>
        <View style={[styles.heat, { backgroundColor: level.color }]} />
        <View style={[styles.dot, { backgroundColor: level.color }]} />
        <Text style={styles.city}>{spot.name}</Text>
      </View>;
    })}
    <View style={styles.compass}><Text style={styles.compassText}>N</Text><Text style={styles.compassArrow}>↑</Text></View>
  </View>;
}

/** Street tiles from OpenStreetMap with qualitative vigilance overlays. */
function MarrakechMedinaMap({ compact = false }: { compact?: boolean }) {
  return <View accessibilityLabel="OpenStreetMap map of the Marrakech medina with vigilance zones" style={[streetStyles.map, compact && streetStyles.compact]}>
    <WebView source={{ html: openStreetMapHtml }} originWhitelist={['*']} javaScriptEnabled domStorageEnabled userAgent="JustePrix/1.0" style={streetStyles.webView} />
  </View>;
}

const openStreetMapHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#map{height:100%;width:100%;margin:0;background:#e8e4d8}.leaflet-control-attribution{font-size:10px!important}.spot-label{background:rgba(255,255,255,.92);border:0;border-radius:5px;box-shadow:0 1px 5px #5558;color:#302c28;font:600 11px system-ui;padding:3px 6px}.leaflet-tooltip:before{display:none}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>
const map=L.map('map',{zoomControl:true,scrollWheelZoom:true}).setView([31.6258,-7.9891],16);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
const zones=[
 {name:'Jemaa el-Fna ? vigilance ?lev?e',lat:31.6258,lon:-7.9891,radius:210,color:'#e53935',opacity:.32},
 {name:'Souks ? vigilance mod?r?e',lat:31.6290,lon:-7.9890,radius:170,color:'#f28c28',opacity:.27},
 {name:'Mouassine ? vigilance mod?r?e',lat:31.6305,lon:-7.9857,radius:140,color:'#f4c542',opacity:.28},
 {name:'Riad Zitoun ? vigilance mod?r?e',lat:31.6217,lon:-7.9869,radius:165,color:'#f28c28',opacity:.25}
];
zones.forEach(z=>{L.circle([z.lat,z.lon],{radius:z.radius,color:z.color,weight:1,opacity:.65,fillColor:z.color,fillOpacity:z.opacity}).addTo(map).bindTooltip(z.name,{direction:'top',className:'spot-label'});L.circleMarker([z.lat,z.lon],{radius:5,color:'#fff',weight:2,fillColor:z.color,fillOpacity:1}).addTo(map).bindTooltip(z.name,{direction:'top',className:'spot-label'});});
</script></body></html>`;

const streetStyles = StyleSheet.create({
  map: { height: 430, borderRadius: 22, overflow: 'hidden', backgroundColor: '#e8e4d8', borderWidth: 1, borderColor: '#dccdb2' },
  compact: { height: 220 },
  webView: { flex: 1, backgroundColor: 'transparent' },
});

export function HeatLegend() {
  return <View style={styles.legend}>{Object.entries(levelStyle).map(([key, level]) => <View key={key} style={styles.legendItem}>
    <View style={[styles.legendDot, { backgroundColor: level.color }]} /><Text style={styles.legendText}>{level.label}</Text>
  </View>)}</View>;
}

const styles = StyleSheet.create({
  map: { height: 350, borderRadius: 22, backgroundColor: '#EAF2E9', overflow: 'hidden', borderWidth: 1, borderColor: '#D9E6D8', position: 'relative' },
  compact: { height: 220 },
  gridVertical: { position: 'absolute', left: '34%', top: 0, bottom: 0, width: 1, backgroundColor: '#DCE8DC' },
  gridHorizontal: { position: 'absolute', top: '50%', left: 0, right: 0, height: 1, backgroundColor: '#DCE8DC' },
  land: { position: 'absolute', left: '14%', top: '6%', width: '68%', height: '88%', backgroundColor: '#DCEBD8', borderRadius: 90, transform: [{ rotate: '-17deg' }] },
  landCompact: { left: '14%', top: '5%', width: '68%', height: '90%' },
  ridge: { position: 'absolute', height: 2, width: '60%', left: '21%', backgroundColor: '#C8DCC6', borderRadius: 2, transform: [{ rotate: '-24deg' }] },
  ridgeOne: { top: '36%' }, ridgeTwo: { top: '58%', left: '16%', transform: [{ rotate: '18deg' }] },
  marker: { position: 'absolute', width: 72, height: 44, alignItems: 'center', marginLeft: -12, marginTop: -12 },
  heat: { position: 'absolute', width: 42, height: 42, borderRadius: 21, opacity: 0.2 },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 4, borderWidth: 2, borderColor: '#fff' },
  city: { marginTop: 2, fontSize: 10, color: colors.ink, fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.82)', paddingHorizontal: 5, paddingVertical: 2, overflow: 'hidden', borderRadius: 5 },
  compass: { position: 'absolute', right: 12, top: 12, width: 27, height: 38, borderRadius: 10, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.85)', paddingTop: 3 },
  compassText: { fontSize: 9, fontWeight: '800', color: colors.muted }, compassArrow: { fontSize: 17, lineHeight: 20, color: colors.blue800, fontWeight: '700' },
  legend: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' }, legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 }, legendDot: { width: 9, height: 9, borderRadius: 5 }, legendText: { color: colors.muted, fontSize: 12 },
});
