import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useDebouncedValue } from "./useDebouncedValue";
import {
  getSessionUser,
  listFiles,
  listShares,
  getTotalStorageUsed,
} from "../lib/api";

export function useDashboardData() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [files, setFiles] = useState([]);
  const [shares, setShares] = useState([]);
  const [storageUsed, setStorageUsed] = useState(0);
  const [search, setSearch] = useState("");
  const [refreshToken, setRefreshToken] = useState(0);

  const debouncedSearch = useDebouncedValue(search, 320);

  const refresh = () => setRefreshToken((v) => v + 1);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);

      try {
        const current = await getSessionUser();
        if (!active) return;

        if (!current) {
          setUser(null);
          setFiles([]);
          setShares([]);
          setStorageUsed(0);
          return;
        }

        setUser(current);

        const [fileResult, shareResult, total] = await Promise.all([
          listFiles(current.id, {
            page: 1,
            pageSize: 50,
            search: debouncedSearch,
          }),
          listShares(current.id),
          getTotalStorageUsed(current.id),
        ]);

        if (!active) return;

        setFiles(fileResult.rows || []);
        setShares(shareResult || []);
        setStorageUsed(total || 0);
      } catch (error) {
        console.error(error);
        toast.error(error?.message || "Failed to load dashboard data");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [debouncedSearch, refreshToken]);

  return {
    user,
    loading,
    files,
    shares,
    storageUsed,
    search,
    setSearch,
    refresh,
  };
}
