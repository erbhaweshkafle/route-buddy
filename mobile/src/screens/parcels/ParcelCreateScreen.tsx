import { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ApiError, type BarcodeType } from '@route-buddy/contracts';
import { AppButton } from '../../components/AppButton.js';
import { AppCard } from '../../components/AppCard.js';
import { AppHeader } from '../../components/AppHeader.js';
import { AppInput } from '../../components/AppInput.js';
import { AppText } from '../../components/AppText.js';
import { Badge } from '../../components/Badge.js';
import { ScreenContainer } from '../../components/ScreenContainer.js';
import { createParcel } from '../../store/thunks/parcels.thunks.js';
import { useAppDispatch } from '../../store/hooks.js';
import { useSyncStatus } from '../../hooks/useSyncStatus.js';
import { colors } from '../../theme/colors.js';
import { spacing } from '../../theme/spacing.js';
import type { AppStackScreenProps } from '../../navigation/types.js';

/**
 * Save screen reached from the Scan tab (pre-filled from the decoded value)
 * or from the "Enter manually" fallback.
 *
 * Design choices:
 *   - Address is REQUIRED; everything else is optional. Address is the only
 *     field that matters for route generation, so we push it to the top.
 *   - Primary CTA says "Save & scan next" in scan flow, "Save" in manual
 *     flow — so the scan loop stays tight.
 *   - Sync state is shown inline (synced/queued) so demos can show the
 *     offline path instantly.
 */
export function ParcelCreateScreen({ navigation, route }: AppStackScreenProps<'ParcelCreate'>) {
  const dispatch = useAppDispatch();
  const sync = useSyncStatus();

  const presetTracking = route.params?.trackingNumber ?? '';
  const presetBarcodeType = (route.params?.barcodeType ?? 'UNKNOWN') as BarcodeType;
  const source = route.params?.source ?? 'manual';

  const [trackingNumber, setTrackingNumber] = useState(presetTracking);
  const [recipientName, setRecipientName] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addressRef = useRef<TextInput | null>(null);

  const primaryLabel = useMemo(
    () => (source === 'barcode' || source === 'qr' ? 'Save & scan next' : 'Save parcel'),
    [source]
  );

  async function onSave(continueScanning: boolean) {
    if (!address.trim()) {
      setError('Address is required.');
      addressRef.current?.focus();
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const scanMeta = source === 'manual'
        ? { scanType: 'manual' as const }
        : {
            scanType: (presetBarcodeType === 'QR_CODE' ? 'qr' : 'barcode') as 'qr' | 'barcode',
            ...(presetTracking ? { rawValue: presetTracking } : {}),
          };
      const { queued } = await dispatch(
        createParcel(
          {
            address: address.trim(),
            ...(trackingNumber.trim() ? { trackingNumber: trackingNumber.trim() } : {}),
            ...(recipientName.trim() ? { recipientName: recipientName.trim() } : {}),
            ...(notes.trim() ? { notes: notes.trim() } : {}),
            ...(presetBarcodeType !== 'UNKNOWN' ? { barcodeType: presetBarcodeType } : {}),
          },
          scanMeta
        )
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => void 0);
      if (continueScanning) {
        navigation.navigate('Tabs', { screen: 'Scan' });
      } else {
        navigation.navigate('Tabs', { screen: 'Parcels' });
      }
      // Informational only; the slice already holds the optimistic row.
      void queued;
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => void 0);
      setError(err instanceof ApiError ? err.message : 'Could not save parcel');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScreenContainer>
      <AppHeader
        title="New parcel"
        onBackPress={() => navigation.goBack()}
        right={
          !sync.online ? <Badge label="Offline" tone="warning" /> : undefined
        }
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {presetTracking ? (
            <View style={styles.scanSummary}>
              <AppText variant="caption" secondary>
                Scanned
              </AppText>
              <View style={styles.scanRow}>
                <Badge label={presetBarcodeType} tone="accent" />
                <AppText variant="bodyStrong" numberOfLines={1} style={styles.scanValue}>
                  {presetTracking}
                </AppText>
              </View>
            </View>
          ) : null}

          <AppCard>
            <AppInput
              label="Delivery address"
              placeholder="123 Main St, City, ST"
              ref={addressRef}
              value={address}
              onChangeText={setAddress}
              autoCapitalize="words"
              autoCorrect
              returnKeyType="next"
              multiline
            />
            <AppInput
              label="Recipient (optional)"
              placeholder="Jane Doe"
              value={recipientName}
              onChangeText={setRecipientName}
              autoCapitalize="words"
              returnKeyType="next"
            />
            <AppInput
              label="Tracking number (optional)"
              placeholder="1Z999AA10123456784"
              value={trackingNumber}
              onChangeText={setTrackingNumber}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="next"
            />
            <AppInput
              label="Notes (optional)"
              placeholder="Leave at front desk, ring twice…"
              value={notes}
              onChangeText={setNotes}
              multiline
              returnKeyType="done"
            />
            {error ? (
              <AppText variant="small" style={styles.error}>
                {error}
              </AppText>
            ) : null}
          </AppCard>

          <View style={styles.actions}>
            <AppButton
              label={primaryLabel}
              onPress={() => onSave(source !== 'manual')}
              loading={saving}
            />
            {source !== 'manual' ? (
              <AppButton
                label="Save & done"
                variant="secondary"
                onPress={() => onSave(false)}
                loading={saving}
                style={styles.secondBtn}
              />
            ) : null}
          </View>

          {!sync.online ? (
            <AppText variant="small" muted center style={styles.offlineNote}>
              You're offline — this will sync automatically when connection returns.
            </AppText>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: spacing.xxl },
  scanSummary: { marginBottom: spacing.lg },
  scanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  scanValue: { flex: 1 },
  error: { color: colors.error, marginBottom: spacing.sm },
  actions: { marginTop: spacing.lg, gap: spacing.sm },
  secondBtn: {},
  offlineNote: { marginTop: spacing.lg },
});
