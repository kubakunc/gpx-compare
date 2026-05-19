import React, { useState, useMemo } from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceArea
} from 'recharts';
import type { ComparisonPoint } from '../utils/analyzer';
import styles from './InteractiveChart.module.css';

interface ChartProps {
    data: ComparisonPoint[];
    metric: 'power' | 'cadence';
    file1Name: string;
    file2Name: string;
    offsetSec: number;
    onOffsetChange: (offset: number) => void;
}

const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
};

export const InteractiveChart: React.FC<ChartProps> = ({
    data, metric, file1Name, file2Name, offsetSec, onOffsetChange
}) => {

    const [leftEnd, setLeftEnd] = useState<number | 'dataMin'>('dataMin');
    const [rightEnd, setRightEnd] = useState<number | 'dataMax'>('dataMax');
    const [refAreaLeft, setRefAreaLeft] = useState<number | null>(null);
    const [refAreaRight, setRefAreaRight] = useState<number | null>(null);

    const isPower = metric === 'power';
    const key1 = isPower ? 'power1' : 'cadence1';
    const key2 = isPower ? 'power2' : 'cadence2';
    const title = isPower ? 'Power Comparison' : 'Cadence Comparison';
    const unit = isPower ? 'W' : 'rpm';

    const color1 = '#2563eb'; // Blue
    const color2 = '#dc2626'; // Red

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className={styles.tooltip}>
                    <p className={styles.tooltipTime}>{formatTime(label)}</p>
                    {payload.map((entry: any, index: number) => {
                        // Prevent Recharts from showing hidden/undefined payloads (like connection gaps) on tooltip
                        if (entry.value === undefined || entry.value === null) return null;
                        return (
                            <p key={`item-${index}`} style={{ color: entry.color, fontWeight: 600 }}>
                                {entry.name}: {entry.value} {unit}
                            </p>
                        );
                    })}
                    {payload.length === 2 && payload[0].value != null && payload[1].value != null && (
                        <p className={styles.tooltipDiff}>
                            Diff: {Math.abs(payload[0].value - payload[1].value)} {unit}
                        </p>
                    )}
                </div>
            );
        }
        return null;
    };

    const handleZoom = () => {
        if (refAreaLeft === refAreaRight || refAreaLeft === null || refAreaRight === null) {
            setRefAreaLeft(null);
            setRefAreaRight(null);
            return;
        }

        let [left, right] = [refAreaLeft, refAreaRight];
        if (refAreaLeft > refAreaRight) {
            [left, right] = [refAreaRight, refAreaLeft];
        }

        setLeftEnd(left);
        setRightEnd(right);
        setRefAreaLeft(null);
        setRefAreaRight(null);
    };

    const handleZoomOut = () => {
        setLeftEnd('dataMin');
        setRightEnd('dataMax');
        setRefAreaLeft(null);
        setRefAreaRight(null);
    };

    const zoomStats = useMemo(() => {
        if (leftEnd === 'dataMin' || rightEnd === 'dataMax') return null;

        // Filter the dataset down to the current active zoom window
        const windowData = data.filter(d => d.timeIndex >= (leftEnd as number) && d.timeIndex <= (rightEnd as number));
        if (windowData.length === 0) return null;

        let sum1 = 0, count1 = 0, max1 = 0;
        let sum2 = 0, count2 = 0, max2 = 0;

        windowData.forEach(d => {
            if (d[key1] != null) {
                sum1 += d[key1] as number;
                count1++;
                if ((d[key1] as number) > max1) max1 = d[key1] as number;
            }
            if (d[key2] != null) {
                sum2 += d[key2] as number;
                count2++;
                if ((d[key2] as number) > max2) max2 = d[key2] as number;
            }
        });

        const avg1 = count1 > 0 ? Math.round(sum1 / count1) : 0;
        const avg2 = count2 > 0 ? Math.round(sum2 / count2) : 0;

        const diffAvg = avg2 - avg1;
        const signAvg = diffAvg > 0 ? '+' : '';
        const pctDiffAvg = avg1 > 0 ? (diffAvg / avg1) * 100 : 0;

        const diffMax = max2 - max1;
        const signMax = diffMax > 0 ? '+' : '';
        const pctDiffMax = max1 > 0 ? (diffMax / max1) * 100 : 0;

        const durationSec = (rightEnd as number) - (leftEnd as number);

        return {
            avg1, avg2, diffAvg, signAvg, pctDiffAvg: pctDiffAvg.toFixed(1),
            max1, max2, diffMax, signMax, pctDiffMax: pctDiffMax.toFixed(1),
            durationFormatted: formatTime(durationSec)
        };
    }, [data, leftEnd, rightEnd, key1, key2]);

    return (
        <div className={`${styles.container} glass-panel`}>
            <div className={styles.header}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <h3 className={styles.title}>{title}</h3>
                    {(leftEnd !== 'dataMin' || rightEnd !== 'dataMax') && (
                        <button onClick={handleZoomOut} className={styles.zoomOutBtn}>
                            Zoom Out
                        </button>
                    )}
                </div>
                {metric === 'power' && (
                    <div className={styles.controls}>
                        <label className={styles.offsetLabel}>
                            Shift File 2 by: <strong>{offsetSec > 0 ? `+${offsetSec}` : offsetSec}s</strong>
                        </label>
                        <input
                            type="range"
                            min="-300"
                            max="300"
                            value={offsetSec}
                            onChange={(e) => onOffsetChange(parseInt(e.target.value))}
                            className={styles.slider}
                        />
                    </div>
                )}
            </div>

            {zoomStats && (
                <div className={styles.zoomDashboard}>
                    <div className={styles.zoomHeader}>
                        <h4>Zoom Analysis</h4>
                        <span className={styles.zoomDuration}>Duration: {zoomStats.durationFormatted}</span>
                    </div>
                    <div className={styles.zoomGrid}>
                        {/* Averages */}
                        <div className={styles.zoomMetricCard}>
                            <div className={styles.zoomMetricTitle}>Average {isPower ? 'Power' : 'Cadence'}</div>
                            <div className={styles.zoomMetricValues}>
                                <div className={styles.zoomValBox}><div className={styles.zoomDot} style={{ background: color1 }} /> {zoomStats.avg1} {unit}</div>
                                <div className={styles.zoomValBox}><div className={styles.zoomDot} style={{ background: color2 }} /> {zoomStats.avg2} {unit}</div>
                                <div className={`${styles.zoomDiffBox} ${zoomStats.diffAvg > 0 ? styles.pos : zoomStats.diffAvg < 0 ? styles.neg : styles.neut}`}>
                                    {zoomStats.signAvg}{zoomStats.diffAvg}{unit} ({zoomStats.signAvg}{zoomStats.pctDiffAvg}%)
                                </div>
                            </div>
                        </div>
                        {/* Maximums */}
                        <div className={styles.zoomMetricCard}>
                            <div className={styles.zoomMetricTitle}>Maximum {isPower ? 'Power' : 'Cadence'}</div>
                            <div className={styles.zoomMetricValues}>
                                <div className={styles.zoomValBox}><div className={styles.zoomDot} style={{ background: color1 }} /> {zoomStats.max1} {unit}</div>
                                <div className={styles.zoomValBox}><div className={styles.zoomDot} style={{ background: color2 }} /> {zoomStats.max2} {unit}</div>
                                <div className={`${styles.zoomDiffBox} ${zoomStats.diffMax > 0 ? styles.pos : zoomStats.diffMax < 0 ? styles.neg : styles.neut}`}>
                                    {zoomStats.signMax}{zoomStats.diffMax}{unit} ({zoomStats.signMax}{zoomStats.pctDiffMax}%)
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className={styles.chartWrapper}>
                <ResponsiveContainer width="100%" height={350}>
                    <LineChart
                        data={data}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                        syncId="syncAll"
                        onMouseDown={(e) => e && setRefAreaLeft(e.activeLabel as number)}
                        onMouseMove={(e) => refAreaLeft !== null && e && setRefAreaRight(e.activeLabel as number)}
                        onMouseUp={handleZoom}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                        <XAxis
                            dataKey="timeIndex"
                            tickFormatter={formatTime}
                            allowDataOverflow
                            domain={[leftEnd, rightEnd]}
                            type="number"
                            stroke="var(--text-muted)"
                            tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                            minTickGap={50}
                        />
                        <YAxis
                            stroke="var(--text-muted)"
                            tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                            domain={['auto', 'auto']}
                            tickCount={8}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '20px' }} />
                        <Line
                            type="monotone"
                            dataKey={key1}
                            name={file1Name}
                            stroke={color1}
                            strokeWidth={1.5}
                            dot={false}
                            activeDot={{ r: 4, fill: color1, stroke: 'var(--bg-base)', strokeWidth: 2 }}
                            connectNulls={true}
                            isAnimationActive={false}
                        />
                        <Line
                            type="monotone"
                            dataKey={key2}
                            name={file2Name}
                            stroke={color2}
                            strokeWidth={1.5}
                            dot={false}
                            activeDot={{ r: 4, fill: color2, stroke: 'var(--bg-base)', strokeWidth: 2 }}
                            connectNulls={true}
                            isAnimationActive={false}
                        />

                        {/* Drag zoom selection background */}
                        {refAreaLeft !== null && refAreaRight !== null ? (
                            <ReferenceArea
                                x1={refAreaLeft}
                                x2={refAreaRight}
                                strokeOpacity={0.3}
                                fill="var(--accent-primary)"
                                fillOpacity={0.1}
                            />
                        ) : null}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div >
    );
};
