import React from 'react';
import { History, Trash2 } from 'lucide-react';
import type { SavedActivity } from '../utils/storage';
import styles from './HistorySidebar.module.css';

interface HistorySidebarProps {
    history: SavedActivity[];
    onSelectFile1: (activity: SavedActivity) => void;
    onSelectFile2: (activity: SavedActivity) => void;
    onDelete: (id: string) => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
    history, onSelectFile1, onSelectFile2, onDelete
}) => {
    return (
        <aside className={`${styles.sidebar} glass-panel`}>
            <div className={styles.header}>
                <h2 className={styles.title}>
                    <History size={18} /> History
                </h2>
            </div>

            <div className={styles.list}>
                {history.length === 0 ? (
                    <div className={styles.empty}>
                        No uploaded files yet. Drop a file to get started.
                    </div>
                ) : (
                    history.map((item) => (
                        <div key={item.id} className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div className={styles.fileName}>{item.fileName}</div>
                                <button className={styles.deleteBtn} onClick={() => onDelete(item.id)} title="Delete from history">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                            <div className={styles.date}>
                                {new Date(item.savedAt).toLocaleDateString()} {new Date(item.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                            <div className={styles.actions}>
                                <button className={styles.actionBtn} onClick={() => onSelectFile1(item)}>
                                    File 1
                                </button>
                                <button className={styles.actionBtn} onClick={() => onSelectFile2(item)}>
                                    File 2
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </aside>
    );
};
