<script lang="ts">
  import { ArrowRight, Power, Maximize } from 'lucide-svelte';
  import { settingsStore } from '$lib/stores';

  interface Props {
    onLogin: () => void;
  }

  let { onLogin }: Props = $props();

  let password = $state('');
  let currentTime = $state('');

  $effect(() => {
    function updateTime() {
      const now = new Date();
      const month = now.toLocaleString('default', { month: 'long' });
      const day = now.getDate();
      const hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      currentTime = `${month} ${day} ${hours}:${minutes}`;
    }

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  });

  function handleSubmit(e: Event) {
    e.preventDefault();
    password = '';
    onLogin();
  }

  function handleFullscreen() {
    document.documentElement.requestFullscreen();
  }

  function handlePowerOff() {
    // Fake power off effect
    document.body.style.opacity = '0';
    setTimeout(() => {
      document.body.style.opacity = '1';
    }, 2000);
  }
</script>

<div class="login">
  <div class="login-avatar-circle">
    <img class="login-avatar" src={settingsStore.settings.userAvatar || '/assets/icons/default/actions/user.svg'} alt="Avatar" />
  </div>

  <div class="login-name">{settingsStore.settings.userName}</div>

  <form class="login-form" onsubmit={handleSubmit}>
    <input
      type="password"
      class="login-password"
      placeholder="Password"
      bind:value={password}
      autocomplete="off"
    />
    <button type="submit" class="login-button">
      <ArrowRight size={16} />
    </button>
  </form>

  <div class="power-options">
    <button class="user-options-button" onclick={handleFullscreen} title="Fullscreen">
      <Maximize size={16} />
    </button>
    <button class="user-options-button" onclick={handlePowerOff} title="Power Off" style="margin-left: 8px;">
      <Power size={16} />
    </button>
  </div>

  <div class="login-label login-system">flink-de 2025.5.1 Dev</div>
  <div class="login-label login-time">{currentTime}</div>
</div>
