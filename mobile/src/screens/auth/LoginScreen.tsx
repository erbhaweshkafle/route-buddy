import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ApiError } from '@route-buddy/contracts';
import { AppButton } from '../../components/AppButton.js';
import { AppCard } from '../../components/AppCard.js';
import { AppInput } from '../../components/AppInput.js';
import { AppText } from '../../components/AppText.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { useAuthMethods } from '../../app/providers/AuthProvider.js';
import { colors } from '../../theme/colors.js';
import { spacing } from '../../theme/spacing.js';
import type { AuthScreenProps } from '../../navigation/types.js';

export function LoginScreen({ navigation }: AuthScreenProps<'Login'>) {
  const auth = useAuthMethods();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit() {
    setFormError(null);
    setSubmitting(true);
    try {
      await auth.login({ email: email.trim(), password });
      // Nav switch happens automatically via RootNavigator.
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not sign in';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function onPhoneTap() {
    navigation.navigate('OtpVerify', { phone: '' });
  }

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.hero}>
          <AppText variant="display">Welcome back</AppText>
          <AppText variant="body" secondary style={styles.sub}>
            Sign in to pick up where you left off.
          </AppText>
        </View>

        <AppCard>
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
            placeholder="••••••••"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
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
            label="Sign in"
            onPress={onSubmit}
            loading={submitting}
            disabled={!email || password.length < 1}
            style={styles.submit}
          />
        </AppCard>

        <View style={styles.alt}>
          <AppButton
            label="Sign in with phone"
            variant="secondary"
            onPress={onPhoneTap}
            style={styles.altBtn}
          />
        </View>

        <View style={styles.footer}>
          <AppText variant="body" secondary>
            New to Routing Buddy?{' '}
          </AppText>
          <AppText
            variant="body"
            style={styles.link}
            onPress={() => navigation.navigate('Register')}
          >
            Create account
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { marginTop: spacing.xl, marginBottom: spacing.lg },
  sub: { marginTop: spacing.xs },
  error: { color: colors.error, marginBottom: spacing.sm },
  submit: { marginTop: spacing.sm },
  alt: { marginTop: spacing.md },
  altBtn: {},
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  link: { color: colors.accent, fontWeight: '600' },
});
