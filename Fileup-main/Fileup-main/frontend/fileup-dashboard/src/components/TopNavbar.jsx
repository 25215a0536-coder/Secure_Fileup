import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  CloudUpload,
  Shield,
  LogOut,
  ChevronDown,
  X,
  LoaderCircle,
} from "lucide-react";

export default function TopNavbar({
  user,
  search,
  onSearch,
  onUpload,
  isUploading,
  collapsed,
  onLogout,
}) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const fileRef = useRef(null);

  return (
    <header
      className={`fixed top-0 right-0 z-30 flex h-16 items-center gap-4 border-b border-white/[0.06] bg-[#0a0a0f]/80 px-6 backdrop-blur-xl transition-all duration-300 ${
        collapsed ? "left-[72px]" : "left-[260px]"
      }`}
    >
      {/* Security badge */}
      <div className="hidden items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-400 md:flex">
        <Shield size={14} />
        <span>Encrypted</span>
      </div>

      {/* Search */}
      <div className="relative mx-auto w-full max-w-xl">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30"
        />
        <input
          type="text"
          placeholder="Search files..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] py-2.5 pl-10 pr-4 text-sm text-white outline-none transition-all duration-200 placeholder:text-white/25 focus:border-[#6c5ce7]/40 focus:bg-white/[0.05] focus:ring-1 focus:ring-[#6c5ce7]/20"
        />
        {search && (
          <button
            onClick={() => onSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-white/30 transition hover:text-white/60"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Upload button */}
      <button
        onClick={() => fileRef.current?.click()}
        disabled={isUploading}
        className="btn-ripple flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6c5ce7] to-[#5a4dd1] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6c5ce7]/20 transition-all duration-300 hover:shadow-xl hover:shadow-[#6c5ce7]/30 hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
      >
        {isUploading ? (
          <LoaderCircle size={16} className="animate-spin" />
        ) : (
          <CloudUpload size={16} />
        )}
        <span className="hidden sm:inline">Upload</span>
      </button>
      <input
        ref={fileRef}
        type="file"
        multiple
        className="hidden"
        onChange={onUpload}
        disabled={isUploading}
      />

      {/* User menu */}
      <div className="relative">
        <button
          onClick={() => setUserMenuOpen(!userMenuOpen)}
          className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 transition-colors hover:bg-white/[0.06]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#6c5ce7] to-[#00cec9] text-xs font-bold text-white">
            {user?.email?.[0]?.toUpperCase() || "U"}
          </div>
          <ChevronDown
            size={14}
            className={`text-white/40 transition-transform duration-200 ${
              userMenuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <AnimatePresence>
          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setUserMenuOpen(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-white/[0.08] bg-[#16161e] shadow-2xl shadow-black/40"
              >
                <div className="border-b border-white/[0.06] px-4 py-3">
                  <p className="truncate text-sm font-medium text-white">
                    {user?.email}
                  </p>
                  <p className="mt-0.5 text-xs text-white/40">
                    Free Plan &bull; 10 GB
                  </p>
                </div>
                <div className="p-1.5">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-400 transition-colors hover:bg-red-500/10"
                  >
                    <LogOut size={16} />
                    Sign out
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
