import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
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

/**
 * Two-phase screen:
 *   1. Collect phone, POST /auth/send-otp → show devCode in dev mode.
 *   2. Collect code, POST /auth/verify-otp → sign in.
 */
export function OtpVerifyScreen({ navigation, route }: AuthScreenProps<'OtpVerify'>) {
  const auth = useAuthMethods();
  const [phone, setPhone] = useState(route.params?.phone ?? '');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<'request' | 'verify'>('request');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (cooldown <= 0 && cooldownRef.current) {
      clearInterval(cooldownRef.current);
      cooldownRef.current = null;
    }
  }, [cooldown]);

  function startCooldown(seconds: number) {
    setCooldown(seconds);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldown((v) => Math.max(0, v - 1));
    }, 1000);
  }

  async function onSendCode() {
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await auth.sendOtp(phone.trim());
      setPhase('verify');
      startCooldown(30);
      // In dev stub mode the backend returns devCode; show it to the user
      // so demos don't need an SMS plan.
      if (res.devCode) setDevCode(res.devCode);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not send code';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function onVerifyCode() {
    setFormError(null);
    setSubmitting(true);
    try {
      await auth.verifyOtp({ phone: phone.trim(), code: code.trim() });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not verify code';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenContainer>
      <AppHeader
        title={phase === 'request' ? 'Sign in with phone' : 'Enter code'}
        onBackPress={() => (phase === 'verify' ? setPhase('request') : navigation.goBack())}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {phase === 'request' ? (
          <>
            <View style={styles.hero}>
              <AppText variant="h1">What's your number?</AppText>
              <AppText variant="body" secondary style={styles.sub}>
                We'll send a 6-digit code. Include country code.
              </AppText>
            </View>
            <AppCard>
              <AppInput
                label="Phone"
                placeholder="+14105551234"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={onSendCode}
              />
              {formError ? (
                <AppText variant="small" style={styles.error}>
                  {formError}
                </AppText>
              ) : null}
              <AppButton
                label="Send code"
                onPress={onSendCode}
                loading={submitting}
                disabled={phone.trim().length < 8}
                style={styles.submit}
              />
            </AppCard>
          </>
        ) : (
          <>
            <View style={styles.hero}>
              <AppText variant="h1">Check your phone</AppText>
              <AppText variant="body" secondary style={styles.sub}>
                We sent a code to {phone}.
              </AppText>
            </View>
            <AppCard>
              {devCode ? (
                <View style={styles.devHint}>
                  <AppText variant="small" secondary>
                    Dev stub code:
                  </AppText>
                  <AppText variant="title" style={styles.devCode}>
                    {devCode}
                  </AppText>
                </View>
              ) : null}
              <AppInput
                label="6-digit code"
                placeholder="000000"
                keyboardType="number-pad"
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={onVerifyCode}
              />
              {formError ? (
                <AppText variant="small" style={styles.error}>
                  {formError}
                </AppText>
              ) : null}
              <AppButton
                label="Verify & sign in"
                onPress={onVerifyCode}
                loading={submitting}
                disabled={code.length !== 6}
                style={styles.submit}
              />
              <Pressable
                onPress={cooldown > 0 ? undefined : onSendCode}
                disabled={cooldown > 0}
                style={styles.resend}
              >
                <AppText
                  variant="caption"
                  style={{ color: cooldown > 0 ? colors.textMuted : colors.accent }}
                >
                  {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                </AppText>
              </Pressable>
            </AppCard>
          </>
        )}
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
  resend: { alignItems: 'center', marginTop: spacing.md, padding: spacing.sm },
  devHint: {
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.warningSoft,
    borderRadius: 10,
    alignItems: 'center',
  },
  devCode: { letterSpacing: 4, marginTop: spacing.xs, color: colors.text },
});
