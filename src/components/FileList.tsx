import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { FileText, Download, Trash2, Upload } from 'lucide-react';
import { FileUploadModal } from './FileUploadModal';
import { deleteFile } from '../services/fileUpload';

interface FileRecord {
  id: string;
  filename: string;
  file_path: string;
  file_url: string;
  file_type: string;
  file_size: number;
  category: string;
  description: string | null;
  created_at: string;
}

interface FileListProps {
  entityId: string;
  entityType: 'case' | 'client';
}

export function FileList({ entityId, entityType }: FileListProps) {
  const { user } = useAuth();
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  useEffect(() => {
    if (user && entityId) {
      loadFiles();
    }
  }, [user, entityId]);

  const loadFiles = async () => {
    if (!user) return;

    try {
      const tableName = entityType === 'case' ? 'case_files' : 'client_files';
      const foreignKey = entityType === 'case' ? 'case_id' : 'client_id';

      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .eq(foreignKey, entityId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFiles(data || []);
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (file: FileRecord) => {
    if (!confirm(`Are you sure you want to delete "${file.filename}"?`)) {
      return;
    }

    try {
      await deleteFile(file.file_path);

      const tableName = entityType === 'case' ? 'case_files' : 'client_files';
      const { error } = await supabase.from(tableName).delete().eq('id', file.id);

      if (error) throw error;

      setFiles(files.filter((f) => f.id !== file.id));
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Failed to delete file. Please try again.');
    }
  };

  const handleDownload = (file: FileRecord) => {
    window.open(file.file_url, '_blank');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (_fileType: string) => {
    return <FileText className="w-5 h-5 text-slate-400" />;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-900">Files</h3>
        <button
          onClick={() => setUploadModalOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors text-sm"
        >
          <Upload className="w-4 h-4" />
          <span>Upload File</span>
        </button>
      </div>

      {files.length === 0 ? (
        <div className="text-center py-8 bg-slate-50 rounded-lg border border-slate-200">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600">No files uploaded yet</p>
          <button
            onClick={() => setUploadModalOpen(true)}
            className="mt-4 text-sm font-medium text-slate-900 hover:underline"
          >
            Upload your first file
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1 min-w-0">
                  {getFileIcon(file.file_type)}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-slate-900 truncate">
                      {file.filename}
                    </h4>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                      <span className="px-2 py-0.5 bg-slate-100 rounded">
                        {file.category}
                      </span>
                      <span>{formatFileSize(file.file_size)}</span>
                      <span>•</span>
                      <span>{new Date(file.created_at).toLocaleDateString()}</span>
                    </div>
                    {file.description && (
                      <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                        {file.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-1 ml-4">
                  <button
                    onClick={() => handleDownload(file)}
                    className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(file)}
                    className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {uploadModalOpen && (
        <FileUploadModal
          entityId={entityId}
          entityType={entityType}
          onClose={() => {
            setUploadModalOpen(false);
            loadFiles();
          }}
        />
      )}
    </div>
  );
}
