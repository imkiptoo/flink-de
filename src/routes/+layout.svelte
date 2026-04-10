<script lang="ts">
  import '../app.css';
  import { settingsStore } from '$lib/stores';
  import { onMount } from 'svelte';

  let { children } = $props();
  let mounted = $state(false);

  onMount(() => {
    settingsStore.loadFromLocalStorage();

    // Set default wallpaper if none set
    if (!settingsStore.settings.bgImage) {
      settingsStore.setBackground("url('/assets/wallpapers/MilkyWay.png')");
    }

    mounted = true;
  });

  // Apply theme class to html element
  $effect(() => {
    if (mounted && typeof document !== 'undefined') {
      document.documentElement.classList.remove('light', 'dark');
      document.documentElement.classList.add(settingsStore.settings.theme);
    }
  });

  // Apply accent color
  $effect(() => {
    if (mounted && typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--accent-color', settingsStore.settings.accent);
      document.documentElement.style.setProperty('--accent-rgb', settingsStore.settings.accentRgb);
    }
  });

  // Apply background
  $effect(() => {
    if (mounted && typeof document !== 'undefined') {
      const bg = settingsStore.settings.bgImage;
      if (bg) {
        document.body.style.backgroundImage = bg;
        document.body.style.backgroundSize = settingsStore.settings.bgSize;
        document.body.style.backgroundPosition = settingsStore.settings.bgPos;
      }
    }
  });

  // Apply custom font
  $effect(() => {
    if (mounted && typeof document !== 'undefined') {
      if (settingsStore.settings.customFont) {
        document.body.style.fontFamily = settingsStore.settings.customFont;
      }
    }
  });
</script>

<svelte:head>
  <title>flink-de</title>
  <meta name="description" content="flink-de - A fake operating system/desktop environment simulator" />
  <link rel="icon" href="/assets/logo/icon.svg" />
  {#if settingsStore.settings.customCss}
    <link rel="stylesheet" href={settingsStore.settings.customCss} />
  {/if}
</svelte:head>

{@render children()}
