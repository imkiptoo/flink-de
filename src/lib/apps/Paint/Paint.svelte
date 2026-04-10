<script lang="ts">
  import {
    FolderOpen, Save, Trash2, Image, Plus, Undo, Redo, Pencil, Eraser,
    Square, Circle, Minus, Type, PaintBucket, Pipette, Grid, ZoomIn, ZoomOut,
    Download
  } from 'lucide-svelte';
  import { windowsStore } from '$lib/stores';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  type Tool = 'brush' | 'eraser' | 'line' | 'rectangle' | 'circle' | 'fill' | 'picker' | 'text';

  interface HistoryState {
    imageData: ImageData;
  }

  let { windowId }: Props = $props();

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D | null = null;
  let isDrawing = $state(false);
  let brushColor = $state('#000000');
  let brushSize = $state(3);
  let brushOpacity = $state(100);
  let fileName = $state('Untitled');
  let statusMessage = $state('');
  let fileInput: HTMLInputElement;
  let currentTool = $state<Tool>('brush');
  let showGrid = $state(false);
  let zoom = $state(100);

  // For shapes
  let startX = 0;
  let startY = 0;
  let tempCanvas: HTMLCanvasElement;
  let tempCtx: CanvasRenderingContext2D | null = null;

  // Undo/Redo
  let undoStack = $state<HistoryState[]>([]);
  let redoStack = $state<HistoryState[]>([]);
  const maxHistory = 50;

  // Text tool
  let textInput = $state('');
  let showTextInput = $state(false);
  let textX = 0;
  let textY = 0;

  const defaultColors = [
    '#000000', '#ffffff', '#808080', '#c0c0c0',
    '#ff0000', '#800000', '#ffff00', '#808000',
    '#00ff00', '#008000', '#00ffff', '#008080',
    '#0000ff', '#000080', '#ff00ff', '#800080'
  ];

  let customColors = $state<string[]>([]);

  const tools = [
    { id: 'brush' as Tool, icon: Pencil, name: 'Brush (B)' },
    { id: 'eraser' as Tool, icon: Eraser, name: 'Eraser (E)' },
    { id: 'line' as Tool, icon: Minus, name: 'Line (L)' },
    { id: 'rectangle' as Tool, icon: Square, name: 'Rectangle (R)' },
    { id: 'circle' as Tool, icon: Circle, name: 'Circle (C)' },
    { id: 'fill' as Tool, icon: PaintBucket, name: 'Fill (F)' },
    { id: 'picker' as Tool, icon: Pipette, name: 'Color Picker (I)' },
    { id: 'text' as Tool, icon: Type, name: 'Text (T)' }
  ];

  onMount(() => {
    if (canvas) {
      ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        saveState();
      }
    }

    // Create temp canvas for shape preview
    tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    tempCtx = tempCanvas.getContext('2d');
  });

  function saveState() {
    if (!ctx || !canvas) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    undoStack = [...undoStack.slice(-maxHistory + 1), { imageData }];
    redoStack = [];
  }

  function undo() {
    if (undoStack.length <= 1 || !ctx) return;
    const current = undoStack.pop()!;
    redoStack = [...redoStack, current];
    const prev = undoStack[undoStack.length - 1];
    ctx.putImageData(prev.imageData, 0, 0);
    undoStack = [...undoStack]; // Trigger reactivity
  }

  function redo() {
    if (redoStack.length === 0 || !ctx) return;
    const next = redoStack.pop()!;
    undoStack = [...undoStack, next];
    ctx.putImageData(next.imageData, 0, 0);
    redoStack = [...redoStack]; // Trigger reactivity
  }

  function getMousePos(e: MouseEvent): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  function startDrawing(e: MouseEvent) {
    if (!ctx || !canvas) return;

    const pos = getMousePos(e);

    if (currentTool === 'fill') {
      floodFill(Math.floor(pos.x), Math.floor(pos.y));
      saveState();
      return;
    }

    if (currentTool === 'picker') {
      const pixel = ctx.getImageData(pos.x, pos.y, 1, 1).data;
      brushColor = `#${pixel[0].toString(16).padStart(2, '0')}${pixel[1].toString(16).padStart(2, '0')}${pixel[2].toString(16).padStart(2, '0')}`;
      currentTool = 'brush';
      return;
    }

    if (currentTool === 'text') {
      textX = pos.x;
      textY = pos.y;
      showTextInput = true;
      return;
    }

    isDrawing = true;
    startX = pos.x;
    startY = pos.y;

    if (currentTool === 'brush' || currentTool === 'eraser') {
      ctx.globalAlpha = brushOpacity / 100;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }
  }

  function draw(e: MouseEvent) {
    if (!isDrawing || !ctx || !canvas) return;

    const pos = getMousePos(e);

    if (currentTool === 'brush') {
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushSize;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    } else if (currentTool === 'eraser') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = brushSize * 2;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    } else if (['line', 'rectangle', 'circle'].includes(currentTool)) {
      // Preview shape
      if (tempCtx) {
        tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
        tempCtx.drawImage(canvas, 0, 0);
        tempCtx.strokeStyle = brushColor;
        tempCtx.lineWidth = brushSize;
        tempCtx.globalAlpha = brushOpacity / 100;

        if (currentTool === 'line') {
          tempCtx.beginPath();
          tempCtx.moveTo(startX, startY);
          tempCtx.lineTo(pos.x, pos.y);
          tempCtx.stroke();
        } else if (currentTool === 'rectangle') {
          tempCtx.beginPath();
          tempCtx.strokeRect(startX, startY, pos.x - startX, pos.y - startY);
        } else if (currentTool === 'circle') {
          const rx = Math.abs(pos.x - startX) / 2;
          const ry = Math.abs(pos.y - startY) / 2;
          const cx = startX + (pos.x - startX) / 2;
          const cy = startY + (pos.y - startY) / 2;
          tempCtx.beginPath();
          tempCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          tempCtx.stroke();
        }

        // Show preview
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(tempCanvas, 0, 0);
      }
    }
  }

  function stopDrawing(e: MouseEvent) {
    if (!isDrawing || !ctx) return;

    const pos = getMousePos(e);

    if (['line', 'rectangle', 'circle'].includes(currentTool)) {
      // Restore original and draw final shape
      if (undoStack.length > 0) {
        ctx.putImageData(undoStack[undoStack.length - 1].imageData, 0, 0);
      }

      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushSize;
      ctx.globalAlpha = brushOpacity / 100;

      if (currentTool === 'line') {
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      } else if (currentTool === 'rectangle') {
        ctx.beginPath();
        ctx.strokeRect(startX, startY, pos.x - startX, pos.y - startY);
      } else if (currentTool === 'circle') {
        const rx = Math.abs(pos.x - startX) / 2;
        const ry = Math.abs(pos.y - startY) / 2;
        const cx = startX + (pos.x - startX) / 2;
        const cy = startY + (pos.y - startY) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    isDrawing = false;
    ctx.beginPath();
    ctx.globalAlpha = 1;
    saveState();
  }

  function floodFill(startX: number, startY: number) {
    if (!ctx || !canvas) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const width = canvas.width;
    const height = canvas.height;

    // Get target color
    const startIdx = (startY * width + startX) * 4;
    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];
    const targetA = data[startIdx + 3];

    // Parse fill color
    const fillR = parseInt(brushColor.slice(1, 3), 16);
    const fillG = parseInt(brushColor.slice(3, 5), 16);
    const fillB = parseInt(brushColor.slice(5, 7), 16);

    // Don't fill if same color
    if (targetR === fillR && targetG === fillG && targetB === fillB) return;

    const stack = [[startX, startY]];
    const visited = new Set<string>();

    while (stack.length > 0) {
      const [x, y] = stack.pop()!;
      const key = `${x},${y}`;

      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      if (visited.has(key)) continue;

      const idx = (y * width + x) * 4;
      if (
        data[idx] !== targetR ||
        data[idx + 1] !== targetG ||
        data[idx + 2] !== targetB ||
        data[idx + 3] !== targetA
      ) continue;

      visited.add(key);

      data[idx] = fillR;
      data[idx + 1] = fillG;
      data[idx + 2] = fillB;
      data[idx + 3] = 255;

      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }

    ctx.putImageData(imageData, 0, 0);
  }

  function addText() {
    if (!ctx || !textInput) {
      showTextInput = false;
      return;
    }

    ctx.font = `${brushSize * 4}px sans-serif`;
    ctx.fillStyle = brushColor;
    ctx.globalAlpha = brushOpacity / 100;
    ctx.fillText(textInput, textX, textY);
    ctx.globalAlpha = 1;

    textInput = '';
    showTextInput = false;
    saveState();
  }

  function clearCanvas() {
    if (ctx && canvas) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      saveState();
      statusMessage = 'Canvas cleared';
    }
  }

  function saveImage(format: 'png' | 'jpg' = 'png') {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${fileName}.${format}`;
    link.href = canvas.toDataURL(`image/${format === 'jpg' ? 'jpeg' : 'png'}`);
    link.click();
    statusMessage = `Saved as ${fileName}.${format}`;
  }

  function openImage() {
    fileInput?.click();
  }

  function handleFileSelect(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !ctx || !canvas) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        // Resize canvas to fit image if needed
        const maxW = 1200;
        const maxH = 800;
        let w = img.width;
        let h = img.height;

        if (w > maxW) {
          h = h * (maxW / w);
          w = maxW;
        }
        if (h > maxH) {
          w = w * (maxH / h);
          h = maxH;
        }

        canvas.width = w;
        canvas.height = h;
        if (tempCanvas) {
          tempCanvas.width = w;
          tempCanvas.height = h;
        }
        ctx?.drawImage(img, 0, 0, w, h);
        saveState();
        statusMessage = 'Image loaded';
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  function openInViewer() {
    windowsStore.openWindow('image');
    statusMessage = 'Opened Image Viewer';
  }

  function selectColor(color: string) {
    brushColor = color;
  }

  function addCustomColor(e: Event) {
    const input = e.target as HTMLInputElement;
    const color = input.value;
    if (!customColors.includes(color)) {
      customColors = [...customColors.slice(-7), color];
    }
    brushColor = color;
  }

  function renamePaint() {
    const newName = prompt('Enter file name:', fileName);
    if (newName) {
      fileName = newName;
      windowsStore.updateWindowTitle('paint', newName);
    }
  }

  function zoomIn() {
    zoom = Math.min(zoom + 25, 300);
  }

  function zoomOut() {
    zoom = Math.max(zoom - 25, 25);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (showTextInput) return;

    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'z':
          e.preventDefault();
          undo();
          break;
        case 'y':
          e.preventDefault();
          redo();
          break;
        case 's':
          e.preventDefault();
          saveImage();
          break;
      }
    } else {
      switch (e.key.toLowerCase()) {
        case 'b':
          currentTool = 'brush';
          break;
        case 'e':
          currentTool = 'eraser';
          break;
        case 'l':
          currentTool = 'line';
          break;
        case 'r':
          currentTool = 'rectangle';
          break;
        case 'c':
          currentTool = 'circle';
          break;
        case 'f':
          currentTool = 'fill';
          break;
        case 'i':
          currentTool = 'picker';
          break;
        case 't':
          currentTool = 'text';
          break;
      }
    }
  }
</script>

<svelte:window on:keydown={handleKeyDown} />

<input
  type="file"
  bind:this={fileInput}
  onchange={handleFileSelect}
  style="display: none;"
  accept="image/*"
/>

<div class="toolbar paint-toolbar">
  <div class="toolbar-left">
    <button class="toolbar-button" onclick={openImage} title="Open Image">
      <FolderOpen size={16} />
    </button>
    <button class="toolbar-button" onclick={() => saveImage('png')} title="Save as PNG (Ctrl+S)">
      <Save size={16} />
    </button>
    <button class="toolbar-button" onclick={() => saveImage('jpg')} title="Save as JPG">
      <Download size={16} />
    </button>
    <div class="toolbar-divider"></div>
    <button class="toolbar-button" onclick={undo} disabled={undoStack.length <= 1} title="Undo (Ctrl+Z)">
      <Undo size={16} />
    </button>
    <button class="toolbar-button" onclick={redo} disabled={redoStack.length === 0} title="Redo (Ctrl+Y)">
      <Redo size={16} />
    </button>
    <div class="toolbar-divider"></div>
    <button class="toolbar-button" onclick={clearCanvas} title="Clear Canvas">
      <Trash2 size={16} />
    </button>
    <button class="toolbar-button" onclick={openInViewer} title="Open in Image Viewer">
      <Image size={16} />
    </button>
  </div>

  <div class="tools-section">
    {#each tools as tool}
      <button
        class="tool-button"
        class:active={currentTool === tool.id}
        onclick={() => currentTool = tool.id}
        title={tool.name}
      >
        <svelte:component this={tool.icon} size={16} />
      </button>
    {/each}
  </div>

  <div class="toolbar-right">
    <button class="toolbar-button" onclick={() => showGrid = !showGrid} class:active={showGrid} title="Toggle Grid">
      <Grid size={16} />
    </button>
    <button class="toolbar-button" onclick={zoomOut} title="Zoom Out">
      <ZoomOut size={16} />
    </button>
    <span class="zoom-level">{zoom}%</span>
    <button class="toolbar-button" onclick={zoomIn} title="Zoom In">
      <ZoomIn size={16} />
    </button>
  </div>
</div>

<div class="paint-settings">
  <div class="paint-palette">
    {#each defaultColors as color}
      <button
        class="paint-color"
        class:selected={brushColor === color}
        style="background-color: {color};"
        onclick={() => selectColor(color)}
      ></button>
    {/each}
    {#each customColors as color}
      <button
        class="paint-color"
        class:selected={brushColor === color}
        style="background-color: {color};"
        onclick={() => selectColor(color)}
      ></button>
    {/each}
    <label class="paint-color custom" title="Add Custom Color">
      <Plus size={12} />
      <input
        type="color"
        style="opacity: 0; position: absolute; width: 0; height: 0;"
        value={brushColor}
        oninput={addCustomColor}
      />
    </label>
  </div>

  <div class="brush-settings">
    <label>
      Size:
      <input type="range" min="1" max="50" bind:value={brushSize} />
      <span>{brushSize}px</span>
    </label>
    <label>
      Opacity:
      <input type="range" min="10" max="100" bind:value={brushOpacity} />
      <span>{brushOpacity}%</span>
    </label>
  </div>

  <div class="color-preview" style="background-color: {brushColor}; opacity: {brushOpacity / 100};">
  </div>
</div>

<div class="paint-content" class:show-grid={showGrid}>
  <div class="canvas-container" style="transform: scale({zoom / 100});">
    <canvas
      bind:this={canvas}
      class="paint-canvas"
      width="800"
      height="600"
      onmousedown={startDrawing}
      onmouseup={stopDrawing}
      onmouseleave={stopDrawing}
      onmousemove={draw}
      style:cursor={currentTool === 'picker' ? 'crosshair' : currentTool === 'text' ? 'text' : 'default'}
    ></canvas>

    {#if showTextInput}
      <input
        type="text"
        class="text-overlay"
        style="left: {textX * (zoom / 100)}px; top: {textY * (zoom / 100)}px; font-size: {brushSize * 4}px; color: {brushColor};"
        bind:value={textInput}
        onblur={addText}
        onkeydown={(e) => e.key === 'Enter' && addText()}
      />
    {/if}
  </div>
</div>

<div class="status-bar">
  <div class="status-bar-content">
    <span class="status-bar-label">{statusMessage}</span>
    <span class="status-bar-label">Tool: {currentTool}</span>
  </div>
  <div class="status-bar-content">
    <button class="status-bar-label btn" onclick={renamePaint}>
      {fileName}
    </button>
    <span class="status-bar-label">{canvas?.width ?? 800}×{canvas?.height ?? 600}</span>
  </div>
</div>

<style>
  .toolbar-divider {
    width: 1px;
    height: 20px;
    background-color: rgba(var(--contrast-2-rgb), 0.2);
    margin: 0 4px;
  }

  .tools-section {
    display: flex;
    gap: 2px;
    padding: 0 8px;
    border-left: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    border-right: 1px solid rgba(var(--contrast-2-rgb), 0.1);
  }

  .tool-button {
    padding: 6px;
    border-radius: 4px;
    color: var(--text-color);
  }

  .tool-button:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .tool-button.active {
    background-color: rgba(var(--accent-rgb), 0.2);
  }

  .toolbar-button.active {
    background-color: rgba(var(--accent-rgb), 0.2);
  }

  .zoom-level {
    font-size: 12px;
    min-width: 40px;
    text-align: center;
  }

  .paint-settings {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 6px 12px;
    background-color: rgba(var(--contrast-2-rgb), 0.03);
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    flex-shrink: 0;
  }

  .paint-palette {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
    max-width: 200px;
  }

  .paint-color {
    width: 18px;
    height: 18px;
    border: 1px solid rgba(var(--contrast-2-rgb), 0.2);
  }

  .paint-color.custom {
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    cursor: pointer;
    border-style: dashed;
  }

  .brush-settings {
    display: flex;
    gap: 16px;
  }

  .brush-settings label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
  }

  .brush-settings input[type="range"] {
    width: 80px;
    height: 4px;
    -webkit-appearance: none;
    background: rgba(var(--contrast-2-rgb), 0.2);
    border-radius: 2px;
  }

  .brush-settings input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 12px;
    height: 12px;
    background: var(--accent-color);
    border-radius: 50%;
    cursor: pointer;
  }

  .brush-settings span {
    min-width: 35px;
    text-align: right;
  }

  .color-preview {
    width: 32px;
    height: 32px;
    border: 2px solid rgba(var(--contrast-2-rgb), 0.3);
    border-radius: 4px;
  }

  .paint-content {
    flex: 1;
    overflow: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
    position: relative;
  }

  .paint-content.show-grid {
    background-image:
      linear-gradient(rgba(var(--contrast-2-rgb), 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(var(--contrast-2-rgb), 0.1) 1px, transparent 1px);
    background-size: 20px 20px;
  }

  .canvas-container {
    position: relative;
    transform-origin: center center;
  }

  .paint-canvas {
    background-color: #ffffff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .text-overlay {
    position: absolute;
    background: transparent;
    border: 1px dashed var(--accent-color);
    outline: none;
    min-width: 100px;
  }
</style>
