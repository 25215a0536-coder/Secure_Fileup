import { motion } from "framer-motion";
import {
  FileText,
  FileImage,
  FileVideo,
  File,
  Download,
  Share2,
  Trash2,
  Lock,
  Pencil,
  Code,
  History,
} from "lucide-react";

const FILE_TYPE_CONFIG = {
  pdf:  { icon: FileText,  color: "#ef4444", bg: "rgba(239,68,68,0.1)" },
  doc:  { icon: FileText,  color: "#3b82f6", bg: "rgba(59,130,246,0.1)" },
  docx: { icon: FileText,  color: "#3b82f6", bg: "rgba(59,130,246,0.1)" },
  txt:  { icon: FileText,  color: "#94a3b8", bg: "rgba(148,163,184,0.1)" },
  md:   { icon: FileText,  color: "#94a3b8", bg: "rgba(148,163,184,0.1)" },
  png:  { icon: FileImage, color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  jpg:  { icon: FileImage, color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  jpeg: { icon: FileImage, color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  gif:  { icon: FileImage, color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  svg:  { icon: FileImage, color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  webp: { icon: FileImage, color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  mp4:  { icon: FileVideo, color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
  mov:  { icon: FileVideo, color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
  avi:  { icon: FileVideo, color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
  mkv:  { icon: FileVideo, color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
  mp3:  { icon: File,      color: "#ec4899", bg: "rgba(236,72,153,0.1)" },
  wav:  { icon: File,      color: "#ec4899", bg: "rgba(236,72,153,0.1)" },
  js:   { icon: Code,      color: "#eab308", bg: "rgba(234,179,8,0.1)" },
  jsx:  { icon: Code,      color: "#06b6d4", bg: "rgba(6,182,212,0.1)" },
  ts:   { icon: Code,      color: "#3b82f6", bg: "rgba(59,130,246,0.1)" },
  tsx:  { icon: Code,      color: "#06b6d4", bg: "rgba(6,182,212,0.1)" },
  py:   { icon: Code,      color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  html: { icon: Code,      color: "#f97316", bg: "rgba(249,115,22,0.1)" },
  css:  { icon: Code,      color: "#3b82f6", bg: "rgba(59,130,246,0.1)" },
  json: { icon: Code,      color: "#eab308", bg: "rgba(234,179,8,0.1)" },
  zip:  { icon: File,      color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  rar:  { icon: File,      color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  csv:  { icon: FileText,  color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  xlsx: { icon: FileText,  color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  xls:  { icon: FileText,  color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
};

function getFileConfig(fileName) {
  const ext = fileName?.split(".").pop()?.toLowerCase() || "";
  return FILE_TYPE_CONFIG[ext] || { icon: File, color: "#6c5ce7", bg: "rgba(108,92,231,0.1)" };
}

export function FileCardGrid({
  file,
  onDownload,
  onShare,
  onDelete,
  onRename,
  onVersions,
  shareCount,
  formatBytes,
}) {
  const config = getFileConfig(file.file_name);
  const Icon = config.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="file-card group relative flex flex-col rounded-2xl border border-white/[0.06] bg-[#13131b]/80 p-5"
    >
      {/* File icon */}
      <div
        className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
        style={{ backgroundColor: config.bg }}
      >
        <Icon size={24} style={{ color: config.color }} />
      </div>

      {/* File info */}
      <h3
        className="mb-1 truncate text-sm font-medium text-white"
        title={file.file_name}
      >
        {file.file_name}
      </h3>
      <p className="mb-3 text-xs text-white/35">{formatBytes(file.size || 0)}</p>

      {/* Encrypted badge */}
      {file.is_encrypted && (
        <div className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/8 px-2 py-1 text-[11px] font-medium text-emerald-400">
          <Lock size={11} />
          Encrypted
        </div>
      )}

      {/* Version badge */}
      {file.version > 1 && (
        <button
          onClick={(e) => { e.stopPropagation(); onVersions && onVersions(file); }}
          className="mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#6c5ce7]/20 bg-[#6c5ce7]/8 px-2 py-1 text-[11px] font-medium text-[#a29bfe] transition-colors hover:bg-[#6c5ce7]/15"
          title="View version history"
        >
          <History size={11} />
          v{file.version}
        </button>
      )}

      {/* Hover actions */}
      <div className="file-actions absolute right-3 top-3 flex items-center gap-1">
        <button
          onClick={(e) => { e.stopPropagation(); onVersions && onVersions(file); }}
          className="rounded-lg bg-white/[0.06] p-2 text-white/50 backdrop-blur-sm transition-colors hover:bg-[#6c5ce7]/20 hover:text-[#a29bfe]"
          title="Version History"
        >
          <History size={14} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDownload(file); }}
          className="rounded-lg bg-white/[0.06] p-2 text-white/50 backdrop-blur-sm transition-colors hover:bg-white/[0.12] hover:text-white"
          title="Download"
        >
          <Download size={14} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onShare(file); }}
          className="rounded-lg bg-white/[0.06] p-2 text-white/50 backdrop-blur-sm transition-colors hover:bg-white/[0.12] hover:text-white"
          title="Share"
        >
          <Share2 size={14} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onRename(file); }}
          className="rounded-lg bg-white/[0.06] p-2 text-white/50 backdrop-blur-sm transition-colors hover:bg-white/[0.12] hover:text-white"
          title="Rename"
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(file); }}
          className="rounded-lg bg-red-500/10 p-2 text-red-400/50 backdrop-blur-sm transition-colors hover:bg-red-500/20 hover:text-red-400"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Share count */}
      {shareCount > 0 && (
        <div className="absolute bottom-4 right-4 rounded-md bg-[#6c5ce7]/15 px-2 py-0.5 text-[10px] font-medium text-[#a29bfe]">
          {shareCount} {shareCount === 1 ? "link" : "links"}
        </div>
      )}
    </motion.div>
  );
}

export function FileCardList({
  file,
  onDownload,
  onShare,
  onDelete,
  onRename,
  onVersions,
  shareCount,
  formatBytes,
  formatDate,
}) {
  const config = getFileConfig(file.file_name);
  const Icon = config.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="file-card group flex items-center gap-4 rounded-xl border border-white/[0.04] bg-[#13131b]/50 px-4 py-3"
    >
      {/* Icon */}
      <div
        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: config.bg }}
      >
        <Icon size={20} style={{ color: config.color }} />
      </div>

      {/* Name + meta */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{file.file_name}</p>
        <p className="text-xs text-white/30">
          {formatBytes(file.size || 0)} &bull;{" "}
          {formatDate(file.updated_at || file.created_at)}
        </p>
      </div>

      {/* Encrypted badge */}
      {file.is_encrypted && (
        <div className="hidden items-center gap-1 rounded-lg border border-emerald-500/20 bg-emerald-500/8 px-2 py-1 text-[11px] font-medium text-emerald-400 sm:flex">
          <Lock size={11} />
          Encrypted
        </div>
      )}

      {/* Version badge */}
      {file.version > 1 && (
        <button
          onClick={() => onVersions && onVersions(file)}
          className="hidden items-center gap-1 rounded-lg border border-[#6c5ce7]/20 bg-[#6c5ce7]/8 px-2 py-1 text-[11px] font-medium text-[#a29bfe] transition-colors hover:bg-[#6c5ce7]/15 sm:flex"
          title="View version history"
        >
          <History size={11} />
          v{file.version}
        </button>
      )}

      {/* Share count */}
      {shareCount > 0 && (
        <span className="hidden rounded-md bg-[#6c5ce7]/15 px-2 py-0.5 text-[10px] font-medium text-[#a29bfe] sm:block">
          {shareCount} links
        </span>
      )}

      {/* Actions */}
      <div className="file-actions flex items-center gap-1">
        <button
          onClick={() => onVersions && onVersions(file)}
          className="rounded-lg bg-white/[0.04] p-2 text-white/40 transition-colors hover:bg-[#6c5ce7]/20 hover:text-[#a29bfe]"
          title="Version History"
        >
          <History size={14} />
        </button>
        <button
          onClick={() => onDownload(file)}
          className="rounded-lg bg-white/[0.04] p-2 text-white/40 transition-colors hover:bg-white/[0.08] hover:text-white"
          title="Download"
        >
          <Download size={14} />
        </button>
        <button
          onClick={() => onShare(file)}
          className="rounded-lg bg-white/[0.04] p-2 text-white/40 transition-colors hover:bg-white/[0.08] hover:text-white"
          title="Share"
        >
          <Share2 size={14} />
        </button>
        <button
          onClick={() => onRename(file)}
          className="rounded-lg bg-white/[0.04] p-2 text-white/40 transition-colors hover:bg-white/[0.08] hover:text-white"
          title="Rename"
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={() => onDelete(file)}
          className="rounded-lg bg-red-500/10 p-2 text-red-400/40 transition-colors hover:bg-red-500/20 hover:text-red-400"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </motion.div>
  );
}
