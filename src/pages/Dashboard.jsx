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
  Sparkles,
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
  {
    path: '/metadata',
    title: 'Metadata Analyzer',
    desc: 'Inspect EXIF, camera, software & GPS tags',
    icon: FileText,
    tint: 'bg-[#FFF0D9] text-[#E6A23C]',
  },
  {
    path: '/ela',
    title: 'ELA Analysis',
    desc: 'Visualize JPEG recompression error levels',
    icon: Layers,
    tint: 'bg-[#FFD6C2]/70 text-[#E76F51]',
  },
  {
    path: '/histogram',
    title: 'RGB Histogram',
    desc: 'Analyze R, G, B & luminance distributions',
    icon: BarChart3,
    tint: 'bg-[#F8DCE6] text-[#D85A75]',
  },
  {
    path: '/comparison',
    title: 'Image Comparison',
    desc: 'Compute MAE, RMSE, SSIM & pixel diff map',
    icon: GitCompare,
    tint: 'bg-[#A78BFA]/20 text-[#7E5BEF]',
  },
  {
    path: '/hash',
    title: 'SHA-256 Verification',
    desc: 'Verify raw file byte integrity via Web Crypto',
    icon: Fingerprint,
    tint: 'bg-[#249B72]/15 text-[#249B72]',
  },
  {
    path: '/noise',
    title: 'Noise Analysis',
    desc: 'Extract 3x3 local mean/median noise residuals',
    icon: Activity,
    tint: 'bg-[#FFD6C2]/70 text-[#E76F51]',
  },
  {
    path: '/copy-move',
    title: 'Copy-Move Detection',
    desc: 'Detect candidate duplicated regions in Web Worker',
    icon: CopyCheck,
    tint: 'bg-[#F8DCE6] text-[#D85A75]',
  },
  {
    path: '/inspector',
    title: 'Image Inspector',
    desc: 'Zoom, pan, inspect RGB/HEX & crop regions',
    icon: ZoomIn,
    tint: 'bg-[#FFF0D9] text-[#E6A23C]',
  },
  {
    path: '/duplicates',
    title: 'Duplicate Finder',
    desc: 'Group exact SHA-256 & pHash similar images',
    icon: Images,
    tint: 'bg-[#A78BFA]/20 text-[#7E5BEF]',
  },
  {
    path: '/reports',
    title: 'Forensic Reports',
    desc: 'Export verified session findings to PDF & JSON',
    icon: ClipboardCheck,
    tint: 'bg-[#249B72]/15 text-[#249B72]',
  },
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
        backgroundColor: ['#E76F51', '#D85A75', '#A78BFA', '#249B72', '#E6A23C'],
        borderRadius: 10,
        maxBarThickness: 48,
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
        ticks: { stepSize: 1, color: '#77717D', font: { size: 12 } },
        grid: { color: '#F0E6E2' },
      },
      x: {
        ticks: { color: '#77717D', font: { size: 12, weight: 600 } },
        grid: { display: false },
      },
    },
  };

  return (
    <div className="space-y-8">
      {/* Pinterest-inspired Editorial Hero */}
      <section className="relative overflow-hidden rounded-[26px] border border-[#F0E6E2] bg-gradient-to-br from-white via-[#FFFBF8] to-[#FFD6C2]/35 p-7 sm:p-10 shadow-[0_12px_36px_-12px_rgba(41,36,45,0.08)]">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F8DCE6] px-4 py-1.5 text-xs sm:text-sm font-bold text-[#D85A75]">
              <Sparkles className="h-4 w-4" />
              Client-Side Digital Image Forensics
            </span>
            <h1 className="mt-4 text-4xl sm:text-[44px] font-extrabold tracking-tight text-[#29242D] leading-[1.12]">
              Welcome to DeepTrace
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[#77717D] leading-relaxed">
              Examine digital images locally in your browser using 10 forensic techniques—including Error Level
              Analysis, EXIF metadata inspection, RGB histograms, local noise residuals, block-based copy-move
              candidate detection, SHA-256 verification, and PDF reporting.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/analyzer"
              className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#E76F51] to-[#D85A75] px-6 py-3.5 text-[15px] sm:text-base font-bold text-white shadow-[0_10px_24px_-6px_rgba(231,111,81,0.45)] hover:-translate-y-0.5 transition-all"
            >
              <ScanSearch className="h-5 w-5" />
              Open Workspace
            </Link>
            <Link
              to="/reports"
              className="inline-flex items-center gap-2.5 rounded-2xl border border-[#F0E6E2] bg-white px-6 py-3.5 text-[15px] sm:text-base font-bold text-[#29242D] hover:border-[#E76F51] hover:text-[#E76F51] hover:-translate-y-0.5 transition-all"
            >
              <ClipboardCheck className="h-5 w-5" />
              Forensic Reports
            </Link>
          </div>
        </div>
      </section>

      {/* Upload Section */}
      <section className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 sm:p-8 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl sm:text-[26px] font-bold text-[#29242D]">
              {activeImage ? 'Active Forensic Subject' : 'Start New Forensic Analysis'}
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[#77717D]">
              Upload an image once to share it seamlessly across all DeepTrace modules.
            </p>
          </div>
          {activeImage && (
            <Link
              to="/analyzer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF4EF] px-4 py-2 text-sm sm:text-[15px] font-bold text-[#E76F51] hover:bg-[#FFD6C2]/60 transition-colors"
            >
              Analyze in Workspace <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
        <ImageUpload />
      </section>

      {/* Real Session Analytics */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Images Loaded', value: metrics.imagesAnalyzed, color: 'text-[#E76F51]', bg: 'from-white to-[#FFF4EF]' },
          { label: 'Modules Executed', value: metrics.modulesExecuted, color: 'text-[#D85A75]', bg: 'from-white to-[#F8DCE6]/40' },
          { label: 'Comparisons Run', value: metrics.comparisonsRun, color: 'text-[#A78BFA]', bg: 'from-white to-[#A78BFA]/10' },
          { label: 'Reports Generated', value: metrics.reportsGenerated, color: 'text-[#249B72]', bg: 'from-white to-[#249B72]/10' },
          { label: 'Exact Dup. Groups', value: metrics.duplicateGroupsFound, color: 'text-[#E6A23C]', bg: 'from-white to-[#FFF0D9]/70' },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-[22px] border border-[#F0E6E2] bg-gradient-to-br ${stat.bg} p-5 shadow-[0_6px_20px_-8px_rgba(41,36,45,0.06)] transition-transform duration-200 hover:-translate-y-0.5`}
          >
            <span className="text-sm font-semibold text-[#77717D]">{stat.label}</span>
            <p className={`mt-2 text-3xl sm:text-[36px] font-extrabold tracking-tight ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Activity Chart & Recent Sessions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] flex flex-col">
          <div className="mb-5">
            <h2 className="text-xl sm:text-[23px] font-bold text-[#29242D]">Session Activity Overview</h2>
            <p className="mt-1 text-sm text-[#77717D]">Live counts derived strictly from your current session</p>
          </div>
          {totalActivity === 0 ? (
            <div className="flex-1 flex items-center justify-center py-4">
              <EmptyState
                icon={BarChart3}
                title="No Session Activity Yet"
                description="Upload an image and run any forensic module to populate real-time session statistics."
              />
            </div>
          ) : (
            <div className="h-64 w-full">
              <Bar data={chartData} options={chartOptions} />
            </div>
          )}
        </div>

        <div className="rounded-[24px] border border-[#F0E6E2] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] flex flex-col">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-[23px] font-bold text-[#29242D]">Recent Analysis Sessions</h2>
              <p className="mt-1 text-sm text-[#77717D]">Stored locally in browser session memory</p>
            </div>
            {recentSessions.length > 0 && (
              <button
                type="button"
                onClick={clearSessionHistory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E6E2] px-3 py-1.5 text-sm font-semibold text-[#77717D] hover:border-[#DC5262]/40 hover:text-[#DC5262] transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
            )}
          </div>

          {recentSessions.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-4">
              <EmptyState
                icon={Clock}
                title="No Recent Images"
                description="Uploaded images and executed modules will appear here during your session."
              />
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-64 pr-1">
              {recentSessions.map((sess) => (
                <div
                  key={sess.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold text-[#29242D]">{sess.name}</p>
                    <p className="text-sm text-[#77717D]">
                      {sess.format} • {sess.dimensions} • {formatBytes(sess.size)}
                    </p>
                    <p className="text-xs text-[#77717D] mt-0.5">{formatTimestamp(sess.uploadedAt)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-flex items-center rounded-full bg-[#F8DCE6] px-3 py-1 text-xs font-bold text-[#D85A75]">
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
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-bold text-[#29242D]">Available Forensic Modules</h2>
          <p className="mt-1 text-sm sm:text-base text-[#77717D]">
            Select any module below to inspect specific forensic indicators.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.path}
                to={tool.path}
                className="group rounded-[22px] border border-[#F0E6E2] bg-white p-5 shadow-[0_6px_22px_-8px_rgba(41,36,45,0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-[#E76F51]/50 hover:shadow-[0_14px_30px_-10px_rgba(231,111,81,0.18)]"
              >
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${tool.tint} transition-transform duration-200 group-hover:scale-110`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-[#29242D] group-hover:text-[#E76F51] transition-colors">
                  {tool.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#77717D] leading-relaxed">{tool.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Workflow Guide & Privacy Card */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-[24px] border border-[#F0E6E2] bg-white p-6 sm:p-7 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)]">
          <h2 className="text-xl sm:text-[23px] font-bold text-[#29242D]">Recommended Forensic Workflow</h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { step: '1', title: 'Upload & Hash', desc: 'Load the image and compute its SHA-256 fingerprint to establish byte identity.' },
              { step: '2', title: 'Inspect Metadata', desc: 'Check EXIF camera, software, and timestamp tags for stripping or editing signs.' },
              { step: '3', title: 'Pixel & Signal Checks', desc: 'Run ELA, RGB Histograms, Noise Residuals, and Copy-Move candidate detection.' },
              { step: '4', title: 'Export Report', desc: 'Compile all actual computed findings into a PDF or JSON forensic report.' },
            ].map((w) => (
              <div key={w.step} className="rounded-2xl border border-[#F0E6E2] bg-[#FFFBF8] p-4">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#E76F51] to-[#D85A75] text-xs font-extrabold text-white">
                  {w.step}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#29242D]">{w.title}</h3>
                <p className="mt-1 text-sm text-[#77717D] leading-relaxed">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[24px] border border-[#F0E6E2] bg-gradient-to-br from-[#FFF4EF] via-white to-[#F8DCE6]/45 p-6 sm:p-7 shadow-[0_8px_28px_-10px_rgba(41,36,45,0.06)] flex flex-col justify-between">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#249B72]/15 text-[#249B72]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl sm:text-[23px] font-bold text-[#29242D]">Zero-Upload Privacy</h2>
            <p className="mt-2 text-[15px] text-[#77717D] leading-relaxed">
              Every pixel operation, hash calculation, and PDF export executes locally in your browser. Your images
              never leave your device.
            </p>
          </div>
          <Link
            to="/about"
            className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#E76F51] hover:underline"
          >
            Learn about our algorithms <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
