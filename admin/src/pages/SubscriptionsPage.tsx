import { useState, useEffect } from 'react';
import SourceFilter from '../components/SourceFilter';
import { getSubscriptions } from '../services/api';
import type { Subscription } from '../types';

function SubscriptionsPage() {
  const [source, setSource] = useState('all');
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);

  useEffect(() => {
    getSubscriptions(source).then(setSubscriptions).catch(console.error);
  }, [source]);

  return (
    <div>
      <h1>Subscriptions</h1>
      <SourceFilter value={source} onChange={setSource} />
      <table>
        <thead>
          <tr>
            <th>User</th>
            <th>Plan</th>
            <th>Status</th>
            <th>Seed</th>
          </tr>
        </thead>
        <tbody>
          {subscriptions.map((sub) => (
            <tr key={sub.userId}>
              <td>{sub.userId}</td>
              <td>{sub.plan}</td>
              <td>{sub.status}</td>
              <td>{sub.seed ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SubscriptionsPage;
