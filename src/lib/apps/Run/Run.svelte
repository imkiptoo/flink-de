<script lang="ts">
  import { windowsStore } from '$lib/stores';
  import { APP_IDS, APP_DEFINITIONS, type AppId } from '$lib/types/app';
  import { Clock, Star, Terminal, X, Play } from 'lucide-svelte';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  let appName = $state('');
  let inputEl: HTMLInputElement;
  let showSuggestions = $state(false);
  let selectedIndex = $state(-1);
  let recentApps = $state<AppId[]>([]);
  let favoriteApps = $state<Set<AppId>>(new Set());
  let commandHistory = $state<string[]>([]);
  let historyIndex = $state(-1);

  // Filter apps based on input
  const filteredApps = $derived(() => {
    if (!appName.trim()) return [];
    const query = appName.toLowerCase();
    return APP_IDS.filter(id => {
      const def = APP_DEFINITIONS[id];
      return id.toLowerCase().includes(query) ||
             def.name.toLowerCase().includes(query) ||
             (def.drawerLabel?.toLowerCase().includes(query));
    });
  });

  // Suggestions to show (recent + favorites when empty, filtered when typing)
  const suggestions = $derived(() => {
    if (appName.trim()) {
      return filteredApps();
    }
    // Show favorites first, then recent
    const favs = Array.from(favoriteApps);
    const recents = recentApps.filter(r => !favoriteApps.has(r));
    return [...favs, ...recents].slice(0, 6);
  });

  function loadFromStorage() {
    if (typeof localStorage !== 'undefined') {
      const savedRecent = localStorage.getItem('run-recent');
      if (savedRecent) {
        try {
          recentApps = JSON.parse(savedRecent);
        } catch {}
      }

      const savedFavorites = localStorage.getItem('run-favorites');
      if (savedFavorites) {
        try {
          favoriteApps = new Set(JSON.parse(savedFavorites));
        } catch {}
      }

      const savedHistory = localStorage.getItem('run-history');
      if (savedHistory) {
        try {
          commandHistory = JSON.parse(savedHistory);
        } catch {}
      }
    }
  }

  function saveToStorage() {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('run-recent', JSON.stringify(recentApps));
      localStorage.setItem('run-favorites', JSON.stringify(Array.from(favoriteApps)));
      localStorage.setItem('run-history', JSON.stringify(commandHistory));
    }
  }

  function runApp(appId: AppId) {
    // Add to history
    if (appName.trim() && !commandHistory.includes(appName.trim())) {
      commandHistory = [appName.trim(), ...commandHistory].slice(0, 20);
    }

    // Add to recent
    recentApps = [appId, ...recentApps.filter(r => r !== appId)].slice(0, 10);
    saveToStorage();

    windowsStore.openWindow(appId);
    windowsStore.closeWindow('run');
    appName = '';
  }

  function handleSubmit(e: Event) {
    e.preventDefault();

    const query = appName.trim().toLowerCase();
    if (!query) return;

    // Check if it's a valid app ID
    if (APP_IDS.includes(query as AppId)) {
      runApp(query as AppId);
      return;
    }

    // Check by name or drawer label
    const match = APP_IDS.find(id => {
      const def = APP_DEFINITIONS[id];
      return def.name.toLowerCase() === query ||
             def.drawerLabel?.toLowerCase() === query ||
             id === query;
    });

    if (match) {
      runApp(match);
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    const suggestionsArray = suggestions();

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!showSuggestions) {
        showSuggestions = true;
      }
      selectedIndex = Math.min(selectedIndex + 1, suggestionsArray.length - 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (selectedIndex > 0) {
        selectedIndex--;
      } else if (selectedIndex === 0) {
        selectedIndex = -1;
      } else {
        // Navigate command history
        if (historyIndex < commandHistory.length - 1) {
          historyIndex++;
          appName = commandHistory[historyIndex];
        }
      }
    } else if (e.key === 'Enter') {
      if (selectedIndex >= 0 && selectedIndex < suggestionsArray.length) {
        e.preventDefault();
        runApp(suggestionsArray[selectedIndex]);
      } else {
        handleSubmit(e);
      }
    } else if (e.key === 'Escape') {
      if (showSuggestions) {
        showSuggestions = false;
        selectedIndex = -1;
      } else {
        windowsStore.closeWindow('run');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (suggestionsArray.length > 0) {
        appName = suggestionsArray[0];
      }
    }
  }

  function toggleFavorite(appId: AppId, e: Event) {
    e.stopPropagation();
    if (favoriteApps.has(appId)) {
      favoriteApps.delete(appId);
      favoriteApps = new Set(favoriteApps);
    } else {
      favoriteApps = new Set(favoriteApps.add(appId));
    }
    saveToStorage();
  }

  function clearRecent() {
    recentApps = [];
    saveToStorage();
  }

  function handleInput() {
    showSuggestions = true;
    selectedIndex = -1;
    historyIndex = -1;
  }

  onMount(() => {
    loadFromStorage();
    inputEl?.focus();
  });
</script>

<div class="run-container">
  <div class="run-header">
    <Terminal size={20} />
    <span>Run a program</span>
  </div>

  <div class="run-input-row">
    <input
      bind:this={inputEl}
      type="text"
      class="input-box run-input"
      placeholder="Type app name..."
      bind:value={appName}
      oninput={handleInput}
      onkeydown={handleKeyDown}
      onfocus={() => showSuggestions = true}
      autocomplete="off"
    />
    <button
      class="run-btn"
      onclick={handleSubmit}
      disabled={!appName.trim()}
      title="Run"
    >
      <Play size={14} />
    </button>
  </div>

  {#if showSuggestions && suggestions().length > 0}
    <div class="suggestions">
      {#if !appName.trim() && (favoriteApps.size > 0 || recentApps.length > 0)}
        <div class="suggestions-header">
          <span>{favoriteApps.size > 0 ? 'Favorites & Recent' : 'Recent'}</span>
          {#if recentApps.length > 0}
            <button class="clear-btn" onclick={clearRecent} title="Clear recent">
              <X size={12} />
            </button>
          {/if}
        </div>
      {/if}
      {#each suggestions() as appId, i}
        {@const def = APP_DEFINITIONS[appId]}
        <div
          class="suggestion-item"
          class:selected={i === selectedIndex}
          onclick={() => runApp(appId)}
          onmouseenter={() => selectedIndex = i}
          onkeydown={(e) => e.key === 'Enter' && runApp(appId)}
          role="option"
          tabindex="-1"
        >
          <img class="suggestion-icon" src={def.icon} alt="" />
          <div class="suggestion-info">
            <span class="suggestion-name">{def.drawerLabel || def.name}</span>
            <span class="suggestion-id">{appId}</span>
          </div>
          <button
            class="favorite-btn"
            class:is-favorite={favoriteApps.has(appId)}
            onclick={(e) => toggleFavorite(appId, e)}
            title={favoriteApps.has(appId) ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star size={12} fill={favoriteApps.has(appId) ? 'currentColor' : 'none'} />
          </button>
        </div>
      {/each}
    </div>
  {/if}

  <div class="run-footer">
    <span class="hint">Press Enter to run, Tab to autocomplete</span>
  </div>
</div>

<style>
  .run-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 12px;
  }

  .run-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    font-weight: 500;
    color: var(--text-primary);
  }

  .run-input-row {
    display: flex;
    gap: 8px;
  }

  .run-input {
    flex: 1;
  }

  .run-btn {
    padding: 0 12px;
    background: rgb(var(--accent));
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .run-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .run-btn:hover:not(:disabled) {
    filter: brightness(1.1);
  }

  .suggestions {
    margin-top: 8px;
    background: var(--bg-secondary);
    border: 1px solid var(--border-color, rgba(255,255,255,0.1));
    border-radius: 4px;
    max-height: 200px;
    overflow-y: auto;
  }

  .suggestions-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 10px;
    font-size: 11px;
    color: var(--text-secondary);
    border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  .clear-btn {
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 2px;
    display: flex;
  }

  .clear-btn:hover {
    color: var(--text-primary);
  }

  .suggestion-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 8px 10px;
    background: none;
    border: none;
    color: var(--text-primary);
    cursor: pointer;
    text-align: left;
  }

  .suggestion-item:hover,
  .suggestion-item.selected {
    background: var(--bg-hover, rgba(255,255,255,0.1));
  }

  .suggestion-icon {
    width: 24px;
    height: 24px;
    object-fit: contain;
  }

  .suggestion-info {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .suggestion-name {
    font-size: 13px;
  }

  .suggestion-id {
    font-size: 11px;
    color: var(--text-secondary);
    font-family: monospace;
  }

  .favorite-btn {
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 4px;
    opacity: 0;
    transition: opacity 0.2s;
  }

  .suggestion-item:hover .favorite-btn,
  .favorite-btn.is-favorite {
    opacity: 1;
  }

  .favorite-btn.is-favorite {
    color: #f1c40f;
  }

  .run-footer {
    margin-top: auto;
    padding-top: 8px;
  }

  .hint {
    font-size: 11px;
    color: var(--text-secondary);
  }
</style>
