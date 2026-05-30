import { useState, useEffect } from 'react';
import SourceFilter from '../components/SourceFilter';
import { getUsers } from '../services/api';
import type { User } from '../types';

function UsersPage() {
  const [source, setSource] = useState('all');
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    getUsers(source).then(setUsers).catch(console.error);
  }, [source]);

  return (
    <div>
      <h1>Users</h1>
      <SourceFilter value={source} onChange={setSource} />
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Seed</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.email}>
              <td>{user.name}</td>
              <td>{user.email}</td>
              <td>{user.phone}</td>
              <td>{user.role}</td>
              <td>{user.seed ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default UsersPage;
