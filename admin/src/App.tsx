import { Routes, Route, Link } from 'react-router-dom';
import UsersPage from './pages/UsersPage';
import ParcelsPage from './pages/ParcelsPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import DashboardPage from './pages/DashboardPage';

function App() {
  return (
    <div>
      <nav>
        <Link to="/">Dashboard</Link>
        {' | '}
        <Link to="/users">Users</Link>
        {' | '}
        <Link to="/parcels">Parcels</Link>
        {' | '}
        <Link to="/subscriptions">Subscriptions</Link>
      </nav>
      <hr />
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/parcels" element={<ParcelsPage />} />
        <Route path="/subscriptions" element={<SubscriptionsPage />} />
      </Routes>
    </div>
  );
}

export default App;
