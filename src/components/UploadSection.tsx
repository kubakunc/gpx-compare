import React, { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { UploadCloud } from 'lucide-react';
import styles from './UploadSection.module.css';

interface FileUploadProps {
    label: string;
    onFileSelect: (file: File) => void;
    selectedFileName?: string;
    accepts: string;
}

const FileUpload: React.FC<FileUploadProps> = ({ label, onFileSelect, selectedFileName, accepts }) => {
    const [isDragActive, setIsDragActive] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragActive(true);
        } else if (e.type === 'dragleave') {
            setIsDragActive(false);
        }
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const file = e.dataTransfer.files[0];
            if (file.name.endsWith('.gpx') || file.name.endsWith('.fit')) {
                onFileSelect(file);
            }
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            onFileSelect(e.target.files[0]);
        }
    };

    const onButtonClick = () => {
        inputRef.current?.click();
    };

    return (
        <div
            className={`${styles.dropzone} glass-panel ${isDragActive ? styles.activeDrag : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={onButtonClick}
        >
            <input
                ref={inputRef}
                type="file"
                accept={accepts}
                onChange={handleChange}
                style={{ display: 'none' }}
            />
            <div className={styles.iconWrapper}>
                <UploadCloud size={40} className={isDragActive ? styles.activeIcon : styles.icon} />
            </div>
            <h3 className={styles.label}>{label}</h3>
            <p className={styles.subtext}>
                {selectedFileName ? (
                    <span className={styles.selectedFile}>{selectedFileName}</span>
                ) : (
                    "Drag & drop GPX or FIT file here, or click to select"
                )}
            </p>
        </div>
    );
};

export default FileUpload;
