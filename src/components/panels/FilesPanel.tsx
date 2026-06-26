import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, FolderOpen, File, Download, Trash2, ChevronRight, Home, HardDrive } from 'lucide-react';
import { useDeviceStore } from '../../store/deviceStore';
import { cn } from '../../lib/cn';
import { getThemeColors } from '../../lib/theme';
import { EmptyState } from '../ui/EmptyState';
import { FileSkeleton } from '../ui/Skeleton';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Progress } from '../ui/Progress';
import { toast } from 'sonner';

interface FileItem {
  name: string;
  isDir: boolean;
  size: number;
  path: string;
}

interface StorageRoot {
  label: string;
  path: string;
  available?: boolean;
}

const DEFAULT_STORAGE_ROOTS: StorageRoot[] = [
  { label: 'Internal Storage', path: '/storage/emulated/0', available: true },
  { label: 'SD Card', path: '/sdcard', available: true },
];

export default function FilesPanel({ isDark }: { isDark: boolean }) {
  const { connected, device } = useDeviceStore();
  const [storageRoots, setStorageRoots] = useState<StorageRoot[]>(DEFAULT_STORAGE_ROOTS);
  const [currentPath, setCurrentPath] = useState(DEFAULT_STORAGE_ROOTS[0].path);
  const [previousPaths, setPreviousPaths] = useState<string[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [transferProgress, setTransferProgress] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null);
  const t = getThemeColors(isDark);

  const rootPath = storageRoots[0]?.path ?? DEFAULT_STORAGE_ROOTS[0].path;
  const canGoBack = previousPaths.length > 0;
  const canGoUp = !storageRoots.some(root => root.path === currentPath) && currentPath.split('/').filter(Boolean).length > 1;

  useEffect(() => {
    if (!connected || !device?.id) {
      setFiles([]);
      setStorageRoots(DEFAULT_STORAGE_ROOTS);
      setCurrentPath(DEFAULT_STORAGE_ROOTS[0].path);
      setPreviousPaths([]);
      return;
    }
    initializeStorage();
  }, [connected, device?.id]);

  useEffect(() => {
    (window as any).electron?.onTransferProgress((progress: number) => {
      setTransferProgress(progress);
      if (progress >= 100) {
        setTimeout(() => setTransferProgress(null), 1000);
      }
    });
  }, []);

  const initializeStorage = async () => {
    if (!device?.id) return;
    const result = await (window as any).electron?.getStorageRoots(device.id);
    const roots = result?.roots?.length ? result.roots : DEFAULT_STORAGE_ROOTS;
    setStorageRoots(roots);
    setPreviousPaths([]);
    fetchFiles(roots[0].path, false);
  };

  const fetchFiles = async (path: string, rememberCurrent = true) => {
    if (!device?.id) return;
    const fromPath = currentPath;
    setLoading(true);
    setError('');
    try {
      const result = await (window as any).electron?.listFiles(device.id, path);
      if (result?.success) {
        setFiles(result.files);
        setCurrentPath(path);
        if (rememberCurrent && fromPath !== path) {
          setPreviousPaths(prev => [...prev, fromPath]);
        }
      } else {
        setFiles([]);
        setError(result?.error ?? 'Could not read folder.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNavigate = (file: FileItem) => {
    if (file.isDir) fetchFiles(file.path);
  };

  const handleBack = () => {
    const nextPath = previousPaths[previousPaths.length - 1];
    if (!nextPath) return;
    setPreviousPaths(prev => prev.slice(0, -1));
    fetchFiles(nextPath, false);
  };

  const handleGoUp = () => {
    const nextPath = currentPath.split('/').slice(0, -1).join('/') || '/';
    fetchFiles(nextPath);
  };

  const handlePull = async (file: FileItem) => {
    if (!device?.id) return;
    const localPath = `C:/Users/Admin/Downloads/${file.name}`;
    setTransferProgress(0);
    await (window as any).electron?.pullFile(device.id, file.path, localPath);
    setTransferProgress(null);
    toast.success(`Downloaded ${file.name}`, {
      description: `Saved to ${localPath}`,
    });
  };

  const handleDelete = async (file: FileItem) => {
    if (!device?.id) return;
    await (window as any).electron?.deleteFile(device.id, file.path);
    setDeleteTarget(null);
    fetchFiles(currentPath, false);
    toast.success(`Deleted ${file.name}`);
  };

  const formatSize = (bytes: number) => {
    if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
    if (bytes > 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${bytes}B`;
  };

  if (!connected) {
    return (
      <EmptyState
        icon={FolderOpen}
        title="Connect your phone"
        description="Connect your phone to browse files"
        isDark={isDark}
      />
    );
  }

  return (
    <div className="h-full flex gap-4">
      {/* Sidebar */}
      <motion.div
        initial={{ x: -10, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="glass-card p-3 w-48 flex-shrink-0 flex flex-col gap-1"
      >
        <p className={cn('text-xs font-medium px-2 py-1 uppercase tracking-wider', t.muted)}>Quick Access</p>
        {storageRoots.map(root => {
          const active = currentPath === root.path || currentPath.startsWith(`${root.path}/`);
          return (
            <button
              key={`${root.label}-${root.path}`}
              onClick={() => fetchFiles(root.path)}
              className={cn(
                'flex items-center gap-2 px-2 py-2 rounded-lg text-left text-sm transition-all duration-150',
                active ? 'bg-accent/20 text-accent' : cn(t.muted, t.cardHover)
              )}
            >
              <HardDrive size={14} className="flex-shrink-0" />
              <span className="truncate">{root.label}</span>
            </button>
          );
        })}

        {/* Transfer progress */}
        {transferProgress !== null && (
          <div className="mt-2 px-2">
            <p className={cn('text-xs mb-1', t.muted)}>Transferring...</p>
            <Progress value={transferProgress} isDark={isDark} showLabel />
          </div>
        )}
      </motion.div>

      {/* File list */}
      <motion.div
        initial={{ x: 10, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.05 }}
        className="flex-1 glass-card overflow-hidden flex flex-col"
      >
        {/* Breadcrumb */}
        <div className={cn('flex items-center gap-2 px-4 py-2.5 border-b', t.divider)}>
          <button
            onClick={handleBack}
            disabled={!canGoBack}
            className={cn(
              'transition-colors',
              canGoBack ? cn('text-muted hover:text-accent') : 'text-gray-600 opacity-40'
            )}
            title="Back"
          >
            <ArrowLeft size={14} />
          </button>
          <button
            onClick={() => fetchFiles(rootPath)}
            className="text-muted hover:text-accent transition-colors"
            title="Internal Storage"
          >
            <Home size={14} />
          </button>
          <ChevronRight size={12} className="text-muted" />
          <span className={cn('text-xs font-mono truncate flex-1', t.muted)}>{currentPath}</span>
          {canGoUp && (
            <button
              onClick={handleGoUp}
              className={cn('text-xs px-2 py-1 rounded-lg transition-all duration-150', t.muted, t.hover)}
            >
              Up
            </button>
          )}
        </div>

        {/* File content */}
        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="overflow-y-auto h-full">
              {Array.from({ length: 8 }).map((_, i) => (
                <FileSkeleton key={i} isDark={isDark} />
              ))}
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-sm text-error">{error}</p>
            </div>
          ) : files.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="Folder is empty"
              description="This folder contains no files or folders"
              isDark={isDark}
            />
          ) : (
            <div className="overflow-y-auto h-full">
              {files
                .sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name))
                .map((file, i) => (
                  <motion.div
                    key={file.path}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.015 }}
                    className={cn(
                      'flex items-center gap-3 px-4 py-2.5 transition-all duration-150',
                      t.cardHover,
                      i !== files.length - 1 && cn('border-b', isDark ? 'border-white/[0.04]' : 'border-black/[0.04]')
                    )}
                  >
                    <div
                      className="cursor-pointer flex items-center gap-3 flex-1 min-w-0"
                      onClick={() => handleNavigate(file)}
                    >
                      {file.isDir ? (
                        <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
                          <FolderOpen size={14} className="text-accent" />
                        </div>
                      ) : (
                        <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0', isDark ? 'bg-white/[0.04]' : 'bg-gray-100')}>
                          <File size={14} className="text-muted" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-sm truncate block">{file.name}</span>
                        {!file.isDir && file.size > 0 && (
                          <span className={cn('text-xs', t.muted)}>{formatSize(file.size)}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!file.isDir && (
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handlePull(file)}
                          className="p-1.5 rounded-lg text-muted hover:text-accent hover:bg-accent/10 transition-colors"
                          title="Download"
                        >
                          <Download size={13} />
                        </motion.button>
                      )}
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setDeleteTarget(file)}
                        className="p-1.5 rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Delete confirm dialog */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete file"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        isDark={isDark}
      />
    </div>
  );
}
