import React from 'react';
import type { ActivityStats } from '../utils/analyzer';
import type { ActivityData } from '../utils/types';
import styles from './StatsOverview.module.css';
import { Activity, Zap, TrendingUp } from 'lucide-react';

interface StatsProps {
    stats1: ActivityStats | null;
    stats2: ActivityStats | null;
    data1: ActivityData | null;
    data2: ActivityData | null;
}

const formatDiff = (val1: number, val2: number, unit: string) => {
    const diff = val2 - val1;
    const sign = diff > 0 ? '+' : '';
    const isPositive = diff > 0;
    const isNeutral = diff === 0;

    const pctDiff = val1 > 0 ? (diff / val1) * 100 : 0;
    const pctStr = val1 > 0 ? ` (${sign}${pctDiff.toFixed(1)}%)` : '';

    return (
        <div className={`${styles.diffBadge} ${isPositive ? styles.diffPos : isNeutral ? styles.diffNeut : styles.diffNeg}`}>
            {sign}{Math.round(diff)}{unit}{pctStr}
        </div>
    );
};

const formatValue = (val: number | undefined, unit: string) => {
    if (val === undefined || isNaN(val)) return '-';
    return `${val}${unit}`;
};

export const StatsOverview: React.FC<StatsProps> = ({ stats1, stats2, data1, data2 }) => {
    if (!stats1 && !stats2) return null;

    return (
        <div className={`${styles.container} glass-panel`}>
            <h2 className={styles.title}>Power Meter Calibration Results</h2>

            <div className={styles.grid}>
                {/* Source 1 Header */}
                <div className={styles.headerCell}>
                    <div className={styles.indicator} style={{ backgroundColor: 'var(--accent-primary)' }} />
                    <span>{data1?.name || 'File 1'}</span>
                </div>

                {/* Source 2 Header */}
                <div className={styles.headerCell}>
                    <div className={styles.indicator} style={{ backgroundColor: 'var(--accent-secondary)' }} />
                    <span>{data2?.name || 'File 2'}</span>
                    <span className={styles.vsBadge}>VS</span>
                </div>
            </div>

            <div className={styles.statRows}>

                {/* Avg Power Row */}
                <div className={styles.statRow}>
                    <div className={styles.statLabel}>
                        <Zap size={18} /> Avg Power
                    </div>
                    <div className={styles.statValues}>
                        <div className={styles.valueBox}>{formatValue(stats1?.avgPower, 'W')}</div>
                        {stats1 && stats2 && formatDiff(stats1.avgPower, stats2.avgPower, 'W')}
                        <div className={styles.valueBox}>{formatValue(stats2?.avgPower, 'W')}</div>
                    </div>
                </div>

                {/* NP Row */}
                <div className={styles.statRow}>
                    <div className={styles.statLabel}>
                        <TrendingUp size={18} /> Normalized Power
                    </div>
                    <div className={styles.statValues}>
                        <div className={styles.valueBox}>{formatValue(stats1?.normalizedPower, 'W')}</div>
                        {stats1 && stats2 && formatDiff(stats1.normalizedPower, stats2.normalizedPower, 'W')}
                        <div className={styles.valueBox}>{formatValue(stats2?.normalizedPower, 'W')}</div>
                    </div>
                </div>

                {/* Max Power Row */}
                <div className={styles.statRow}>
                    <div className={styles.statLabel}>
                        <Activity size={18} /> Max Power
                    </div>
                    <div className={styles.statValues}>
                        <div className={styles.valueBox}>{formatValue(stats1?.maxPower, 'W')}</div>
                        {stats1 && stats2 && formatDiff(stats1.maxPower, stats2.maxPower, 'W')}
                        <div className={styles.valueBox}>{formatValue(stats2?.maxPower, 'W')}</div>
                    </div>
                </div>

            </div>
        </div>
    );
};
