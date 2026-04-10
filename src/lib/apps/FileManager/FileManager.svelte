<script lang="ts">
  import {
    ArrowLeft, ArrowRight, RefreshCw, FolderPlus, Home, Search, X,
    Grid, List, SortAsc, Copy, Scissors, Clipboard, Trash2, Edit2,
    Info, ChevronRight, FileText, Folder
  } from 'lucide-svelte';
  import { filesystemStore, windowsStore } from '$lib/stores';
  import type { FileItem } from '$lib/types/filesystem';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  // State
  let files = $state<FileItem[]>([]);
  let isCreatingFolder = $state(false);
  let newFolderName = $state('');
  let viewMode = $state<'grid' | 'list'>('grid');
  let sortBy = $state<'name' | 'type' | 'date'>('name');
  let sortAsc = $state(true);
  let searchQuery = $state('');
  let showSearch = $state(false);
  let selectedFiles = $state<Set<string>>(new Set());
  let clipboard = $state<{ files: FileItem[]; action: 'copy' | 'cut' } | null>(null);
  let renamingFile = $state<string | null>(null);
  let renameValue = $state('');
  let contextMenu = $state<{ x: number; y: number; file: FileItem | null } | null>(null);
  let showProperties = $state(false);
  let propertiesFile = $state<FileItem | null>(null);
  let navigationHistory = $state<string[]>(['/home/user']);
  let historyIndex = $state(0);

  // Static files always shown
  const staticFiles: FileItem[] = [
    { name: 'CHANGELOG.md', format: 'md', type: 'link', link: '/CHANGELOG.md' },
    { name: 'COMMANDS.md', format: 'md', type: 'link', link: '/COMMANDS.md' },
    { name: 'MOCHA.md', format: 'md', type: 'link', link: '/MOCHA.md' },
    { name: 'README.md', format: 'md', type: 'link', link: '/README.md' }
  ];

  // Computed: filtered and sorted files
  const displayFiles = $derived(() => {
    let allFiles = [...files, ...staticFiles];

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      allFiles = allFiles.filter(f => f.name.toLowerCase().includes(query));
    }

    // Sort
    allFiles.sort((a, b) => {
      // Folders first
      if (a.type === 'folder' && b.type !== 'folder') return -1;
      if (b.type === 'folder' && a.type !== 'folder') return 1;

      let compare = 0;
      switch (sortBy) {
        case 'name':
          compare = a.name.localeCompare(b.name);
          break;
        case 'type':
          compare = (a.format || '').localeCompare(b.format || '');
          break;
        case 'date':
          compare = 0; // No date available
          break;
      }
      return sortAsc ? compare : -compare;
    });

    return allFiles;
  });

  const currentPath = $derived(navigationHistory[historyIndex]);

  $effect(() => {
    loadFiles();
  });

  async function loadFiles() {
    await filesystemStore.loadFiles();
    files = filesystemStore.getHomeContents();
  }

  function refresh() {
    loadFiles();
    selectedFiles = new Set();
  }

  function goBack() {
    if (historyIndex > 0) {
      historyIndex--;
    }
  }

  function goForward() {
    if (historyIndex < navigationHistory.length - 1) {
      historyIndex++;
    }
  }

  function goHome() {
    if (currentPath !== '/home/user') {
      navigationHistory = [...navigationHistory.slice(0, historyIndex + 1), '/home/user'];
      historyIndex = navigationHistory.length - 1;
    }
  }

  function startNewFolder() {
    isCreatingFolder = true;
    newFolderName = 'New folder';
  }

  function createFolder() {
    if (newFolderName.trim()) {
      const success = filesystemStore.createFolder(newFolderName.trim());
      if (success) {
        files = filesystemStore.getHomeContents();
      }
    }
    isCreatingFolder = false;
    newFolderName = '';
  }

  function handleFileClick(file: FileItem, e: MouseEvent) {
    if (e.ctrlKey || e.metaKey) {
      // Multi-select
      const newSelected = new Set(selectedFiles);
      if (newSelected.has(file.name)) {
        newSelected.delete(file.name);
      } else {
        newSelected.add(file.name);
      }
      selectedFiles = newSelected;
    } else {
      selectedFiles = new Set([file.name]);
    }
  }

  function handleFileDoubleClick(file: FileItem) {
    if (file.type === 'folder') {
      // Navigate into folder
      const newPath = `${currentPath}/${file.name}`;
      navigationHistory = [...navigationHistory.slice(0, historyIndex + 1), newPath];
      historyIndex = navigationHistory.length - 1;
    } else if (file.type === 'link' && file.link) {
      openFileInEditor(file.link, file.name);
    }
  }

  async function openFileInEditor(link: string, name: string) {
    try {
      windowsStore.openWindow('ed');
    } catch (e) {
      console.error('Failed to open file:', e);
    }
  }

  function handleContextMenu(e: MouseEvent, file: FileItem | null) {
    e.preventDefault();
    contextMenu = { x: e.clientX, y: e.clientY, file };

    if (file && !selectedFiles.has(file.name)) {
      selectedFiles = new Set([file.name]);
    }
  }

  function closeContextMenu() {
    contextMenu = null;
  }

  function copySelected() {
    const selectedFilesList = displayFiles().filter(f => selectedFiles.has(f.name));
    clipboard = { files: selectedFilesList, action: 'copy' };
    closeContextMenu();
  }

  function cutSelected() {
    const selectedFilesList = displayFiles().filter(f => selectedFiles.has(f.name));
    clipboard = { files: selectedFilesList, action: 'cut' };
    closeContextMenu();
  }

  function paste() {
    if (!clipboard) return;
    // Simulated paste
    clipboard.files.forEach(file => {
      console.log(`${clipboard!.action === 'copy' ? 'Copied' : 'Moved'}: ${file.name}`);
    });
    if (clipboard.action === 'cut') {
      clipboard = null;
    }
    closeContextMenu();
  }

  function deleteSelected() {
    const count = selectedFiles.size;
    if (count === 0) return;

    const message = count === 1
      ? `Delete "${[...selectedFiles][0]}"?`
      : `Delete ${count} items?`;

    if (confirm(message)) {
      selectedFiles.forEach(name => {
        filesystemStore.deleteFolder(name);
      });
      files = filesystemStore.getHomeContents();
      selectedFiles = new Set();
    }
    closeContextMenu();
  }

  function startRename(file: FileItem) {
    renamingFile = file.name;
    renameValue = file.name;
    closeContextMenu();
  }

  function finishRename() {
    if (renamingFile && renameValue.trim() && renameValue !== renamingFile) {
      // Simulated rename
      console.log(`Renamed: ${renamingFile} -> ${renameValue}`);
    }
    renamingFile = null;
    renameValue = '';
  }

  function showFileProperties(file: FileItem) {
    propertiesFile = file;
    showProperties = true;
    closeContextMenu();
  }

  function selectAll() {
    selectedFiles = new Set(displayFiles().map(f => f.name));
  }

  function clearSelection() {
    selectedFiles = new Set();
  }

  function getFileIcon(file: FileItem): string {
    if (file.type === 'folder' || file.format === 'folder') {
      return '/assets/icons/default/places/folder.svg';
    }
    switch (file.format) {
      case 'md':
        return '/assets/icons/default/mimetypes/markdown.svg';
      case 'txt':
        return '/assets/icons/default/mimetypes/text.svg';
      case 'js':
      case 'ts':
        return '/assets/icons/default/mimetypes/text.svg';
      case 'html':
        return '/assets/icons/default/mimetypes/text.svg';
      case 'css':
        return '/assets/icons/default/mimetypes/text.svg';
      case 'json':
        return '/assets/icons/default/mimetypes/text.svg';
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
        return '/assets/icons/default/mimetypes/image.svg';
      default:
        return '/assets/icons/default/mimetypes/text.svg';
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'F2' && selectedFiles.size === 1) {
      const file = displayFiles().find(f => f.name === [...selectedFiles][0]);
      if (file && file.type === 'folder') {
        startRename(file);
      }
    } else if (e.key === 'Delete') {
      deleteSelected();
    } else if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'a':
          e.preventDefault();
          selectAll();
          break;
        case 'c':
          copySelected();
          break;
        case 'x':
          cutSelected();
          break;
        case 'v':
          paste();
          break;
        case 'f':
          e.preventDefault();
          showSearch = true;
          break;
      }
    } else if (e.key === 'Escape') {
      clearSelection();
      showSearch = false;
      searchQuery = '';
    }
  }

  // Path breadcrumbs
  const breadcrumbs = $derived(() => {
    const parts = currentPath.split('/').filter(p => p);
    const crumbs = [];
    let path = '';
    for (const part of parts) {
      path += '/' + part;
      crumbs.push({ name: part, path });
    }
    return crumbs;
  });
</script>

<svelte:window on:keydown={handleKeyDown} on:click={closeContextMenu} />

<div class="toolbar">
  <div class="toolbar-left">
    <button class="toolbar-button" onclick={goBack} disabled={historyIndex === 0} title="Back">
      <ArrowLeft size={16} />
    </button>
    <button class="toolbar-button" onclick={goForward} disabled={historyIndex >= navigationHistory.length - 1} title="Forward">
      <ArrowRight size={16} />
    </button>
    <button class="toolbar-button" onclick={goHome} title="Home">
      <Home size={16} />
    </button>
  </div>

  <div class="breadcrumb">
    {#each breadcrumbs() as crumb, i}
      {#if i > 0}
        <ChevronRight size={12} class="breadcrumb-sep" />
      {/if}
      <button class="breadcrumb-item">{crumb.name}</button>
    {/each}
  </div>

  <div class="toolbar-right">
    {#if showSearch}
      <div class="search-box">
        <Search size={14} />
        <input
          type="text"
          placeholder="Search..."
          bind:value={searchQuery}
          class="search-input"
        />
        <button class="search-close" onclick={() => { showSearch = false; searchQuery = ''; }}>
          <X size={14} />
        </button>
      </div>
    {:else}
      <button class="toolbar-button" onclick={() => showSearch = true} title="Search (Ctrl+F)">
        <Search size={16} />
      </button>
    {/if}
    <button class="toolbar-button" onclick={startNewFolder} title="New folder">
      <FolderPlus size={16} />
    </button>
    <button class="toolbar-button" onclick={refresh} title="Refresh">
      <RefreshCw size={16} />
    </button>
    <div class="toolbar-divider"></div>
    <button
      class="toolbar-button"
      class:active={viewMode === 'grid'}
      onclick={() => viewMode = 'grid'}
      title="Grid view"
    >
      <Grid size={16} />
    </button>
    <button
      class="toolbar-button"
      class:active={viewMode === 'list'}
      onclick={() => viewMode = 'list'}
      title="List view"
    >
      <List size={16} />
    </button>
    <div class="toolbar-divider"></div>
    <button
      class="toolbar-button sort-btn"
      onclick={() => sortAsc = !sortAsc}
      title="Sort order"
    >
      <span style:transform={sortAsc ? 'none' : 'scaleY(-1)'} style:display="flex">
        <SortAsc size={16} />
      </span>
    </button>
  </div>
</div>

{#if selectedFiles.size > 0}
<div class="action-bar">
  <span class="selection-count">{selectedFiles.size} selected</span>
  <button class="action-btn" onclick={copySelected} title="Copy">
    <Copy size={14} /> Copy
  </button>
  <button class="action-btn" onclick={cutSelected} title="Cut">
    <Scissors size={14} /> Cut
  </button>
  {#if clipboard}
    <button class="action-btn" onclick={paste} title="Paste">
      <Clipboard size={14} /> Paste
    </button>
  {/if}
  <button class="action-btn danger" onclick={deleteSelected} title="Delete">
    <Trash2 size={14} /> Delete
  </button>
  <button class="action-btn" onclick={clearSelection}>Clear</button>
</div>
{/if}

<div
  class="files-container"
  class:grid={viewMode === 'grid'}
  class:list={viewMode === 'list'}
  oncontextmenu={(e) => handleContextMenu(e, null)}
  role="list"
>
  {#each displayFiles() as file}
    {#if renamingFile === file.name}
      <div class="file" class:selected={selectedFiles.has(file.name)}>
        <img class="file-icon" src={getFileIcon(file)} alt="" />
        <input
          type="text"
          class="rename-input"
          bind:value={renameValue}
          onblur={finishRename}
          onkeydown={(e) => {
            if (e.key === 'Enter') finishRename();
            if (e.key === 'Escape') { renamingFile = null; renameValue = ''; }
          }}
        />
      </div>
    {:else}
      <button
        class="file"
        class:selected={selectedFiles.has(file.name)}
        class:cut={clipboard?.action === 'cut' && clipboard.files.some(f => f.name === file.name)}
        onclick={(e) => handleFileClick(file, e)}
        ondblclick={() => handleFileDoubleClick(file)}
        oncontextmenu={(e) => handleContextMenu(e, file)}
      >
        {#if viewMode === 'grid'}
          <img class="file-icon" src={getFileIcon(file)} alt="" />
          <span class="file-name">{file.name}</span>
        {:else}
          <img class="file-icon-sm" src={getFileIcon(file)} alt="" />
          <span class="file-name">{file.name}</span>
          <span class="file-type">{file.type === 'folder' ? 'Folder' : (file.format?.toUpperCase() || 'File')}</span>
          <span class="file-size">{file.type === 'folder' ? '--' : '1 KB'}</span>
        {/if}
      </button>
    {/if}
  {/each}

  {#if isCreatingFolder}
    <div class="file">
      <img class="file-icon" src="/assets/icons/default/places/folder.svg" alt="" />
      <input
        type="text"
        class="rename-input"
        bind:value={newFolderName}
        onblur={createFolder}
        onkeydown={(e) => {
          if (e.key === 'Enter') createFolder();
          if (e.key === 'Escape') { isCreatingFolder = false; newFolderName = ''; }
        }}
      />
    </div>
  {/if}
</div>

<!-- Context Menu -->
{#if contextMenu}
<div
  class="context-menu"
  style:left="{contextMenu.x}px"
  style:top="{contextMenu.y}px"
>
  {#if contextMenu.file}
    <button class="context-menu-item" ondblclick={() => handleFileDoubleClick(contextMenu!.file!)}>
      Open
    </button>
    <hr class="context-menu-divider" />
  {/if}
  <button class="context-menu-item" onclick={copySelected}>
    <Copy size={14} /> Copy
  </button>
  <button class="context-menu-item" onclick={cutSelected}>
    <Scissors size={14} /> Cut
  </button>
  {#if clipboard}
    <button class="context-menu-item" onclick={paste}>
      <Clipboard size={14} /> Paste
    </button>
  {/if}
  <hr class="context-menu-divider" />
  {#if contextMenu.file && contextMenu.file.type === 'folder'}
    <button class="context-menu-item" onclick={() => startRename(contextMenu!.file!)}>
      <Edit2 size={14} /> Rename
    </button>
  {/if}
  <button class="context-menu-item" onclick={deleteSelected}>
    <Trash2 size={14} /> Delete
  </button>
  <hr class="context-menu-divider" />
  {#if contextMenu.file}
    <button class="context-menu-item" onclick={() => showFileProperties(contextMenu!.file!)}>
      <Info size={14} /> Properties
    </button>
  {/if}
  <button class="context-menu-item" onclick={startNewFolder}>
    <FolderPlus size={14} /> New Folder
  </button>
</div>
{/if}

<!-- Properties Dialog -->
{#if showProperties && propertiesFile}
<div class="properties-overlay" onclick={() => showProperties = false}>
  <div class="properties-dialog" onclick={(e) => e.stopPropagation()}>
    <div class="properties-header">
      <img src={getFileIcon(propertiesFile)} alt="" class="properties-icon" />
      <h3>{propertiesFile.name}</h3>
      <button class="properties-close" onclick={() => showProperties = false}>
        <X size={16} />
      </button>
    </div>
    <div class="properties-content">
      <div class="property-row">
        <span class="property-label">Name:</span>
        <span class="property-value">{propertiesFile.name}</span>
      </div>
      <div class="property-row">
        <span class="property-label">Type:</span>
        <span class="property-value">{propertiesFile.type === 'folder' ? 'Folder' : `${propertiesFile.format?.toUpperCase() || 'Unknown'} File`}</span>
      </div>
      <div class="property-row">
        <span class="property-label">Location:</span>
        <span class="property-value">{currentPath}</span>
      </div>
      <div class="property-row">
        <span class="property-label">Size:</span>
        <span class="property-value">{propertiesFile.type === 'folder' ? '--' : '1 KB'}</span>
      </div>
      <div class="property-row">
        <span class="property-label">Created:</span>
        <span class="property-value">{new Date().toLocaleDateString()}</span>
      </div>
    </div>
    <div class="properties-footer">
      <button class="button" onclick={() => showProperties = false}>Close</button>
    </div>
  </div>
</div>
{/if}

<div class="status-bar">
  <div class="status-bar-content">
    <span class="status-bar-label">{displayFiles().length} items</span>
  </div>
  <div class="status-bar-content">
    {#if selectedFiles.size > 0}
      <span class="status-bar-label">{selectedFiles.size} selected</span>
    {/if}
  </div>
</div>

<style>
  .toolbar-divider {
    width: 1px;
    height: 20px;
    background-color: rgba(var(--contrast-2-rgb), 0.2);
    margin: 0 4px;
  }

  .toolbar-button.active {
    background-color: rgba(var(--accent-rgb), 0.2);
  }

  .breadcrumb {
    display: flex;
    align-items: center;
    flex: 1;
    padding: 0 8px;
    font-size: 12px;
    overflow: hidden;
  }

  .breadcrumb-item {
    padding: 4px 8px;
    border-radius: 4px;
    white-space: nowrap;
  }

  .breadcrumb-item:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  :global(.breadcrumb-sep) {
    opacity: 0.5;
    flex-shrink: 0;
  }

  .search-box {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    border-radius: 4px;
  }

  .search-input {
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-color);
    font-size: 12px;
    width: 120px;
  }

  .search-close {
    padding: 2px;
    border-radius: 4px;
    opacity: 0.6;
  }

  .search-close:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.15);
    opacity: 1;
  }

  .action-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    background-color: rgba(var(--accent-rgb), 0.1);
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    flex-shrink: 0;
  }

  .selection-count {
    font-size: 12px;
    margin-right: 8px;
  }

  .action-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    font-size: 12px;
    border-radius: 4px;
  }

  .action-btn:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.15);
  }

  .action-btn.danger:hover {
    background-color: rgba(255, 100, 100, 0.2);
    color: #ff6464;
  }

  .files-container {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  .files-container.grid {
    display: flex;
    flex-flow: row wrap;
    align-content: flex-start;
  }

  .files-container.list {
    display: flex;
    flex-direction: column;
  }

  .files-container.list .file {
    width: 100%;
    flex-direction: row;
    padding: 4px 8px;
    margin-bottom: 2px;
    text-align: left;
  }

  .files-container.list .file-name {
    flex: 1;
    text-align: left;
  }

  .file-icon-sm {
    width: 20px;
    height: 20px;
    margin-right: 8px;
  }

  .file-type,
  .file-size {
    width: 80px;
    font-size: 11px;
    color: rgba(var(--text-color-rgb), 0.6);
  }

  .file.selected {
    background-color: rgba(var(--accent-rgb), 0.2);
    border-color: rgba(var(--accent-rgb), 0.3);
  }

  .file.cut {
    opacity: 0.5;
  }

  .rename-input {
    border: 1px solid var(--accent-color);
    background: var(--surface-color);
    color: var(--text-color);
    text-align: center;
    width: 100%;
    padding: 2px 4px;
    font-size: 12px;
    border-radius: 2px;
    outline: none;
  }

  .properties-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
  }

  .properties-dialog {
    background-color: var(--surface-color);
    border: 1px solid rgba(var(--contrast-2-rgb), 0.15);
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
    width: 300px;
    max-width: 90%;
  }

  .properties-header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
  }

  .properties-header h3 {
    flex: 1;
    margin: 0;
    font-size: 14px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .properties-icon {
    width: 32px;
    height: 32px;
  }

  .properties-close {
    padding: 4px;
    border-radius: 4px;
    opacity: 0.6;
  }

  .properties-close:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.15);
    opacity: 1;
  }

  .properties-content {
    padding: 16px;
  }

  .property-row {
    display: flex;
    margin-bottom: 8px;
    font-size: 12px;
  }

  .property-label {
    width: 80px;
    color: rgba(var(--text-color-rgb), 0.6);
  }

  .property-value {
    flex: 1;
    word-break: break-all;
  }

  .properties-footer {
    padding: 12px 16px;
    border-top: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    text-align: right;
  }

  .context-menu {
    position: fixed;
    z-index: 10001;
  }

  .context-menu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    text-align: left;
  }
</style>
