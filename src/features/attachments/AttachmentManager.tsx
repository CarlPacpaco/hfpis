import { useState, useEffect, useCallback } from 'react';
import { UploadCloud, File, Trash2, Eye, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';

interface AttachmentManagerProps {
  patientId: string;
  caseId?: string;
}

export function AttachmentManager({ patientId, caseId }: AttachmentManagerProps) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadAttachments();
  }, [patientId, caseId]);

  const loadAttachments = async () => {
    setLoading(true);
    try {
      const res = await window.electronAPI.getAttachments({ patientId, caseId });
      if (res.success && res.data) {
        setAttachments(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await uploadFiles(Array.from(files));
    }
  };

  const uploadFiles = async (files: File[]) => {
    setUploading(true);
    try {
      for (const file of files) {
        // @ts-ignore - Electron extends the standard File object with a .path property
        const sourcePath = file.path; 
        
        if (!sourcePath) {
          alert('Cannot resolve absolute file path. Please use the desktop version.');
          continue;
        }

        await window.electronAPI.uploadAttachment({
          patientId,
          caseId,
          sourcePath,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream'
        });
      }
      await loadAttachments();
    } catch (err) {
      console.error('Upload failed:', err);
      alert('File upload failed. ' + err);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this file permanently?')) {
      try {
        await window.electronAPI.deleteAttachment(id);
        setAttachments(prev => prev.filter(a => a.id !== id));
      } catch (err) {
        alert('Failed to delete.');
      }
    }
  };

  const handleOpen = async (id: string) => {
    try {
      await window.electronAPI.openAttachment(id);
    } catch (err) {
      alert('Failed to open file.');
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="flex flex-col h-full bg-background border rounded-lg overflow-hidden">
      {/* Drop Zone */}
      <div 
        className={`p-8 border-b-2 border-dashed transition-colors flex flex-col items-center justify-center shrink-0 ${isDragging ? 'bg-primary/10 border-primary' : 'bg-muted/30 border-muted'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
        onDrop={handleDrop}
      >
        <UploadCloud className={`w-10 h-10 mb-4 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
        <h3 className="font-semibold text-lg mb-1">Drag and drop files here</h3>
        <p className="text-sm text-muted-foreground mb-4">Supported files: PDF, JPG, PNG, DICOM</p>
        <div className="flex gap-4 items-center">
          <div className="relative">
            <Button variant={isDragging ? 'default' : 'outline'} disabled={uploading}>
              {uploading ? 'Uploading...' : 'Browse Files'}
            </Button>
            <input 
              type="file" 
              multiple 
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              disabled={uploading}
              onChange={(e) => {
                if (e.target.files) uploadFiles(Array.from(e.target.files));
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {/* File List */}
      <div className="flex-1 overflow-auto p-4 bg-muted/10">
        {loading ? (
          <div className="flex justify-center py-10"><LoadingSpinner /></div>
        ) : attachments.length === 0 ? (
          <EmptyState title="No attachments yet" description="Upload lab results, x-rays, or consent forms." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {attachments.map(file => (
              <Card key={file.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex flex-col justify-between h-full">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="bg-primary/10 p-3 rounded-lg shrink-0">
                      <File className="w-6 h-6 text-primary" />
                    </div>
                    <div className="overflow-hidden">
                      <p className="font-semibold text-sm truncate" title={file.file_name}>{file.file_name}</p>
                      <p className="text-xs text-muted-foreground mt-1">{formatSize(file.file_size)}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Uploaded {new Date(file.uploaded_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-end gap-2 border-t pt-3 mt-auto">
                    <Button variant="ghost" size="sm" className="h-8" onClick={() => handleOpen(file.id)}>
                      <Eye className="w-4 h-4 mr-1" /> Open
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(file.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
