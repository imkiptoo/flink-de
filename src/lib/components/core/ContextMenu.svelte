<script lang="ts">
  import { clickOutside } from '$lib/actions/clickOutside';
  import type { Snippet } from 'svelte';

  interface Props {
    x: number;
    y: number;
    onClose: () => void;
    children: Snippet;
  }

  let { x, y, onClose, children }: Props = $props();

  // Adjust position to keep menu within viewport
  let adjustedX = $derived(Math.min(x, (typeof window !== 'undefined' ? window.innerWidth : 800) - 180));
  let adjustedY = $derived(Math.min(y, (typeof window !== 'undefined' ? window.innerHeight : 600) - 200));
</script>

<div
  class="context-menu"
  style:left="{adjustedX}px"
  style:top="{adjustedY}px"
  use:clickOutside={{ callback: onClose }}
  role="menu"
>
  {@render children()}
</div>
