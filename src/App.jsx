import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Status from './components/Status';
import Home from './pages/Home';
import Deals from './pages/Deals';
import NotFound from './pages/NotFound';

const Details = lazy(() => import('./pages/Details'));
const Watchlist = lazy(() => import('./pages/Watchlist'));
const Alert = lazy(() => import('./pages/Alert'));
const Profile = lazy(() => import('./pages/Profile'));

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<Status loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/deals/:id" element={<Details />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/alert" element={<Alert />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/*" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
