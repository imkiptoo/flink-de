<script lang="ts">
  import { Wifi, Volume2, Sun, Coffee, Bell } from 'lucide-svelte';
  import { clickOutside } from '$lib/actions/clickOutside';

  interface Props {
    showWifi: boolean;
    showSound: boolean;
    showBrightness: boolean;
  }

  let { showWifi = $bindable(), showSound = $bindable(), showBrightness = $bindable() }: Props = $props();

  let volume = $state(75);
  let brightness = $state(100);

  function handleBrightnessChange(e: Event) {
    const value = (e.target as HTMLInputElement).valueAsNumber;
    brightness = value;
    document.body.style.filter = `brightness(${value}%)`;
  }
</script>

<div class="panel-tray">
  <!-- Wi-Fi -->
  <button
    class="panel-tray-item"
    onclick={() => { showWifi = !showWifi; showSound = false; showBrightness = false; }}
    title="Wi-Fi"
  >
    <Wifi size={16} />
  </button>

  <!-- Sound -->
  <button
    class="panel-tray-item"
    onclick={() => { showSound = !showSound; showWifi = false; showBrightness = false; }}
    title="Sound"
  >
    <Volume2 size={16} />
  </button>

  <!-- Brightness -->
  <button
    class="panel-tray-item"
    onclick={() => { showBrightness = !showBrightness; showWifi = false; showSound = false; }}
    title="Brightness"
  >
    <Sun size={16} />
  </button>

  <!-- Coffee -->
  <div class="panel-tray-item" title="flink-de">
    <Coffee size={16} />
  </div>

  <!-- Notifications -->
  <div class="panel-tray-item" title="Notifications">
    <Bell size={16} />
  </div>
</div>

<!-- Wi-Fi Popover -->
{#if showWifi}
  <div
    class="popover"
    id="wifi"
    use:clickOutside={{ callback: () => showWifi = false, exclude: ['.panel-tray-item'] }}
  >
    <div class="wifi-item">
      <Wifi size={16} class="wifi-icon" />
      <span>flink-de Network</span>
    </div>
    <div class="wifi-item">
      <Wifi size={16} class="wifi-icon" />
      <span>Guest Network</span>
    </div>
    <div class="wifi-item">
      <Wifi size={16} class="wifi-icon" />
      <span>Hidden Network</span>
    </div>
  </div>
{/if}

<!-- Sound Popover -->
{#if showSound}
  <div
    class="popover"
    id="sound"
    use:clickOutside={{ callback: () => showSound = false, exclude: ['.panel-tray-item'] }}
  >
    <div class="volume-icon">
      <Volume2 size={16} />
    </div>
    <input
      type="range"
      class="volume-range"
      min="0"
      max="100"
      bind:value={volume}
    />
    <span class="volume-ind">{volume}</span>
  </div>
{/if}

<!-- Brightness Popover -->
{#if showBrightness}
  <div
    class="popover"
    id="brightness"
    use:clickOutside={{ callback: () => showBrightness = false, exclude: ['.panel-tray-item'] }}
  >
    <div class="brightness-icon">
      <Sun size={16} />
    </div>
    <input
      type="range"
      class="brightness-range"
      min="50"
      max="150"
      value={brightness}
      oninput={handleBrightnessChange}
    />
  </div>
{/if}
