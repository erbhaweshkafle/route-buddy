import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import type { BarcodeType } from '@route-buddy/contracts';
import { AppButton } from '../../components/AppButton.js';
import { AppText } from '../../components/AppText.js';
import { colors } from '../../theme/colors.js';
import { radius } from '../../theme/radius.js';
import { spacing } from '../../theme/spacing.js';
import { logger } from '../../utils/logger.js';
import type { AppTabScreenProps } from '../../navigation/types.js';

/**
 * Scan flow. Full-bleed camera with a cutout viewfinder. Auto-captures on
 * decode, haptic confirms, shows a small "captured" card the driver can
 * tap to proceed, or opens automatically after a short settle time.
 *
 * Critical rules (per brief):
 *   - Zero ads, zero modals during scan.
 *   - Minimum taps to save: scan -> tap Save -> done. Max 1 tap if address
 *     is prefilled on the next screen.
 *   - Instant haptic + visual confirm on successful decode.
 */

const TARGET_TYPES_NOTE = [
  'qr',
  'code128',
  'code39',
  'ean13',
  'ean8',
  'upc_e',
  'pdf417',
  'aztec',
  'datamatrix',
];
void TARGET_TYPES_NOTE;

function mapToBarcodeType(expoType: string): BarcodeType {
  switch (expoType) {
    case 'qr': return 'QR_CODE';
    case 'code128': return 'CODE_128';
    case 'code39': return 'CODE_39';
    case 'ean13':
    case 'ean8': return 'EAN_13';
    case 'upc_e': return 'UPC_A';
    case 'pdf417': return 'PDF_417';
    case 'datamatrix': return 'DATA_MATRIX';
    default: return 'UNKNOWN';
  }
}

export function ScanScreen({ navigation }: AppTabScreenProps<'Scan'>) {
  const [permission, requestPermission] = useCameraPermissions();
  const [captured, setCaptured] = useState<BarcodeScanningResult | null>(null);
  const lastScanAt = useRef<number>(0);
  const lastValue = useRef<string | null>(null);

  // Scan line animation.
  const lineY = useSharedValue(0);
  useEffect(() => {
    lineY.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [lineY]);
  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lineY.value * (FRAME_SIZE - 4) }],
  }));

  // Reset capture state when the tab comes back into focus.
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      setCaptured(null);
      lastValue.current = null;
    });
    return unsub;
  }, [navigation]);

  const onBarcode = useCallback((ev: BarcodeScanningResult) => {
    const now = Date.now();
    // Debounce: same value within 2s → ignore. Different value respects
    // a 600ms cool-off so a quick retry works.
    if (ev.data === lastValue.current && now - lastScanAt.current < 2000) return;
    if (now - lastScanAt.current < 600) return;
    lastScanAt.current = now;
    lastValue.current = ev.data;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => void 0);
    setCaptured(ev);
    logger.info('scan', 'captured', { type: ev.type, len: ev.data?.length });
  }, []);

  const onProceed = useCallback(() => {
    if (!captured) return;
    navigation.navigate('ParcelCreate', {
      trackingNumber: captured.data,
      barcodeType: mapToBarcodeType(captured.type),
      source: 'barcode',
    });
  }, [captured, navigation]);

  const onManualEntry = useCallback(() => {
    navigation.navigate('ParcelCreate', { source: 'manual' });
  }, [navigation]);

  if (!permission) {
    return <View style={styles.rootBlack} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionWrap}>
        <View style={styles.permissionCard}>
          <AppText variant="h2" center style={styles.permissionTitle}>
            Scan parcels with your camera
          </AppText>
          <AppText variant="body" secondary center style={styles.permissionBody}>
            Routing Buddy needs camera access to read barcodes on shipping labels.
          </AppText>
          <AppButton
            label="Allow camera"
            onPress={() => void requestPermission()}
            style={styles.permissionBtn}
          />
          <Pressable onPress={onManualEntry} style={styles.manualLink}>
            <AppText variant="caption" style={styles.manualLinkText}>
              Enter manually instead
            </AppText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.rootBlack}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: [
            'qr',
            'code128',
            'code39',
            'ean13',
            'ean8',
            'upc_e',
            'pdf417',
            'aztec',
            'datamatrix',
          ],
        }}
        onBarcodeScanned={captured ? undefined : onBarcode}
      />

      {/* Dim overlay with cutout */}
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.overlayDim} />
        <View style={styles.overlayRow}>
          <View style={styles.overlayDimSide} />
          <View style={styles.frameSlot} />
          <View style={styles.overlayDimSide} />
        </View>
        <View style={styles.overlayDim} />
      </View>

      {/* Frame + animated scan line */}
      <View style={styles.frameCenter} pointerEvents="none">
        <View style={styles.frame}>
          <Corner position="tl" />
          <Corner position="tr" />
          <Corner position="bl" />
          <Corner position="br" />
          {!captured ? (
            <Animated.View style={[styles.scanLine, lineStyle]} />
          ) : (
            <View style={styles.frameCapturedGlow} />
          )}
        </View>
      </View>

      {/* Top status pill */}
      <View style={styles.topBar} pointerEvents="none">
        <View style={styles.statusPill}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: captured ? colors.success : colors.accent },
            ]}
          />
          <AppText variant="caption" style={styles.statusText}>
            {captured ? 'Captured' : 'Point at label'}
          </AppText>
        </View>
      </View>

      {/* Bottom action area */}
      <View style={styles.bottom}>
        {captured ? (
          <View style={styles.capturedCard}>
            <AppText variant="caption" style={styles.capturedLabel}>
              {mapToBarcodeType(captured.type)}
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1} style={styles.capturedValue}>
              {captured.data}
            </AppText>
            <View style={styles.capturedActions}>
              <AppButton
                label="Rescan"
                variant="secondary"
                fullWidth={false}
                onPress={() => {
                  setCaptured(null);
                  lastValue.current = null;
                }}
                style={styles.capturedBtnGhost}
              />
              <AppButton
                label="Save parcel"
                onPress={onProceed}
                fullWidth={false}
                style={styles.capturedBtnPrimary}
              />
            </View>
          </View>
        ) : (
          <Pressable onPress={onManualEntry} style={styles.manualBtn}>
            <AppText variant="caption" style={styles.manualText}>
              Enter manually
            </AppText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function Corner({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  return <View style={[styles.corner, cornerStyle[position]]} />;
}

// ─── Layout constants ──────────────────────────────────────────────
const { width: SCREEN_W } = Dimensions.get('window');
const FRAME_SIZE = Math.min(300, Math.round(SCREEN_W * 0.82));
const OVERLAY_TOP = '22%';

const styles = StyleSheet.create({
  rootBlack: { flex: 1, backgroundColor: '#000' },

  overlay: { ...StyleSheet.absoluteFillObject },
  overlayDim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  overlayRow: { flexDirection: 'row', height: FRAME_SIZE },
  overlayDimSide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  frameSlot: { width: FRAME_SIZE, height: FRAME_SIZE },

  frameCenter: {
    position: 'absolute',
    top: OVERLAY_TOP,
    left: 0,
    right: 0,
    alignItems: 'center',
    marginTop: Platform.OS === 'ios' ? 8 : 0,
  },
  frame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderRadius: radius.lg,
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: colors.accent,
  },
  scanLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 2,
    backgroundColor: colors.accent,
    borderRadius: 1,
    shadowColor: colors.accent,
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  frameCapturedGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.success,
  },

  topBar: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(17,17,17,0.72)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs + 2,
  },
  statusText: { color: colors.textInverse, fontWeight: '600' },

  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl + 8 : spacing.xl,
  },
  capturedCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  capturedLabel: {
    color: colors.textMuted,
    letterSpacing: 1,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  capturedValue: { marginBottom: spacing.md },
  capturedActions: { flexDirection: 'row', gap: spacing.sm },
  capturedBtnGhost: { flex: 1 },
  capturedBtnPrimary: { flex: 1.4 },

  manualBtn: {
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  manualText: { color: colors.textInverse, fontWeight: '600' },

  permissionWrap: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  permissionTitle: { marginBottom: spacing.sm },
  permissionBody: { marginBottom: spacing.lg },
  permissionBtn: { alignSelf: 'stretch', marginBottom: spacing.sm },
  manualLink: { padding: spacing.sm },
  manualLinkText: { color: colors.accent, fontWeight: '600' },
});

const cornerStyle = {
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: radius.lg },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: radius.lg },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: radius.lg },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: radius.lg },
} as const;
