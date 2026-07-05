import { motion } from "framer-motion";
import { CloudUpload, FolderOpen, Shield } from "lucide-react";

export default function EmptyState({
  message = "No files yet",
  description = "Upload files to get started with your secure workspace",
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="relative mb-8"
      >
        {/* Main folder icon */}
        <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-white/[0.06] bg-gradient-to-br from-[#6c5ce7]/20 to-[#00cec9]/10">
          <FolderOpen size={48} className="text-[#6c5ce7]/50" />
        </div>

        {/* Floating shield */}
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -right-3 -top-3 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/15 shadow-lg shadow-emerald-500/10"
        >
          <Shield size={20} className="text-emerald-400/70" />
        </motion.div>

        {/* Decorative dots */}
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          className="absolute -bottom-2 -left-2 h-4 w-4 rounded-full bg-[#6c5ce7]/30"
        />
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 2.5, repeat: Infinity, delay: 1 }}
          className="absolute -bottom-4 left-6 h-3 w-3 rounded-full bg-[#00cec9]/30"
        />
      </motion.div>

      <h3 className="text-lg font-semibold text-white/80">{message}</h3>
      <p className="mt-2 max-w-sm text-center text-sm leading-relaxed text-white/30">
        {description}
      </p>

      <motion.div
        className="mt-8 flex items-center gap-2 rounded-xl border border-dashed border-white/10 px-6 py-3 text-sm text-white/25 transition-colors"
        whileHover={{
          borderColor: "rgba(108, 92, 231, 0.3)",
          color: "rgba(255,255,255,0.5)",
        }}
      >
        <CloudUpload size={18} />
        Drop files here or click Upload
      </motion.div>
    </div>
  );
}
