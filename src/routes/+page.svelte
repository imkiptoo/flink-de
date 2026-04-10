<script lang="ts">
  import { onMount } from 'svelte';
  import LoginScreen from '$lib/components/system/LoginScreen.svelte';
  import Desktop from '$lib/components/core/Desktop.svelte';
  import WindowManager from '$lib/components/core/WindowManager.svelte';
  import Panel from '$lib/components/core/Panel.svelte';
  import { windowsStore, settingsStore, filesystemStore } from '$lib/stores';

  let isLoggedIn = $state(false);
  let showEnvironment = $state(false);

  onMount(async () => {
    // Preload data
    await Promise.all([
      filesystemStore.loadFiles(),
      filesystemStore.loadGames(),
      filesystemStore.loadLinks()
    ]);
  });

  function handleLogin() {
    isLoggedIn = true;

    // Animate panel and desktop
    setTimeout(() => {
      showEnvironment = true;

      // Show intro on first visit
      if (!settingsStore.settings.visited) {
        setTimeout(() => {
          windowsStore.openWindow('intro');
          settingsStore.setVisited();
        }, 500);
      }
    }, 100);
  }
</script>

{#if !isLoggedIn}
  <LoginScreen onLogin={handleLogin} />
{/if}

<div class="environment" class:visible={showEnvironment} style:display={isLoggedIn ? 'block' : 'none'}>
  <Desktop>
    <WindowManager />
  </Desktop>

  <Panel />
</div>

<!-- Overlay for drag/resize operations -->
<div class="overlay"></div>

<style>
  .environment {
    opacity: 0;
  }

  .environment.visible {
    animation: fadeIn 0.4s forwards;
    animation-delay: 0.4s;
  }

  .environment.visible :global(.panel) {
    animation: slideUp 0.4s forwards;
    animation-delay: 0.4s;
    bottom: -48px;
  }

  @keyframes fadeIn {
    to {
      opacity: 1;
    }
  }

  @keyframes slideUp {
    to {
      bottom: 0;
    }
  }
</style>
