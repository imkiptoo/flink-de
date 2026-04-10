<script lang="ts">
  import {
    ZoomIn, ZoomOut, RotateCw, RotateCcw, Maximize, Image, Link, Play, Pause,
    ChevronLeft, ChevronRight, FlipHorizontal, FlipVertical, Download, Copy,
    Info, X, Sliders, SunDim
  } from 'lucide-svelte';
  import { onMount, onDestroy } from 'svelte';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  // Image gallery for slideshow
  let images = $state<string[]>([]);
  let currentIndex = $state(0);

  // Image state
  let imageSrc = $state('');
  let scale = $state(100);
  let rotation = $state(0);
  let flipH = $state(false);
  let flipV = $state(false);
  let showLoadDialog = $state(true);
  let showControls = $state(true);
  let imageUrl = $state('');
  let controlsTimeout: ReturnType<typeof setTimeout>;

  // Slideshow
  let isSlideshow = $state(false);
  let slideshowInterval = $state(3000);
  let slideshowTimer: ReturnType<typeof setInterval>;

  // Filters
  let showFilters = $state(false);
  let brightness = $state(100);
  let contrast = $state(100);
  let saturation = $state(100);
  let filterMode = $state<'none' | 'grayscale' | 'sepia' | 'invert'>('none');

  // Info panel
  let showInfo = $state(false);
  let imageInfo = $state<{ width: number; height: number; name: string } | null>(null);

  // Fit mode
  let fitMode = $state<'contain' | 'cover' | 'actual'>('contain');

  // Drag state
  let isDragging = $state(false);
  let dragX = $state(0);
  let dragY = $state(0);
  let startDragX = 0;
  let startDragY = 0;
  let offsetX = 0;
  let offsetY = 0;

  // Computed filter string
  const filterString = $derived(() => {
    const filters = [];
    filters.push(`brightness(${brightness}%)`);
    filters.push(`contrast(${contrast}%)`);
    filters.push(`saturate(${saturation}%)`);

    switch (filterMode) {
      case 'grayscale':
        filters.push('grayscale(100%)');
        break;
      case 'sepia':
        filters.push('sepia(100%)');
        break;
      case 'invert':
        filters.push('invert(100%)');
        break;
    }

    return filters.join(' ');
  });

  // Transform string
  const transformString = $derived(() => {
    const transforms = [];
    if (fitMode === 'actual') {
      transforms.push(`scale(${scale / 100})`);
    } else {
      transforms.push(`scale(${scale / 100})`);
    }
    transforms.push(`rotate(${rotation}deg)`);
    if (flipH) transforms.push('scaleX(-1)');
    if (flipV) transforms.push('scaleY(-1)');
    transforms.push(`translate(${dragX}px, ${dragY}px)`);
    return transforms.join(' ');
  });

  function zoomIn() {
    if (scale < 500) scale += 25;
  }

  function zoomOut() {
    if (scale > 25) scale -= 25;
  }

  function resetView() {
    scale = 100;
    rotation = 0;
    flipH = false;
    flipV = false;
    dragX = 0;
    dragY = 0;
    brightness = 100;
    contrast = 100;
    saturation = 100;
    filterMode = 'none';
  }

  function rotateRight() {
    rotation = (rotation + 90) % 360;
  }

  function rotateLeft() {
    rotation = (rotation - 90 + 360) % 360;
  }

  function toggleFlipH() {
    flipH = !flipH;
  }

  function toggleFlipV() {
    flipV = !flipV;
  }

  function loadImage() {
    if (imageUrl) {
      if (!images.includes(imageUrl)) {
        images = [...images, imageUrl];
      }
      currentIndex = images.indexOf(imageUrl);
      imageSrc = imageUrl;
      showLoadDialog = false;
      resetView();
      loadImageInfo();
    }
  }

  function loadImageInfo() {
    if (!imageSrc) return;

    const img = new window.Image();
    img.onload = () => {
      imageInfo = {
        width: img.naturalWidth,
        height: img.naturalHeight,
        name: imageSrc.split('/').pop() || 'Unknown'
      };
    };
    img.src = imageSrc;
  }

  function nextImage() {
    if (images.length === 0) return;
    currentIndex = (currentIndex + 1) % images.length;
    imageSrc = images[currentIndex];
    imageUrl = imageSrc;
    resetView();
    loadImageInfo();
  }

  function prevImage() {
    if (images.length === 0) return;
    currentIndex = (currentIndex - 1 + images.length) % images.length;
    imageSrc = images[currentIndex];
    imageUrl = imageSrc;
    resetView();
    loadImageInfo();
  }

  function toggleSlideshow() {
    isSlideshow = !isSlideshow;
    if (isSlideshow) {
      slideshowTimer = setInterval(nextImage, slideshowInterval);
    } else {
      clearInterval(slideshowTimer);
    }
  }

  function copyImage() {
    if (!imageSrc) return;
    navigator.clipboard.writeText(imageSrc);
  }

  async function downloadImage() {
    if (!imageSrc) return;
    try {
      const response = await fetch(imageSrc);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = imageInfo?.name || 'image';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: open in new tab
      window.open(imageSrc, '_blank');
    }
  }

  function handleMouseMove() {
    showControls = true;
    clearTimeout(controlsTimeout);
    controlsTimeout = setTimeout(() => {
      if (!showFilters && !showInfo) {
        showControls = false;
      }
    }, 2000);
  }

  function handleMouseLeave() {
    clearTimeout(controlsTimeout);
    if (!showFilters && !showInfo) {
      showControls = false;
    }
  }

  function handleImageMouseDown(e: MouseEvent) {
    if (!imageSrc) return;
    isDragging = true;
    startDragX = e.clientX;
    startDragY = e.clientY;
    offsetX = dragX;
    offsetY = dragY;
  }

  function handleImageMouseMove(e: MouseEvent) {
    if (!isDragging) return;
    dragX = offsetX + (e.clientX - startDragX);
    dragY = offsetY + (e.clientY - startDragY);
  }

  function handleImageMouseUp() {
    isDragging = false;
  }

  function handleWheel(e: WheelEvent) {
    e.preventDefault();
    if (e.deltaY < 0) {
      zoomIn();
    } else {
      zoomOut();
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (showLoadDialog) return;

    switch (e.key) {
      case 'ArrowLeft':
        prevImage();
        break;
      case 'ArrowRight':
        nextImage();
        break;
      case '+':
      case '=':
        zoomIn();
        break;
      case '-':
        zoomOut();
        break;
      case 'r':
        rotateRight();
        break;
      case '0':
        resetView();
        break;
      case ' ':
        e.preventDefault();
        toggleSlideshow();
        break;
    }
  }

  onDestroy(() => {
    clearInterval(slideshowTimer);
    clearTimeout(controlsTimeout);
  });
</script>

<svelte:window
  onkeydown={handleKeyDown}
  onmousemove={isDragging ? handleImageMouseMove : undefined}
  onmouseup={handleImageMouseUp}
/>

<div
  class="image-view"
  onmousemove={handleMouseMove}
  onmouseleave={handleMouseLeave}
  onmousedown={handleImageMouseDown}
  onwheel={handleWheel}
  role="application"
>
  {#if imageSrc}
    <img
      class="image-img"
      class:fit-contain={fitMode === 'contain'}
      class:fit-cover={fitMode === 'cover'}
      class:fit-actual={fitMode === 'actual'}
      src={imageSrc}
      alt="Viewed image"
      style:transform={transformString()}
      style:filter={filterString()}
      style:cursor={isDragging ? 'grabbing' : 'grab'}
      draggable="false"
    />

    <!-- Navigation arrows -->
    {#if images.length > 1 && showControls}
      <button class="nav-button nav-prev" onclick={prevImage} title="Previous (←)">
        <ChevronLeft size={32} />
      </button>
      <button class="nav-button nav-next" onclick={nextImage} title="Next (→)">
        <ChevronRight size={32} />
      </button>
    {/if}
  {:else}
    <div class="empty-state">
      <Image size={64} />
      <p>No image loaded</p>
      <p class="hint">Enter a URL or drag & drop an image</p>
    </div>
  {/if}

  {#if showControls && imageSrc}
    <div class="image-cc">
      <div class="image-controls">
        <button class="image-button" onclick={zoomOut} title="Zoom Out (-)">
          <ZoomOut size={16} />
        </button>
        <span class="image-zoom-level">{scale}%</span>
        <button class="image-button" onclick={zoomIn} title="Zoom In (+)">
          <ZoomIn size={16} />
        </button>
        <div class="control-divider"></div>
        <button class="image-button" onclick={rotateLeft} title="Rotate Left">
          <RotateCcw size={16} />
        </button>
        <button class="image-button" onclick={rotateRight} title="Rotate Right (R)">
          <RotateCw size={16} />
        </button>
        <button class="image-button" class:active={flipH} onclick={toggleFlipH} title="Flip Horizontal">
          <FlipHorizontal size={16} />
        </button>
        <button class="image-button" class:active={flipV} onclick={toggleFlipV} title="Flip Vertical">
          <FlipVertical size={16} />
        </button>
        <div class="control-divider"></div>
        <button class="image-button" onclick={resetView} title="Reset View (0)">
          <Maximize size={16} />
        </button>
        <button class="image-button" class:active={showFilters} onclick={() => showFilters = !showFilters} title="Filters">
          <Sliders size={16} />
        </button>
        {#if images.length > 1}
          <button class="image-button" class:active={isSlideshow} onclick={toggleSlideshow} title="Slideshow (Space)">
            {#if isSlideshow}
              <Pause size={16} />
            {:else}
              <Play size={16} />
            {/if}
          </button>
        {/if}
        <div class="control-divider"></div>
        <button class="image-button" onclick={copyImage} title="Copy URL">
          <Copy size={16} />
        </button>
        <button class="image-button" onclick={downloadImage} title="Download">
          <Download size={16} />
        </button>
        <button class="image-button" onclick={() => showInfo = !showInfo} title="Info">
          <Info size={16} />
        </button>
        <button class="image-button" onclick={() => showLoadDialog = true} title="Load Image">
          <Link size={16} />
        </button>
      </div>
    </div>

    <!-- Image counter -->
    {#if images.length > 1}
      <div class="image-counter">
        {currentIndex + 1} / {images.length}
      </div>
    {/if}
  {/if}

  <!-- Filters panel -->
  {#if showFilters}
    <div class="filters-panel">
      <div class="filters-header">
        <span>Adjustments</span>
        <button class="filters-close" onclick={() => showFilters = false}>
          <X size={14} />
        </button>
      </div>
      <div class="filter-row">
        <label><SunDim size={14} /> Brightness</label>
        <input type="range" min="0" max="200" bind:value={brightness} />
        <span>{brightness}%</span>
      </div>
      <div class="filter-row">
        <label>Contrast</label>
        <input type="range" min="0" max="200" bind:value={contrast} />
        <span>{contrast}%</span>
      </div>
      <div class="filter-row">
        <label>Saturation</label>
        <input type="range" min="0" max="200" bind:value={saturation} />
        <span>{saturation}%</span>
      </div>
      <div class="filter-presets">
        <button class:active={filterMode === 'none'} onclick={() => filterMode = 'none'}>Normal</button>
        <button class:active={filterMode === 'grayscale'} onclick={() => filterMode = 'grayscale'}>B&W</button>
        <button class:active={filterMode === 'sepia'} onclick={() => filterMode = 'sepia'}>Sepia</button>
        <button class:active={filterMode === 'invert'} onclick={() => filterMode = 'invert'}>Invert</button>
      </div>
      <button class="reset-filters" onclick={resetView}>Reset All</button>
    </div>
  {/if}

  <!-- Info panel -->
  {#if showInfo && imageInfo}
    <div class="info-panel">
      <div class="info-header">
        <span>Image Info</span>
        <button class="info-close" onclick={() => showInfo = false}>
          <X size={14} />
        </button>
      </div>
      <div class="info-row">
        <span class="info-label">Name:</span>
        <span class="info-value">{imageInfo.name}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Dimensions:</span>
        <span class="info-value">{imageInfo.width} × {imageInfo.height}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Current zoom:</span>
        <span class="info-value">{scale}%</span>
      </div>
      <div class="info-row">
        <span class="info-label">Rotation:</span>
        <span class="info-value">{rotation}°</span>
      </div>
    </div>
  {/if}

  {#if showLoadDialog}
    <div class="prompt image-open padded-sm">
      <div class="form-control">
        <input
          type="text"
          class="input-box"
          bind:value={imageUrl}
          placeholder="Enter image URL"
          onkeydown={(e) => e.key === 'Enter' && loadImage()}
          style="width: 280px;"
        />
        <button class="button ml-05" onclick={loadImage}>Load</button>
        {#if imageSrc}
          <button class="button ml-05" onclick={() => showLoadDialog = false}>Cancel</button>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .image-view {
    position: relative;
    flex: 1;
    background-color: #000;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .image-img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    user-select: none;
    transition: filter 0.2s;
  }

  .image-img.fit-contain {
    object-fit: contain;
  }

  .image-img.fit-cover {
    object-fit: cover;
    width: 100%;
    height: 100%;
  }

  .image-img.fit-actual {
    max-width: none;
    max-height: none;
  }

  .empty-state {
    text-align: center;
    color: #666;
  }

  .empty-state .hint {
    font-size: 12px;
    opacity: 0.6;
  }

  .nav-button {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    padding: 16px 8px;
    background-color: rgba(0, 0, 0, 0.5);
    color: #fff;
    border-radius: 4px;
    opacity: 0.7;
    transition: opacity 0.2s;
  }

  .nav-button:hover {
    opacity: 1;
  }

  .nav-prev {
    left: 8px;
  }

  .nav-next {
    right: 8px;
  }

  .control-divider {
    width: 1px;
    height: 24px;
    background-color: rgba(255, 255, 255, 0.2);
    margin: 0 4px;
  }

  .image-button.active {
    background-color: rgba(var(--accent-rgb), 0.3);
  }

  .image-counter {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    background-color: rgba(0, 0, 0, 0.6);
    color: #fff;
    padding: 4px 12px;
    border-radius: 12px;
    font-size: 12px;
  }

  .filters-panel,
  .info-panel {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 220px;
    background-color: rgba(var(--surface-color), 0.95);
    background-color: rgba(30, 30, 30, 0.95);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    padding: 12px;
    color: #fff;
  }

  .filters-header,
  .info-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    font-weight: bold;
    font-size: 13px;
  }

  .filters-close,
  .info-close {
    padding: 4px;
    border-radius: 4px;
    opacity: 0.6;
  }

  .filters-close:hover,
  .info-close:hover {
    background-color: rgba(255, 255, 255, 0.1);
    opacity: 1;
  }

  .filter-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    font-size: 12px;
  }

  .filter-row label {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 80px;
  }

  .filter-row input[type="range"] {
    flex: 1;
    height: 4px;
    -webkit-appearance: none;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 2px;
  }

  .filter-row input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 12px;
    height: 12px;
    background: #fff;
    border-radius: 50%;
    cursor: pointer;
  }

  .filter-row span {
    width: 40px;
    text-align: right;
    font-size: 11px;
    opacity: 0.7;
  }

  .filter-presets {
    display: flex;
    gap: 4px;
    margin-top: 12px;
  }

  .filter-presets button {
    flex: 1;
    padding: 6px;
    font-size: 11px;
    background-color: rgba(255, 255, 255, 0.1);
    border-radius: 4px;
    color: #fff;
  }

  .filter-presets button:hover {
    background-color: rgba(255, 255, 255, 0.2);
  }

  .filter-presets button.active {
    background-color: rgba(var(--accent-rgb), 0.4);
  }

  .reset-filters {
    width: 100%;
    margin-top: 12px;
    padding: 8px;
    font-size: 12px;
    background-color: rgba(255, 255, 255, 0.1);
    border-radius: 4px;
    color: #fff;
  }

  .reset-filters:hover {
    background-color: rgba(255, 255, 255, 0.2);
  }

  .info-row {
    display: flex;
    margin-bottom: 6px;
    font-size: 12px;
  }

  .info-label {
    width: 90px;
    opacity: 0.6;
  }

  .info-value {
    flex: 1;
    word-break: break-all;
  }
</style>
