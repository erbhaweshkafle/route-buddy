import { useCallback, useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppCard } from '../../components/AppCard.js';
import { AppText } from '../../components/AppText.js';
import { Avatar } from '../../components/Avatar.js';
import { Badge } from '../../components/Badge.js';
import { EmptyState } from '../../components/EmptyState.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { SectionTitle } from '../../components/SectionTitle.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthMethods } from '../../app/providers/AuthProvider.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import { formatPlanLabel, formatQuota } from '../../utils/format.js';
import type { AppStackParamList } from '../../navigation/types.js';

const FREE_LIMIT = 13;

/**
 * Dashboard. Designed to look real and alive for a client demo:
 *   - Greeting + avatar
 *   - Primary quota card (parcels used today)
 *   - Subscription card (with Upgrade CTA for free users)
 *   - Quick actions row (Scan / Optimize Route — placeholders until 6b)
 *   - Recent activity section (empty state for a fresh account)
 */
export function HomeScreen() {
  const { user } = useAuth();
  const authMethods = useAuthMethods();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const onRefresh = useCallback(async () => {
    await authMethods.refreshProfile();
  }, [authMethods]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  if (!user) return null;

  const isPremium = user.subscriptionPlan === 'premium';
  const quotaUsed = user.parcelsUsedToday ?? 0;
  const quotaLimit = isPremium ? null : FREE_LIMIT;
  const quotaPct = isPremium ? 0 : Math.min(100, (quotaUsed / FREE_LIMIT) * 100);

  return (
    <ScreenContainer padded={false}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={colors.accent} />}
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
          <ActionTile icon="⇆" label="Scan parcel" sub="Coming soon" />
          <ActionTile icon="⌖" label="Optimize route" sub="Coming soon" />
        </View>

        {/* Recent activity */}
        <SectionTitle title="Recent activity" />
        <AppCard padded={false} style={styles.activityCard}>
          <EmptyState
            icon="📭"
            title="No activity yet"
            message="Scan your first parcel to see it here."
          />
        </AppCard>
      </ScrollView>
    </ScreenContainer>
  );
}

function ActionTile({ icon, label, sub }: { icon: string; label: string; sub: string }) {
  return (
    <View style={styles.tile}>
      <View style={styles.tileIcon}>
        <AppText variant="h2" style={{ color: colors.accent }}>
          {icon}
        </AppText>
      </View>
      <AppText variant="bodyStrong">{label}</AppText>
      <AppText variant="small" muted>
        {sub}
      </AppText>
    </View>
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
});
