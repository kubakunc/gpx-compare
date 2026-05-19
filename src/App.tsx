import { useState, useEffect, useMemo } from 'react';
import FileUpload from './components/UploadSection';
import { StatsOverview } from './components/StatsOverview';
import { InteractiveChart } from './components/InteractiveChart';
import { parseGpx } from './utils/gpxParser';
import { parseFit } from './utils/fitParser';
import type { ActivityData } from './utils/types';
import { interpolate1Sec, calcStats, mergeActivities } from './utils/analyzer';
import type { ActivityStats } from './utils/analyzer';
import { Activity, RefreshCcw, Download } from 'lucide-react';
import html2canvas from 'html2canvas';
import { useRef } from 'react';
import { HistorySidebar } from './components/HistorySidebar';
import { getSavedActivities, saveActivity, deleteActivity, type SavedActivity } from './utils/storage';
import styles from './App.module.css';

function App() {
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);

  const [data1, setData1] = useState<ActivityData | null>(null);
  const [data2, setData2] = useState<ActivityData | null>(null);

  const [stats1, setStats1] = useState<ActivityStats | null>(null);
  const [stats2, setStats2] = useState<ActivityStats | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offsetSec, setOffsetSec] = useState<number>(0);

  const [history, setHistory] = useState<SavedActivity[]>([]);

  const dashboardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getSavedActivities().then(setHistory);
  }, []);

  const handleFileUpload = async (file: File, fileNum: 1 | 2) => {
    try {
      setLoading(true);
      setError(null);

      let parsedData: ActivityData;
      if (file.name.toLowerCase().endsWith('.fit')) {
        parsedData = await parseFit(file);
      } else if (file.name.toLowerCase().endsWith('.gpx')) {
        parsedData = await parseGpx(file);
      } else {
        throw new Error('Unsupported file format');
      }

      // Pre-process Data immediately into 1-sec increments and calc stats
      parsedData.points = interpolate1Sec(parsedData.points);
      const stats = calcStats(parsedData.points);

      const savedItem = await saveActivity(file, parsedData);
      setHistory(prev => {
        const filtered = prev.filter(a => a.id !== savedItem.id);
        return [savedItem, ...filtered];
      });

      if (fileNum === 1) {
        setFile1(file);
        setData1(parsedData);
        setStats1(stats);
      } else {
        setFile2(file);
        setData2(parsedData);
        setStats2(stats);
      }

    } catch (err: any) {
      setError(err.message || 'Error processing file');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const syncActivitiesByGpsTime = () => {
    if (!data1 || !data2) return;
    const t1 = data1.points[0]?.timestamp.getTime();
    const t2 = data2.points[0]?.timestamp.getTime();
    if (t1 && t2) {
      const diffSecs = Math.round((t2 - t1) / 1000);
      setOffsetSec(diffSecs);
    }
  };

  // Attempt initial GPS auto-sync if both are loaded and offset is 0
  useEffect(() => {
    if (data1 && data2 && offsetSec === 0) {
      syncActivitiesByGpsTime();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data1, data2]);

  const mergedData = useMemo(() => {
    if (!data1 || !data2) return [];
    return mergeActivities(data1.points, data2.points, offsetSec);
  }, [data1, data2, offsetSec]);

  const resetAll = () => {
    setFile1(null);
    setFile2(null);
    setData1(null);
    setData2(null);
    setStats1(null);
    setStats2(null);
    setOffsetSec(0);
    setError(null);
  };

  const loadFromHistory = (saved: SavedActivity, fileNum: 1 | 2) => {
    const stats = calcStats(saved.data.points);
    const mockFile = new File([], saved.fileName);

    if (fileNum === 1) {
      setFile1(mockFile);
      setData1(saved.data);
      setStats1(stats);
    } else {
      setFile2(mockFile);
      setData2(saved.data);
      setStats2(stats);
    }
  };

  const handleDeleteFromHistory = async (id: string) => {
    await deleteActivity(id);
    setHistory(prev => prev.filter(a => a.id !== id));
  };

  const exportAsPNG = async () => {
    if (!dashboardRef.current) return;
    try {
      setLoading(true);
      const canvas = await html2canvas(dashboardRef.current, {
        backgroundColor: '#ffffff',
        scale: 2, // higher resolution
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `power-calibration-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export image', err);
      setError('Failed to export visualization');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.layoutWrapper}>
      <HistorySidebar
        history={history}
        onSelectFile1={(item) => loadFromHistory(item, 1)}
        onSelectFile2={(item) => loadFromHistory(item, 2)}
        onDelete={handleDeleteFromHistory}
      />
      <div className={styles.appContainer}>
        <header className={`${styles.header} glass-panel`}>
          <div className={styles.logoInfo}>
            <div className={styles.logoIcon}><Activity size={24} /></div>
            <h1>Power Meter Auto-Calibrator</h1>
          </div>
          {(data1 || data2) && (
            <div className={styles.headerButtons}>
              {data1 && data2 && (
                <button className={styles.exportBtn} onClick={exportAsPNG} title="Export Visualization">
                  <Download size={16} /> Export PNG
                </button>
              )}
              <button className={styles.autoSyncBtn} onClick={resetAll} title="Reset">
                <RefreshCcw size={16} /> Reset
              </button>
            </div>
          )}
        </header>

        <main className={styles.mainContent}>

          {error && (
            <div className={`${styles.errorBanner} glass-panel`}>
              {error}
            </div>
          )}

          {/* Upload Row */}
          {(!data1 || !data2) && (
            <div className={styles.uploadGrid}>
              <FileUpload
                label="File 1 (Reference Device)"
                onFileSelect={(f) => handleFileUpload(f, 1)}
                selectedFileName={file1?.name}
                accepts=".fit,.gpx"
              />
              <FileUpload
                label="File 2 (Power Meter to Check)"
                onFileSelect={(f) => handleFileUpload(f, 2)}
                selectedFileName={file2?.name}
                accepts=".fit,.gpx"
              />
            </div>
          )}

          {loading && <div className={styles.loadingPulse}>Processing...</div>}

          {/* Dashboards */}
          {(data1 || data2) && (
            <div className={styles.dashboard} ref={dashboardRef}>
              {data1 && data2 && mergedData.length > 0 && (
                <>
                  <InteractiveChart
                    data={mergedData}
                    metric="power"
                    file1Name={file1?.name || 'File 1'}
                    file2Name={file2?.name || 'File 2'}
                    offsetSec={offsetSec}
                    onOffsetChange={setOffsetSec}
                  />
                  <InteractiveChart
                    data={mergedData}
                    metric="cadence"
                    file1Name={file1?.name || 'File 1'}
                    file2Name={file2?.name || 'File 2'}
                    offsetSec={offsetSec}
                    onOffsetChange={setOffsetSec}
                  />
                </>
              )}

              <StatsOverview
                data1={data1} data2={data2}
                stats1={stats1} stats2={stats2}
              />
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

export default App;
