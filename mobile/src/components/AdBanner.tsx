import { useEffect, useRef } from 'react';
import { Linking, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import type { Ad } from '@route-buddy/contracts';
import { adsApi } from '../api/ads.api.js';
import { useAds } from '../hooks/useAds.js';
import { colors } from '../theme/colors.js';
import { radius } from '../theme/radius.js';
import { spacing } from '../theme/spacing.js';
import { AppText } from './AppText.js';

export interface AdBannerProps {
  /** If true, renders nothing. Always pass `false` on scan/route screens. */
  hidden?: boolean;
  style?: ViewStyle;
}

/**
 * Free-tier-only banner, loaded lazily. Never rendered when:
 *   - user is on premium (the hook short-circuits)
 *   - `hidden` prop is set (caller is on a critical flow)
 *
 * Tracks impressions once per ad-instance and clicks on tap.
 */
export function AdBanner({ hidden, style }: AdBannerProps) {
  const { ads } = useAds('banner');
  const ad: Ad | undefined = ads[0];
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ad) return;
    if (trackedRef.current === ad.id) return;
    trackedRef.current = ad.id;
    adsApi.trackImpression(ad.id).catch(() => void 0);
  }, [ad]);

  if (hidden || !ad) return null;

  async function onPress() {
    if (!ad) return;
    adsApi.trackClick(ad.id).catch(() => void 0);
    if (ad.ctaUrl) {
      const supported = await Linking.canOpenURL(ad.ctaUrl);
      if (supported) Linking.openURL(ad.ctaUrl);
    }
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ad: ${ad.title}`}
      style={({ pressed }) => [
        styles.wrap,
        pressed && styles.pressed,
        style,
      ]}
    >
      <View style={styles.content}>
        <View style={styles.labelRow}>
          <AppText variant="small" style={styles.adLabel}>
            AD
          </AppText>
          <AppText variant="caption" secondary numberOfLines={1} style={styles.title}>
            {ad.title}
          </AppText>
        </View>
        {ad.body ? (
          <AppText variant="small" muted numberOfLines={1}>
            {ad.body}
          </AppText>
        ) : null}
      </View>
      {ad.ctaLabel ? (
        <View style={styles.cta}>
          <AppText variant="small" style={styles.ctaLabel}>
            {ad.ctaLabel}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
  },
  pressed: { backgroundColor: colors.background },
  content: { flex: 1, marginRight: spacing.md },
  labelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  adLabel: {
    color: colors.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginRight: spacing.sm,
  },
  title: { flex: 1 },
  cta: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  ctaLabel: { color: colors.accent, fontWeight: '600' },
});
