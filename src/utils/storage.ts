import localforage from 'localforage';
import type { ActivityData } from './types';

// Initialize the store
const store = localforage.createInstance({
    name: 'gpx-compare',
    storeName: 'activities'
});

export interface SavedActivity {
    id: string; // e.g. filename_filesize
    fileName: string;
    fileSize: number;
    savedAt: Date;
    data: ActivityData;
}

export const saveActivity = async (file: File, data: ActivityData): Promise<SavedActivity> => {
    const id = `${file.name}_${file.size}`;

    // Check if it already exists to prevent duplicate save time/space
    const existing = await store.getItem<SavedActivity>(id);
    if (existing) {
        return existing;
    }

    const saved: SavedActivity = {
        id,
        fileName: file.name,
        fileSize: file.size,
        savedAt: new Date(),
        data
    };
    await store.setItem(id, saved);
    return saved;
};

export const getSavedActivities = async (): Promise<SavedActivity[]> => {
    const activities: SavedActivity[] = [];
    await store.iterate((value: SavedActivity) => {
        // Revive dates in case it fell back to string-based localStorage
        if (typeof value.savedAt === 'string') value.savedAt = new Date(value.savedAt);
        if (value.data && typeof value.data.startTime === 'string') {
            value.data.startTime = new Date(value.data.startTime);
            value.data.endTime = new Date(value.data.endTime);
        }
        if (value.data && value.data.points) {
            value.data.points.forEach(p => {
                if (typeof p.timestamp === 'string') p.timestamp = new Date(p.timestamp);
            });
        }
        activities.push(value);
    });
    // Sort by savedAt descending
    return activities.sort((a, b) => b.savedAt.getTime() - a.savedAt.getTime());
};

export const deleteActivity = async (id: string): Promise<void> => {
    await store.removeItem(id);
};
