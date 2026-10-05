import React, { useCallback } from 'react';
import { UploadCloud, File as FileIcon, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { toast } from '../../store/toastStore';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number; // in MB
  selectedFile?: File | null;
  onClear?: () => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  accept,
  maxSize = 5,
  selectedFile,
  onClear,
}) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    []
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleFile = (file: File) => {
    if (file.size > maxSize * 1024 * 1024) {
      toast.warning(`Kích thước file không được vượt quá ${maxSize}MB`);
      return;
    }
    onFileSelect(file);
  };

  return (
    <div className="w-full">
      {!selectedFile ? (
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex flex-col items-center justify-center w-full h-40 border-2 border-slate-300 border-dashed rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors"
        >
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <UploadCloud className="w-10 h-10 text-slate-400 mb-3" />
            <p className="mb-2 text-sm text-slate-500">
              <span className="font-semibold text-primary-600">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-400">
              {accept ? accept.replace(/\./g, ' ') : 'Any file'} up to {maxSize}MB
            </p>
          </div>
          <input type="file" className="hidden" accept={accept} onChange={handleChange} />
        </label>
      ) : (
        <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl bg-white shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary-50 rounded-lg text-primary-600">
              <FileIcon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 truncate max-w-[200px]">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>
          {onClear && (
            <button
              onClick={onClear}
              className="p-1 text-slate-400 hover:text-danger-500 hover:bg-danger-50 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
