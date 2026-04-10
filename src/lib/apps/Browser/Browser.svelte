<script lang="ts">
  import {
    ArrowLeft, ArrowRight, RefreshCw, Home, Menu, X, Plus, Star, Clock,
    Bookmark, Download, ZoomIn, ZoomOut, Search, ExternalLink, Trash2
  } from 'lucide-svelte';
  import { filesystemStore, windowsStore } from '$lib/stores';
  import type { LinkItem } from '$lib/types/filesystem';

  interface Props {
    windowId: string;
  }

  interface Tab {
    id: string;
    title: string;
    url: string;
    history: string[];
    historyIndex: number;
    isLoading: boolean;
  }

  interface HistoryItem {
    url: string;
    title: string;
    visitedAt: Date;
  }

  interface BookmarkItem {
    id: string;
    name: string;
    url: string;
    icon?: string;
  }

  let { windowId }: Props = $props();

  // Tabs
  let tabs = $state<Tab[]>([{
    id: crypto.randomUUID(),
    title: 'New Tab',
    url: '',
    history: [],
    historyIndex: -1,
    isLoading: false
  }]);
  let activeTabId = $state(tabs[0].id);

  // Get active tab
  const activeTab = $derived(tabs.find(t => t.id === activeTabId) ?? tabs[0]);

  // State
  let urlInput = $state('');
  let links = $state<LinkItem[]>([]);
  let showToast = $state(true);
  let zoom = $state(100);
  let showMenu = $state(false);
  let showBookmarks = $state(false);
  let showHistory = $state(false);
  let showDownloads = $state(false);

  // History and bookmarks
  let browsingHistory = $state<HistoryItem[]>([]);
  let bookmarks = $state<BookmarkItem[]>([]);
  let downloads = $state<{ name: string; url: string; date: Date }[]>([]);

  // Search engine
  let searchEngine = $state<'google' | 'bing' | 'duckduckgo'>('google');

  const searchEngineUrls = {
    google: 'https://www.google.com/search?q=',
    bing: 'https://www.bing.com/search?q=',
    duckduckgo: 'https://duckduckgo.com/?q='
  };

  $effect(() => {
    loadLinks();
    loadBookmarks();
  });

  $effect(() => {
    urlInput = activeTab.url;
  });

  async function loadLinks() {
    await filesystemStore.loadLinks();
    links = filesystemStore.links?.links ?? [];
  }

  function loadBookmarks() {
    // Load from localStorage
    const saved = localStorage.getItem('browser_bookmarks');
    if (saved) {
      bookmarks = JSON.parse(saved);
    } else {
      // Default bookmarks from links
      bookmarks = links.map(l => ({
        id: crypto.randomUUID(),
        name: l.name,
        url: l.link,
        icon: l.icon
      }));
    }
  }

  function saveBookmarks() {
    localStorage.setItem('browser_bookmarks', JSON.stringify(bookmarks));
  }

  function createNewTab() {
    const newTab: Tab = {
      id: crypto.randomUUID(),
      title: 'New Tab',
      url: '',
      history: [],
      historyIndex: -1,
      isLoading: false
    };
    tabs = [...tabs, newTab];
    activeTabId = newTab.id;
    urlInput = '';
  }

  function closeTab(tabId: string) {
    if (tabs.length === 1) {
      // Don't close last tab, just reset it
      tabs[0] = {
        id: crypto.randomUUID(),
        title: 'New Tab',
        url: '',
        history: [],
        historyIndex: -1,
        isLoading: false
      };
      activeTabId = tabs[0].id;
    } else {
      const index = tabs.findIndex(t => t.id === tabId);
      tabs = tabs.filter(t => t.id !== tabId);
      if (activeTabId === tabId) {
        activeTabId = tabs[Math.max(0, index - 1)].id;
      }
    }
  }

  function selectTab(tabId: string) {
    activeTabId = tabId;
  }

  function navigate(inputUrl?: string) {
    const targetUrl = inputUrl ?? urlInput;
    if (!targetUrl) return;

    let finalUrl = targetUrl.trim();

    // Check if it's a search query
    if (!finalUrl.includes('.') && !finalUrl.startsWith('http')) {
      finalUrl = searchEngineUrls[searchEngine] + encodeURIComponent(finalUrl);
    } else {
      // Ensure https://
      if (!finalUrl.startsWith('https://') && !finalUrl.startsWith('http://')) {
        finalUrl = 'https://' + finalUrl;
      }
      if (finalUrl.startsWith('http://')) {
        finalUrl = 'https://' + finalUrl.substring(7);
      }
    }

    const tab = tabs.find(t => t.id === activeTabId);
    if (tab) {
      // Add to history
      tab.history = tab.history.slice(0, tab.historyIndex + 1);
      tab.history.push(finalUrl);
      tab.historyIndex = tab.history.length - 1;
      tab.url = finalUrl;
      tab.title = extractTitle(finalUrl);
      tab.isLoading = true;

      // Add to browsing history
      browsingHistory = [{
        url: finalUrl,
        title: tab.title,
        visitedAt: new Date()
      }, ...browsingHistory.slice(0, 99)];
    }

    urlInput = finalUrl;
  }

  function extractTitle(url: string): string {
    try {
      const hostname = new URL(url).hostname;
      return hostname.replace('www.', '');
    } catch {
      return url.substring(0, 30);
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      navigate();
    }
  }

  function goBack() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab && tab.historyIndex > 0) {
      tab.historyIndex--;
      tab.url = tab.history[tab.historyIndex];
      tab.title = extractTitle(tab.url);
      urlInput = tab.url;
    }
  }

  function goForward() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab && tab.historyIndex < tab.history.length - 1) {
      tab.historyIndex++;
      tab.url = tab.history[tab.historyIndex];
      tab.title = extractTitle(tab.url);
      urlInput = tab.url;
    }
  }

  function goHome() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab) {
      tab.url = '';
      tab.title = 'New Tab';
      urlInput = '';
    }
  }

  function refresh() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab && tab.url) {
      tab.isLoading = true;
      const src = tab.url;
      tab.url = '';
      setTimeout(() => {
        tab.url = src;
      }, 10);
    }
  }

  function onIframeLoad() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab) {
      tab.isLoading = false;
    }
  }

  function openLink(link: LinkItem) {
    navigate(link.link);
  }

  function addBookmark() {
    if (!activeTab.url) return;

    const exists = bookmarks.some(b => b.url === activeTab.url);
    if (!exists) {
      bookmarks = [...bookmarks, {
        id: crypto.randomUUID(),
        name: activeTab.title,
        url: activeTab.url
      }];
      saveBookmarks();
    }
  }

  function removeBookmark(id: string) {
    bookmarks = bookmarks.filter(b => b.id !== id);
    saveBookmarks();
  }

  function isBookmarked(url: string): boolean {
    return bookmarks.some(b => b.url === url);
  }

  function clearHistory() {
    browsingHistory = [];
  }

  function zoomIn() {
    zoom = Math.min(zoom + 10, 200);
  }

  function zoomOut() {
    zoom = Math.max(zoom - 10, 50);
  }

  function resetZoom() {
    zoom = 100;
  }

  function simulateDownload() {
    if (!activeTab.url) return;
    downloads = [{
      name: `page-${Date.now()}.html`,
      url: activeTab.url,
      date: new Date()
    }, ...downloads];
  }

  function closeApp() {
    windowsStore.closeWindow('web');
  }
</script>

<!-- Tab Bar -->
<div class="tab-bar">
  {#each tabs as tab}
    <div
      class="browser-tab"
      class:active={tab.id === activeTabId}
      onclick={() => selectTab(tab.id)}
      onkeydown={(e) => e.key === 'Enter' && selectTab(tab.id)}
      role="tab"
      tabindex="0"
    >
      {#if tab.isLoading}
        <RefreshCw size={12} class="tab-loading" />
      {/if}
      <span class="tab-title">{tab.title}</span>
      <button class="tab-close" onclick={(e) => { e.stopPropagation(); closeTab(tab.id); }} title="Close tab">
        <X size={12} />
      </button>
    </div>
  {/each}
  <button class="tab-add" onclick={createNewTab} title="New Tab (Ctrl+T)">
    <Plus size={14} />
  </button>
</div>

<div class="toolbar">
  <div class="toolbar-left">
    <button
      class="toolbar-button"
      onclick={goBack}
      disabled={activeTab.historyIndex <= 0}
      title="Back"
    >
      <ArrowLeft size={16} />
    </button>
    <button
      class="toolbar-button"
      onclick={goForward}
      disabled={activeTab.historyIndex >= activeTab.history.length - 1}
      title="Forward"
    >
      <ArrowRight size={16} />
    </button>
    <button class="toolbar-button" onclick={refresh} title="Refresh">
      <span class:loading={activeTab?.isLoading}>
        <RefreshCw size={16} />
      </span>
    </button>
    <button class="toolbar-button" onclick={goHome} title="Home">
      <Home size={16} />
    </button>
  </div>

  <div class="url-bar">
    <Search size={14} class="url-icon" />
    <input
      type="text"
      class="url-input"
      placeholder="Search or enter URL"
      bind:value={urlInput}
      onkeydown={handleKeyDown}
    />
    {#if activeTab.url}
      <button
        class="url-action"
        onclick={addBookmark}
        title={isBookmarked(activeTab.url) ? 'Bookmarked' : 'Add bookmark'}
      >
        <Star size={14} fill={isBookmarked(activeTab.url) ? 'currentColor' : 'none'} />
      </button>
    {/if}
  </div>

  <div class="toolbar-right">
    <button class="toolbar-button" onclick={() => showBookmarks = !showBookmarks} title="Bookmarks">
      <Bookmark size={16} />
    </button>
    <button class="toolbar-button" onclick={() => showHistory = !showHistory} title="History">
      <Clock size={16} />
    </button>
    <div class="dropdown">
      <button class="toolbar-button" onclick={() => showMenu = !showMenu} title="Menu">
        <Menu size={16} />
      </button>
      {#if showMenu}
        <div class="dropdown-content" style="right: 0; top: 40px;">
          <button class="dropdown-item" onclick={createNewTab}>
            <Plus size={14} /> New Tab
          </button>
          <hr class="dropdown-divider" />
          <button class="dropdown-item" onclick={zoomIn}>
            <ZoomIn size={14} /> Zoom In ({zoom}%)
          </button>
          <button class="dropdown-item" onclick={zoomOut}>
            <ZoomOut size={14} /> Zoom Out
          </button>
          <button class="dropdown-item" onclick={resetZoom}>
            Reset Zoom
          </button>
          <hr class="dropdown-divider" />
          <button class="dropdown-item" onclick={simulateDownload}>
            <Download size={14} /> Save Page
          </button>
          <hr class="dropdown-divider" />
          <span class="dropdown-label">Search Engine</span>
          <button class="dropdown-item" onclick={() => searchEngine = 'google'}>
            {searchEngine === 'google' ? '✓ ' : ''} Google
          </button>
          <button class="dropdown-item" onclick={() => searchEngine = 'bing'}>
            {searchEngine === 'bing' ? '✓ ' : ''} Bing
          </button>
          <button class="dropdown-item" onclick={() => searchEngine = 'duckduckgo'}>
            {searchEngine === 'duckduckgo' ? '✓ ' : ''} DuckDuckGo
          </button>
          <hr class="dropdown-divider" />
          <button class="dropdown-item" onclick={closeApp}>Exit</button>
        </div>
      {/if}
    </div>
  </div>
</div>

{#if showToast}
  <div class="toast">
    <span>Note: Most websites do not work due to Same-Origin Policy. <a href="https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy" target="_blank">Learn more</a></span>
    <button class="toast-close ml-10" onclick={() => showToast = false}>
      <X size={16} />
    </button>
  </div>
{/if}

<!-- Bookmarks Panel -->
{#if showBookmarks}
  <div class="side-panel">
    <div class="panel-header">
      <span>Bookmarks</span>
      <button class="panel-close" onclick={() => showBookmarks = false}>
        <X size={14} />
      </button>
    </div>
    <div class="panel-content">
      {#if bookmarks.length === 0}
        <div class="panel-empty">No bookmarks yet</div>
      {:else}
        {#each bookmarks as bookmark}
          <div class="panel-item">
            <button class="panel-item-link" onclick={() => { navigate(bookmark.url); showBookmarks = false; }}>
              {bookmark.name}
            </button>
            <button class="panel-item-delete" onclick={() => removeBookmark(bookmark.id)}>
              <Trash2 size={12} />
            </button>
          </div>
        {/each}
      {/if}
    </div>
  </div>
{/if}

<!-- History Panel -->
{#if showHistory}
  <div class="side-panel">
    <div class="panel-header">
      <span>History</span>
      <button class="panel-clear" onclick={clearHistory}>Clear</button>
      <button class="panel-close" onclick={() => showHistory = false}>
        <X size={14} />
      </button>
    </div>
    <div class="panel-content">
      {#if browsingHistory.length === 0}
        <div class="panel-empty">No browsing history</div>
      {:else}
        {#each browsingHistory as item}
          <button class="panel-item" onclick={() => { navigate(item.url); showHistory = false; }}>
            <span class="history-title">{item.title}</span>
            <span class="history-time">{item.visitedAt.toLocaleTimeString()}</span>
          </button>
        {/each}
      {/if}
    </div>
  </div>
{/if}

<div class="browser-content" style:--zoom="{zoom}%">
  {#if !activeTab.url}
    <div class="web-homepage">
      <h2 style="color: #fff; margin-bottom: 1em;">Welcome to Browser</h2>

      <div class="label-container">
        <label>Quick Links</label>
      </div>

      <div class="links">
        {#each links as link}
          <button class="link-card" onclick={() => openLink(link)}>
            <div class="link-card-favicon">
              <img src={link.icon} alt="" />
            </div>
            <label>{link.name}</label>
          </button>
        {/each}
      </div>

      {#if bookmarks.length > 0}
        <div class="label-container" style="margin-top: 2em;">
          <label>Bookmarks</label>
        </div>

        <div class="links">
          {#each bookmarks.slice(0, 8) as bookmark}
            <button class="link-card" onclick={() => navigate(bookmark.url)}>
              <div class="link-card-favicon">
                {#if bookmark.icon}
                  <img src={bookmark.icon} alt="" />
                {:else}
                  <Bookmark size={16} />
                {/if}
              </div>
              <label>{bookmark.name}</label>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {:else}
    <iframe
      src={activeTab.url}
      class="browser-iframe"
      title="Browser"
      sandbox="allow-forms allow-downloads allow-modals allow-same-origin allow-scripts allow-popups"
      onload={onIframeLoad}
    ></iframe>
  {/if}
</div>

<style>
  .tab-bar {
    display: flex;
    align-items: center;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    padding: 4px 4px 0;
    overflow-x: auto;
    flex-shrink: 0;
  }

  .browser-tab {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    font-size: 12px;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
    border: 1px solid transparent;
    border-bottom: none;
    border-radius: 6px 6px 0 0;
    max-width: 180px;
    min-width: 100px;
  }

  .browser-tab.active {
    background-color: var(--surface-color);
    border-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .browser-tab:not(.active):hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .tab-title {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tab-close {
    padding: 2px;
    border-radius: 4px;
    opacity: 0.5;
  }

  .tab-close:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.2);
    opacity: 1;
  }

  .tab-add {
    padding: 6px 10px;
    opacity: 0.6;
  }

  .tab-add:hover {
    opacity: 1;
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    border-radius: 4px;
  }

  :global(.tab-loading) {
    animation: spin 1s linear infinite;
  }

  :global(.loading) {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .url-bar {
    display: flex;
    align-items: center;
    flex: 1;
    margin: 0 8px;
    padding: 0 12px;
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    border: 1px solid rgba(var(--contrast-2-rgb), 0.15);
    border-radius: 20px;
  }

  .url-bar:focus-within {
    border-color: var(--accent-color);
  }

  :global(.url-icon) {
    opacity: 0.5;
    flex-shrink: 0;
  }

  .url-input {
    flex: 1;
    padding: 6px 8px;
    font-size: 13px;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-color);
  }

  .url-action {
    padding: 4px;
    border-radius: 4px;
    opacity: 0.6;
  }

  .url-action:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.15);
    opacity: 1;
  }

  .dropdown-label {
    display: block;
    font-size: 11px;
    color: rgba(var(--text-color-rgb), 0.5);
    padding: 4px 8px;
  }

  .side-panel {
    position: absolute;
    top: 0;
    right: 0;
    width: 280px;
    height: 100%;
    background-color: var(--surface-color);
    border-left: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    z-index: 100;
    display: flex;
    flex-direction: column;
  }

  .panel-header {
    display: flex;
    align-items: center;
    padding: 12px;
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    font-weight: bold;
    font-size: 13px;
  }

  .panel-header span {
    flex: 1;
  }

  .panel-close,
  .panel-clear {
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
  }

  .panel-close:hover,
  .panel-clear:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .panel-content {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
  }

  .panel-empty {
    text-align: center;
    padding: 24px;
    color: rgba(var(--text-color-rgb), 0.5);
    font-size: 12px;
  }

  .panel-item {
    display: flex;
    align-items: center;
    padding: 8px;
    border-radius: 4px;
    font-size: 12px;
    text-align: left;
    width: 100%;
  }

  .panel-item:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .panel-item-link {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: left;
  }

  .panel-item-delete {
    padding: 4px;
    border-radius: 4px;
    opacity: 0.5;
  }

  .panel-item-delete:hover {
    background-color: rgba(255, 100, 100, 0.2);
    opacity: 1;
  }

  .history-title {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .history-time {
    font-size: 10px;
    opacity: 0.5;
  }

  .browser-content {
    flex: 1;
    overflow: hidden;
    position: relative;
  }

  .browser-iframe {
    width: 100%;
    height: 100%;
    border: 0;
    background: #fff;
    transform-origin: top left;
    transform: scale(calc(var(--zoom) / 100));
    width: calc(100% * (100 / var(--zoom)));
    height: calc(100% * (100 / var(--zoom)));
  }
</style>
