import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { CarrierInfo } from '../types';

interface CarrierBadgeProps {
  carrierInfo: CarrierInfo;
}

const CARRIER_COLORS: Record<string, string> = {
  Amazon: '#FF9900',
  USPS: '#004B87',
  UPS: '#351C15',
  FedEx: '#4D148C',
  Unknown: '#888888',
};

export function CarrierBadge({ carrierInfo }: CarrierBadgeProps) {
  const backgroundColor = CARRIER_COLORS[carrierInfo.carrier] || CARRIER_COLORS.Unknown;

  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={styles.text}>{carrierInfo.carrier}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
