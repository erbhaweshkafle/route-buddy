/**
 * Decode an encoded polyline string (Google / OSRM format) into
 * an array of {latitude, longitude} points for react-native-maps.
 *
 * Algorithm: https://developers.google.com/maps/documentation/utilities/polylinealgorithm
 * Kept inline because it's a small, stable 30 lines — no dependency needed.
 */
export interface LatLng {
  latitude: number;
  longitude: number;
}

export function decodePolyline(encoded: string, precision = 5): LatLng[] {
  const factor = Math.pow(10, precision);
  const coordinates: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    result = 0;
    shift = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    coordinates.push({ latitude: lat / factor, longitude: lng / factor });
  }

  return coordinates;
}
