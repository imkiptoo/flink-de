<script lang="ts">
  import { filesystemStore, windowsStore } from '$lib/stores';
  import { Search, Star, Grid, List, Clock, Gamepad2, Maximize2, Info, X } from 'lucide-svelte';
  import type { GameItem } from '$lib/types/filesystem';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  let games = $state<GameItem[]>([]);
  let searchQuery = $state('');
  let viewMode = $state<'grid' | 'list'>('grid');
  let activeCategory = $state<'all' | 'favorites' | 'recent'>('all');
  let favorites = $state<Set<string>>(new Set());
  let recentlyPlayed = $state<string[]>([]);
  let selectedGame = $state<GameItem | null>(null);
  let showInfo = $state(false);

  // Category mapping based on common game types
  const getCategory = (game: GameItem): string => {
    const name = game.name.toLowerCase();
    if (name.includes('puzzle') || name.includes('2048') || name.includes('sudoku') || name.includes('minesweeper')) return 'Puzzle';
    if (name.includes('tetris') || name.includes('snake') || name.includes('breakout') || name.includes('pong')) return 'Arcade';
    if (name.includes('chess') || name.includes('checkers') || name.includes('card')) return 'Board';
    if (name.includes('racing') || name.includes('car') || name.includes('drive')) return 'Racing';
    if (name.includes('shooter') || name.includes('space') || name.includes('invaders')) return 'Action';
    return 'Other';
  };

  const filteredGames = $derived(() => {
    let result = [...games];

    // Filter by category
    if (activeCategory === 'favorites') {
      result = result.filter(g => favorites.has(g.name));
    } else if (activeCategory === 'recent') {
      result = result.filter(g => recentlyPlayed.includes(g.name));
      // Sort by recency
      result.sort((a, b) => recentlyPlayed.indexOf(a.name) - recentlyPlayed.indexOf(b.name));
    }

    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(g =>
        g.name.toLowerCase().includes(query) ||
        getCategory(g).toLowerCase().includes(query)
      );
    }

    return result;
  });

  const categories = $derived(() => {
    const cats = new Set<string>();
    games.forEach(g => cats.add(getCategory(g)));
    return Array.from(cats).sort();
  });

  $effect(() => {
    loadGames();
    loadFromLocalStorage();
  });

  async function loadGames() {
    await filesystemStore.loadGames();
    games = filesystemStore.games?.games ?? [];
  }

  function loadFromLocalStorage() {
    if (typeof localStorage !== 'undefined') {
      const savedFavorites = localStorage.getItem('games-favorites');
      if (savedFavorites) {
        try {
          favorites = new Set(JSON.parse(savedFavorites));
        } catch {}
      }

      const savedRecent = localStorage.getItem('games-recent');
      if (savedRecent) {
        try {
          recentlyPlayed = JSON.parse(savedRecent);
        } catch {}
      }
    }
  }

  function saveToLocalStorage() {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('games-favorites', JSON.stringify(Array.from(favorites)));
      localStorage.setItem('games-recent', JSON.stringify(recentlyPlayed));
    }
  }

  function toggleFavorite(game: GameItem, e: Event) {
    e.stopPropagation();
    if (favorites.has(game.name)) {
      favorites.delete(game.name);
      favorites = new Set(favorites);
    } else {
      favorites = new Set(favorites.add(game.name));
    }
    saveToLocalStorage();
  }

  function openGame(game: GameItem, fullscreen = false) {
    // Track recently played
    recentlyPlayed = [game.name, ...recentlyPlayed.filter(n => n !== game.name)].slice(0, 10);
    saveToLocalStorage();

    const width = fullscreen ? window.innerWidth - 100 : parseInt(game.width);
    const height = fullscreen ? window.innerHeight - 150 : parseInt(game.height);

    windowsStore.openExternalWindow(
      game.name,
      game.icon,
      game.link,
      width,
      height
    );
  }

  function showGameInfo(game: GameItem, e: Event) {
    e.stopPropagation();
    selectedGame = game;
    showInfo = true;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && showInfo) {
      showInfo = false;
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="games-container">
  <!-- Toolbar -->
  <div class="games-toolbar">
    <div class="search-box">
      <Search size={14} class="search-icon" />
      <input
        type="text"
        class="input-box"
        placeholder="Search games..."
        bind:value={searchQuery}
      />
    </div>

    <div class="toolbar-tabs">
      <button
        class="tab-btn"
        class:active={activeCategory === 'all'}
        onclick={() => activeCategory = 'all'}
      >
        <Gamepad2 size={14} />
        All
      </button>
      <button
        class="tab-btn"
        class:active={activeCategory === 'favorites'}
        onclick={() => activeCategory = 'favorites'}
      >
        <Star size={14} />
        Favorites ({favorites.size})
      </button>
      <button
        class="tab-btn"
        class:active={activeCategory === 'recent'}
        onclick={() => activeCategory = 'recent'}
      >
        <Clock size={14} />
        Recent
      </button>
    </div>

    <div class="view-toggle">
      <button
        class="view-btn"
        class:active={viewMode === 'grid'}
        onclick={() => viewMode = 'grid'}
        title="Grid view"
      >
        <Grid size={16} />
      </button>
      <button
        class="view-btn"
        class:active={viewMode === 'list'}
        onclick={() => viewMode = 'list'}
        title="List view"
      >
        <List size={16} />
      </button>
    </div>
  </div>

  <!-- Games list -->
  <div class="games-content" class:list-view={viewMode === 'list'}>
    {#if filteredGames().length === 0}
      <div class="empty-state">
        {#if activeCategory === 'favorites'}
          <Star size={48} />
          <p>No favorite games yet</p>
          <span>Click the star icon on any game to add it to favorites</span>
        {:else if activeCategory === 'recent'}
          <Clock size={48} />
          <p>No recently played games</p>
          <span>Games you play will appear here</span>
        {:else}
          <Gamepad2 size={48} />
          <p>No games found</p>
          <span>Try a different search term</span>
        {/if}
      </div>
    {:else}
      {#each filteredGames() as game}
        <div
          class="game-card"
          ondblclick={() => openGame(game)}
          onclick={() => selectedGame = game}
          role="button"
          tabindex="0"
          onkeydown={(e) => e.key === 'Enter' && openGame(game)}
        >
          <div class="game-icon-wrapper">
            <img
              class="game-icon"
              src={game.icon}
              alt=""
              onerror={(e) => (e.target as HTMLImageElement).src = '/assets/icons/default/apps/applications-games.svg'}
            />
            <button
              class="favorite-btn"
              class:is-favorite={favorites.has(game.name)}
              onclick={(e) => toggleFavorite(game, e)}
              title={favorites.has(game.name) ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Star size={14} fill={favorites.has(game.name) ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div class="game-info">
            <span class="game-name">{game.name}</span>
            <span class="game-category">{getCategory(game)}</span>
          </div>
          <div class="game-actions">
            <button
              class="action-btn"
              onclick={(e) => showGameInfo(game, e)}
              title="Game info"
            >
              <Info size={14} />
            </button>
            <button
              class="action-btn"
              onclick={(e) => { e.stopPropagation(); openGame(game, true); }}
              title="Open fullscreen"
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </div>
      {/each}
    {/if}
  </div>

  <!-- Stats bar -->
  <div class="status-bar">
    <span>{filteredGames().length} game{filteredGames().length !== 1 ? 's' : ''}</span>
    <span>Double-click to play</span>
  </div>
</div>

<!-- Game Info Modal -->
{#if showInfo && selectedGame}
  <div class="info-overlay" onclick={() => showInfo = false} role="dialog">
    <div class="info-modal" onclick={(e) => e.stopPropagation()}>
      <button class="close-btn" onclick={() => showInfo = false}>
        <X size={18} />
      </button>
      <div class="info-header">
        <img
          class="info-icon"
          src={selectedGame.icon}
          alt=""
          onerror={(e) => (e.target as HTMLImageElement).src = '/assets/icons/default/apps/applications-games.svg'}
        />
        <div class="info-title">
          <h2>{selectedGame.name}</h2>
          <span class="info-category">{getCategory(selectedGame)}</span>
        </div>
      </div>
      <div class="info-details">
        <div class="detail-row">
          <span class="detail-label">Window Size</span>
          <span class="detail-value">{selectedGame.width} x {selectedGame.height}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Favorite</span>
          <span class="detail-value">{favorites.has(selectedGame.name) ? 'Yes' : 'No'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Recently Played</span>
          <span class="detail-value">{recentlyPlayed.includes(selectedGame.name) ? 'Yes' : 'No'}</span>
        </div>
      </div>
      <div class="info-actions">
        <button class="button" onclick={() => { openGame(selectedGame!); showInfo = false; }}>
          <Gamepad2 size={14} />
          Play
        </button>
        <button class="button" onclick={() => { openGame(selectedGame!, true); showInfo = false; }}>
          <Maximize2 size={14} />
          Play Fullscreen
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .games-container {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .games-toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    background: var(--bg-secondary);
    border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
    flex-wrap: wrap;
  }

  .search-box {
    position: relative;
    flex: 1;
    min-width: 150px;
  }

  .search-box :global(.search-icon) {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--text-secondary);
  }

  .search-box .input-box {
    width: 100%;
    padding-left: 30px;
  }

  .toolbar-tabs {
    display: flex;
    gap: 4px;
  }

  .tab-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    font-size: 12px;
    background: none;
    border: none;
    color: var(--text-secondary);
    border-radius: 4px;
    cursor: pointer;
  }

  .tab-btn:hover {
    background: var(--bg-hover, rgba(255,255,255,0.1));
  }

  .tab-btn.active {
    background: rgb(var(--accent));
    color: white;
  }

  .view-toggle {
    display: flex;
    gap: 2px;
    background: var(--bg-tertiary, rgba(0,0,0,0.2));
    border-radius: 4px;
    padding: 2px;
  }

  .view-btn {
    padding: 4px 8px;
    background: none;
    border: none;
    color: var(--text-secondary);
    border-radius: 3px;
    cursor: pointer;
  }

  .view-btn:hover {
    color: var(--text-primary);
  }

  .view-btn.active {
    background: var(--bg-secondary);
    color: var(--text-primary);
  }

  .games-content {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 12px;
    align-content: start;
  }

  .games-content.list-view {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .game-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 12px;
    background: var(--bg-secondary);
    border-radius: 8px;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
  }

  .game-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }

  .list-view .game-card {
    flex-direction: row;
    padding: 8px 12px;
  }

  .game-icon-wrapper {
    position: relative;
    width: 64px;
    height: 64px;
  }

  .list-view .game-icon-wrapper {
    width: 40px;
    height: 40px;
  }

  .game-icon {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .favorite-btn {
    position: absolute;
    top: -4px;
    right: -4px;
    width: 24px;
    height: 24px;
    background: var(--bg-primary);
    border: none;
    border-radius: 50%;
    color: var(--text-secondary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.2s;
  }

  .game-card:hover .favorite-btn,
  .favorite-btn.is-favorite {
    opacity: 1;
  }

  .favorite-btn.is-favorite {
    color: #f1c40f;
  }

  .game-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 8px;
    text-align: center;
  }

  .list-view .game-info {
    flex: 1;
    align-items: flex-start;
    margin-top: 0;
    margin-left: 12px;
    text-align: left;
  }

  .game-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .game-category {
    font-size: 11px;
    color: var(--text-secondary);
    margin-top: 2px;
  }

  .game-actions {
    display: none;
    gap: 4px;
    margin-top: 8px;
  }

  .list-view .game-actions {
    display: flex;
    margin-top: 0;
  }

  .game-card:hover .game-actions {
    display: flex;
  }

  .action-btn {
    padding: 4px 8px;
    background: var(--bg-tertiary, rgba(0,0,0,0.2));
    border: none;
    border-radius: 4px;
    color: var(--text-secondary);
    cursor: pointer;
  }

  .action-btn:hover {
    background: rgb(var(--accent));
    color: white;
  }

  .empty-state {
    grid-column: 1 / -1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 48px;
    color: var(--text-secondary);
    text-align: center;
  }

  .empty-state p {
    margin: 16px 0 4px;
    font-size: 16px;
    color: var(--text-primary);
  }

  .empty-state span {
    font-size: 13px;
  }

  .status-bar {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    background: var(--bg-secondary);
    border-top: 1px solid var(--border-color, rgba(255,255,255,0.1));
    font-size: 11px;
    color: var(--text-secondary);
  }

  /* Info Modal */
  .info-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .info-modal {
    background: var(--bg-primary);
    border-radius: 12px;
    padding: 24px;
    width: 320px;
    max-width: 90%;
    position: relative;
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
  }

  .close-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
  }

  .close-btn:hover {
    color: var(--text-primary);
  }

  .info-header {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 20px;
  }

  .info-icon {
    width: 64px;
    height: 64px;
    object-fit: contain;
  }

  .info-title h2 {
    margin: 0;
    font-size: 18px;
  }

  .info-category {
    font-size: 12px;
    color: var(--text-secondary);
  }

  .info-details {
    margin-bottom: 20px;
  }

  .detail-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  .detail-label {
    color: var(--text-secondary);
    font-size: 13px;
  }

  .detail-value {
    font-size: 13px;
  }

  .info-actions {
    display: flex;
    gap: 8px;
  }

  .info-actions .button {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
</style>
