import type { ActivityPoint } from './types';

// Standardize data to 1-second intervals via simple linear interpolation or carrying forward
export const interpolate1Sec = (points: ActivityPoint[]): ActivityPoint[] => {
    if (points.length === 0) return [];

    const result: ActivityPoint[] = [];
    const startMs = points[0].timestamp.getTime();
    const endMs = points[points.length - 1].timestamp.getTime();

    let currentIndex = 0;

    for (let t = startMs; t <= endMs; t += 1000) {
        const timeDate = new Date(t);
        while (currentIndex < points.length - 1 && points[currentIndex + 1].timestamp.getTime() <= t) {
            currentIndex++;
        }

        const p1 = points[currentIndex];
        const p2 = currentIndex < points.length - 1 ? points[currentIndex + 1] : p1;

        if (p1 === p2 || p1.timestamp.getTime() === t) {
            result.push({
                timestamp: timeDate,
                power: p1.power,
                heartRate: p1.heartRate,
                cadence: p1.cadence
            });
            continue;
        }

        // Linear interpolation for missing seconds
        const diffTime = p2.timestamp.getTime() - p1.timestamp.getTime();
        const ratio = diffTime === 0 ? 0 : (t - p1.timestamp.getTime()) / diffTime;

        const lerp = (v1?: number, v2?: number) => {
            if (v1 === undefined && v2 === undefined) return undefined;
            if (v1 === undefined) return v2;
            if (v2 === undefined) return v1;
            return v1 + ratio * (v2 - v1);
        };

        result.push({
            timestamp: timeDate,
            power: p1.power !== undefined ? Math.round(lerp(p1.power, p2.power) || 0) : undefined,
            heartRate: p1.heartRate !== undefined ? Math.round(lerp(p1.heartRate, p2.heartRate) || 0) : undefined,
            cadence: p1.cadence !== undefined ? Math.round(lerp(p1.cadence, p2.cadence) || 0) : undefined
        });
    }

    return result;
}

export interface ActivityStats {
    avgPower: number;
    normalizedPower: number;
    maxPower: number;
    avgHr: number;
    maxHr: number;
    durationSec: number;
}

export const calcStats = (points: ActivityPoint[]): ActivityStats => {
    let sumPower = 0;
    let powerCount = 0;
    let maxPower = 0;
    let sumHr = 0;
    let hrCount = 0;
    let maxHr = 0;

    // Normalized power variables
    const rolling30sPower: number[] = [];
    let npSum = 0;

    for (let i = 0; i < points.length; i++) {
        const pt = points[i];

        if (pt.power !== undefined) {
            sumPower += pt.power;
            powerCount++;
            if (pt.power > maxPower) maxPower = pt.power;

            // Calculate rolling 30s avg
            let rollSum = 0;
            let rollCount = 0;
            for (let j = Math.max(0, i - 29); j <= i; j++) {
                if (points[j].power !== undefined) {
                    rollSum += points[j].power!;
                    rollCount++;
                }
            }

            if (rollCount > 0) {
                const avg30 = rollSum / rollCount;
                rolling30sPower.push(avg30);
            }
        }

        if (pt.heartRate !== undefined) {
            sumHr += pt.heartRate;
            hrCount++;
            if (pt.heartRate > maxHr) maxHr = pt.heartRate;
        }
    }

    // Final NP calc
    for (const p of rolling30sPower) {
        npSum += Math.pow(p, 4);
    }

    const np = rolling30sPower.length > 0 ? Math.pow(npSum / rolling30sPower.length, 0.25) : 0;

    return {
        avgPower: powerCount > 0 ? Math.round(sumPower / powerCount) : 0,
        normalizedPower: Math.round(np),
        maxPower: Math.round(maxPower),
        avgHr: hrCount > 0 ? Math.round(sumHr / hrCount) : 0,
        maxHr: Math.round(maxHr),
        durationSec: points.length // assuming already interpolated to 1s
    };
};

// Represents a data structure to cleanly show comparison at time index
export interface ComparisonPoint {
    timeIndex: number;
    power1?: number;
    power2?: number;
    hr1?: number;
    hr2?: number;
    cadence1?: number;
    cadence2?: number;
}

// Generates the array we feed to Recharts, shifting file2 points by `offsetSec` relative to file1.
export const mergeActivities = (d1: ActivityPoint[], d2: ActivityPoint[], offsetSec: number): ComparisonPoint[] => {
    const result: ComparisonPoint[] = [];
    const maxLen = Math.max(d1.length, d2.length + Math.abs(offsetSec));

    for (let i = 0; i < maxLen; i++) {
        const p1 = d1[i];
        const p2Index = i - offsetSec;
        const p2 = p2Index >= 0 && p2Index < d2.length ? d2[p2Index] : undefined;

        if (!p1 && !p2) continue;

        result.push({
            timeIndex: i, // seconds from start
            power1: p1?.power,
            power2: p2?.power,
            hr1: p1?.heartRate,
            hr2: p2?.heartRate,
            cadence1: p1?.cadence,
            cadence2: p2?.cadence
        });
    }

    return result;
}
