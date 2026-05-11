import { useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, type Region } from 'react-native-maps';
import { ApiError, type Route } from '@route-buddy/contracts';
import { AppHeader } from '../../components/AppHeader.js';
import { AppText } from '../../components/AppText.js';
import { Badge } from '../../components/Badge.js';
import { ErrorState } from '../../components/ErrorState.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { routesApi } from '../../api/routes.api.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import { decodePolyline, type LatLng } from '../../utils/polyline.js';
import type { AppStackScreenProps } from '../../navigation/types.js';

/**
 * Route map: polyline + numbered stop markers + a bottom sheet summary.
 *
 * Not implementing live driver tracking, traffic overlays, or realtime — per
 * the brief. Keeps re-renders cheap: polyline + markers are memoized, and
 * we fit the map once per route change, not per render.
 */

const { height: SCREEN_H } = Dimensions.get('window');
const SHEET_PEEK = 180;
const SHEET_EXPANDED = Math.max(260, SCREEN_H * 0.45);

export function RouteMapScreen({ navigation, route }: AppStackScreenProps<'RouteMap'>) {
  const { routeId } = route.params;
  const [routeDoc, setRouteDoc] = useState<Route | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const mapRef = useRef<MapView | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await routesApi.get(routeId);
        if (active) setRouteDoc(res.route);
      } catch (err) {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not load route');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [routeId]);

  const polyline = useMemo<LatLng[]>(
    () => (routeDoc?.routePolyline ? decodePolyline(routeDoc.routePolyline) : []),
    [routeDoc?.routePolyline]
  );

  const stops = useMemo(
    () =>
      (routeDoc?.optimizedStops ?? []).map((s) => ({
        id: s.parcelId,
        order: s.order,
        lat: s.lat,
        lng: s.lng,
        address: s.address ?? '',
      })),
    [routeDoc?.optimizedStops]
  );

  const initialRegion: Region | undefined = useMemo(() => {
    if (stops.length === 0) return undefined;
    const lats = stops.map((s) => s.lat);
    const lngs = stops.map((s) => s.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latitude = (minLat + maxLat) / 2;
    const longitude = (minLng + maxLng) / 2;
    const latitudeDelta = Math.max(0.01, (maxLat - minLat) * 1.4);
    const longitudeDelta = Math.max(0.01, (maxLng - minLng) * 1.4);
    return { latitude, longitude, latitudeDelta, longitudeDelta };
  }, [stops]);

  useEffect(() => {
    if (!mapRef.current || stops.length < 2) return;
    mapRef.current.fitToCoordinates(
      stops.map((s) => ({ latitude: s.lat, longitude: s.lng })),
      {
        edgePadding: { top: 80, right: 40, bottom: SHEET_PEEK + 40, left: 40 },
        animated: true,
      }
    );
  }, [stops]);

  if (loading) {
    return (
      <ScreenContainer>
        <AppHeader title="Route" onBackPress={() => navigation.goBack()} />
        <View style={styles.centered}>
          <AppText variant="caption" secondary>
            Optimizing…
          </AppText>
        </View>
      </ScreenContainer>
    );
  }

  if (error || !routeDoc) {
    return (
      <ScreenContainer>
        <AppHeader title="Route" onBackPress={() => navigation.goBack()} />
        <ErrorState
          message={error ?? 'Route not found'}
          onRetry={() => navigation.goBack()}
          retryLabel="Go back"
        />
      </ScreenContainer>
    );
  }

  return (
    <View style={styles.root}>
      {initialRegion ? (
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          initialRegion={initialRegion}
          loadingEnabled
          toolbarEnabled={false}
          showsCompass
          showsPointsOfInterest={false}
        >
          {polyline.length > 0 ? (
            <Polyline
              coordinates={polyline}
              strokeColor={colors.accent}
              strokeWidth={5}
              lineJoin="round"
              lineCap="round"
            />
          ) : null}
          {stops.map((s) => (
            <Marker
              key={`${s.id}-${s.order}`}
              coordinate={{ latitude: s.lat, longitude: s.lng }}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
            >
              <View style={styles.marker}>
                <AppText variant="small" style={styles.markerLabel}>
                  {s.order + 1}
                </AppText>
              </View>
            </Marker>
          ))}
        </MapView>
      ) : null}

      {/* Top-left back button, over the map */}
      <View style={styles.backWrap}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
        >
          <AppText variant="bodyStrong" style={{ color: colors.text }}>
            ‹
          </AppText>
        </Pressable>
      </View>

      {/* Bottom sheet */}
      <Pressable
        onPress={() => setSheetExpanded((v) => !v)}
        style={[styles.sheet, { height: sheetExpanded ? SHEET_EXPANDED : SHEET_PEEK }]}
      >
        <View style={styles.sheetHandle} />
        <View style={styles.sheetHeader}>
          <View style={styles.sheetHeaderLeft}>
            <AppText variant="title">Optimized route</AppText>
            <AppText variant="caption" secondary>
              {stops.length} stops
            </AppText>
          </View>
          <Badge
            label={sheetExpanded ? 'Tap to collapse' : 'Tap for stops'}
            tone="accent"
          />
        </View>

        <View style={styles.metricsRow}>
          <Metric label="Distance" value={formatDistance(routeDoc.totalDistance)} />
          <Metric label="ETA" value={formatDuration(routeDoc.estimatedDuration)} />
        </View>

        {sheetExpanded ? (
          <ScrollView contentContainerStyle={styles.stopsList}>
            {stops.map((s) => (
              <View key={`stop-${s.order}`} style={styles.stopLine}>
                <View style={styles.stopBullet}>
                  <AppText variant="small" style={styles.stopBulletText}>
                    {s.order + 1}
                  </AppText>
                </View>
                <AppText variant="body" numberOfLines={2} style={styles.stopAddr}>
                  {s.address || `${s.lat.toFixed(4)}, ${s.lng.toFixed(4)}`}
                </AppText>
              </View>
            ))}
          </ScrollView>
        ) : null}
      </Pressable>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption" secondary>
        {label}
      </AppText>
      <AppText variant="h2">{value}</AppText>
    </View>
  );
}

function formatDistance(meters?: number): string {
  if (!meters || meters <= 0) return '—';
  const km = meters / 1000;
  return km >= 10 ? `${km.toFixed(0)} km` : `${km.toFixed(1)} km`;
}

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return '—';
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return `${h}h ${rem}m`;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  backWrap: { position: 'absolute', top: 52, left: spacing.lg, zIndex: 2 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnPressed: { backgroundColor: colors.background },

  marker: {
    minWidth: 28,
    minHeight: 28,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  markerLabel: { color: colors.textInverse, fontWeight: '700' },

  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
    elevation: 6,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.sm,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetHeaderLeft: {},

  metricsRow: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md },
  metric: { flex: 1 },

  stopsList: { paddingTop: spacing.md, paddingBottom: spacing.md },
  stopLine: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  stopBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  stopBulletText: { color: colors.accent, fontWeight: '700' },
  stopAddr: { flex: 1 },
});
