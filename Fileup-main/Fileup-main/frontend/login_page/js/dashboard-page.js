import { getCurrentUser, logout } from "./auth-service.js";
import { getSupabaseClient } from "./supabase-client.js";

const BUCKET_NAME = "user-files";
const STORAGE_LIMIT_BYTES = 10 * 1024 * 1024 * 1024;

const state = {
  user: null,
  client: null,
  files: [],
  filteredFiles: [],
  currentView: "overview",
  fileViewMode: "grid",
  selectedShareFile: null,
  shareRecords: [],
  starredPaths: [],
  activityLogs: []
};

const elements = {
  navButtons: Array.from(document.querySelectorAll(".nav-item")),
  viewSections: Array.from(document.querySelectorAll(".view")),
  jumpButtons: Array.from(document.querySelectorAll("[data-jump-view]")),
  searchInput: document.getElementById("searchInput"),
  uploadBtn: document.getElementById("uploadBtn"),
  uploadInput: document.getElementById("uploadInput"),
  fabUpload: document.getElementById("fabUpload"),
  avatarBtn: document.getElementById("avatarBtn"),
  avatarDropdown: document.getElementById("avatarDropdown"),
  userEmailLabel: document.getElementById("userEmailLabel"),
  logoutBtn: document.getElementById("logoutBtn"),
  logoutBtnDropdown: document.getElementById("logoutBtnDropdown"),
  collapseSidebar: document.getElementById("collapseSidebar"),
  sidebar: document.getElementById("sidebar"),
  openSidebar: document.getElementById("openSidebar"),
  mobileOverlay: document.getElementById("mobileOverlay"),
  welcomeTitle: document.getElementById("welcomeTitle"),
  usageText: document.getElementById("usageText"),
  usageBar: document.getElementById("usageBar"),
  statsGrid: document.getElementById("statsGrid"),
  recentFilesBody: document.getElementById("recentFilesBody"),
  myFilesGrid: document.getElementById("myFilesGrid"),
  myFilesList: document.getElementById("myFilesList"),
  filesListBody: document.getElementById("filesListBody"),
  starredGrid: document.getElementById("starredGrid"),
  sharedBody: document.getElementById("sharedBody"),
  activityTimeline: document.getElementById("activityTimeline"),
  largestFiles: document.getElementById("largestFiles"),
  typeBreakdown: document.getElementById("typeBreakdown"),
  gridViewBtn: document.getElementById("gridViewBtn"),
  listViewBtn: document.getElementById("listViewBtn"),
  shareModal: document.getElementById("shareModal"),
  closeShareModal: document.getElementById("closeShareModal"),
  shareFileLabel: document.getElementById("shareFileLabel"),
  shareExpiry: document.getElementById("shareExpiry"),
  sharePassword: document.getElementById("sharePassword"),
  createShareLinkBtn: document.getElementById("createShareLinkBtn"),
  generatedLink: document.getElementById("generatedLink"),
  copyShareBtn: document.getElementById("copyShareBtn"),
  versionModal: document.getElementById("versionModal"),
  closeVersionModal: document.getElementById("closeVersionModal"),
  versionList: document.getElementById("versionList")
};

function getLocalStorageKey(suffix) {
  return `fileup_${state.user.id}_${suffix}`;
}

function persistDashboardState() {
  localStorage.setItem(getLocalStorageKey("shared"), JSON.stringify(state.shareRecords));
  localStorage.setItem(getLocalStorageKey("starred"), JSON.stringify(state.starredPaths));
  localStorage.setItem(getLocalStorageKey("activity"), JSON.stringify(state.activityLogs));
}

function loadDashboardState() {
  state.shareRecords = JSON.parse(localStorage.getItem(getLocalStorageKey("shared")) || "[]");
  state.starredPaths = JSON.parse(localStorage.getItem(getLocalStorageKey("starred")) || "[]");
  state.activityLogs = JSON.parse(localStorage.getItem(getLocalStorageKey("activity")) || "[]");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getFileExtension(fileName) {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex < 0) {
    return "unknown";
  }

  return fileName.slice(dotIndex + 1).toLowerCase();
}

function getOriginalFileName(fileName) {
  return fileName.replace(/__v\d+(?=\.)/, "");
}

function getVersionNumber(fileName) {
  const match = fileName.match(/__v(\d+)(?=\.)/);
  if (!match) {
    return 1;
  }

  return Number(match[1]);
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  const step = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / 1024 ** step;
  return `${size.toFixed(step === 0 ? 0 : 1)} ${units[step]}`;
}

function formatDate(dateInput) {
  const date = new Date(dateInput);
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function formatStorageValue(bytes) {
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function showToastMessage(message) {
  console.log(message);
}

function addActivity(type, message) {
  state.activityLogs.unshift({
    id: crypto.randomUUID(),
    type,
    message,
    createdAt: new Date().toISOString()
  });

  state.activityLogs = state.activityLogs.slice(0, 120);
  persistDashboardState();
}

function buildAvatarLabel() {
  const metadata = state.user.user_metadata || {};
  const firstName = metadata.first_name || state.user.email?.[0] || "U";
  return firstName.slice(0, 1).toUpperCase();
}

function updateHeader() {
  const metadata = state.user.user_metadata || {};
  const userDisplayName = metadata.first_name || state.user.email?.split("@")[0] || "User";
  elements.welcomeTitle.textContent = `Welcome back, ${userDisplayName} 👋`;
  elements.avatarBtn.textContent = buildAvatarLabel();
  elements.userEmailLabel.textContent = state.user.email || "Signed in";
}

function applySearchFilter() {
  const query = elements.searchInput.value.trim().toLowerCase();

  if (!query) {
    state.filteredFiles = [...state.files];
    return;
  }

  state.filteredFiles = state.files.filter((fileItem) => {
    const name = fileItem.displayName.toLowerCase();
    const extension = fileItem.extension.toLowerCase();
    const date = formatDate(fileItem.created_at).toLowerCase();
    return name.includes(query) || extension.includes(query) || date.includes(query);
  });
}

function setView(viewName) {
  state.currentView = viewName;
  elements.navButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === viewName);
  });

  elements.viewSections.forEach((section) => {
    section.classList.toggle("is-visible", section.id === `view-${viewName}`);
  });

  if (window.innerWidth <= 860) {
    closeSidebarDrawer();
  }
}

function closeSidebarDrawer() {
  elements.sidebar.classList.remove("is-open");
  elements.mobileOverlay.classList.remove("is-visible");
}

function getFilePath(fileName) {
  return `${state.user.id}/${fileName}`;
}

async function fetchFiles() {
  const { data, error } = await state.client.storage
    .from(BUCKET_NAME)
    .list(state.user.id, {
      limit: 500,
      offset: 0,
      sortBy: { column: "created_at", order: "desc" }
    });

  if (error) {
    throw new Error(error.message || "Unable to fetch files.");
  }

  state.files = (data || [])
    .filter((item) => item.name && item.metadata)
    .map((item) => ({
      ...item,
      path: getFilePath(item.name),
      displayName: getOriginalFileName(item.name),
      version: getVersionNumber(item.name),
      extension: getFileExtension(item.name),
      isStarred: state.starredPaths.includes(getFilePath(item.name))
    }));

  applySearchFilter();
}

function renderStatsAndUsage() {
  const totalBytesUsed = state.files.reduce((sum, fileItem) => sum + (fileItem.metadata.size || 0), 0);
  const usagePercent = Math.min(100, (totalBytesUsed / STORAGE_LIMIT_BYTES) * 100);

  elements.usageText.textContent = `${formatStorageValue(totalBytesUsed)} of 10 GB used`;
  elements.usageBar.style.width = `${usagePercent}%`;

  const statCards = [
    { icon: "📁", value: state.files.length, label: "Total Files" },
    { icon: "🔗", value: state.shareRecords.length, label: "Shared" },
    { icon: "⭐", value: state.starredPaths.length, label: "Starred" },
    { icon: "🔐", value: state.files.length, label: "Encrypted" }
  ];

  elements.statsGrid.innerHTML = statCards
    .map(
      (item) => `
      <article class="stat-card">
        <div>${item.icon}</div>
        <h3>${item.value}</h3>
        <p>${item.label}</p>
      </article>
    `
    )
    .join("");
}

function renderRecentFiles() {
  const latestFiles = state.files.slice(0, 6);

  if (!latestFiles.length) {
    elements.recentFilesBody.innerHTML = `<tr><td colspan="4" class="muted">No recent files yet.</td></tr>`;
    return;
  }

  elements.recentFilesBody.innerHTML = latestFiles
    .map(
      (fileItem) => `
      <tr>
        <td>${escapeHtml(fileItem.displayName)}</td>
        <td>${formatBytes(fileItem.metadata.size || 0)}</td>
        <td>${formatDate(fileItem.created_at)}</td>
        <td>
          <button class="action-btn" data-action="download" data-path="${escapeHtml(fileItem.path)}">Download</button>
          <button class="action-btn" data-action="share" data-path="${escapeHtml(fileItem.path)}">Share</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderFileGrid(containerElement, fileList) {
  if (!fileList.length) {
    containerElement.innerHTML = `<p class="muted">No files found.</p>`;
    return;
  }

  containerElement.innerHTML = fileList
    .map(
      (fileItem) => `
      <article class="file-card">
        <div class="file-head">
          <div class="file-name">${escapeHtml(fileItem.displayName)}</div>
          <button class="action-btn" data-action="toggle-star" data-path="${escapeHtml(fileItem.path)}">${fileItem.isStarred ? "★" : "☆"}</button>
        </div>
        <div class="badges">
          <span class="badge">🔐 Encrypted</span>
          <span class="badge">v${fileItem.version}</span>
          ${fileItem.isStarred ? '<span class="badge starred">Starred</span>' : ""}
        </div>
        <p class="file-meta">${formatBytes(fileItem.metadata.size || 0)} • ${formatDate(fileItem.created_at)}</p>
        <div class="file-actions">
          <button class="action-btn" data-action="download" data-path="${escapeHtml(fileItem.path)}">Download</button>
          <button class="action-btn" data-action="share" data-path="${escapeHtml(fileItem.path)}">Share</button>
          <button class="action-btn" data-action="rename" data-path="${escapeHtml(fileItem.path)}">Rename</button>
          <button class="action-btn" data-action="versions" data-original="${escapeHtml(fileItem.displayName)}">Versions</button>
          <button class="action-danger" data-action="delete" data-path="${escapeHtml(fileItem.path)}">Delete</button>
        </div>
      </article>
    `
    )
    .join("");
}

function renderFilesList() {
  if (!state.filteredFiles.length) {
    elements.filesListBody.innerHTML = `<tr><td colspan="5" class="muted">No files found.</td></tr>`;
    return;
  }

  elements.filesListBody.innerHTML = state.filteredFiles
    .map(
      (fileItem) => `
      <tr>
        <td>${escapeHtml(fileItem.displayName)}</td>
        <td>🔐 Yes</td>
        <td>${formatBytes(fileItem.metadata.size || 0)}</td>
        <td>${formatDate(fileItem.created_at)}</td>
        <td>
          <button class="action-btn" data-action="download" data-path="${escapeHtml(fileItem.path)}">Download</button>
          <button class="action-btn" data-action="share" data-path="${escapeHtml(fileItem.path)}">Share</button>
          <button class="action-btn" data-action="toggle-star" data-path="${escapeHtml(fileItem.path)}">${fileItem.isStarred ? "Unstar" : "Star"}</button>
          <button class="action-danger" data-action="delete" data-path="${escapeHtml(fileItem.path)}">Delete</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderMyFiles() {
  renderFileGrid(elements.myFilesGrid, state.filteredFiles);
  renderFilesList();
}

function renderStarred() {
  const starredFiles = state.files.filter((fileItem) => state.starredPaths.includes(fileItem.path));
  renderFileGrid(elements.starredGrid, starredFiles);
}

function renderSharedLinks() {
  if (!state.shareRecords.length) {
    elements.sharedBody.innerHTML = `<tr><td colspan="5" class="muted">No share links created.</td></tr>`;
    return;
  }

  elements.sharedBody.innerHTML = state.shareRecords
    .map(
      (share) => `
      <tr>
        <td>${escapeHtml(share.fileName)}</td>
        <td>${formatDate(share.expiresAt)}</td>
        <td>${share.password ? "Protected" : "None"}</td>
        <td>${share.downloadCount}</td>
        <td>
          <button class="action-btn" data-share-action="open" data-id="${share.id}">Open</button>
          <button class="action-btn" data-share-action="copy" data-id="${share.id}">Copy</button>
          <button class="action-danger" data-share-action="revoke" data-id="${share.id}">Revoke</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderActivity() {
  if (!state.activityLogs.length) {
    elements.activityTimeline.innerHTML = `<p class="muted">No activity logged yet.</p>`;
    return;
  }

  elements.activityTimeline.innerHTML = state.activityLogs
    .slice(0, 40)
    .map(
      (activity) => `
      <article class="timeline-item">
        <p><strong>${escapeHtml(activity.type)}</strong> — ${escapeHtml(activity.message)}</p>
        <small>${formatDate(activity.createdAt)}</small>
      </article>
    `
    )
    .join("");
}

function renderSettings() {
  const sortedBySize = [...state.files].sort((a, b) => (b.metadata.size || 0) - (a.metadata.size || 0));
  const largest = sortedBySize.slice(0, 5);

  elements.largestFiles.innerHTML = largest.length
    ? largest
        .map((fileItem) => `<li>${escapeHtml(fileItem.displayName)} — ${formatBytes(fileItem.metadata.size || 0)}</li>`)
        .join("")
    : "<li>No files available.</li>";

  const typeMap = new Map();
  state.files.forEach((fileItem) => {
    typeMap.set(fileItem.extension, (typeMap.get(fileItem.extension) || 0) + 1);
  });

  const types = Array.from(typeMap.entries()).sort((left, right) => right[1] - left[1]);
  elements.typeBreakdown.innerHTML = types.length
    ? types.map(([type, count]) => `<li>${escapeHtml(type.toUpperCase())}: ${count}</li>`).join("")
    : "<li>No file types yet.</li>";
}

function renderEverything() {
  renderStatsAndUsage();
  renderRecentFiles();
  renderMyFiles();
  renderStarred();
  renderSharedLinks();
  renderActivity();
  renderSettings();
}

function getFileByPath(path) {
  return state.files.find((fileItem) => fileItem.path === path);
}

function getNextVersionedName(originalName) {
  const sameFiles = state.files.filter((fileItem) => fileItem.displayName === originalName);
  const highestVersion = sameFiles.reduce((max, item) => Math.max(max, item.version), 0);

  const extension = originalName.includes(".") ? originalName.slice(originalName.lastIndexOf(".")) : "";
  const baseName = extension ? originalName.slice(0, -extension.length) : originalName;
  const nextVersion = highestVersion + 1;

  if (nextVersion <= 1) {
    return originalName;
  }

  return `${baseName}__v${nextVersion}${extension}`;
}

async function refreshFilesAndUI() {
  await fetchFiles();
  renderEverything();
}

async function handleUpload(fileList) {
  const files = Array.from(fileList || []);

  if (!files.length) {
    return;
  }

  for (const fileItem of files) {
    const nextName = getNextVersionedName(fileItem.name);
    const destinationPath = `${state.user.id}/${nextName}`;
    const { error } = await state.client.storage.from(BUCKET_NAME).upload(destinationPath, fileItem, {
      upsert: false,
      contentType: fileItem.type || "application/octet-stream"
    });

    if (error) {
      showToastMessage(`Upload failed for ${fileItem.name}: ${error.message}`);
      continue;
    }

    addActivity("Upload", `${fileItem.name} uploaded`);
  }

  await refreshFilesAndUI();
}

async function downloadFile(path) {
  const { data, error } = await state.client.storage.from(BUCKET_NAME).createSignedUrl(path, 60);
  if (error || !data?.signedUrl) {
    showToastMessage(error?.message || "Unable to create download URL.");
    return;
  }

  window.open(data.signedUrl, "_blank", "noopener");
  addActivity("Download", `${path} downloaded`);
  renderEverything();
}

async function deleteFile(path) {
  const { error } = await state.client.storage.from(BUCKET_NAME).remove([path]);
  if (error) {
    showToastMessage(error.message || "Unable to delete file.");
    return;
  }

  state.shareRecords = state.shareRecords.filter((share) => share.path !== path);
  state.starredPaths = state.starredPaths.filter((starredPath) => starredPath !== path);
  addActivity("Delete", `${path} removed`);
  persistDashboardState();
  await refreshFilesAndUI();
}

async function renameFile(path) {
  const currentFile = getFileByPath(path);
  if (!currentFile) {
    return;
  }

  const requestedName = window.prompt("Enter new file name", currentFile.displayName);
  if (!requestedName) {
    return;
  }

  const trimmedName = requestedName.trim();
  if (!trimmedName) {
    return;
  }

  const destinationName = getNextVersionedName(trimmedName);
  const destinationPath = `${state.user.id}/${destinationName}`;

  const { error: copyError } = await state.client.storage.from(BUCKET_NAME).copy(path, destinationPath);
  if (copyError) {
    showToastMessage(copyError.message || "Unable to rename file.");
    return;
  }

  const { error: removeError } = await state.client.storage.from(BUCKET_NAME).remove([path]);
  if (removeError) {
    showToastMessage(removeError.message || "Rename partially failed: old file not deleted.");
  }

  addActivity("Rename", `${currentFile.displayName} renamed to ${trimmedName}`);
  await refreshFilesAndUI();
}

function toggleStar(path) {
  if (state.starredPaths.includes(path)) {
    state.starredPaths = state.starredPaths.filter((item) => item !== path);
    addActivity("Star", `${path} unstarred`);
  } else {
    state.starredPaths.push(path);
    addActivity("Star", `${path} starred`);
  }

  persistDashboardState();
  state.files = state.files.map((item) => ({ ...item, isStarred: state.starredPaths.includes(item.path) }));
  applySearchFilter();
  renderEverything();
}

function openShareModal(path) {
  const fileItem = getFileByPath(path);
  if (!fileItem) {
    return;
  }

  state.selectedShareFile = fileItem;
  elements.shareFileLabel.textContent = `File: ${fileItem.displayName}`;
  elements.generatedLink.value = "";
  elements.sharePassword.value = "";
  elements.shareExpiry.value = "24";
  elements.shareModal.classList.remove("hidden");
}

function closeShareModal() {
  elements.shareModal.classList.add("hidden");
}

async function createShareLink() {
  if (!state.selectedShareFile) {
    return;
  }

  const hours = Number(elements.shareExpiry.value || 24);
  const expiresInSeconds = Math.max(1, hours) * 3600;

  const { data, error } = await state.client.storage
    .from(BUCKET_NAME)
    .createSignedUrl(state.selectedShareFile.path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    showToastMessage(error?.message || "Unable to generate link.");
    return;
  }

  const shareRecord = {
    id: crypto.randomUUID(),
    path: state.selectedShareFile.path,
    fileName: state.selectedShareFile.displayName,
    signedUrl: data.signedUrl,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
    password: elements.sharePassword.value.trim(),
    downloadCount: 0
  };

  state.shareRecords.unshift(shareRecord);
  persistDashboardState();
  elements.generatedLink.value = shareRecord.signedUrl;
  addActivity("Share", `Secure link created for ${shareRecord.fileName}`);
  renderEverything();
}

async function copyGeneratedLink() {
  if (!elements.generatedLink.value) {
    return;
  }

  await navigator.clipboard.writeText(elements.generatedLink.value);
  showToastMessage("Link copied.");
}

async function handleSharedAction(action, recordId) {
  const record = state.shareRecords.find((item) => item.id === recordId);
  if (!record) {
    return;
  }

  if (action === "revoke") {
    state.shareRecords = state.shareRecords.filter((item) => item.id !== recordId);
    persistDashboardState();
    addActivity("Share", `Link revoked for ${record.fileName}`);
    renderEverything();
    return;
  }

  if (action === "copy") {
    await navigator.clipboard.writeText(record.signedUrl);
    return;
  }

  if (action === "open") {
    if (record.password) {
      const entered = window.prompt("Enter link password");
      if (entered !== record.password) {
        showToastMessage("Invalid password for this share link.");
        return;
      }
    }

    record.downloadCount += 1;
    persistDashboardState();
    addActivity("Share", `Shared link opened for ${record.fileName}`);
    window.open(record.signedUrl, "_blank", "noopener");
    renderEverything();
  }
}

function openVersionsModal(originalName) {
  const related = state.files
    .filter((item) => item.displayName === originalName)
    .sort((left, right) => right.version - left.version);

  if (!related.length) {
    return;
  }

  elements.versionList.innerHTML = related
    .map(
      (fileItem) => `
      <div class="version-item">
        <div>
          <strong>v${fileItem.version}</strong>
          <div class="muted">${formatDate(fileItem.created_at)}</div>
        </div>
        <div>
          <button class="action-btn" data-version-action="restore" data-path="${escapeHtml(fileItem.path)}" data-original="${escapeHtml(originalName)}">Restore</button>
          <button class="action-btn" data-action="download" data-path="${escapeHtml(fileItem.path)}">Download</button>
        </div>
      </div>
    `
    )
    .join("");

  elements.versionModal.classList.remove("hidden");
}

async function restoreVersion(path, originalName) {
  const destinationName = getNextVersionedName(originalName);
  const destinationPath = `${state.user.id}/${destinationName}`;
  const { error } = await state.client.storage.from(BUCKET_NAME).copy(path, destinationPath);

  if (error) {
    showToastMessage(error.message || "Restore failed.");
    return;
  }

  addActivity("Version", `${originalName} restored from previous version`);
  elements.versionModal.classList.add("hidden");
  await refreshFilesAndUI();
}

function bindGlobalActions() {
  document.addEventListener("click", async (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      const action = actionButton.dataset.action;
      const path = actionButton.dataset.path;
      const original = actionButton.dataset.original;

      if (action === "download" && path) {
        await downloadFile(path);
      } else if (action === "delete" && path) {
        await deleteFile(path);
      } else if (action === "rename" && path) {
        await renameFile(path);
      } else if (action === "share" && path) {
        openShareModal(path);
      } else if (action === "toggle-star" && path) {
        toggleStar(path);
      } else if (action === "versions" && original) {
        openVersionsModal(original);
      }

      return;
    }

    const shareActionButton = event.target.closest("[data-share-action]");
    if (shareActionButton) {
      await handleSharedAction(shareActionButton.dataset.shareAction, shareActionButton.dataset.id);
      return;
    }

    const versionActionButton = event.target.closest("[data-version-action]");
    if (versionActionButton) {
      await restoreVersion(versionActionButton.dataset.path, versionActionButton.dataset.original);
      return;
    }

    if (!event.target.closest(".avatar-menu")) {
      elements.avatarDropdown.classList.add("hidden");
    }
  });
}

function bindUIEvents() {
  elements.navButtons.forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });

  elements.jumpButtons.forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.jumpView));
  });

  elements.searchInput.addEventListener("input", () => {
    applySearchFilter();
    renderMyFiles();
    renderStarred();
  });

  elements.uploadBtn.addEventListener("click", () => elements.uploadInput.click());
  elements.fabUpload.addEventListener("click", () => elements.uploadInput.click());
  elements.uploadInput.addEventListener("change", async () => {
    await handleUpload(elements.uploadInput.files);
    elements.uploadInput.value = "";
  });

  elements.avatarBtn.addEventListener("click", () => {
    elements.avatarDropdown.classList.toggle("hidden");
  });

  const handleLogout = async () => {
    await logout();
    window.location.href = "index.html";
  };

  elements.logoutBtn.addEventListener("click", handleLogout);
  elements.logoutBtnDropdown.addEventListener("click", handleLogout);

  elements.gridViewBtn.addEventListener("click", () => {
    state.fileViewMode = "grid";
    elements.gridViewBtn.classList.add("is-active");
    elements.listViewBtn.classList.remove("is-active");
    elements.myFilesGrid.classList.remove("hidden");
    elements.myFilesList.classList.add("hidden");
  });

  elements.listViewBtn.addEventListener("click", () => {
    state.fileViewMode = "list";
    elements.listViewBtn.classList.add("is-active");
    elements.gridViewBtn.classList.remove("is-active");
    elements.myFilesList.classList.remove("hidden");
    elements.myFilesGrid.classList.add("hidden");
  });

  elements.closeShareModal.addEventListener("click", closeShareModal);
  elements.shareModal.addEventListener("click", (event) => {
    if (event.target === elements.shareModal) {
      closeShareModal();
    }
  });
  elements.createShareLinkBtn.addEventListener("click", createShareLink);
  elements.copyShareBtn.addEventListener("click", copyGeneratedLink);

  elements.closeVersionModal.addEventListener("click", () => {
    elements.versionModal.classList.add("hidden");
  });
  elements.versionModal.addEventListener("click", (event) => {
    if (event.target === elements.versionModal) {
      elements.versionModal.classList.add("hidden");
    }
  });

  elements.collapseSidebar.addEventListener("click", () => {
    elements.sidebar.classList.toggle("is-collapsed");
  });

  elements.openSidebar.addEventListener("click", () => {
    elements.sidebar.classList.add("is-open");
    elements.mobileOverlay.classList.add("is-visible");
  });

  elements.mobileOverlay.addEventListener("click", closeSidebarDrawer);
}

async function initializeDashboard() {
  state.user = await getCurrentUser();

  if (!state.user) {
    window.location.href = "index.html";
    return;
  }

  state.client = await getSupabaseClient();
  loadDashboardState();
  updateHeader();
  bindUIEvents();
  bindGlobalActions();
  setView("overview");
  await refreshFilesAndUI();
}

initializeDashboard().catch((error) => {
  console.error(error);
  window.location.href = "index.html";
});
