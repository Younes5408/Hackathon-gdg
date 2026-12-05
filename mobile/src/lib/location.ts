import * as Location from 'expo-location';

export type UserLocation = { label: string; city: string };

let cachedLocation: UserLocation | null = null;
let locationRequest: Promise<UserLocation | null> | null = null;

export function getUserLocation(): Promise<UserLocation | null> {
  if (cachedLocation) return Promise.resolve(cachedLocation);
  if (locationRequest) return locationRequest;
  locationRequest = (async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return null;
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [place] = await Location.reverseGeocodeAsync(position.coords);
      if (!place) return null;
      const city = place.city || place.subregion || place.region || '';
      const label = [place.district || place.subregion, city].filter((part, index, all): part is string => Boolean(part) && all.indexOf(part) === index).join(', ');
      if (!label) return null;
      cachedLocation = { label, city: city || label };
      return cachedLocation;
    } catch { return null; }
    finally { locationRequest = null; }
  })();
  return locationRequest;
}
