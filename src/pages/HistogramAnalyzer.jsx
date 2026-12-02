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
        label: 'Red',
        data: data.bins.red,
        borderColor: '#EF4444',
        backgroundColor: 'rgba(239, 68, 68, 0.12)',
        fill: channel !== 'combined',
        borderWidth: 1.5,
        pointRadius: 0,
        tension: 0.15,
      });
    }
    if (channel === 'combined' || channel === 'green') {
      datasets.push({
        label: 'Green',
        data: data.bins.green,
        borderColor: '#16A34A',
        backgroundColor: 'rgba(22, 163, 74, 0.12)',
        fill: channel !== 'combined',
        borderWidth: 1.5,
        pointRadius: 0,
        tension: 0.15,
      });
    }
    if (channel === 'combined' || channel === 'blue') {
      datasets.push({
        label: 'Blue',
        data: data.bins.blue,
        borderColor: '#38BDF8',
        backgroundColor: 'rgba(56, 189, 248, 0.12)',
        fill: channel !== 'combined',
        borderWidth: 1.5,
        pointRadius: 0,
        tension: 0.15,
      });
    }
    if (channel === 'luminance') {
      datasets.push({
        label: 'Luminance (Brightness)',
        data: data.bins.luminance,
        borderColor: '#7357E8',
        backgroundColor: 'rgba(115, 87, 232, 0.18)',
        fill: true,
        borderWidth: 1.8,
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
      legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8 } },
    },
    scales: {
      x: {
        title: { display: true, text: 'Pixel Intensity (0 – 255)', color: '#64748B' },
        ticks: { maxTicksLimit: 10, color: '#64748B' },
        grid: { display: false },
      },
      y: {
        title: { display: true, text: 'Pixel Count', color: '#64748B' },
        ticks: { color: '#64748B' },
        grid: { color: '#E8EAF2' },
      },
    },
  };

  return (
    <div className="space-y-6">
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
              className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6246D7] transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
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
        <div className="space-y-6">
          {/* Channel Switcher + Chart */}
          <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#172033]">Intensity Distribution</h2>
              <div className="flex flex-wrap gap-1.5">
                {CHANNEL_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setChannel(m.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      channel === m.id
                        ? 'bg-[#7357E8] text-white'
                        : 'border border-[#E8EAF2] bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 sm:h-80 w-full">
              <Line data={buildChartData()} options={chartOptions} />
            </div>
          </div>

          {/* Channel Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'Luminance (Contrast)', stat: data.stats.luminance, accent: 'text-[#7357E8]' },
              { title: 'Red Channel', stat: data.stats.red, accent: 'text-[#EF4444]' },
              { title: 'Green Channel', stat: data.stats.green, accent: 'text-[#16A34A]' },
              { title: 'Blue Channel', stat: data.stats.blue, accent: 'text-[#0284C7]' },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl border border-[#E8EAF2] bg-white p-4 shadow-2xs">
                <h3 className={`text-sm font-bold ${c.accent}`}>{c.title}</h3>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Mean</dt>
                    <dd className="font-mono font-semibold text-[#172033]">{c.stat.mean}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Median</dt>
                    <dd className="font-mono font-semibold text-[#172033]">{c.stat.median}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Std Dev (Spread)</dt>
                    <dd className="font-mono font-semibold text-[#172033]">{c.stat.stdDev}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Range (Min–Max)</dt>
                    <dd className="font-mono font-semibold text-[#172033]">
                      {c.stat.min} – {c.stat.max}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4 text-xs text-[#64748B] space-y-1">
            <p>
              <strong className="text-[#172033]">Brightness & Clipping Summary:</strong> Shadow clipping (luminance ≤ 5):{' '}
              <strong className="text-[#172033]">{data.stats.shadowClippedPercent}%</strong> • Highlight clipping
              (luminance ≥ 250): <strong className="text-[#172033]">{data.stats.highlightClippedPercent}%</strong>.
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
