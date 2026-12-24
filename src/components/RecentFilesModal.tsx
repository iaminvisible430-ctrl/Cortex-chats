import React, { useState, useEffect, useRef } from 'react';
import { X, FileText, Image as ImageIcon, Upload, Trash2, Check, Download, Plus } from 'lucide-react';
import { AttachmentFile } from '../types';

interface RecentFilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRecentFile: (file: AttachmentFile) => void;
}

const STORAGE_KEY = 'chatgpt_user_uploaded_files';

export const RecentFilesModal: React.FC<RecentFilesModalProps> = ({
  isOpen,
  onClose,
  onSelectRecentFile,
}) => {
  const [files, setFiles] = useState<AttachmentFile[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
    } catch {}
  }, [files]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles || uploadedFiles.length === 0) return;
    processFiles(Array.from(uploadedFiles));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processFiles = (fileArray: File[]) => {
    const newAttachments: AttachmentFile[] = fileArray.map((file: File, i: number) => {
      const isImg = file.type.startsWith('image/');
      const previewUrl = isImg ? URL.createObjectURL(file) : undefined;
      const sizeStr =
        file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;

      return {
        id: `user-upload-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size: sizeStr,
        type: isImg ? 'image' : 'document',
        previewUrl,
      };
    });

    setFiles((prev) => [...newAttachments, ...prev]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const removeFile = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const downloadFile = (file: AttachmentFile, e: React.MouseEvent) => {
    e.stopPropagation();
    const element = document.createElement('a');
    if (file.previewUrl) {
      element.href = file.previewUrl;
      element.download = file.name;
    } else {
      const blob = new Blob([`Content of ${file.name}\nStored in Cortex Chats Workspace.`], {
        type: 'text/plain;charset=utf-8',
      });
      element.href = URL.createObjectURL(blob);
      element.download = file.name;
    }
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleAddSampleDoc = () => {
    const sample: AttachmentFile = {
      id: `sample-${Date.now()}`,
      name: 'Project_Specification.md',
      size: '18 KB',
      type: 'document',
    };
    setFiles((prev) => [sample, ...prev]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-200 p-4 sm:p-5 text-gray-900 font-sans max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-gray-800" />
            <h3 className="font-semibold text-gray-900 text-sm">Recent & Uploaded Files</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drag & Drop Upload Action Box */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`mb-3 p-4 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer text-center shrink-0 ${
            isDragging
              ? 'border-blue-500 bg-blue-50/50'
              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/70 bg-gray-50/40'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            className="hidden"
          />
          <div className="w-8 h-8 rounded-full bg-white shadow-xs border border-gray-100 flex items-center justify-center text-gray-700">
            <Upload className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-800">
              Click to upload or drag & drop files
            </p>
            <p className="text-[11px] text-gray-500">PDF, images, text, markdown, or code</p>
          </div>
        </div>

        {/* File List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[120px] max-h-[340px]">
          {files.length === 0 ? (
            <div className="py-8 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
              <FileText className="w-8 h-8 stroke-[1.4] text-gray-300" />
              <p className="text-xs">No files uploaded yet</p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddSampleDoc();
                }}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-medium mt-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add sample file
              </button>
            </div>
          ) : (
            files.map((file) => (
              <div
                key={file.id}
                onClick={() => {
                  onSelectRecentFile(file);
                  onClose();
                }}
                className="flex items-center justify-between p-2.5 rounded-2xl border border-gray-150 hover:border-gray-300 hover:bg-gray-50/90 transition-all cursor-pointer group shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center shrink-0 border border-gray-200/60 overflow-hidden">
                    {file.type === 'image' && file.previewUrl ? (
                      <img
                        src={file.previewUrl}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    ) : file.type === 'image' ? (
                      <ImageIcon className="w-4 h-4 text-purple-600" />
                    ) : (
                      <FileText className="w-4 h-4 text-blue-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate max-w-[190px] sm:max-w-[220px]">
                      {file.name}
                    </p>
                    <p className="text-[10.5px] text-gray-500">{file.size}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => downloadFile(file, e)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 transition-colors"
                    title="Download file"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => removeFile(file.id, e)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {files.length > 0 && (
          <div className="pt-3 border-t border-gray-100 mt-2 flex items-center justify-between text-xs text-gray-500 shrink-0">
            <span>{files.length} file{files.length > 1 ? 's' : ''} stored</span>
            <button
              type="button"
              onClick={() => setFiles([])}
              className="text-red-600 hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
