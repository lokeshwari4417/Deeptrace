import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ForensicProvider } from './context/ForensicContext';
import AppLayout from './components/layout/AppLayout';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const ImageAnalyzer = lazy(() => import('./pages/ImageAnalyzer'));
const MetadataAnalyzer = lazy(() => import('./pages/MetadataAnalyzer'));
const ELAAnalyzer = lazy(() => import('./pages/ELAAnalyzer'));
const HistogramAnalyzer = lazy(() => import('./pages/HistogramAnalyzer'));
const ImageComparison = lazy(() => import('./pages/ImageComparison'));
const HashVerification = lazy(() => import('./pages/HashVerification'));
const NoiseAnalysis = lazy(() => import('./pages/NoiseAnalysis'));
const CopyMoveDetection = lazy(() => import('./pages/CopyMoveDetection'));
const ImageInspector = lazy(() => import('./pages/ImageInspector'));
const DuplicateFinder = lazy(() => import('./pages/DuplicateFinder'));
const Reports = lazy(() => import('./pages/Reports'));
const About = lazy(() => import('./pages/About'));

function RouteLoader() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-[#77717D]">
      <Loader2 className="h-8 w-8 animate-spin text-[#E76F51]" />
      <span className="text-sm font-semibold">Loading forensic module...</span>
    </div>
  );
}

export default function App() {
  return (
    <ForensicProvider>
      <BrowserRouter>
        <AppLayout>
          <Suspense fallback={<RouteLoader />}>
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
          </Suspense>
        </AppLayout>
      </BrowserRouter>
    </ForensicProvider>
  );
}
