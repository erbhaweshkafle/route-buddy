import { useCallback, useEffect, useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AdBanner } from '../../components/AdBanner.js';
import { AppCard } from '../../components/AppCard.js';
import { AppText } from '../../components/AppText.js';
import { Avatar } from '../../components/Avatar.js';
import { Badge } from '../../components/Badge.js';
import { EmptyState } from '../../components/EmptyState.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { SectionTitle } from '../../components/SectionTitle.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthMethods } from '../../app/providers/AuthProvider.js';
import { useSyncStatus } from '../../hooks/useSyncStatus.js';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { fetchParcels } from '../../store/thunks/parcels.thunks.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import { formatPlanLabel, formatQuota, formatRelativeTime } from '../../utils/format.js';
import type { AppStackParamList } from '../../navigation/types.js';

const FREE_LIMIT = 13;

/**
 * Dashboard. Designed to look real and alive for a client demo:
 *   - Greeting + avatar + offline indicator
 *   - Primary quota card (parcels used today)
 *   - Subscription card (with Upgrade CTA for free users)
 *   - Quick actions row (Scan / Optimize Route) — both wired
 *   - Recent activity section (empty state or 3 most-recent parcels)
 */
export function HomeScreen() {
  const { user } = useAuth();
  const authMethods = useAuthMethods();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const sync = useSyncStatus();
  const dispatch = useAppDispatch();

  const parcelIds = useAppSelector((s) => s.parcels.ids);
  const parcelsById = useAppSelector((s) => s.parcels.byId);
  const parcelStatus = useAppSelector((s) => s.parcels.status);

  useEffect(() => {
    if (parcelStatus === 'idle') dispatch(fetchParcels());
  }, [dispatch, parcelStatus]);

  const onRefresh = useCallback(async () => {
    await Promise.all([authMethods.refreshProfile(), dispatch(fetchParcels({ refresh: true }))]);
  }, [authMethods, dispatch]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const recent = useMemo(
    () => parcelIds.slice(0, 3).map((id) => parcelsById[id]).filter((p): p is NonNullable<typeof p> => !!p),
    [parcelIds, parcelsById]
  );

  const readyToOptimize = useMemo(
    () =>
      parcelIds
        .map((id) => parcelsById[id])
        .filter((p) => p && p.sync === 'synced' && p.deliveryStatus === 'pending')
        .slice(0, 50),
    [parcelIds, parcelsById]
  );

  if (!user) return null;

  const isPremium = user.subscriptionPlan === 'premium';
  const quotaUsed = user.parcelsUsedToday ?? 0;
  const quotaLimit = isPremium ? null : FREE_LIMIT;
  const quotaPct = isPremium ? 0 : Math.min(100, (quotaUsed / FREE_LIMIT) * 100);

  return (
    <ScreenContainer padded={false}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        {/* Hero greeting */}
        <View style={styles.hero}>
          <View style={styles.heroText}>
            <AppText variant="caption" secondary>
              {greeting}
            </AppText>
            <AppText variant="h1" numberOfLines={1}>
              {user.fullName ?? user.email?.split('@')[0] ?? 'Driver'}
            </AppText>
            {!sync.online ? (
              <View style={styles.offlinePill}>
                <View style={styles.offlineDot} />
                <AppText variant="small" style={styles.offlineText}>
                  Offline{sync.queued > 0 ? ` • ${sync.queued} queued` : ''}
                </AppText>
              </View>
            ) : sync.queued > 0 ? (
              <View style={styles.offlinePill}>
                <View style={[styles.offlineDot, { backgroundColor: colors.accent }]} />
                <AppText variant="small" style={styles.offlineText}>
                  Syncing {sync.queued}…
                </AppText>
              </View>
            ) : null}
          </View>
          <Avatar name={user.fullName} email={user.email} size={48} />
        </View>

        {/* Quota card */}
        <AppCard elevation="md" style={styles.quotaCard}>
          <View style={styles.quotaHeader}>
            <AppText variant="caption" secondary>
              Today's parcels
            </AppText>
            <Badge label={formatPlanLabel(user.subscriptionPlan)} tone={isPremium ? 'success' : 'neutral'} />
          </View>
          <AppText variant="display" style={styles.quotaNumber}>
            {quotaUsed}
          </AppText>
          <AppText variant="body" secondary>
            {formatQuota(quotaUsed, quotaLimit)}
          </AppText>
          {!isPremium ? (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${quotaPct}%` }]} />
              </View>
            </View>
          ) : null}
        </AppCard>

        {/* Subscription card */}
        <AppCard style={styles.subCard}>
          <View style={styles.rowBetween}>
            <View style={styles.subTextBlock}>
              <AppText variant="title">
                {isPremium ? 'Premium plan' : 'Upgrade to Premium'}
              </AppText>
              <AppText variant="caption" secondary style={styles.subBlurb}>
                {isPremium
                  ? 'Unlimited scans • no ads • priority support'
                  : 'Unlimited scans, no ads, 7-day free trial.'}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('Subscription')}
              style={({ pressed }) => [styles.subCta, pressed && styles.subCtaPressed]}
            >
              <AppText variant="caption" style={styles.subCtaLabel}>
                {isPremium ? 'Manage' : 'Upgrade'}
              </AppText>
            </Pressable>
          </View>
        </AppCard>

        {/* Quick actions */}
        <SectionTitle title="Quick actions" />
        <View style={styles.actionsRow}>
          <ActionTile
            icon="▣"
            label="Scan parcel"
            sub="Camera + barcode"
            onPress={() => navigation.navigate('Tabs', { screen: 'Scan' })}
          />
          <ActionTile
            icon="⌖"
            label="Optimize route"
            sub={readyToOptimize.length >= 2 ? `${readyToOptimize.length} stops ready` : 'Need 2+ stops'}
            disabled={readyToOptimize.length < 2}
            onPress={() =>
              navigation.navigate('RouteGenerate', {
                parcelIds: readyToOptimize.map((p) => p.id),
              })
            }
          />
        </View>

        {/* Recent activity */}
        <SectionTitle
          title="Recent parcels"
          action={
            recent.length > 0
              ? { label: 'See all', onPress: () => navigation.navigate('Tabs', { screen: 'Parcels' }) }
              : undefined
          }
        />
        {recent.length === 0 ? (
          <AppCard padded={false} style={styles.activityCard}>
            <EmptyState
              icon="📭"
              title="No activity yet"
              message="Scan your first parcel to see it here."
            />
          </AppCard>
        ) : (
          <AppCard padded={false} style={styles.activityCard}>
            {recent.map((p, i) => (
              <View key={p.id}>
                <Pressable
                  onPress={() => navigation.navigate('ParcelDetail', { id: p.id })}
                  style={({ pressed }) => [styles.recentRow, pressed && styles.recentRowPressed]}
                >
                  <View style={styles.recentLeft}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {p.recipientName || p.trackingNumber || 'Parcel'}
                    </AppText>
                    <AppText variant="caption" secondary numberOfLines={1}>
                      {p.address}
                    </AppText>
                  </View>
                  <AppText variant="small" muted>
                    {formatRelativeTime(p.createdAt)}
                  </AppText>
                </Pressable>
                {i < recent.length - 1 ? <View style={styles.recentDivider} /> : null}
              </View>
            ))}
          </AppCard>
        )}
      </ScrollView>

      {/* Free-plan bottom banner. Never on Scan / Route screens. */}
      <AdBanner />
    </ScreenContainer>
  );
}

function ActionTile({
  icon,
  label,
  sub,
  onPress,
  disabled,
}: {
  icon: string;
  label: string;
  sub: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.tile, pressed && !disabled && styles.tilePressed, disabled && styles.tileDisabled]}
    >
      <View style={styles.tileIcon}>
        <AppText variant="h2" style={{ color: colors.accent }}>
          {icon}
        </AppText>
      </View>
      <AppText variant="bodyStrong">{label}</AppText>
      <AppText variant="small" muted>
        {sub}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  heroText: { flex: 1, marginRight: spacing.md },

  offlinePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.warningSoft,
  },
  offlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.warning, marginRight: 6 },
  offlineText: { color: '#92400E', fontWeight: '600' },

  quotaCard: { marginBottom: spacing.md },
  quotaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  quotaNumber: { marginBottom: spacing.xs },
  progressWrap: { marginTop: spacing.md },
  progressTrack: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
  },

  subCard: {},
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subTextBlock: { flex: 1, marginRight: spacing.md },
  subBlurb: { marginTop: 2 },
  subCta: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
  },
  subCtaPressed: { backgroundColor: '#FFE0CC' },
  subCtaLabel: { color: colors.accent, fontWeight: '600' },

  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  tile: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  tilePressed: { backgroundColor: colors.background },
  tileDisabled: { opacity: 0.55 },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },

  activityCard: { overflow: 'hidden' },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  recentRowPressed: { backgroundColor: colors.background },
  recentLeft: { flex: 1, marginRight: spacing.md },
  recentDivider: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.lg },
});
