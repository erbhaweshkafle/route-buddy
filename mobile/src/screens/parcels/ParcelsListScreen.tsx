import { useCallback, useEffect, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { DeliveryStatus } from '@route-buddy/contracts';
import { AdBanner } from '../../components/AdBanner.js';
import { AppButton } from '../../components/AppButton.js';
import { AppText } from '../../components/AppText.js';
import { Badge, type BadgeTone } from '../../components/Badge.js';
import { EmptyState } from '../../components/EmptyState.js';
import { ErrorState } from '../../components/ErrorState.js';
import { LoadingState } from '../../components/LoadingState.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { Skeleton } from '../../components/Skeleton.js';
import { fetchParcels } from '../../store/thunks/parcels.thunks.js';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { useSyncStatus } from '../../hooks/useSyncStatus.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import type { AppStackParamList } from '../../navigation/types.js';
import type { ParcelRecord } from '../../store/slices/parcels.slice.js';

/**
 * Parcel list.
 *
 * FlatList for virtualization. Keeps the layout "premium-light": a single
 * card per parcel with address, tracking (if any), and a right-side status
 * chip. Pending/failed sync badges appear inline for demo transparency.
 *
 * A persistent "Optimize route" CTA at the bottom uses the *synced* pending
 * parcels as the default set.
 */

const STATUS_TONE: Record<DeliveryStatus, BadgeTone> = {
  pending: 'neutral',
  out_for_delivery: 'accent',
  delivered: 'success',
  failed: 'error',
  returned: 'warning',
};

const STATUS_LABEL: Record<DeliveryStatus, string> = {
  pending: 'Pending',
  out_for_delivery: 'Out',
  delivered: 'Delivered',
  failed: 'Failed',
  returned: 'Returned',
};

export function ParcelsListScreen() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const sync = useSyncStatus();

  const ids = useAppSelector((s) => s.parcels.ids);
  const byId = useAppSelector((s) => s.parcels.byId);
  const status = useAppSelector((s) => s.parcels.status);
  const error = useAppSelector((s) => s.parcels.error);
  const total = useAppSelector((s) => s.parcels.total);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchParcels());
  }, [dispatch, status]);

  const items = useMemo(
    () => ids.map((id) => byId[id]).filter((p): p is ParcelRecord => !!p),
    [ids, byId]
  );

  const onRefresh = useCallback(() => {
    dispatch(fetchParcels({ refresh: true }));
  }, [dispatch]);

  const pendingDelivery = useMemo(
    () => items.filter((p) => p.deliveryStatus === 'pending' && p.sync === 'synced'),
    [items]
  );

  const showLoadingState = status === 'loading' && items.length === 0;
  const showErrorState = status === 'error' && items.length === 0;

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <View style={styles.headerTextBlock}>
          <AppText variant="h1">Parcels</AppText>
          <AppText variant="caption" secondary>
            {total} total{sync.queued > 0 ? ` • ${sync.queued} pending sync` : ''}
          </AppText>
        </View>
        <AppButton
          label="+ Add"
          variant="secondary"
          fullWidth={false}
          onPress={() => navigation.navigate('ParcelCreate', { source: 'manual' })}
        />
      </View>

      {showLoadingState ? (
        <View style={styles.skeletonWrap}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <Skeleton width="60%" height={16} />
              <View style={{ height: spacing.sm }} />
              <Skeleton width="90%" height={12} />
              <View style={{ height: spacing.xs }} />
              <Skeleton width="40%" height={12} />
            </View>
          ))}
        </View>
      ) : showErrorState ? (
        <ErrorState
          message={error ?? 'Could not load parcels'}
          onRetry={() => dispatch(fetchParcels())}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="📦"
          title="No parcels yet"
          message="Scan your first shipping label to get started."
          cta={{
            label: 'Scan parcel',
            onPress: () => navigation.navigate('Tabs', { screen: 'Scan' }),
          }}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          onRefresh={onRefresh}
          refreshing={status === 'refreshing'}
          renderItem={({ item }) => (
            <ParcelRow
              parcel={item}
              onPress={() => navigation.navigate('ParcelDetail', { id: item.id })}
            />
          )}
          ListFooterComponent={
            pendingDelivery.length >= 2 ? (
              <View style={styles.optimizeWrap}>
                <AppButton
                  label={`Optimize ${pendingDelivery.length} stops`}
                  onPress={() =>
                    navigation.navigate('RouteGenerate', {
                      parcelIds: pendingDelivery.map((p) => p.id),
                    })
                  }
                />
              </View>
            ) : null
          }
        />
      )}

      {/* Free-plan banner slot (never on Scan/Route screens). */}
      <AdBanner />
    </ScreenContainer>
  );
}

// ─── Row ──────────────────────────────────────────────────────────
const ParcelRow = ({ parcel, onPress }: { parcel: ParcelRecord; onPress: () => void }) => {
  const tone = STATUS_TONE[parcel.deliveryStatus as DeliveryStatus];
  const label = STATUS_LABEL[parcel.deliveryStatus as DeliveryStatus];

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowLeft}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {parcel.recipientName || parcel.trackingNumber || 'Parcel'}
        </AppText>
        <AppText variant="caption" secondary numberOfLines={1} style={styles.rowAddress}>
          {parcel.address}
        </AppText>
        <View style={styles.rowMeta}>
          {parcel.trackingNumber && parcel.recipientName ? (
            <AppText variant="small" muted numberOfLines={1}>
              {parcel.trackingNumber}
            </AppText>
          ) : null}
          {parcel.sync === 'pending' ? <Badge label="Queued" tone="warning" /> : null}
          {parcel.sync === 'failed' ? <Badge label="Failed" tone="error" /> : null}
        </View>
      </View>
      <View style={styles.rowRight}>
        <Badge label={label} tone={tone} />
      </View>
    </Pressable>
  );
};

// ─── Styles ───────────────────────────────────────────────────────
const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextBlock: { flex: 1, marginRight: spacing.md },

  listContent: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xxl },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  rowPressed: { backgroundColor: colors.background },
  rowLeft: { flex: 1, marginRight: spacing.md },
  rowAddress: { marginTop: 2 },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  rowRight: { alignItems: 'flex-end' },

  optimizeWrap: { marginTop: spacing.lg },

  skeletonWrap: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  skeletonCard: {
    padding: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
});

void LoadingState; // re-exported for potential future swap-in; keeps import
