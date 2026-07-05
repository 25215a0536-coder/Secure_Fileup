import { motion } from "framer-motion";
import {
  Link as LinkIcon,
  Download,
  Trash2,
  Share2,
  Clock,
  Shield,
} from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, incrementShareDownload, revokeShare } from "../lib/api";
import EmptyState from "../components/EmptyState";

const pageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.25, ease: "easeOut" },
};

export default function SharesPage({ user, shares, refresh }) {
  const onCopy = async (link) => {
    if (!link) {
      toast.error("Missing URL for this share");
      return;
    }
    await navigator.clipboard.writeText(link);
    toast.success("Link copied");
  };

  const onDownload = async (share) => {
    try {
      if (share.signed_url) {
        window.open(share.signed_url, "_blank", "noopener,noreferrer");
      }
      await incrementShareDownload(
        share.id,
        user.id,
        share.download_count || 0
      );
      refresh();
    } catch (error) {
      toast.error(error?.message || "Failed to download from share");
    }
  };

  const onRevoke = async (shareId) => {
    try {
      await revokeShare(shareId, user.id);
      toast.success("Share revoked");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Failed to revoke share");
    }
  };

  return (
    <motion.div {...pageTransition} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Shared Links</h1>
        <p className="mt-1 text-sm text-white/40">
          Manage your secure file sharing links
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3 stagger-children">
        <div className="group rounded-2xl border border-white/[0.06] bg-[#13131b]/60 p-5 transition-all duration-300 hover:border-white/[0.1]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-white/30">
              Active Links
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6c5ce7]/15">
              <Share2 size={16} className="text-[#6c5ce7]" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{shares.length}</p>
        </div>
        <div className="group rounded-2xl border border-white/[0.06] bg-[#13131b]/60 p-5 transition-all duration-300 hover:border-white/[0.1]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-white/30">
              Downloads
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00cec9]/15">
              <Download size={16} className="text-[#00cec9]" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {shares.reduce(
              (sum, item) => sum + Number(item.download_count || 0),
              0
            )}
          </p>
        </div>
        <div className="group rounded-2xl border border-white/[0.06] bg-[#13131b]/60 p-5 transition-all duration-300 hover:border-white/[0.1]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-white/30">
              Expiring Soon
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/15">
              <Clock size={16} className="text-amber-400" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {
              shares.filter(
                (item) =>
                  new Date(item.expires_at).getTime() - Date.now() <
                  24 * 3600 * 1000
              ).length
            }
          </p>
        </div>
      </div>

      {/* Share list */}
      {shares.length === 0 ? (
        <EmptyState
          message="No shared links"
          description="Share files to create secure download links"
        />
      ) : (
        <div className="space-y-2 stagger-children">
          {shares.map((share) => (
            <motion.div
              key={share.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="file-card flex flex-wrap items-center gap-4 rounded-xl border border-white/[0.04] bg-[#13131b]/50 px-5 py-4"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {share.file_name}
                </p>
                <p className="mt-0.5 text-xs text-white/30">
                  Expires {formatDate(share.expires_at)} &bull;{" "}
                  {share.download_count || 0} downloads
                </p>
              </div>

              {share.password && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-400">
                  <Shield size={11} />
                  Protected
                </span>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onCopy(share.signed_url)}
                  className="rounded-lg bg-white/[0.04] p-2 text-white/40 transition-colors hover:bg-white/[0.08] hover:text-white"
                  title="Copy link"
                >
                  <LinkIcon size={14} />
                </button>
                <button
                  onClick={() => onDownload(share)}
                  className="rounded-lg bg-white/[0.04] p-2 text-white/40 transition-colors hover:bg-white/[0.08] hover:text-white"
                  title="Download"
                >
                  <Download size={14} />
                </button>
                <button
                  onClick={() => onRevoke(share.id)}
                  className="rounded-lg bg-red-500/10 p-2 text-red-400/40 transition-colors hover:bg-red-500/20 hover:text-red-400"
                  title="Revoke"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
