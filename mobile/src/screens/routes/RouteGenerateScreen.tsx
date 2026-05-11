import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Switch, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ApiError } from '@route-buddy/contracts';
import { AppButton } from '../../components/AppButton.js';
import { AppCard } from '../../components/AppCard.js';
import { AppHeader } from '../../components/AppHeader.js';
import { AppText } from '../../components/AppText.js';
import { Badge } from '../../components/Badge.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { routesApi } from '../../api/routes.api.js';
import { useAppSelector } from '../../store/hooks.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import type { AppStackScreenProps } from '../../navigation/types.js';

/**
 * Pre-generation confirmation:
 *   - lists the selected parcels (in their input order)
 *   - toggles "Return to start" (round trip)
 *   - generate button hits /routes/generate, then pushes RouteMap
 *
 * Parcels missing lat/lng are flagged upfront — the backend would reject
 * the whole call otherwise.
 */
export function RouteGenerateScreen({ navigation, route }: AppStackScreenProps<'RouteGenerate'>) {
  const { parcelIds } = route.params;
  const byId = useAppSelector((s) => s.parcels.byId);
  const [roundTrip, setRoundTrip] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(
    () => parcelIds.map((id) => byId[id]).filter(Boolean),
    [parcelIds, byId]
  );

  const missingCoords = useMemo(
    () =>
      selected.filter(
        (p) => p && (typeof p.latitude !== 'number' || typeof p.longitude !== 'number')
      ),
    [selected]
  );

  useEffect(() => {
    // If user navigates in with 0/1 parcels, bounce.
    if (parcelIds.length < 2) navigation.goBack();
  }, [parcelIds.length, navigation]);

  async function onGenerate() {
    if (missingCoords.length > 0) {
      setError(
        `${missingCoords.length} parcel(s) are missing coordinates and can't be routed yet.`
      );
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      const res = await routesApi.generate({ parcelIds, returnToStart: roundTrip });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => void 0);
      navigation.replace('RouteMap', { routeId: res.route.id });
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => void 0);
      setError(err instanceof ApiError ? err.message : 'Could not generate route');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerPad}>
        <AppHeader title="Optimize route" onBackPress={() => navigation.goBack()} />
      </View>

      <FlatList
        data={selected}
        keyExtractor={(p) => p!.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <AppText variant="h1">Ready to optimize</AppText>
            <AppText variant="body" secondary style={styles.lede}>
              We'll find the fastest driving order for your {selected.length} stops.
            </AppText>

            <AppCard style={styles.optionCard}>
              <View style={styles.optionRow}>
                <View style={styles.optionTextBlock}>
                  <AppText variant="bodyStrong">Return to start</AppText>
                  <AppText variant="caption" secondary>
                    Closes the loop back to the first stop.
                  </AppText>
                </View>
                <Switch
                  value={roundTrip}
                  onValueChange={setRoundTrip}
                  trackColor={{ false: colors.border, true: colors.accent }}
                  thumbColor={colors.card}
                  ios_backgroundColor={colors.border}
                />
              </View>
            </AppCard>

            {missingCoords.length > 0 ? (
              <View style={styles.warning}>
                <Badge label="Missing coordinates" tone="warning" />
                <AppText variant="small" secondary style={styles.warningText}>
                  Set lat/lng on these parcels (tap Parcels → Detail) before routing.
                </AppText>
              </View>
            ) : null}

            <AppText variant="caption" secondary style={styles.stopsHeading}>
              Stops
            </AppText>
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={styles.stopRow}>
            <View style={styles.stopIndex}>
              <AppText variant="small" style={styles.stopIndexText}>
                {index + 1}
              </AppText>
            </View>
            <View style={styles.stopBody}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {item!.recipientName || item!.trackingNumber || 'Parcel'}
              </AppText>
              <AppText variant="caption" secondary numberOfLines={1}>
                {item!.address}
              </AppText>
            </View>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListFooterComponent={
          <View style={styles.footer}>
            {error ? (
              <AppText variant="small" style={styles.error}>
                {error}
              </AppText>
            ) : null}
            <AppButton
              label={generating ? 'Optimizing…' : 'Generate route'}
              onPress={onGenerate}
              loading={generating}
              disabled={missingCoords.length > 0}
            />
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerPad: { paddingHorizontal: spacing.lg },
  listContent: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xxl },

  lede: { marginTop: spacing.xs, marginBottom: spacing.lg },
  optionCard: { marginBottom: spacing.lg },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionTextBlock: { flex: 1, marginRight: spacing.md },

  warning: {
    padding: spacing.md,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  warningText: { marginTop: spacing.xs },

  stopsHeading: { marginTop: spacing.sm, marginBottom: spacing.sm },

  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  stopIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  stopIndexText: { color: colors.accent, fontWeight: '700' },
  stopBody: { flex: 1 },

  footer: { marginTop: spacing.lg },
  error: { color: colors.error, marginBottom: spacing.sm, textAlign: 'center' },
});
