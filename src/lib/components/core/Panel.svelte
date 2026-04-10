<script lang="ts">
  import { Menu, Wifi, Volume2, Sun, Coffee, Bell, Monitor } from 'lucide-svelte';
  import { windowsStore } from '$lib/stores';
  import AppDrawer from './AppDrawer.svelte';
  import SystemTray from '../system/SystemTray.svelte';
  import Clock from '../system/Clock.svelte';
  import { dndzone } from 'svelte-dnd-action';

  let showDrawer = $state(false);
  let showWifi = $state(false);
  let showSound = $state(false);
  let showBrightness = $state(false);
  let animatingIcons = $state<Set<string>>(new Set());

  let panelItems = $derived(windowsStore.panelTiles.map((tile, index) => ({
    ...tile,
    id: `${tile.appId}-${index}`
  })));

  function animateIcon(appId: string) {
    animatingIcons.add(appId);
    animatingIcons = new Set(animatingIcons);
    setTimeout(() => {
      animatingIcons.delete(appId);
      animatingIcons = new Set(animatingIcons);
    }, 500);
  }

  function handleTileClick(appId: string) {
    const win = windowsStore.getWindow(appId);

    if (!win) {
      // Not open, open it
      windowsStore.openWindow(appId as any);
      animateIcon(appId);
    } else if (win.isMinimized) {
      // Minimized, restore it
      windowsStore.restoreWindow(appId);
    } else if (win.isFocused) {
      // Focused, minimize it
      windowsStore.minimizeWindow(appId);
    } else {
      // Not focused, focus it
      windowsStore.focusWindow(appId);
    }

    showDrawer = false;
  }

  function handleDndConsider(e: CustomEvent) {
    // Handle drag preview
  }

  function handleDndFinalize(e: CustomEvent) {
    // Handle reorder
  }

  function handleShowDesktop() {
    windowsStore.windows.forEach(w => {
      if (!w.isMinimized) {
        windowsStore.minimizeWindow(w.appId);
      }
    });
  }
</script>

<div class="panel">
  <div class="panel-icons">
    <!-- App Drawer Button -->
    <button
      class="app-drawer"
      onclick={() => showDrawer = !showDrawer}
      title="Open the app drawer"
    >
      <Menu size={24} />
    </button>

    <!-- App Tiles -->
    <div
      class="panel-tiles"
      style="display: flex; align-items: center;"
      use:dndzone={{ items: panelItems, flipDurationMs: 200, dropTargetStyle: {} }}
      onconsider={handleDndConsider}
      onfinalize={handleDndFinalize}
    >
      {#each panelItems as tile (tile.id)}
        <button
          class="app-tile"
          class:opened={tile.opened}
          class:active={tile.active}
          class:minimized={tile.minimized}
          onclick={() => handleTileClick(tile.appId)}
          title={tile.title}
        >
          <img
            class="app-icon"
            class:icon-animate={animatingIcons.has(tile.appId)}
            src={tile.icon}
            alt={tile.title}
          />
          {#if tile.opened}
            <div class="active-ind"></div>
          {/if}
        </button>
      {/each}
    </div>
  </div>

  <div class="panel-right">
    <SystemTray
      bind:showWifi
      bind:showSound
      bind:showBrightness
    />

    <Clock />

    <button
      class="panel-tray-item show-desktop"
      onclick={handleShowDesktop}
      title="Show desktop"
    >
      <Monitor size={16} />
    </button>
  </div>
</div>

{#if showDrawer}
  <AppDrawer onClose={() => showDrawer = false} onAppClick={handleTileClick} />
{/if}
