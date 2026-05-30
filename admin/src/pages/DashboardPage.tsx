import { Link } from 'react-router-dom';

function DashboardPage() {
  return (
    <div>
      <h1>Dashboard</h1>
      <p>Welcome to the Route Buddy Admin Panel.</p>
      <ul>
        <li>
          <Link to="/users">Manage Users</Link>
        </li>
        <li>
          <Link to="/parcels">Manage Parcels</Link>
        </li>
        <li>
          <Link to="/subscriptions">Manage Subscriptions</Link>
        </li>
      </ul>
    </div>
  );
}

export default DashboardPage;
