<script lang="ts">
  let time = $state('');

  $effect(() => {
    function updateTime() {
      const now = new Date();
      const month = now.toLocaleString('default', { month: 'long' });
      const day = now.getDate();
      const hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      time = `${month} ${day} ${hours}:${minutes}`;
    }

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  });
</script>

<span class="clock">{time}</span>

<style>
  .clock {
    font-size: 14px;
    font-weight: 500;
    user-select: none;
  }
</style>
