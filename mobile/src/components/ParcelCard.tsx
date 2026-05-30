import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import type { Parcel } from '../types';
import { CarrierBadge } from './CarrierBadge';
import { refreshGeocode } from '../services/api';

interface ParcelCardProps {
  parcel: Parcel;
  onUpdated?: (updated: Parcel) => void;
}

export function ParcelCard({ parcel, onUpdated }: ParcelCardProps) {
  const [isFixing, setIsFixing] = useState(false);
  const [addressText, setAddressText] = useState(
    `${parcel.address.street}, ${parcel.address.city}, ${parcel.address.state} ${parcel.address.zip}`
  );
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const needsFix =
    parcel.address.geocodeStatus === 'failed' || parcel.address.geocodeStatus === 'pending';

  const handleSaveAndReGeocode = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const updated = await refreshGeocode(parcel._id, addressText);
      setFeedback({ type: 'success', message: 'Address updated and re-geocoded' });
      setIsFixing(false);
      onUpdated?.(updated);
    } catch {
      setFeedback({ type: 'error', message: 'Failed to re-geocode address' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.trackingNumber}>{parcel.trackingNumber}</Text>
        <CarrierBadge carrierInfo={{ carrier: parcel.carrier, format: '', confidence: 1 }} />
      </View>
      <Text style={styles.address}>
        {parcel.address.street}, {parcel.address.city}, {parcel.address.state} {parcel.address.zip}
      </Text>
      <Text style={styles.status}>Geocode: {parcel.address.geocodeStatus}</Text>

      {needsFix && !isFixing && (
        <TouchableOpacity style={styles.fixButton} onPress={() => setIsFixing(true)}>
          <Text style={styles.fixButtonText}>Fix address</Text>
        </TouchableOpacity>
      )}

      {isFixing && (
        <View style={styles.fixContainer}>
          <TextInput
            style={styles.input}
            value={addressText}
            onChangeText={setAddressText}
            placeholder="Enter corrected address"
            editable={!loading}
          />
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSaveAndReGeocode}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save &amp; Re-geocode</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setIsFixing(false)} disabled={loading}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {feedback && (
        <Text
          style={[
            styles.feedback,
            feedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError,
          ]}
        >
          {feedback.message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  trackingNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    flex: 1,
  },
  address: {
    fontSize: 13,
    color: '#555555',
    marginBottom: 4,
  },
  status: {
    fontSize: 12,
    color: '#888888',
    marginBottom: 8,
  },
  fixButton: {
    backgroundColor: '#E8F4FD',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  fixButtonText: {
    color: '#0066CC',
    fontSize: 13,
    fontWeight: '500',
  },
  fixContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 4,
    padding: 10,
    fontSize: 14,
    marginBottom: 8,
  },
  saveButton: {
    backgroundColor: '#0066CC',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 4,
    alignItems: 'center',
    marginBottom: 8,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  cancelText: {
    color: '#666666',
    fontSize: 13,
    textAlign: 'center',
  },
  feedback: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
  },
  feedbackSuccess: {
    color: '#28A745',
  },
  feedbackError: {
    color: '#DC3545',
  },
});
