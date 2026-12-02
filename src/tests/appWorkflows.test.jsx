import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ForensicProvider, useForensic } from '../context/ForensicContext';
import AppLayout from '../components/layout/AppLayout';
import Dashboard from '../pages/Dashboard';
import ImageAnalyzer from '../pages/ImageAnalyzer';
import MetadataAnalyzer from '../pages/MetadataAnalyzer';
import ELAAnalyzer from '../pages/ELAAnalyzer';
import HistogramAnalyzer from '../pages/HistogramAnalyzer';
import ImageComparison from '../pages/ImageComparison';
import HashVerification from '../pages/HashVerification';
import NoiseAnalysis from '../pages/NoiseAnalysis';
import CopyMoveDetection from '../pages/CopyMoveDetection';
import ImageInspector from '../pages/ImageInspector';
import DuplicateFinder from '../pages/DuplicateFinder';
import Reports from '../pages/Reports';
import About from '../pages/About';

// Mock Chart.js canvas rendering in jsdom
vi.mock('react-chartjs-2', () => ({
  Bar: () => <div data-testid="mock-bar-chart" />,
  Line: () => <div data-testid="mock-line-chart" />,
}));

function renderRoute(initialPath = '/') {
  return render(
    <ForensicProvider>
      <MemoryRouter initialEntries={[initialPath]}>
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
          </Routes>
        </AppLayout>
      </MemoryRouter>
    </ForensicProvider>
  );
}

afterEach(() => {
  cleanup();
});

describe('DeepTrace UI Workflows & Navigation', () => {
  it('renders Dashboard with warm light-theme heading, privacy statement, and empty activity state', () => {
    renderRoute('/');
    expect(screen.getByText('Welcome to DeepTrace')).toBeInTheDocument();
    expect(screen.getByText(/Your images are processed locally in your browser/i)).toBeInTheDocument();
    expect(screen.getByText('No Session Activity Yet')).toBeInTheDocument();
  });

  it('navigates cleanly across all 13 routes without crashing', () => {
    const routes = [
      ['/', 'Welcome to DeepTrace'],
      ['/analyzer', 'Unified Image Analysis Workspace'],
      ['/metadata', 'Image Metadata & EXIF Analyzer'],
      ['/ela', 'Error Level Analysis (ELA)'],
      ['/histogram', 'RGB & Brightness Histogram Analyzer'],
      ['/comparison', 'Image Comparison'],
      ['/hash', 'SHA-256 Hash Verification'],
      ['/noise', 'Noise Residual Analysis'],
      ['/copy-move', 'Copy-Move Candidate Detection'],
      ['/inspector', 'Image Inspector'],
      ['/duplicates', 'Duplicate Image Finder'],
      ['/reports', 'Forensic Report Generator'],
      ['/about', 'About DeepTrace'],
    ];

    for (const [path, heading] of routes) {
      const { unmount } = renderRoute(path);
      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      unmount();
    }
  });

  it('rejects invalid spoofed image uploads and shows clear error alert', async () => {
    renderRoute('/metadata');
    const fileInput = document.querySelector('main input[type="file"]');
    expect(fileInput).not.toBeNull();

    const invalidFile = new File(['hello world'], 'spoofed.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  it('clears stale analysis results when resetAnalysisResults is triggered', () => {
    function Harness() {
      const { results, recordModuleResult, resetAnalysisResults } = useForensic();
      return (
        <div>
          <span data-testid="ela-status">{results.ela ? 'present' : 'empty'}</span>
          <button type="button" onClick={() => recordModuleResult('ela', { quality: 90 })}>
            Record ELA
          </button>
          <button type="button" onClick={resetAnalysisResults}>
            Reset
          </button>
        </div>
      );
    }

    render(
      <ForensicProvider>
        <Harness />
      </ForensicProvider>
    );

    expect(screen.getByTestId('ela-status')).toHaveTextContent('empty');
    fireEvent.click(screen.getByText('Record ELA'));
    expect(screen.getByTestId('ela-status')).toHaveTextContent('present');
    fireEvent.click(screen.getByText('Reset'));
    expect(screen.getByTestId('ela-status')).toHaveTextContent('empty');
  });
});
