import { useState } from "react";
import toast from "react-hot-toast";
import {
  createDownloadUrl,
  deleteFile,
  renameFile,
  createShareLink,
} from "../lib/api";

export function useFileActions(user, files, refresh, setDecrypting) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [versionFile, setVersionFile] = useState(null);
  const [versionOpen, setVersionOpen] = useState(false);

  const onDownload = async (file) => {
    setDecrypting(true);
    try {
      const downloadInfo = await createDownloadUrl(
        file.storage_path || file.id
      );

      // Signed URLs from Supabase don't need auth headers
      if (downloadInfo.needsAuth) {
        const response = await fetch(downloadInfo.url, {
          headers: { Authorization: `Bearer ${downloadInfo.token}` },
        });
        if (!response.ok) throw new Error("Download failed");
        var blob = await response.blob();
      } else {
        const response = await fetch(downloadInfo.url);
        if (!response.ok) throw new Error("Download failed");
        var blob = await response.blob();
      }
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.file_name || "download";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("File downloaded successfully");
    } catch (error) {
      toast.error(error?.message || "Failed to download file");
    } finally {
      setDecrypting(false);
    }
  };

  const onDelete = async (file) => {
    try {
      await deleteFile(file.id, user.id);
      toast.success("File deleted");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Delete failed");
    }
  };

  const onRename = async (file) => {
    const newName = window.prompt("Enter new file name", file.file_name);
    if (!newName || newName.trim() === file.file_name) return;
    try {
      await renameFile(user.id, file.storage_path, newName.trim(), files);
      toast.success("File renamed");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Rename failed");
    }
  };

  const onShare = (file) => {
    setSelectedFile(file);
    setShareOpen(true);
  };

  const onVersions = (file) => {
    setVersionFile(file);
    setVersionOpen(true);
  };

  const onVersionRestore = () => {
    refresh();
  };

  const onCreateShare = async ({ expiresHours, password }) => {
    if (!selectedFile) return;
    try {
      const share = await createShareLink({
        userId: user.id,
        file: selectedFile,
        expiresHours,
        password,
      });
      await navigator.clipboard.writeText(share.signed_url || "");
      toast.success("Share link created and copied");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Unable to create share link");
    }
  };

  return {
    selectedFile,
    shareOpen,
    setShareOpen,
    versionFile,
    versionOpen,
    setVersionOpen,
    onDownload,
    onDelete,
    onRename,
    onShare,
    onCreateShare,
    onVersions,
    onVersionRestore,
  };
}
