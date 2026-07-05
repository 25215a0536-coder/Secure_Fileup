import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  FolderOpen,
  Share2,
  Star,
  Clock,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import StorageUsage from "./StorageUsage";

const NAV_ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "My Files", icon: FolderOpen, path: "/files" },
  { label: "Shared", icon: Share2, path: "/shares" },
  { label: "Starred", icon: Star, path: "/starred", disabled: true },
  { label: "Recent", icon: Clock, path: "/recent", disabled: true },
];

const BOTTOM_ITEMS = [
  { label: "Settings", icon: Settings, path: "/settings", disabled: true },
];

export default function Sidebar({ collapsed, onToggle, storageUsed, maxStorage, onLogout }) {
  const location = useLocation();

  return (
    <aside
      className={`sidebar-transition fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-white/[0.06] bg-[#0d0d14]/95 backdrop-blur-2xl ${
        collapsed ? "w-[72px]" : "w-[260px]"
      }`}
    >
      {/* Logo */}
      <div className={`flex items-center border-b border-white/[0.06] ${collapsed ? "h-16 justify-center px-3" : "h-[68px] gap-3 px-5"}`}>
        {collapsed ? (
          <img
            src="/assets/logo.png"
            alt="FileUp"
            className="h-9 w-9 flex-shrink-0 object-contain"
          />
        ) : (
          <motion.img
            src="/assets/logo.png"
            alt="FileUp"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="h-10 w-auto object-contain"
          />
        )}
      </div>

      {/* Navigation */}
      <nav className="scrollbar-subtle flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/" || location.pathname === ""
                : location.pathname.startsWith(item.path);

            return (
              <NavLink
                key={item.path}
                to={item.disabled ? "#" : item.path}
                onClick={item.disabled ? (e) => e.preventDefault() : undefined}
                title={collapsed ? item.label : undefined}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-[#6c5ce7]/15 text-white"
                    : item.disabled
                    ? "cursor-not-allowed text-white/20"
                    : "text-[#a0a0b0] hover:bg-white/[0.04] hover:text-white"
                } ${collapsed ? "justify-center" : ""}`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#6c5ce7]"
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <Icon size={20} className={`flex-shrink-0 ${isActive ? "text-[#6c5ce7]" : ""}`} />
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="sidebar-label truncate"
                  >
                    {item.label}
                  </motion.span>
                )}
                {item.disabled && !collapsed && (
                  <span className="ml-auto rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-white/30">
                    Soon
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Divider */}
        <div className="my-4 h-px bg-white/[0.06]" />

        {/* Bottom items */}
        <div className="space-y-1">
          {BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.disabled ? "#" : item.path}
                onClick={item.disabled ? (e) => e.preventDefault() : undefined}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                  item.disabled
                    ? "cursor-not-allowed text-white/20"
                    : "text-[#a0a0b0] hover:bg-white/[0.04] hover:text-white"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon size={20} className="flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
                {item.disabled && !collapsed && (
                  <span className="ml-auto rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-white/30">
                    Soon
                  </span>
                )}
              </NavLink>
            );
          })}

          {/* Logout */}
          <button
            onClick={onLogout}
            title={collapsed ? "Logout" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#a0a0b0] transition-all duration-200 hover:bg-red-500/10 hover:text-red-400 ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut size={20} className="flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </nav>

      {/* Storage usage */}
      {!collapsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border-t border-white/[0.06] px-4 py-4"
        >
          <StorageUsage used={storageUsed} total={maxStorage} />
        </motion.div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="flex h-12 items-center justify-center border-t border-white/[0.06] text-[#a0a0b0] transition-colors hover:bg-white/[0.04] hover:text-white"
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
      </button>
    </aside>
  );
}
