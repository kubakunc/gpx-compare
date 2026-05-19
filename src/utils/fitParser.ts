// @ts-ignore
import { Decoder, Stream } from '@garmin/fitsdk';
import type { ActivityData, ActivityPoint } from './types';

export const parseFit = async (file: File): Promise<ActivityData> => {
    const arrayBuffer = await file.arrayBuffer();
    // Crucial fix: The Garmin Stream expects either an ArrayBuffer or a Uint8Array directly. 
    // We must pass the `buffer` property of the Typed Array or the naked ArrayBuffer itself
    const stream = new Stream(arrayBuffer);
    const decoder = new Decoder(stream);

    const { messages, errors } = decoder.read();

    if (errors.length > 0) {
        console.error('Errors parsing FIT file:', errors);
        if (Object.keys(messages).length === 0) {
            throw new Error('Critical errors encountered while parsing FIT file and no messages recovered: ' + JSON.stringify(errors));
        } else {
            console.warn('Recovered some messages despite errors in FIT file.');
        }
    }

    const points: ActivityPoint[] = [];

    // Each record message represents a point in time
    const records = messages.recordMesgs || [];

    console.log(`Parsed ${records.length} record messages from FIT file`);

    if (records.length === 0) {
        throw new Error('No activity records found in FIT file. Check if this is a valid activity file.');
    }

    for (const record of records) {
        if (!record.timestamp) continue;

        // Garmin FIT uses an epoch of Dec 31 1989. The JS SDK decoder handles Date conversion usually,
        // but sometimes timestamp is just Date object. Let's handle both.
        const timestamp = record.timestamp instanceof Date ? record.timestamp : new Date(record.timestamp);

        // Position lat/long are usually stored in semicircles, and we convert to degrees.
        const semicirclesToDegrees = (semis: number) => semis * (180 / 2 ** 31);

        points.push({
            timestamp,
            power: record.power,
            heartRate: record.heartRate,
            cadence: record.cadence,
            elevation: record.altitude,
            speed: record.speed,
            lat: record.positionLat ? semicirclesToDegrees(record.positionLat) : undefined,
            lon: record.positionLong ? semicirclesToDegrees(record.positionLong) : undefined,
        });
    }

    points.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    return {
        name: file.name,
        points,
        startTime: points[0]?.timestamp || new Date(),
        endTime: points[points.length - 1]?.timestamp || new Date(),
        totalDistance: records[records.length - 1]?.distance,
    };
};
