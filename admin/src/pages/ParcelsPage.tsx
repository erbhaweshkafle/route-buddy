import { useState, useEffect } from 'react';
import SourceFilter from '../components/SourceFilter';
import { getParcels } from '../services/api';
import type { Parcel } from '../types';

function ParcelsPage() {
  const [source, setSource] = useState('all');
  const [parcels, setParcels] = useState<Parcel[]>([]);

  useEffect(() => {
    getParcels(source).then(setParcels).catch(console.error);
  }, [source]);

  return (
    <div>
      <h1>Parcels</h1>
      <SourceFilter value={source} onChange={setSource} />
      <table>
        <thead>
          <tr>
            <th>Tracking Number</th>
            <th>Carrier</th>
            <th>Address</th>
            <th>Geocode Status</th>
            <th>Seed</th>
          </tr>
        </thead>
        <tbody>
          {parcels.map((parcel) => (
            <tr key={parcel.trackingNumber}>
              <td>{parcel.trackingNumber}</td>
              <td>{parcel.carrier}</td>
              <td>{`${parcel.address.street}, ${parcel.address.city}, ${parcel.address.state} ${parcel.address.zip}`}</td>
              <td>{parcel.address.geocodeStatus}</td>
              <td>{parcel.seed ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ParcelsPage;
