import type { ActivityData, ActivityPoint } from './types';

export const parseGpx = async (file: File): Promise<ActivityData> => {
    const text = await file.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, 'text/xml');

    const points: ActivityPoint[] = [];
    const trkpts = xmlDoc.getElementsByTagName('trkpt');

    for (let i = 0; i < trkpts.length; i++) {
        const pt = trkpts[i];
        const latDoc = pt.getAttribute('lat');
        const lonDoc = pt.getAttribute('lon');
        const lat = latDoc ? parseFloat(latDoc) : undefined;
        const lon = lonDoc ? parseFloat(lonDoc) : undefined;

        const timeEl = pt.getElementsByTagName('time')[0];
        if (!timeEl || !timeEl.textContent) continue;
        const timestamp = new Date(timeEl.textContent);

        const eleEl = pt.getElementsByTagName('ele')[0];
        const elevation = eleEl && eleEl.textContent ? parseFloat(eleEl.textContent) : undefined;

        // GPX extensions handle power, hr, cadence
        let power: number | undefined;
        let heartRate: number | undefined;
        let cadence: number | undefined;

        const extensions = pt.getElementsByTagName('extensions')[0];
        if (extensions) {
            const powerEl = extensions.getElementsByTagName('power')[0];
            if (powerEl && powerEl.textContent) power = parseFloat(powerEl.textContent);

            const tpx = extensions.getElementsByTagName('ns3:TrackPointExtension')[0] ||
                extensions.getElementsByTagName('TrackPointExtension')[0] ||
                extensions.getElementsByTagName('gpxtpx:TrackPointExtension')[0];

            if (tpx) {
                const hrEl = tpx.getElementsByTagName('ns3:hr')[0] || tpx.getElementsByTagName('gpxtpx:hr')[0] || tpx.getElementsByTagName('hr')[0];
                if (hrEl && hrEl.textContent) heartRate = parseInt(hrEl.textContent, 10);

                const cadEl = tpx.getElementsByTagName('ns3:cad')[0] || tpx.getElementsByTagName('gpxtpx:cad')[0] || tpx.getElementsByTagName('cad')[0];
                if (cadEl && cadEl.textContent) cadence = parseInt(cadEl.textContent, 10);
            }
        }

        points.push({ timestamp, power, heartRate, cadence, elevation, lat, lon });
    }

    points.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    return {
        name: file.name,
        points,
        startTime: points[0]?.timestamp || new Date(),
        endTime: points[points.length - 1]?.timestamp || new Date()
    };
};
