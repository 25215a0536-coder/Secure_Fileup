import { HardDrive } from "lucide-react";

function formatStorageBytes(bytes) {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export default function StorageUsage({ used, total, showDetails = false }) {
  const percent = Math.min(100, (used / total) * 100);
  const danger = percent > 85;
  const warning = percent > 60;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-white/40">
          <HardDrive size={14} />
          <span>Storage</span>
        </div>
        <span
          className={`text-xs font-medium ${
            danger
              ? "text-red-400"
              : warning
              ? "text-amber-400"
              : "text-white/50"
          }`}
        >
          {percent.toFixed(1)}%
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`storage-fill h-full rounded-full ${
            danger
              ? "bg-gradient-to-r from-red-500 to-red-400"
              : "bg-gradient-to-r from-[#6c5ce7] to-[#00cec9]"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="mt-2 text-xs text-white/30">
        {formatStorageBytes(used)} of {formatStorageBytes(total)} used
      </p>

      {showDetails && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-white/[0.03] px-3 py-2">
            <span className="text-white/30">Available</span>
            <p className="mt-0.5 font-medium text-white/70">
              {formatStorageBytes(total - used)}
            </p>
          </div>
          <div className="rounded-lg bg-white/[0.03] px-3 py-2">
            <span className="text-white/30">Capacity</span>
            <p className="mt-0.5 font-medium text-white/70">
              {formatStorageBytes(total)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
