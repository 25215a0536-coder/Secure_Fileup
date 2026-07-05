import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, List } from "lucide-react";
import { FileCardGrid, FileCardList } from "../components/FileCard";
import FileGridSkeleton from "../components/FileGridSkeleton";
import EmptyState from "../components/EmptyState";
import ShareModal from "../components/ShareModal";
import VersionHistoryModal from "../components/VersionHistoryModal";
import { useFileActions } from "../hooks/useFileActions";
import { formatBytes, formatDate } from "../lib/api";

const pageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.25, ease: "easeOut" },
};

export default function FilesPage({
  user,
  files,
  shares,
  refresh,
  loading,
  setDecrypting,
}) {
  const [viewMode, setViewMode] = useState("grid");
  const {
    selectedFile,
    shareOpen,
    setShareOpen,
    versionFile,
    versionOpen,
    setVersionOpen,
    onDownload,
    onDelete,
    onRename,
    onShare,
    onCreateShare,
    onVersions,
    onVersionRestore,
  } = useFileActions(user, files, refresh, setDecrypting);

  const shareCountMap = useMemo(() => {
    const map = new Map();
    for (const item of shares) {
      map.set(item.storage_path, (map.get(item.storage_path) || 0) + 1);
    }
    return map;
  }, [shares]);

  if (loading) {
    return <FileGridSkeleton viewMode={viewMode} />;
  }

  return (
    <motion.div {...pageTransition} className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Files</h1>
          <p className="mt-1 text-sm text-white/40">
            {files.length} file{files.length !== 1 ? "s" : ""} in your secure
            storage
          </p>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1">
          <button
            onClick={() => setViewMode("grid")}
            className={`rounded-lg p-2 transition-all duration-200 ${
              viewMode === "grid"
                ? "bg-[#6c5ce7]/20 text-[#6c5ce7] shadow-sm"
                : "text-white/30 hover:text-white/60"
            }`}
            title="Grid view"
          >
            <LayoutGrid size={16} />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`rounded-lg p-2 transition-all duration-200 ${
              viewMode === "list"
                ? "bg-[#6c5ce7]/20 text-[#6c5ce7] shadow-sm"
                : "text-white/30 hover:text-white/60"
            }`}
            title="List view"
          >
            <List size={16} />
          </button>
        </div>
      </div>

      {/* File grid/list */}
      {files.length === 0 ? (
        <EmptyState />
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 stagger-children">
          <AnimatePresence>
            {files.map((file) => (
              <FileCardGrid
                key={file.id || file.storage_path}
                file={file}
                onDownload={onDownload}
                onShare={onShare}
                onDelete={onDelete}
                onRename={onRename}
                onVersions={onVersions}
                shareCount={shareCountMap.get(file.storage_path) || 0}
                formatBytes={formatBytes}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="space-y-2 stagger-children">
          <AnimatePresence>
            {files.map((file) => (
              <FileCardList
                key={file.id || file.storage_path}
                file={file}
                onDownload={onDownload}
                onShare={onShare}
                onDelete={onDelete}
                onRename={onRename}
                onVersions={onVersions}
                shareCount={shareCountMap.get(file.storage_path) || 0}
                formatBytes={formatBytes}
                formatDate={formatDate}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <ShareModal
        isOpen={shareOpen}
        selectedFile={selectedFile}
        onClose={() => setShareOpen(false)}
        onSubmit={onCreateShare}
      />

      <VersionHistoryModal
        isOpen={versionOpen}
        fileId={versionFile?.id}
        fileName={versionFile?.file_name}
        onClose={() => setVersionOpen(false)}
        onRestore={onVersionRestore}
        setDecrypting={setDecrypting}
      />
    </motion.div>
  );
}
