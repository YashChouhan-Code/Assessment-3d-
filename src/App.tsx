import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfiguratorPage } from './pages/ConfiguratorPage';
import { EmbedPage } from './pages/EmbedPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ConfiguratorPage />} />
        <Route path="/embed/configurator" element={<EmbedPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
