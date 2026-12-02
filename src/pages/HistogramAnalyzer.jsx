import { useState } from 'react';
import { BarChart3, Play, Loader2 } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useForensic } from '../context/ForensicContext';
import ModuleHeader from '../components/common/ModuleHeader';
import ImageUpload from '../components/upload/ImageUpload';
import ErrorAlert from '../components/common/ErrorAlert';
import EmptyState from '../components/common/EmptyState';
import { analyzeHistogram } from '../services/histogramService';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const CHANNEL_MODES = [
  { id: 'combined', label: 'Combined RGB' },
  { id: 'red', label: 'Red Channel' },
  { id: 'green', label: 'Green Channel' },
  { id: 'blue', label: 'Blue Channel' },
  { id: 'luminance', label: 'Grayscale / Brightness' },
];

export default function HistogramAnalyzer() {
  const { activeImage, results, recordModuleResult, addNotification } = useForensic();
  const [channel, setChannel] = useState('combined');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const data = results.histogram;

  const handleAnalyze = async () => {
    if (!activeImage) return;
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeHistogram(activeImage);
      recordModuleResult('histogram', res);
      addNotification('success', 'Histogram Computed', '256-bin RGB & luminance distributions calculated.');
    } catch (err) {
      setError(err?.message || 'Histogram calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  const buildChartData = () => {
    if (!data) return null;
    const labels = Array.from({ length: 256 }, (_, i) => i);
    const datasets = [];

    if (channel === 'combined' || channel === 'red') {
      datasets.push({
        label: 'Red Channel',
        data: data.bins.red,
        borderColor: '#E76F51',
        backgroundColor: 'rgba(231, 111, 81, 0.14)',
        fill: channel !== 'combined',
        borderWidth: 1.8,
        pointRadius: 0,
        tension: 0.15,
      });
    }
    if (channel === 'combined' || channel === 'green') {
      datasets.push({
        label: 'Green Channel',
        data: data.bins.green,
        borderColor: '#249B72',
        backgroundColor: 'rgba(36, 155, 114, 0.14)',
        fill: channel !== 'combined',
        borderWidth: 1.8,
        pointRadius: 0,
        tension: 0.15,
      });
    }
    if (channel === 'combined' || channel === 'blue') {
      datasets.push({
        label: 'Blue Channel',
        data: data.bins.blue,
        borderColor: '#A78BFA',
        backgroundColor: 'rgba(167, 139, 250, 0.16)',
        fill: channel !== 'combined',
        borderWidth: 1.8,
        pointRadius: 0,
        tension: 0.15,
      });
    }
    if (channel === 'luminance') {
      datasets.push({
        label: 'Luminance (Brightness)',
        data: data.bins.luminance,
        borderColor: '#D85A75',
        backgroundColor: 'rgba(216, 90, 117, 0.18)',
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      });
    }

    return { labels, datasets };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8, color: '#29242D', font: { size: 13 } } },
    },
    scales: {
      x: {
        title: { display: true, text: 'Pixel Intensity (0 – 255)', color: '#77717D', font: { size: 12 } },
        ticks: { maxTicksLimit: 10, color: '#77717D' },
        grid: { display: false },
      },
      y: {
        title: { display: true, text: 'Pixel Count', color: '#77717D', font: { size: 12 } },
        ticks: { color: '#77717D' },
        grid: { color: '#F0E6E2' },
      },
    },
  };

  return (
    <div className="space-y-7">
      <ModuleHeader
        icon={BarChart3}
        title="RGB & Brightness Histogram Analyzer"
        description="Compute pixel-level Red, Green, Blue, and luminance intensity distributions."
        actions={
          activeImage && (
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-5 py-3 text-[15px] sm:text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
              {loading ? 'Calculating...' : data ? 'Recalculate Histogram' : 'Analyze Histogram'}
            </button>
          )
        }
      />

      <ImageUpload />

      {error && <ErrorAlert message={error} onRetry={handleAnalyze} onDismiss={() => setError(null)} />}

      {!activeImage && (
        <EmptyState
          icon={BarChart3}
          title="No Image Selected"
          description="Upload an image above to compute its RGB and brightness histograms."
        />
      )}

      {data && (
        <div className="space-y-6 animate-card-enter">
          <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#29242D]">Intensity Distribution</h2>
              <div className="flex flex-wrap gap-2">
                {CHANNEL_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setChannel(m.id)}
                    className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                      channel === m.id
                        ? 'bg-[#E76F51] text-white shadow-xs'
                        : 'border border-[#F0E6E2] bg-[#FFFBF8] text-[#77717D] hover:text-[#29242D]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 sm:h-84 w-full">
              <Line data={buildChartData()} options={chartOptions} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'Luminance (Contrast)', stat: data.stats.luminance, accent: 'text-[#D85A75]' },
              { title: 'Red Channel', stat: data.stats.red, accent: 'text-[#E76F51]' },
              { title: 'Green Channel', stat: data.stats.green, accent: 'text-[#249B72]' },
              { title: 'Blue Channel', stat: data.stats.blue, accent: 'text-[#A78BFA]' },
            ].map((c) => (
              <div key={c.title} className="rounded-[22px] border border-[#F0E6E2] bg-white p-5 shadow-2xs">
                <h3 className={`text-base font-bold ${c.accent}`}>{c.title}</h3>
                <dl className="mt-3.5 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#77717D]">Mean</dt>
                    <dd className="font-mono font-bold text-[#29242D]">{c.stat.mean}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#77717D]">Median</dt>
                    <dd className="font-mono font-bold text-[#29242D]">{c.stat.median}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#77717D]">Std Dev (Spread)</dt>
                    <dd className="font-mono font-bold text-[#29242D]">{c.stat.stdDev}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#77717D]">Range (Min–Max)</dt>
                    <dd className="font-mono font-bold text-[#29242D]">
                      {c.stat.min} – {c.stat.max}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#F0E6E2] bg-[#FFF4EF]/60 p-5 text-sm text-[#77717D] space-y-1.5">
            <p>
              <strong className="text-[#29242D]">Brightness & Clipping Summary:</strong> Shadow clipping (luminance ≤ 5):{' '}
              <strong className="text-[#29242D]">{data.stats.shadowClippedPercent}%</strong> • Highlight clipping
              (luminance ≥ 250): <strong className="text-[#29242D]">{data.stats.highlightClippedPercent}%</strong>.
            </p>
            <p>
              Sudden spikes or comb-like gaps in a histogram can occur after heavy tonal stretching or contrast
              adjustments, though they can also result from 8-bit quantization or specific lighting.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
