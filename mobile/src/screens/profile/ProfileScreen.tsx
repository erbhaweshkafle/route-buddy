import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppButton } from '../../components/AppButton.js';
import { AppCard } from '../../components/AppCard.js';
import { AppText } from '../../components/AppText.js';
import { Avatar } from '../../components/Avatar.js';
import { Badge } from '../../components/Badge.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { SectionTitle } from '../../components/SectionTitle.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useAuthMethods } from '../../app/providers/AuthProvider.js';
import { colors } from '../../theme/colors.js';
import { spacing } from '../../theme/spacing.js';
import { formatPlanLabel } from '../../utils/format.js';
import type { AppStackParamList } from '../../navigation/types.js';

export function ProfileScreen() {
  const { user } = useAuth();
  const authMethods = useAuthMethods();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  function confirmLogout() {
    Alert.alert('Sign out?', 'You will need to sign in again to use the app.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await authMethods.logout();
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  }

  return (
    <ScreenContainer padded={false}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero identity block */}
        <View style={styles.hero}>
          <Avatar name={user.fullName} email={user.email} size={72} />
          <AppText variant="h2" style={styles.name}>
            {user.fullName ?? 'Driver'}
          </AppText>
          {user.email ? (
            <AppText variant="body" secondary>
              {user.email}
            </AppText>
          ) : null}
          {user.phone ? (
            <AppText variant="caption" muted style={styles.phone}>
              {user.phone}
            </AppText>
          ) : null}
          <View style={styles.badgeRow}>
            <Badge
              label={formatPlanLabel(user.subscriptionPlan)}
              tone={user.subscriptionPlan === 'premium' ? 'success' : 'neutral'}
            />
            {user.subscriptionStatus === 'trialing' ? (
              <Badge label="Trial" tone="warning" />
            ) : null}
          </View>
        </View>

        <SectionTitle title="Account" />
        <AppCard padded={false}>
          <Row label="Role" value={user.role} />
          <Divider />
          <Row label="Plan" value={formatPlanLabel(user.subscriptionPlan)} />
          <Divider />
          <Row label="Status" value={user.subscriptionStatus} />
          <Divider />
          <Row
            label="Member since"
            value={new Date(user.createdAt).toLocaleDateString()}
          />
        </AppCard>

        <SectionTitle title="Subscription" />
        <AppButton
          label={
            user.subscriptionPlan === 'premium' ? 'Manage subscription' : 'Upgrade to Premium'
          }
          variant="secondary"
          onPress={() => navigation.navigate('Subscription')}
        />

        <SectionTitle title="Session" />
        <AppButton
          label="Sign out"
          variant="danger"
          loading={loggingOut}
          onPress={confirmLogout}
        />

        <View style={styles.footer}>
          <AppText variant="small" muted center>
            Routing Buddy • v0.1.0
          </AppText>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <AppText variant="caption" secondary>
        {label}
      </AppText>
      <AppText variant="body" numberOfLines={1} style={styles.rowValue}>
        {value}
      </AppText>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  name: { marginTop: spacing.md },
  phone: { marginTop: spacing.xs },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },

  row: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowValue: { flexShrink: 1, marginLeft: spacing.md, textAlign: 'right' },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.lg },

  footer: {
    marginTop: spacing.xxl,
    alignItems: 'center',
  },
});
