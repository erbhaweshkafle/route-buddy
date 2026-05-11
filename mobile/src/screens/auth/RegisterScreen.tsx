import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ApiError } from '@route-buddy/contracts';
import { AppButton } from '../../components/AppButton.js';
import { AppCard } from '../../components/AppCard.js';
import { AppHeader } from '../../components/AppHeader.js';
import { AppInput } from '../../components/AppInput.js';
import { AppText } from '../../components/AppText.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { useAuthMethods } from '../../app/providers/AuthProvider.js';
import { colors } from '../../theme/colors.js';
import { spacing } from '../../theme/spacing.js';
import type { AuthScreenProps } from '../../navigation/types.js';

export function RegisterScreen({ navigation }: AuthScreenProps<'Register'>) {
  const auth = useAuthMethods();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit() {
    setFormError(null);
    setSubmitting(true);
    try {
      await auth.register({
        email: email.trim(),
        password,
        ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not create account';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenContainer>
      <AppHeader title="Create account" onBackPress={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.hero}>
          <AppText variant="h1">Let's get you rolling</AppText>
          <AppText variant="body" secondary style={styles.sub}>
            Free to start. 13 parcels a day on the free plan.
          </AppText>
        </View>

        <AppCard>
          <AppInput
            label="Full name"
            placeholder="Alex Driver"
            autoComplete="name"
            value={fullName}
            onChangeText={setFullName}
            returnKeyType="next"
          />
          <AppInput
            label="Email"
            placeholder="you@work.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            returnKeyType="next"
          />
          <AppInput
            label="Password"
            helper="Min 8 characters."
            placeholder="••••••••"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password-new"
            value={password}
            onChangeText={setPassword}
            returnKeyType="done"
            onSubmitEditing={onSubmit}
          />
          {formError ? (
            <AppText variant="small" style={styles.error}>
              {formError}
            </AppText>
          ) : null}
          <AppButton
            label="Create account"
            onPress={onSubmit}
            loading={submitting}
            disabled={!email || password.length < 8}
            style={styles.submit}
          />
        </AppCard>

        <View style={styles.footer}>
          <AppText variant="body" secondary>
            Already have an account?{' '}
          </AppText>
          <AppText
            variant="body"
            style={styles.link}
            onPress={() => navigation.navigate('Login')}
          >
            Sign in
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { marginBottom: spacing.lg },
  sub: { marginTop: spacing.xs },
  error: { color: colors.error, marginBottom: spacing.sm },
  submit: { marginTop: spacing.sm },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  link: { color: colors.accent, fontWeight: '600' },
});
