import { useCallback, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { DeliveryStatus } from '@route-buddy/contracts';
import { AppButton } from '../../components/AppButton.js';
import { AppCard } from '../../components/AppCard.js';
import { AppHeader } from '../../components/AppHeader.js';
import { AppText } from '../../components/AppText.js';
import { Badge } from '../../components/Badge.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { SectionTitle } from '../../components/SectionTitle.js';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { deleteParcel, updateParcelStatus } from '../../store/thunks/parcels.thunks.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import type { AppStackScreenProps } from '../../navigation/types.js';

const STATUS_OPTIONS: { value: DeliveryStatus; label: string; tone: 'success' | 'accent' | 'neutral' | 'error' }[] = [
  { value: 'pending', label: 'Pending', tone: 'neutral' },
  { value: 'out_for_delivery', label: 'Out for delivery', tone: 'accent' },
  { value: 'delivered', label: 'Delivered', tone: 'success' },
  { value: 'failed', label: 'Failed', tone: 'error' },
];

export function ParcelDetailScreen({ navigation, route }: AppStackScreenProps<'ParcelDetail'>) {
  const { id } = route.params;
  const parcel = useAppSelector((s) => s.parcels.byId[id]);
  const dispatch = useAppDispatch();
  const [mutating, setMutating] = useState(false);

  const meta = useMemo(() => {
    if (!parcel) return [];
    return [
      { k: 'Address', v: parcel.address },
      ...(parcel.recipientName ? [{ k: 'Recipient', v: parcel.recipientName }] : []),
      ...(parcel.recipientPhone ? [{ k: 'Phone', v: parcel.recipientPhone }] : []),
      ...(parcel.trackingNumber ? [{ k: 'Tracking', v: parcel.trackingNumber }] : []),
      ...(parcel.courierName ? [{ k: 'Courier', v: parcel.courierName }] : []),
      ...(parcel.notes ? [{ k: 'Notes', v: parcel.notes }] : []),
      { k: 'Created', v: new Date(parcel.createdAt).toLocaleString() },
    ];
  }, [parcel]);

  const onSetStatus = useCallback(
    async (status: DeliveryStatus) => {
      if (!parcel || parcel.sync === 'pending') return;
      setMutating(true);
      try {
        await dispatch(updateParcelStatus(parcel.id, status));
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => void 0);
      } catch {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => void 0);
      } finally {
        setMutating(false);
      }
    },
    [dispatch, parcel]
  );

  const onDelete = useCallback(() => {
    if (!parcel) return;
    Alert.alert('Delete parcel?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await dispatch(deleteParcel(parcel.id));
          navigation.goBack();
        },
      },
    ]);
  }, [dispatch, navigation, parcel]);

  if (!parcel) {
    return (
      <ScreenContainer>
        <AppHeader title="Parcel" onBackPress={() => navigation.goBack()} />
        <View style={styles.missing}>
          <AppText variant="body" secondary>
            This parcel is no longer available.
          </AppText>
        </View>
      </ScreenContainer>
    );
  }

  const isQueued = parcel.sync === 'pending';

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerPad}>
        <AppHeader title="Parcel" onBackPress={() => navigation.goBack()} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <AppText variant="caption" secondary>
            Delivery to
          </AppText>
          <AppText variant="h1" style={styles.heroAddr}>
            {parcel.recipientName || parcel.trackingNumber || 'Parcel'}
          </AppText>
          <AppText variant="body" secondary>
            {parcel.address}
          </AppText>
          <View style={styles.heroBadges}>
            <Badge
              label={STATUS_OPTIONS.find((s) => s.value === parcel.deliveryStatus)?.label ?? parcel.deliveryStatus}
              tone={STATUS_OPTIONS.find((s) => s.value === parcel.deliveryStatus)?.tone ?? 'neutral'}
            />
            {isQueued ? <Badge label="Queued to sync" tone="warning" /> : null}
          </View>
        </View>

        <SectionTitle title="Update status" />
        <AppCard padded={false}>
          {STATUS_OPTIONS.map((opt, idx) => {
            const active = parcel.deliveryStatus === opt.value;
            const disabled = isQueued || mutating;
            return (
              <View key={opt.value}>
                <View style={styles.statusRow}>
                  <View style={styles.statusRowLeft}>
                    <AppText variant="bodyStrong" style={{ color: active ? colors.accent : colors.text }}>
                      {opt.label}
                    </AppText>
                    {active ? (
                      <AppText variant="small" secondary>
                        Current
                      </AppText>
                    ) : null}
                  </View>
                  <AppButton
                    label={active ? 'Set' : 'Set'}
                    variant={active ? 'primary' : 'secondary'}
                    size="md"
                    fullWidth={false}
                    onPress={() => void onSetStatus(opt.value)}
                    disabled={disabled || active}
                  />
                </View>
                {idx < STATUS_OPTIONS.length - 1 ? <View style={styles.divider} /> : null}
              </View>
            );
          })}
        </AppCard>

        <SectionTitle title="Details" />
        <AppCard padded={false}>
          {meta.map((m, idx) => (
            <View key={m.k}>
              <View style={styles.metaRow}>
                <AppText variant="caption" secondary>
                  {m.k}
                </AppText>
                <AppText variant="body" numberOfLines={2} style={styles.metaValue}>
                  {m.v}
                </AppText>
              </View>
              {idx < meta.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          ))}
        </AppCard>

        <View style={styles.danger}>
          <AppButton label="Delete parcel" variant="danger" onPress={onDelete} />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerPad: { paddingHorizontal: spacing.lg },
  scroll: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xxl },

  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  hero: { marginBottom: spacing.lg },
  heroAddr: { marginTop: spacing.xs, marginBottom: spacing.xs },
  heroBadges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  statusRowLeft: { flex: 1, marginRight: spacing.md },

  metaRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  metaValue: { marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.lg },

  danger: { marginTop: spacing.xl },
});

void radius; // keep import alive in case we add a status-chip radius later
