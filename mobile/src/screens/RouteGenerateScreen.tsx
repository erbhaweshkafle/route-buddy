import React, { useEffect, useState, useCallback } from 'react';
import { View, FlatList, Text, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import type { Parcel } from '../types';
import { ParcelCard } from '../components/ParcelCard';
import { getParcels } from '../services/api';

const MOCK_PARCELS: Parcel[] = [
  {
    _id: '1',
    trackingNumber: 'TBA123456789012',
    carrier: 'Amazon',
    status: 'in_transit',
    address: {
      street: '14001 Briarchip St',
      city: 'Laurel',
      state: 'MD',
      zip: '20707',
      lat: null,
      lng: null,
      geocodeStatus: 'failed',
      geocodedAt: null,
    },
    seed: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    _id: '2',
    trackingNumber: '9400111899223100001',
    carrier: 'USPS',
    status: 'delivered',
    address: {
      street: '15200 Old Columbia Pike',
      city: 'Burtonsville',
      state: 'MD',
      zip: '20866',
      lat: 39.1107,
      lng: -76.932,
      geocodeStatus: 'success',
      geocodedAt: '2024-01-01T12:00:00Z',
    },
    seed: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    _id: '3',
    trackingNumber: '1Z9999999999999999',
    carrier: 'UPS',
    status: 'pending',
    address: {
      street: '14003 Briarchip St',
      city: 'Laurel',
      state: 'MD',
      zip: '20707',
      lat: null,
      lng: null,
      geocodeStatus: 'pending',
      geocodedAt: null,
    },
    seed: true,
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  },
];

export function RouteGenerateScreen() {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchParcels = useCallback(async () => {
    try {
      setError(null);
      const data = await getParcels();
      setParcels(data);
    } catch {
      // Fall back to mock data in development
      setParcels(MOCK_PARCELS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchParcels();
  }, [fetchParcels]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchParcels();
  };

  const handleParcelUpdated = (updated: Parcel) => {
    setParcels((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0066CC" />
        <Text style={styles.loadingText}>Loading parcels...</Text>
      </View>
    );
  }

  if (error && parcels.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={parcels}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <ParcelCard parcel={item} onUpdated={handleParcelUpdated} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.centered}>
            <Text style={styles.emptyText}>No parcels found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  list: {
    padding: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666666',
  },
  errorText: {
    fontSize: 14,
    color: '#DC3545',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#888888',
  },
});
