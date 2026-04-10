<script lang="ts">
  import { windowsStore, settingsStore } from '$lib/stores';
  import ContextMenu from './ContextMenu.svelte';
  import type { Snippet } from 'svelte';

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();

  let contextMenu = $state<{ x: number; y: number } | null>(null);

  function handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    contextMenu = { x: e.clientX, y: e.clientY };
  }

  function handleCloseContextMenu() {
    contextMenu = null;
  }

  function handleNewFolder() {
    // Will be implemented with filesystem
    handleCloseContextMenu();
  }

  function handleNewFile() {
    windowsStore.openWindow('ed');
    handleCloseContextMenu();
  }

  function handleNewLink() {
    // Will be implemented
    handleCloseContextMenu();
  }

  function handleRefresh() {
    location.reload();
    handleCloseContextMenu();
  }

  function handleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
    handleCloseContextMenu();
  }

  function handleOpenTerminal() {
    windowsStore.openWindow('term');
    handleCloseContextMenu();
  }

  function handleSettings() {
    windowsStore.openWindow('settings');
    handleCloseContextMenu();
  }

  function handleAppearance() {
    windowsStore.openWindow('settings');
    handleCloseContextMenu();
  }

  // Desktop icons - matching original exactly
  const desktopIcons = [
    { name: 'README.md', icon: '/assets/icons/default/mimetypes/markdown.svg', file: 'README.md' },
    { name: 'COMMANDS.md', icon: '/assets/icons/default/mimetypes/markdown.svg', file: 'COMMANDS.md' },
    { name: 'MOCHA.md', icon: '/assets/icons/default/mimetypes/markdown.svg', file: 'MOCHA.md' },
    { name: 'CHANGELOG.md', icon: '/assets/icons/default/mimetypes/markdown.svg', file: 'CHANGELOG.md' }
  ];

  function openFile(file: string) {
    // Open in Text Editor
    windowsStore.openWindow('ed');
  }
</script>

<div
  class="desktop"
  oncontextmenu={handleContextMenu}
  role="application"
  aria-label="Desktop"
>
  <div class="desktop-icons">
    {#each desktopIcons as item}
      <button class="file" data-file={item.file} ondblclick={() => openFile(item.file)}>
        <img class="file-icon" src={item.icon} alt="" />
        <span class="file-name">{item.name}</span>
      </button>
    {/each}
  </div>

  {@render children()}

  {#if contextMenu}
    <ContextMenu
      x={contextMenu.x}
      y={contextMenu.y}
      onClose={handleCloseContextMenu}
    >
      <button class="context-menu-item" onclick={handleRefresh}>Refresh</button>
      <button class="context-menu-item" onclick={handleFullscreen}>Enter fullscreen</button>
      <hr class="context-menu-divider" />
      <button class="context-menu-item" onclick={handleNewFolder}>New folder</button>
      <button class="context-menu-item" onclick={handleNewFile}>New file</button>
      <button class="context-menu-item" onclick={handleNewLink}>New link</button>
      <hr class="context-menu-divider" />
      <button class="context-menu-item" onclick={handleOpenTerminal}>Open terminal here</button>
      <hr class="context-menu-divider" />
      <button class="context-menu-item" onclick={handleAppearance}>Customize appearance</button>
      <button class="context-menu-item" onclick={handleSettings}>Settings</button>
    </ContextMenu>
  {/if}
</div>
