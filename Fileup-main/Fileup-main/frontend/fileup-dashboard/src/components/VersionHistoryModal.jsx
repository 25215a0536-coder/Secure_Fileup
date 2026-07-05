import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  History,
  Download,
  RotateCcw,
  Clock,
  HardDrive,
  Shield,
  Loader2,
  ChevronRight,
  Crown,
} from "lucide-react";
import {
  listFileVersions,
  createVersionDownloadUrl,
  restoreFileVersion,
  formatBytes,
  formatDate,
} from "../lib/api";
import toast from "react-hot-toast";

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const panelVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 16 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.25, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: { duration: 0.18, ease: "easeIn" },
  },
};

const rowVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.04, duration: 0.22, ease: "easeOut" },
  }),
};

export default function VersionHistoryModal({
  isOpen,
  fileId,
  fileName,
  onClose,
  onRestore,
  setDecrypting,
}) {
  const [versions, setVersions] = useState([]);
  const [latestVersion, setLatestVersion] = useState(1);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  // Fetch versions when modal opens
  useEffect(() => {
    if (!isOpen || !fileId) return;

    let cancelled = false;
    setLoading(true);

    listFileVersions(fileId)
      .then((data) => {
        if (cancelled) return;
        setVersions(data.versions || []);
        setLatestVersion(data.latest_version || 1);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err?.message || "Failed to load version history");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, fileId]);

  const handleDownload = async (version) => {
    setDownloadingId(version.id);
    if (setDecrypting) setDecrypting(true);
    try {
      const downloadInfo = await createVersionDownloadUrl(fileId, version.id);
      const response = await fetch(downloadInfo.url, {
        headers: { Authorization: `Bearer ${downloadInfo.token}` },
      });
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || "download";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success(`Version ${version.version_number} downloaded`);
    } catch (err) {
      toast.error(err?.message || "Download failed");
    } finally {
      setDownloadingId(null);
      if (setDecrypting) setDecrypting(false);
    }
  };

  const handleRestore = async (version) => {
    setRestoringId(version.id);
    try {
      const result = await restoreFileVersion(fileId, version.id);
      toast.success(
        `Restored v${version.version_number} as v${result.new_version}`
      );
      // Refresh version list
      const data = await listFileVersions(fileId);
      setVersions(data.versions || []);
      setLatestVersion(data.latest_version || 1);
      if (onRestore) onRestore();
    } catch (err) {
      toast.error(err?.message || "Restore failed");
    } finally {
      setRestoringId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="version-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          onClick={onClose}
        >
          <motion.div
            key="version-panel"
            className="relative mx-4 flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e0e16]/95 shadow-2xl backdrop-blur-2xl"
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6c5ce7]/15">
                <History size={18} className="text-[#6c5ce7]" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-white">
                  Version History
                </h2>
                <p
                  className="truncate text-xs text-white/40"
                  title={fileName}
                >
                  {fileName}
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-white/30 transition-colors hover:bg-white/[0.06] hover:text-white/60"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12">
                  <Loader2
                    size={24}
                    className="animate-spin text-[#6c5ce7]"
                  />
                  <p className="text-xs text-white/30">
                    Loading version history…
                  </p>
                </div>
              ) : versions.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                  <History size={32} className="text-white/10" />
                  <p className="text-sm text-white/30">
                    No version history available
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {versions.map((version, i) => {
                    const isLatest =
                      version.version_number === latestVersion;
                    const isRestoring = restoringId === version.id;
                    const isDownloading = downloadingId === version.id;

                    return (
                      <motion.div
                        key={version.id}
                        custom={i}
                        variants={rowVariants}
                        initial="hidden"
                        animate="visible"
                        className={`group relative rounded-xl border px-4 py-3 transition-all duration-200 ${
                          isLatest
                            ? "border-[#6c5ce7]/25 bg-[#6c5ce7]/[0.06]"
                            : "border-white/[0.04] bg-white/[0.02] hover:border-white/[0.08] hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {/* Version badge */}
                          <div
                            className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              isLatest
                                ? "bg-[#6c5ce7]/20 text-[#6c5ce7]"
                                : "bg-white/[0.06] text-white/40"
                            }`}
                          >
                            v{version.version_number}
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              {isLatest && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#6c5ce7]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#a29bfe]">
                                  <Crown size={9} />
                                  Latest
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-3 text-[11px] text-white/30">
                              <span className="inline-flex items-center gap-1">
                                <Clock size={10} />
                                {formatDate(version.upload_date)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <HardDrive size={10} />
                                {formatBytes(version.size_bytes || 0)}
                              </span>
                              {version.checksum_hash && (
                                <span
                                  className="hidden items-center gap-1 sm:inline-flex"
                                  title={`SHA-256: ${version.checksum_hash}`}
                                >
                                  <Shield size={10} />
                                  Verified
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDownload(version)}
                              disabled={isDownloading}
                              className="rounded-lg bg-white/[0.04] p-2 text-white/30 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-40"
                              title={`Download v${version.version_number}`}
                            >
                              {isDownloading ? (
                                <Loader2
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Download size={14} />
                              )}
                            </button>
                            {!isLatest && (
                              <button
                                onClick={() => handleRestore(version)}
                                disabled={isRestoring}
                                className="rounded-lg bg-[#6c5ce7]/10 p-2 text-[#a29bfe]/60 transition-colors hover:bg-[#6c5ce7]/20 hover:text-[#a29bfe] disabled:opacity-40"
                                title={`Restore v${version.version_number}`}
                              >
                                {isRestoring ? (
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <RotateCcw size={14} />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-white/[0.06] px-6 py-3">
              <p className="text-center text-[11px] text-white/20">
                {versions.length} version{versions.length !== 1 ? "s" : ""}{" "}
                &bull; All versions are encrypted and stored separately
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
