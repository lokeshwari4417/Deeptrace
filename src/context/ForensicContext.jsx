import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { validateAndLoadImage } from '../utils/imageLoader';

const ForensicContext = createContext(null);

const SESSION_STORAGE_KEY = 'deeptrace_session_meta_v1';

const INITIAL_METRICS = {
  imagesAnalyzed: 0,
  modulesExecuted: 0,
  comparisonsRun: 0,
  reportsGenerated: 0,
  duplicateGroupsFound: 0,
};

function loadInitialSessionHistory() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { recentSessions: [], metrics: INITIAL_METRICS };
    const parsed = JSON.parse(raw);
    return {
      recentSessions: Array.isArray(parsed.recentSessions) ? parsed.recentSessions : [],
      metrics: { ...INITIAL_METRICS, ...(parsed.metrics || {}) },
    };
  } catch {
    return { recentSessions: [], metrics: INITIAL_METRICS };
  }
}

export function ForensicProvider({ children }) {
  const initial = loadInitialSessionHistory();

  const [activeImage, setActiveImage] = useState(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(null);
  const [results, setResults] = useState({});
  const [recentSessions, setRecentSessions] = useState(initial.recentSessions);
  const [metrics, setMetrics] = useState(initial.metrics);
  const [notifications, setNotifications] = useState([]);

  const activeUrlRef = useRef(null);

  // Sync lightweight metadata-only session history (never image blobs)
  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ recentSessions: recentSessions.slice(0, 15), metrics })
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [recentSessions, metrics]);

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
    };
  }, []);

  const addNotification = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setNotifications((prev) => [{ id, type, title, message, timestamp: Date.now() }, ...prev].slice(0, 5));
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 5500);
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const uploadImage = useCallback(
    async (file) => {
      setImageLoading(true);
      setImageError(null);
      try {
        const loaded = await validateAndLoadImage(file);

        // Revoke previous object URL before replacing
        if (activeUrlRef.current) {
          URL.revokeObjectURL(activeUrlRef.current);
        }
        activeUrlRef.current = loaded.objectUrl;

        setActiveImage(loaded);
        setResults({});

        setMetrics((prev) => ({
          ...prev,
          imagesAnalyzed: prev.imagesAnalyzed + 1,
        }));

        setRecentSessions((prev) => [
          {
            id: loaded.id,
            name: loaded.name,
            format: loaded.detectedFormat,
            dimensions: `${loaded.width}x${loaded.height}`,
            size: loaded.size,
            uploadedAt: loaded.uploadedAt,
            modulesRun: [],
          },
          ...prev.slice(0, 14),
        ]);

        addNotification('success', 'Image Loaded', `${loaded.name} (${loaded.width}×${loaded.height}) ready for analysis.`);
        return loaded;
      } catch (err) {
        const msg = err?.message || 'Failed to load image.';
        setImageError(msg);
        addNotification('error', 'Upload Failed', msg);
        throw err;
      } finally {
        setImageLoading(false);
      }
    },
    [addNotification]
  );

  const clearImage = useCallback(() => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setActiveImage(null);
    setResults({});
    setImageError(null);
  }, []);

  const resetAnalysisResults = useCallback(() => {
    setResults({});
    addNotification('info', 'Analysis Reset', 'Cleared cached module results for the current image.');
  }, [addNotification]);

  const recordModuleResult = useCallback((moduleKey, data, extraMetric = null) => {
    setResults((prev) => ({
      ...prev,
      [moduleKey]: {
        ...data,
        computedAt: new Date().toISOString(),
      },
    }));

    setMetrics((prev) => {
      const next = {
        ...prev,
        modulesExecuted: prev.modulesExecuted + 1,
      };
      if (extraMetric === 'comparison') next.comparisonsRun += 1;
      if (extraMetric === 'report') next.reportsGenerated += 1;
      if (extraMetric === 'duplicates' && typeof data?.exactGroupsCount === 'number') {
        next.duplicateGroupsFound += data.exactGroupsCount;
      }
      return next;
    });

    setRecentSessions((prev) => {
      if (prev.length === 0) return prev;
      const [latest, ...rest] = prev;
      const updatedModules = latest.modulesRun.includes(moduleKey)
        ? latest.modulesRun
        : [...latest.modulesRun, moduleKey];
      return [{ ...latest, modulesRun: updatedModules }, ...rest];
    });
  }, []);

  const recordReportGenerated = useCallback(() => {
    setMetrics((prev) => ({
      ...prev,
      reportsGenerated: prev.reportsGenerated + 1,
    }));
  }, []);

  const clearSessionHistory = useCallback(() => {
    setRecentSessions([]);
    setMetrics(INITIAL_METRICS);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    addNotification('info', 'Session Cleared', 'Session statistics and history have been reset.');
  }, [addNotification]);

  const value = {
    activeImage,
    imageLoading,
    imageError,
    results,
    recentSessions,
    metrics,
    notifications,
    uploadImage,
    clearImage,
    resetAnalysisResults,
    recordModuleResult,
    recordReportGenerated,
    clearSessionHistory,
    addNotification,
    dismissNotification,
  };

  return <ForensicContext.Provider value={value}>{children}</ForensicContext.Provider>;
}

export function useForensic() {
  const ctx = useContext(ForensicContext);
  if (!ctx) {
    throw new Error('useForensic must be used within a ForensicProvider');
  }
  return ctx;
}
