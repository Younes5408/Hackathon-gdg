export type Dish = { name: string; min: number; max: number; asked: number };
export type Estimate = {
  id: string; cat: string; title: string; detail: string; min: number; max: number; unit: string;
  asked?: number | null; samples: number; why: string[]; tip: string;
  phrase?: { darija: string; fr: string } | null; distance?: string | null; duration?: string | null;
  dishes?: Dish[] | null; savedAt?: string;
};
export type ObjectIdentification = {
  id: string; kind: 'identification'; nature: string; name: string;
  pricePrediction: {
    matchedProducts: string[]; region: string; minPrice: number | null; maxPrice: number | null;
    averagePrice: number | null; currency: string;
  } | null;
  pricePredictionError: string | null;
};
export type EstimateResult = Estimate | ObjectIdentification;
export type EstimateInput = {
  kind: 'scan' | 'menu' | 'ask' | 'taxi'; query?: string; imageUri?: string; cat?: 'hotel' | 'restaurant' | 'courses' | 'taxi' | 'activity';
  destination?: string; taxiType?: 'petit' | 'grand'; timeOfDay?: 'jour' | 'nuit'; city?: string;
};

import { Platform } from 'react-native';
import { File as ExpoFile } from 'expo-file-system';
import { getUserLocation } from './location';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '');
let latestEstimate: EstimateResult | null = null;

export function setLatestEstimate(value: EstimateResult) { latestEstimate = value; }
export function getLatestEstimate() { return latestEstimate; }

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) {
    let message = `Erreur ${response.status}`;
    try { const body = await response.json(); message = body.error?.message || message; } catch { /* response has no JSON body */ }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function estimatePrice(input: EstimateInput): Promise<EstimateResult> {
  const city = input.city || (await getUserLocation())?.city;
  const form = new FormData();
  form.append('kind', input.kind);
  if (input.query) form.append('query', input.query);
  if (input.cat) form.append('cat', input.cat);
  if (input.destination) form.append('destination', input.destination);
  if (input.taxiType) form.append('taxiType', input.taxiType);
  if (input.timeOfDay) form.append('timeOfDay', input.timeOfDay);
  if (city) form.append('city', city);
  if (input.imageUri) {
    const fileName = input.imageUri.split('/').pop() || 'capture.jpg';
    if (Platform.OS === 'web') {
      const imageBlob = await (await fetch(input.imageUri)).blob();
      form.append('image', imageBlob, fileName);
    } else {
      const imageFile = new ExpoFile(input.imageUri);
      form.append('image', imageFile as unknown as Blob, fileName);
    }
  }
  const result = await api<EstimateResult>('/api/estimate', { method: 'POST', body: form });
  setLatestEstimate(result);
  return result;
}

export async function getHistory(): Promise<Estimate[]> {
  const result = await api<{ items: Estimate[] }>('/api/history');
  return result.items;
}

export async function saveHistory(value: Estimate): Promise<Estimate> {
  return api<Estimate>('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
}
