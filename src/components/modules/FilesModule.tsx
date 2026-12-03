import React, { useState } from 'react';
import { FileSpreadsheet, FileText, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import type { FileAsset } from '../../types/kanso';
import { Button, Card, EmptyState, Modal } from '../ui/Elements';

interface FilesModuleProps {
  files: FileAsset[];
  onAddFile: (file: Omit<FileAsset, 'id'>) => void;
  onDeleteFile: (id: string) => void;
}

export const FilesModule: React.FC<FilesModuleProps> = ({ files, onAddFile, onDeleteFile }) => {
  const [previewFile, setPreviewFile] = useState<FileAsset | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<FileAsset['kind']>('Document');
  const [notes, setNotes] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddFile({
      name: name.trim(),
      kind,
      sizeLabel: `${Math.max(4, Math.round((notes.length || 120) / 10))} KB`,
      updatedAt: '2026-12-03',
      previewText: notes.trim() || 'Structured workspace document record.',
    });
    setName('');
    setNotes('');
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    onAddFile({
      name: file.name,
      kind: file.type.startsWith('image/') ? 'Image' : 'Document',
      sizeLabel: `${sizeKb} KB`,
      updatedAt: '2026-12-03',
      previewText: `Imported local file (${file.type || 'unknown type'}).`,
    });
    e.target.value = '';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">Files &amp; Media</h1>
          <p className="text-xs kanso-muted mt-1 tabular-nums">
            {files.length} indexed assets &amp; briefs
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border kanso-border kanso-surface-solid kanso-text cursor-pointer hover:kanso-surface-alt" style={{ borderRadius: 'var(--kanso-radius)' }}>
          <Plus className="w-3.5 h-3.5" />
          <span>Attach Local File</span>
          <input type="file" className="hidden" onChange={handleFileInput} />
        </label>
      </div>

      <Card padding="compact">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label htmlFor="file-name" className="block text-xs font-medium kanso-muted mb-1">
              Document Name
            </label>
            <input
              id="file-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Architecture-Brief.md"
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="file-kind" className="block text-xs font-medium kanso-muted mb-1">
              Type
            </label>
            <select
              id="file-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as FileAsset['kind'])}
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            >
              <option value="Document">Document</option>
              <option value="Brief">Brief</option>
              <option value="Spreadsheet">Spreadsheet</option>
              <option value="Image">Image</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="file-summary" className="block text-xs font-medium kanso-muted mb-1">
              Content Excerpt
            </label>
            <input
              id="file-summary"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Brief summary..."
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="primary" className="w-full">
              Index File
            </Button>
          </div>
        </form>
      </Card>

      {files.length === 0 ? (
        <EmptyState
          title="No files indexed yet"
          description="Index a document or attach a local file to keep media and briefs organized."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {files.map((file) => (
            <Card key={file.id} padding="compact" className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                {file.imageUrl ? (
                  <img
                    src={file.imageUrl}
                    alt={file.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 object-cover border kanso-border shrink-0"
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  />
                ) : (
                  <div
                    className="w-14 h-14 kanso-surface-alt border kanso-border flex items-center justify-center shrink-0"
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  >
                    {file.kind === 'Spreadsheet' ? (
                      <FileSpreadsheet className="w-5 h-5 kanso-muted" />
                    ) : file.kind === 'Image' ? (
                      <ImageIcon className="w-5 h-5 kanso-muted" />
                    ) : (
                      <FileText className="w-5 h-5 kanso-muted" />
                    )}
                  </div>
                )}

                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setPreviewFile(file)}
                    className="text-sm font-semibold kanso-text hover:underline text-start truncate block max-w-full cursor-pointer"
                  >
                    {file.name}
                  </button>
                  <div className="text-xs kanso-muted mt-0.5 tabular-nums">
                    {file.kind} · {file.sizeLabel} · {file.updatedAt}
                  </div>
                  {file.previewText && (
                    <p className="text-xs kanso-muted mt-1.5 line-clamp-2">{file.previewText}</p>
                  )}
                </div>
              </div>

              <button
                type="button"
                aria-label={`Delete file "${file.name}"`}
                onClick={() => onDeleteFile(file.id)}
                className="p-1.5 kanso-muted hover:text-red-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.name ?? ''}
        subtitle={previewFile ? `${previewFile.kind} · ${previewFile.sizeLabel}` : ''}
      >
        {previewFile && (
          <div className="space-y-4">
            {previewFile.imageUrl && (
              <img
                src={previewFile.imageUrl}
                alt={previewFile.name}
                referrerPolicy="no-referrer"
                className="w-full max-h-80 object-cover border kanso-border"
                style={{ borderRadius: 'var(--kanso-radius)' }}
              />
            )}
            {previewFile.previewText && (
              <pre className="font-mono text-xs p-4 border kanso-border kanso-surface-alt whitespace-pre-wrap">
                {previewFile.previewText}
              </pre>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
