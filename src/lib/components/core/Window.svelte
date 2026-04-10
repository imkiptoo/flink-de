<script lang="ts">
  import { ChevronDown, ChevronUp, X } from 'lucide-svelte';
  import { windowsStore } from '$lib/stores';
  import { draggable } from '$lib/actions/draggable';
  import { resizable } from '$lib/actions/resizable';
  import type { WindowState, ResizeDirection } from '$lib/types/window';
  import type { Snippet } from 'svelte';

  interface Props {
    window: WindowState;
    children: Snippet;
  }

  let { window: win, children }: Props = $props();

  let windowEl: HTMLElement;
  let showResizePopover = $state(false);
  let resizeTimeout: ReturnType<typeof setTimeout>;
  let animationClass = $state('window-open');
  let isAnimatingMinimize = $state(false);
  let isHidden = $state(false);
  let prevMinimized = $state(false);

  $effect(() => {
    // Remove open animation class after animation completes
    if (animationClass === 'window-open') {
      const timeout = setTimeout(() => {
        animationClass = '';
      }, 100);
      return () => clearTimeout(timeout);
    }
  });

  // Handle minimize/unminimize transitions
  $effect(() => {
    if (win.isMinimized && !prevMinimized) {
      // Window is being minimized - play animation first
      isAnimatingMinimize = true;
      animationClass = 'window-minimize';
      setTimeout(() => {
        isHidden = true;
        isAnimatingMinimize = false;
        animationClass = '';
      }, 250);
    } else if (!win.isMinimized && prevMinimized) {
      // Window is being restored - show and play animation
      isHidden = false;
      animationClass = 'window-unminimize';
      setTimeout(() => {
        animationClass = '';
      }, 250);
    }
    prevMinimized = win.isMinimized;
  });

  function handleMinimize() {
    windowsStore.minimizeWindow(win.appId);
  }

  function handleMaximize() {
    windowsStore.maximizeWindow(win.appId);
  }

  function handleClose() {
    animationClass = 'window-close';
    setTimeout(() => {
      windowsStore.closeWindow(win.appId);
    }, 100);
  }

  function handleFocus() {
    if (!win.isFocused) {
      windowsStore.focusWindow(win.appId);
    }
  }

  function handleDblClickCsd(e: MouseEvent) {
    if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('csd-title')) {
      handleMaximize();
    }
  }

  function handleDragMove(x: number, y: number) {
    windowsStore.updateWindowPosition(win.appId, x, y);
  }

  function handleResizeStart() {
    showResizePopover = true;
  }

  function handleResize(width: number, height: number, x: number, y: number, _direction: ResizeDirection) {
    windowsStore.updateWindowSize(win.appId, width, height, x, y);
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      showResizePopover = false;
    }, 500);
  }

  function handleResizeEnd(width: number, height: number, x: number, y: number) {
    windowsStore.updateWindowSize(win.appId, width, height, x, y);
    setTimeout(() => {
      showResizePopover = false;
    }, 500);
  }

  const isResponsive = $derived(win.width < 680);
</script>

<div
  bind:this={windowEl}
  class="window {animationClass}"
  class:unfocused={!win.isFocused}
  class:maximized={win.isMaximized}
  class:responsive={isResponsive}
  style:left="{win.x}px"
  style:top="{win.y}px"
  style:width="{win.width}px"
  style:height="{win.height}px"
  style:z-index={win.zIndex}
  style:display={isHidden ? 'none' : 'flex'}
  role="dialog"
  aria-label={win.title}
  tabindex="-1"
  onmousedown={handleFocus}
  use:draggable={{
    handle: '.csd',
    onMove: handleDragMove,
    onEnd: handleDragMove
  }}
  use:resizable={{
    minWidth: win.minWidth,
    minHeight: win.minHeight,
    onStart: handleResizeStart,
    onResize: handleResize,
    onEnd: handleResizeEnd
  }}
>
  <!-- Title Bar (CSD) -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="csd" ondblclick={handleDblClickCsd}>
    <div class="csd-left">
      <img class="csd-icon" src={win.icon} alt="" />
    </div>
    <span class="csd-title">{win.title}</span>
    <div class="csd-buttons">
      <button class="csd-button" onclick={handleMinimize} title="Minimize">
        <ChevronDown size={16} />
      </button>
      {#if !win.isDialog && win.isResizable}
        <button class="csd-button" onclick={handleMaximize} title="Maximize">
          <ChevronUp size={16} />
        </button>
      {/if}
      <button class="csd-button" onclick={handleClose} title="Close">
        <X size={16} />
      </button>
    </div>
  </div>

  <!-- Content -->
  <div class="content">
    {@render children()}
  </div>
</div>

<!-- Resize Popover -->
{#if showResizePopover}
  <div class="res">
    {Math.round(win.width)}, {Math.round(win.height)}
  </div>
{/if}
