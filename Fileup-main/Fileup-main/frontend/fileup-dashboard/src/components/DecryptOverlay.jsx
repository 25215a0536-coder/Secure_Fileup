import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

export default function DecryptOverlay({ visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col items-center gap-7 rounded-3xl border border-white/[0.06] bg-gradient-to-b from-[#1a1a2e] to-[#12121c] px-14 py-12 shadow-[0_32px_80px_-12px_rgba(108,92,231,0.25)]"
          >
            {/* Orbital ring animation */}
            <div className="relative flex h-24 w-24 items-center justify-center">
              {/* Outer rotating ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0"
              >
                <svg viewBox="0 0 96 96" className="h-full w-full">
                  <defs>
                    <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#6c5ce7" />
                      <stop offset="50%" stopColor="#00cec9" />
                      <stop offset="100%" stopColor="#6c5ce7" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="48" cy="48" r="44"
                    fill="none"
                    stroke="url(#ring-grad)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="180 96"
                  />
                </svg>
              </motion.div>

              {/* Inner counter-rotating ring */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                className="absolute inset-3"
              >
                <svg viewBox="0 0 72 72" className="h-full w-full">
                  <circle
                    cx="36" cy="36" r="33"
                    fill="none"
                    stroke="rgba(108,92,231,0.15)"
                    strokeWidth="1"
                    strokeDasharray="12 8"
                  />
                </svg>
              </motion.div>

              {/* Pulsing glow behind icon */}
              <motion.div
                animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.45, 0.25] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute h-14 w-14 rounded-2xl bg-[#6c5ce7]/20 blur-lg"
              />

              {/* Shield icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.15, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6c5ce7] to-[#4834d4] shadow-lg shadow-[#6c5ce7]/30"
              >
                <ShieldCheck size={26} className="text-white" strokeWidth={2} />
              </motion.div>
            </div>

            {/* Text content */}
            <div className="text-center">
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.35 }}
                className="text-lg font-semibold tracking-tight text-white"
              >
                Decrypting securely
              </motion.p>
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.35 }}
                className="mt-1.5 text-[13px] font-medium text-white/35"
              >
                AES-256 end-to-end decryption in progress
              </motion.p>
            </div>

            {/* Smooth progress bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="h-[3px] w-48 overflow-hidden rounded-full bg-white/[0.06]"
            >
              <motion.div
                animate={{ x: ["-100%", "100%"] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: [0.45, 0, 0.55, 1] }}
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#6c5ce7] to-transparent"
              />
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
