import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import type { CarrierInfo } from '../types';
import { CarrierBadge } from '../components/CarrierBadge';
import { detectCarrier } from '../services/carrierDetect';

export function ScanScreen() {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [carrierInfo, setCarrierInfo] = useState<CarrierInfo | null>(null);

  const handleTrackingChange = useCallback((text: string) => {
    setTrackingNumber(text);
    if (text.trim().length > 0) {
      const detected = detectCarrier(text);
      setCarrierInfo(detected);
    } else {
      setCarrierInfo(null);
    }
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Scan or Enter Tracking Number</Text>
      <TextInput
        style={styles.input}
        value={trackingNumber}
        onChangeText={handleTrackingChange}
        placeholder="Enter tracking number..."
        autoCapitalize="characters"
        autoCorrect={false}
      />

      {carrierInfo && (
        <View style={styles.resultContainer}>
          <Text style={styles.label}>Detected Carrier:</Text>
          <CarrierBadge carrierInfo={carrierInfo} />
          {carrierInfo.carrier !== 'Unknown' && (
            <Text style={styles.confidence}>
              Format: {carrierInfo.format} | Confidence: {Math.round(carrierInfo.confidence * 100)}%
            </Text>
          )}
          {carrierInfo.carrier === 'Unknown' && (
            <Text style={styles.unknownText}>
              Unable to detect carrier from the tracking number
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  resultContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
  },
  confidence: {
    fontSize: 12,
    color: '#888888',
    marginTop: 8,
  },
  unknownText: {
    fontSize: 13,
    color: '#888888',
    marginTop: 8,
    fontStyle: 'italic',
  },
});
