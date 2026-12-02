import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ForensicProvider } from './context/ForensicContext';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import ImageAnalyzer from './pages/ImageAnalyzer';
import MetadataAnalyzer from './pages/MetadataAnalyzer';
import ELAAnalyzer from './pages/ELAAnalyzer';
import HistogramAnalyzer from './pages/HistogramAnalyzer';
import ImageComparison from './pages/ImageComparison';
import HashVerification from './pages/HashVerification';
import NoiseAnalysis from './pages/NoiseAnalysis';
import CopyMoveDetection from './pages/CopyMoveDetection';
import ImageInspector from './pages/ImageInspector';
import DuplicateFinder from './pages/DuplicateFinder';
import Reports from './pages/Reports';
import About from './pages/About';

export default function App() {
  return (
    <ForensicProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/analyzer" element={<ImageAnalyzer />} />
            <Route path="/metadata" element={<MetadataAnalyzer />} />
            <Route path="/ela" element={<ELAAnalyzer />} />
            <Route path="/histogram" element={<HistogramAnalyzer />} />
            <Route path="/comparison" element={<ImageComparison />} />
            <Route path="/hash" element={<HashVerification />} />
            <Route path="/noise" element={<NoiseAnalysis />} />
            <Route path="/copy-move" element={<CopyMoveDetection />} />
            <Route path="/inspector" element={<ImageInspector />} />
            <Route path="/duplicates" element={<DuplicateFinder />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </ForensicProvider>
  );
}
