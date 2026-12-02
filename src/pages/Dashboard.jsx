import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ClipboardCheck,
  CopyCheck,
  FileText,
  Fingerprint,
  GitCompare,
  Images,
  Layers,
  ScanSearch,
  ShieldCheck,
  Trash2,
  ZoomIn,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { useForensic } from '../context/ForensicContext';
import ImageUpload from '../components/upload/ImageUpload';
import EmptyState from '../components/common/EmptyState';
import { formatBytes, formatTimestamp } from '../utils/formatters';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const TOOL_CARDS = [
  { path: '/metadata', title: 'Metadata Analyzer', desc: 'Inspect EXIF, camera, software & GPS tags', icon: FileText },
  { path: '/ela', title: 'ELA Analysis', desc: 'Visualize JPEG recompression error levels', icon: Layers },
  { path: '/histogram', title: 'RGB Histogram', desc: 'Analyze R, G, B & luminance distributions', icon: BarChart3 },
  { path: '/comparison', title: 'Image Comparison', desc: 'Compute MAE, RMSE, SSIM & pixel diff map', icon: GitCompare },
  { path: '/hash', title: 'SHA-256 Verification', desc: 'Verify raw file byte integrity via Web Crypto', icon: Fingerprint },
  { path: '/noise', title: 'Noise Analysis', desc: 'Extract 3x3 local mean/median noise residuals', icon: Activity },
  { path: '/copy-move', title: 'Copy-Move Detection', desc: 'Detect candidate duplicated regions in Web Worker', icon: CopyCheck },
  { path: '/inspector', title: 'Image Inspector', desc: 'Zoom, pan, inspect RGB/HEX & crop regions', icon: ZoomIn },
  { path: '/duplicates', title: 'Duplicate Finder', desc: 'Group exact SHA-256 & pHash similar images', icon: Images },
  { path: '/reports', title: 'Forensic Reports', desc: 'Export verified session findings to PDF & JSON', icon: ClipboardCheck },
];

export default function Dashboard() {
  const { metrics, recentSessions, clearSessionHistory, activeImage } = useForensic();

  const totalActivity =
    metrics.imagesAnalyzed +
    metrics.modulesExecuted +
    metrics.comparisonsRun +
    metrics.reportsGenerated +
    metrics.duplicateGroupsFound;

  const chartData = {
    labels: ['Images', 'Modules Run', 'Comparisons', 'Reports', 'Dup. Groups'],
    datasets: [
      {
        label: 'Session Count',
        data: [
          metrics.imagesAnalyzed,
          metrics.modulesExecuted,
          metrics.comparisonsRun,
          metrics.reportsGenerated,
          metrics.duplicateGroupsFound,
        ],
        backgroundColor: ['#7357E8', '#A78BFA', '#38BDF8', '#16A34A', '#F59E0B'],
        borderRadius: 8,
        maxBarThickness: 44,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1, color: '#64748B', font: { size: 11 } },
        grid: { color: '#E8EAF2' },
      },
      x: {
        ticks: { color: '#64748B', font: { size: 11 } },
        grid: { display: false },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Hero / Welcome Banner */}
      <section className="rounded-2xl border border-[#E8EAF2] bg-gradient-to-br from-white via-white to-[#7357E8]/5 p-6 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7357E8]/10 px-3 py-1 text-xs font-semibold text-[#7357E8]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Client-Side Digital Image Forensics
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
              Welcome to DeepTrace
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#64748B] leading-relaxed">
              Examine digital images locally in your browser using 10 forensic techniques—including Error Level
              Analysis, EXIF metadata inspection, RGB histograms, local noise residuals, block-based copy-move
              candidate detection, SHA-256 verification, and PDF reporting.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/analyzer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#7357E8] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#6246D7] transition-colors"
            >
              <ScanSearch className="h-4 w-4" />
              Open Workspace
            </Link>
            <Link
              to="/reports"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8EAF2] bg-white px-4 py-2.5 text-sm font-semibold text-[#172033] hover:border-[#7357E8] hover:text-[#7357E8] transition-colors"
            >
              <ClipboardCheck className="h-4 w-4" />
              Forensic Reports
            </Link>
          </div>
        </div>
      </section>

      {/* Upload Section */}
      <section className="rounded-2xl border border-[#E8EAF2] bg-white p-5 sm:p-6 shadow-2xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#172033]">
              {activeImage ? 'Active Forensic Subject' : 'Start New Forensic Analysis'}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Upload an image once to share it seamlessly across all DeepTrace modules.
            </p>
          </div>
          {activeImage && (
            <Link
              to="/analyzer"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#7357E8] hover:underline"
            >
              Analyze in Workspace <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
        <ImageUpload />
      </section>

      {/* Real Session Analytics */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Images Loaded', value: metrics.imagesAnalyzed, color: 'text-[#7357E8]' },
          { label: 'Modules Executed', value: metrics.modulesExecuted, color: 'text-[#172033]' },
          { label: 'Comparisons Run', value: metrics.comparisonsRun, color: 'text-[#38BDF8]' },
          { label: 'Reports Generated', value: metrics.reportsGenerated, color: 'text-[#16A34A]' },
          { label: 'Exact Dup. Groups', value: metrics.duplicateGroupsFound, color: 'text-[#F59E0B]' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#E8EAF2] bg-white p-4 shadow-2xs"
          >
            <span className="text-xs font-medium text-[#64748B]">{stat.label}</span>
            <p className={`mt-1.5 text-2xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </section>

      {/* Activity Chart & Recent Sessions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#172033]">Session Activity Overview</h2>
              <p className="text-xs text-[#64748B]">Live counts derived strictly from your current session</p>
            </div>
          </div>
          {totalActivity === 0 ? (
            <div className="flex-1 flex items-center justify-center py-6">
              <EmptyState
                icon={BarChart3}
                title="No Session Activity Yet"
                description="Upload an image and run any forensic module to populate real-time session statistics."
              />
            </div>
          ) : (
            <div className="h-60 w-full">
              <Bar data={chartData} options={chartOptions} />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E8EAF2] bg-white p-5 shadow-2xs flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#172033]">Recent Analysis Sessions</h2>
              <p className="text-xs text-[#64748B]">Stored locally in browser session memory</p>
            </div>
            {recentSessions.length > 0 && (
              <button
                type="button"
                onClick={clearSessionHistory}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF2] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:border-[#EF4444]/40 hover:text-[#EF4444] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          {recentSessions.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-6">
              <EmptyState
                icon={Clock}
                title="No Recent Images"
                description="Uploaded images and executed modules will appear here during your session."
              />
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-60 pr-1">
              {recentSessions.map((sess) => (
                <div
                  key={sess.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#172033]">{sess.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {sess.format} • {sess.dimensions} • {formatBytes(sess.size)}
                    </p>
                    <p className="text-[11px] text-[#64748B]">{formatTimestamp(sess.uploadedAt)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-flex items-center rounded-full bg-[#7357E8]/10 px-2.5 py-0.5 text-xs font-semibold text-[#7357E8]">
                      {sess.modulesRun.length} {sess.modulesRun.length === 1 ? 'module' : 'modules'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Forensic Tools Grid */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#172033]">Available Forensic Modules</h2>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Select any module below to inspect specific forensic indicators.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.path}
                to={tool.path}
                className="group rounded-2xl border border-[#E8EAF2] bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#A78BFA] hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#7357E8]/10 text-[#7357E8] group-hover:bg-[#7357E8] group-hover:text-white transition-colors">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-[#172033] group-hover:text-[#7357E8] transition-colors">
                  {tool.title}
                </h3>
                <p className="mt-1 text-xs text-[#64748B] leading-relaxed">{tool.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Workflow Guide */}
      <section className="rounded-2xl border border-[#E8EAF2] bg-white p-5 sm:p-6 shadow-2xs">
        <h2 className="text-base font-bold text-[#172033]">Recommended Forensic Workflow</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: '1', title: 'Upload & Hash', desc: 'Load the image and compute its SHA-256 fingerprint to establish byte identity.' },
            { step: '2', title: 'Inspect Metadata', desc: 'Check EXIF camera, software, and timestamp tags for stripping or editing signs.' },
            { step: '3', title: 'Pixel & Signal Checks', desc: 'Run ELA, RGB Histograms, Noise Residuals, and Copy-Move candidate detection.' },
            { step: '4', title: 'Export Report', desc: 'Compile all actual computed findings into a PDF or JSON forensic report.' },
          ].map((w) => (
            <div key={w.step} className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-4">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#7357E8] text-xs font-bold text-white">
                {w.step}
              </span>
              <h3 className="mt-2.5 text-sm font-bold text-[#172033]">{w.title}</h3>
              <p className="mt-1 text-xs text-[#64748B] leading-relaxed">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
