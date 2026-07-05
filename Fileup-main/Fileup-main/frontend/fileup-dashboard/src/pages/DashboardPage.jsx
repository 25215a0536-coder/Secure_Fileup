import { useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  FolderOpen,
  Shield,
  Share2,
  HardDrive,
  Clock,
} from "lucide-react";
import { FileCardGrid } from "../components/FileCard";
import StorageUsage from "../components/StorageUsage";
import EmptyState from "../components/EmptyState";
import FileGridSkeleton from "../components/FileGridSkeleton";
import ShareModal from "../components/ShareModal";
import VersionHistoryModal from "../components/VersionHistoryModal";
import { useFileActions } from "../hooks/useFileActions";
import { MAX_STORAGE_BYTES, formatBytes } from "../lib/api";

const pageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.25, ease: "easeOut" },
};

export default function DashboardPage({
  files,
  shares,
  storageUsed,
  loading,
  user,
  refresh,
  setDecrypting,
}) {
  const navigate = useNavigate();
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

  const recentFiles = useMemo(() => {
    return [...files]
      .sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at) -
          new Date(a.updated_at || a.created_at)
      )
      .slice(0, 4);
  }, [files]);

  const stats = [
    {
      label: "Total Files",
      value: files.length,
      icon: FolderOpen,
      color: "#6c5ce7",
    },
    {
      label: "Encrypted",
      value: files.filter((f) => f.is_encrypted).length,
      icon: Shield,
      color: "#00cec9",
    },
    {
      label: "Shared Links",
      value: shares.length,
      icon: Share2,
      color: "#f59e0b",
    },
    {
      label: "Storage",
      value: formatBytes(storageUsed),
      icon: HardDrive,
      color: "#ef4444",
    },
  ];

  return (
    <motion.div {...pageTransition} className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-white/40">
          Your secure file workspace overview
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="group rounded-2xl border border-white/[0.06] bg-[#13131b]/60 p-5 transition-all duration-300 hover:border-white/[0.1] hover:bg-[#13131b]/80"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-white/30">
                  {stat.label}
                </p>
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
                  style={{
                    backgroundColor: `${stat.color}15`,
                  }}
                >
                  <Icon size={18} style={{ color: stat.color }} />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-white">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Recent files */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Clock size={18} className="text-white/30" />
            Recent Files
          </h2>
          {files.length > 0 && (
            <button
              onClick={() => navigate("/files")}
              className="text-sm text-[#6c5ce7] transition-colors hover:text-[#a29bfe]"
            >
              View all &rarr;
            </button>
          )}
        </div>

        {loading ? (
          <FileGridSkeleton count={4} />
        ) : recentFiles.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
            {recentFiles.map((file) => (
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
          </div>
        ) : (
          <EmptyState />
        )}
      </div>

      {/* Storage overview */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#13131b]/60 p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
          <HardDrive size={18} className="text-white/30" />
          Storage Overview
        </h2>
        <StorageUsage
          used={storageUsed}
          total={MAX_STORAGE_BYTES}
          showDetails
        />
      </div>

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
