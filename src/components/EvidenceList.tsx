import React, { useState } from 'react';
import { Download, Trash2, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { apiDeleteEvidence } from '../api';
import type { Evidence } from '../types';

interface EvidenceListProps {
  taskId: number;
  evidences: Evidence[];
  onDeleteSuccess: () => void;
  canDelete?: boolean;
}

export default function EvidenceList({ taskId, evidences, onDeleteSuccess, canDelete = true }: EvidenceListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!evidences || evidences.length === 0) {
    return (
      <div className="text-center py-6 bg-gray-50 rounded-lg border border-gray-200 border-dashed">
        <p className="text-sm text-gray-500">Chưa có minh chứng nào được đính kèm.</p>
      </div>
    );
  }

  const handleDelete = async (evidenceId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa minh chứng này?')) return;
    
    setDeletingId(evidenceId);
    const res = await apiDeleteEvidence(taskId, evidenceId);
    setDeletingId(null);
    
    if (res.ok) {
      onDeleteSuccess();
    } else {
      alert(res.message || 'Không thể xóa minh chứng.');
    }
  };

  const getFileIcon = (contentType?: string) => {
    if (contentType?.startsWith('image/')) return <ImageIcon className="w-5 h-5 text-purple-500" />;
    return <FileText className="w-5 h-5 text-blue-500" />;
  };

  return (
    <ul className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-lg shadow-sm">
      {evidences.map((evidence) => (
        <li key={evidence.id} className="p-3 sm:p-4 hover:bg-gray-50 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-start flex-1 min-w-0 pr-4">
              <div className="flex-shrink-0 mt-1 mr-3">
                {getFileIcon(evidence.contentType)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate" title={evidence.fileName}>
                  {evidence.fileName}
                </p>
                <div className="flex items-center mt-1 text-xs text-gray-500 space-x-2">
                  <span>{(evidence.size / 1024 / 1024).toFixed(2)} MB</span>
                  <span>•</span>
                  <span>{new Date(evidence.uploadedAt).toLocaleString('vi-VN')}</span>
                </div>
                {evidence.description && (
                  <p className="mt-1 text-xs text-gray-600 italic line-clamp-2">
                    {evidence.description}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-2 flex-shrink-0">
              {evidence.id && (
                <a
                  href={`/api/files/${evidence.id}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 text-gray-400 hover:text-blue-600 bg-white border border-gray-200 rounded hover:bg-gray-50 transition-colors"
                  title="Tải xuống"
                  onClick={(e) => {
                    e.preventDefault();
                    // Import and use our download helper instead
                    import('../api').then(api => {
                      api.apiDownloadEmployeeScheduleAttachment(evidence.id).then(res => {
                        if (res.ok && res.url) {
                          const a = document.createElement('a');
                          a.href = res.url;
                          a.download = evidence.fileName;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(res.url);
                        } else {
                          alert(res.message || 'Không thể tải file');
                        }
                      });
                    });
                  }}
                >
                  <Download className="w-4 h-4" />
                </a>
              )}
              
              {canDelete && (
                <button
                  onClick={() => handleDelete(evidence.id)}
                  disabled={deletingId === evidence.id}
                  className="p-1.5 text-gray-400 hover:text-red-600 bg-white border border-gray-200 rounded hover:bg-gray-50 transition-colors disabled:opacity-50"
                  title="Xóa minh chứng"
                >
                  {deletingId === evidence.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
