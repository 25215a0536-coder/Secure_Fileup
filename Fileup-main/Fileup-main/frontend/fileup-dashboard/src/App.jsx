import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Shield } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import Sidebar from "./components/Sidebar";
import TopNavbar from "./components/TopNavbar";
import DecryptOverlay from "./components/DecryptOverlay";
import { useDashboardData } from "./hooks/useDashboardData";
import { useLenis } from "./hooks/useLenis";
import { MAX_STORAGE_BYTES, uploadFiles } from "./lib/api";
import { getSupabaseClient } from "./lib/supabase";
import DashboardPage from "./pages/DashboardPage";
import FilesPage from "./pages/FilesPage";
import SharesPage from "./pages/SharesPage";
import "lenis/dist/lenis.css";

export default function App() {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [decrypting, setDecrypting] = useState(false);

  // Smooth scroll
  useLenis();

  const {
    user,
    loading,
    files,
    shares,
    storageUsed,
    search,
    setSearch,
    refresh,
  } = useDashboardData();

  // Auto-collapse sidebar on smaller screens
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1024) setSidebarCollapsed(true);
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const handleLogout = async () => {
    try {
      const supabase = await getSupabaseClient();
      await supabase.auth.signOut();
      console.log("[FileUp] Logged out — redirecting to landing page");
      window.location.replace("/landing");
    } catch (error) {
      console.error("[FileUp] Logout failed:", error);
      toast.error(error?.message || "Failed to logout");
    }
  };

  const handleUpload = async (event) => {
    const chosen = Array.from(event.target.files || []);
    if (!chosen.length || !user) return;

    const totalIncoming = chosen.reduce((sum, f) => sum + f.size, 0);
    const usedBytes = files.reduce((sum, f) => sum + Number(f.size || 0), 0);

    if (usedBytes + totalIncoming > MAX_STORAGE_BYTES) {
      toast.error("Storage limit reached: 10 GB max");
      return;
    }

    setIsUploading(true);
    try {
      await uploadFiles(user.id, chosen, files);
      toast.success("Upload completed");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Upload failed");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      console.log("[FileUp] No authenticated user — redirecting to login");
      window.location.replace("/login?mode=login");
    }
  }, [loading, user]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-pulse-glow flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6c5ce7] to-[#00cec9]">
            <Shield className="text-white" size={28} />
          </div>
          <div className="flex gap-1.5">
            <div className="h-2 w-2 animate-bounce rounded-full bg-[#6c5ce7]" style={{ animationDelay: "0ms" }} />
            <div className="h-2 w-2 animate-bounce rounded-full bg-[#6c5ce7]" style={{ animationDelay: "150ms" }} />
            <div className="h-2 w-2 animate-bounce rounded-full bg-[#6c5ce7]" style={{ animationDelay: "300ms" }} />
          </div>
          <p className="text-sm text-white/30">Loading your secure workspace…</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <>
      <div className="animated-bg" />

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#16161e",
            color: "#f0f0f5",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "12px",
          },
        }}
      />

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((v) => !v)}
        storageUsed={storageUsed}
        maxStorage={MAX_STORAGE_BYTES}
        onLogout={handleLogout}
      />

      <TopNavbar
        user={user}
        search={search}
        onSearch={setSearch}
        onUpload={handleUpload}
        isUploading={isUploading}
        collapsed={sidebarCollapsed}
        onLogout={handleLogout}
      />

      <main
        className={`min-h-screen pt-16 transition-all duration-300 ${
          sidebarCollapsed ? "pl-[72px]" : "pl-[260px]"
        }`}
      >
        <div className="mx-auto max-w-[1400px] p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route
                path="/"
                element={
                  <DashboardPage
                    files={files}
                    shares={shares}
                    storageUsed={storageUsed}
                    loading={loading}
                    user={user}
                    refresh={refresh}
                    setDecrypting={setDecrypting}
                  />
                }
              />
              <Route
                path="/files"
                element={
                  <FilesPage
                    user={user}
                    files={files}
                    shares={shares}
                    refresh={refresh}
                    loading={loading}
                    setDecrypting={setDecrypting}
                  />
                }
              />
              <Route
                path="/shares"
                element={
                  <SharesPage
                    user={user}
                    shares={shares}
                    refresh={refresh}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </div>
      </main>

      <DecryptOverlay visible={decrypting} />
    </>
  );
}

