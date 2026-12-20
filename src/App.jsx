import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import ToastContainer from './components/ToastContainer';
import DashboardPage from './pages/DashboardPage';
import SearchPropertyPage from './pages/SearchPropertyPage';
import AllPropertiesPage from './pages/AllPropertiesPage';
import PropertyFormPage from './pages/PropertyFormPage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import ClientMatchPage from './pages/ClientMatchPage';
import BackupRestorePage from './pages/BackupRestorePage';
import SettingsPage from './pages/SettingsPage';

function AppRouter() {
  const { route } = useApp();
  const path = route.path;

  let page = <DashboardPage />;

  if (path === '/search') {
    page = <SearchPropertyPage />;
  } else if (path === '/properties') {
    page = <AllPropertiesPage />;
  } else if (path.startsWith('/properties/')) {
    const code = decodeURIComponent(path.slice('/properties/'.length));
    page = <PropertyDetailPage code={code} />;
  } else if (path === '/add') {
    page = <PropertyFormPage />;
  } else if (path.startsWith('/edit/')) {
    const code = decodeURIComponent(path.slice('/edit/'.length));
    page = <PropertyFormPage editCode={code} />;
  } else if (path === '/client-match') {
    page = <ClientMatchPage />;
  } else if (path === '/backup') {
    page = <BackupRestorePage />;
  } else if (path === '/settings') {
    page = <SettingsPage />;
  } else {
    page = <DashboardPage />;
  }

  return (
    <Layout>
      {page}
      <ToastContainer />
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
