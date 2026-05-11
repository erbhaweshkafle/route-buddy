import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ApiError, type ListPlansResponse } from '@route-buddy/contracts';
import { AppButton } from '../../components/AppButton.js';
import { AppCard } from '../../components/AppCard.js';
import { AppHeader } from '../../components/AppHeader.js';
import { AppText } from '../../components/AppText.js';
import { Badge } from '../../components/Badge.js';
import { ErrorState } from '../../components/ErrorState.js';
import { LoadingState } from '../../components/LoadingState.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { subscriptionsApi } from '../../api/subscriptions.api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthMethods } from '../../app/providers/AuthProvider.js';
import { useAppDispatch } from '../../store/hooks.js';
import { userActions } from '../../store/slices/user.slice.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import type { AppStackScreenProps } from '../../navigation/types.js';

export function SubscriptionScreen({ navigation }: AppStackScreenProps<'Subscription'>) {
  const { user } = useAuth();
  const auth = useAuthMethods();
  const dispatch = useAppDispatch();

  const [plansRes, setPlansRes] = useState<ListPlansResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function loadPlans() {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await subscriptionsApi.listPlans();
      setPlansRes(res);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load plans');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  async function onUpgrade() {
    setActionError(null);
    setUpgrading(true);
    try {
      const res = await subscriptionsApi.upgrade({ plan: 'premium' });
      dispatch(userActions.setCurrent(res.user));
      // Refresh the full profile for any other derived fields.
      await auth.refreshProfile();
      navigation.goBack();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not upgrade');
    } finally {
      setUpgrading(false);
    }
  }

  async function onStartTrial() {
    setActionError(null);
    setUpgrading(true);
    try {
      const res = await subscriptionsApi.startTrial();
      dispatch(userActions.setCurrent(res.user));
      await auth.refreshProfile();
      navigation.goBack();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not start trial');
    } finally {
      setUpgrading(false);
    }
  }

  if (!user) return null;

  const isPremium = user.subscriptionPlan === 'premium';
  const isTrialing = user.subscriptionStatus === 'trialing';
  const hasUsedTrial = !!user.trialEndDate;

  return (
    <ScreenContainer>
      <AppHeader title="Subscription" onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scroll}>
        <AppText variant="h1">Choose your plan</AppText>
        <AppText variant="body" secondary style={styles.lede}>
          Cancel anytime. Billed monthly.
        </AppText>

        {loading ? (
          <LoadingState label="Loading plans…" />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={loadPlans} />
        ) : (
          <View style={styles.stack}>
            {plansRes?.plans.map((p) => {
              const current = p.id === user.subscriptionPlan;
              return (
                <AppCard
                  key={p.id}
                  elevation={p.id === 'premium' ? 'md' : 'sm'}
                  style={p.id === 'premium' ? styles.planCardPremium : undefined}
                >
                  <View style={styles.planHeader}>
                    <View style={styles.planHeaderLeft}>
                      <AppText variant="title">{p.name}</AppText>
                      <AppText variant="caption" secondary>
                        {p.priceUsd === 0 ? 'Free forever' : `$${p.priceUsd} / month`}
                      </AppText>
                    </View>
                    {current ? <Badge label="Current" tone="accent" /> : null}
                  </View>

                  <View style={styles.features}>
                    {p.features.map((f) => (
                      <View key={f} style={styles.featureRow}>
                        <View style={styles.dot} />
                        <AppText variant="body">{f}</AppText>
                      </View>
                    ))}
                  </View>
                </AppCard>
              );
            })}
          </View>
        )}

        {actionError ? (
          <AppText variant="small" style={styles.actionError}>
            {actionError}
          </AppText>
        ) : null}

        {!isPremium ? (
          <View style={styles.ctas}>
            <AppButton
              label={isTrialing ? 'Upgrade now' : 'Upgrade to Premium — $29/mo'}
              onPress={onUpgrade}
              loading={upgrading}
            />
            {!hasUsedTrial ? (
              <AppButton
                label="Start 7-day free trial"
                variant="secondary"
                onPress={onStartTrial}
                loading={upgrading}
                style={styles.trialBtn}
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.ctas}>
            <AppText variant="caption" muted center>
              You're on Premium. Manage billing from your provider's portal.
            </AppText>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: spacing.xxl },
  lede: { marginTop: spacing.xs, marginBottom: spacing.xl },
  stack: { gap: spacing.md },
  planCard: {},
  planCardPremium: {
    borderColor: colors.accent,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  planHeaderLeft: {},
  features: { gap: spacing.sm },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  ctas: { marginTop: spacing.xl, gap: spacing.md },
  trialBtn: {},
  actionError: { color: colors.error, marginTop: spacing.lg, textAlign: 'center' },
});
