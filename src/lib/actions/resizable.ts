import type { ResizeDirection } from '$lib/types/window';

export interface ResizableOptions {
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  onStart?: () => void;
  onResize?: (width: number, height: number, x: number, y: number, direction: ResizeDirection) => void;
  onEnd?: (width: number, height: number, x: number, y: number) => void;
}

export function resizable(node: HTMLElement, options: ResizableOptions = {}) {
  const directions: ResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
  const handles: HTMLElement[] = [];

  let isResizing = false;
  let startX = 0;
  let startY = 0;
  let startWidth = 0;
  let startHeight = 0;
  let startLeft = 0;
  let startTop = 0;
  let currentDirection: ResizeDirection = 'se';

  // Create resize handles
  directions.forEach(dir => {
    const handle = document.createElement('div');
    handle.className = `resize-handle resize-handle-${dir}`;
    handle.dataset.direction = dir;
    node.appendChild(handle);
    handles.push(handle);

    handle.addEventListener('mousedown', handleMouseDown);
  });

  function handleMouseDown(e: MouseEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    isResizing = true;
    currentDirection = (e.target as HTMLElement).dataset.direction as ResizeDirection;

    const rect = node.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    startWidth = rect.width;
    startHeight = rect.height;
    startLeft = rect.left;
    startTop = rect.top;

    options.onStart?.();

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    document.body.classList.add('resizing');
  }

  function handleMouseMove(e: MouseEvent) {
    if (!isResizing) return;

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    let newWidth = startWidth;
    let newHeight = startHeight;
    let newLeft = startLeft;
    let newTop = startTop;

    // Calculate new dimensions based on direction
    switch (currentDirection) {
      case 'e':
        newWidth = startWidth + deltaX;
        break;
      case 'w':
        newWidth = startWidth - deltaX;
        newLeft = startLeft + deltaX;
        break;
      case 's':
        newHeight = startHeight + deltaY;
        break;
      case 'n':
        newHeight = startHeight - deltaY;
        newTop = startTop + deltaY;
        break;
      case 'se':
        newWidth = startWidth + deltaX;
        newHeight = startHeight + deltaY;
        break;
      case 'sw':
        newWidth = startWidth - deltaX;
        newLeft = startLeft + deltaX;
        newHeight = startHeight + deltaY;
        break;
      case 'ne':
        newWidth = startWidth + deltaX;
        newHeight = startHeight - deltaY;
        newTop = startTop + deltaY;
        break;
      case 'nw':
        newWidth = startWidth - deltaX;
        newLeft = startLeft + deltaX;
        newHeight = startHeight - deltaY;
        newTop = startTop + deltaY;
        break;
    }

    // Apply constraints
    const minWidth = options.minWidth ?? 200;
    const minHeight = options.minHeight ?? 150;
    const maxWidth = options.maxWidth ?? window.innerWidth;
    const maxHeight = options.maxHeight ?? window.innerHeight - 48;

    // Handle minimum width constraint
    if (newWidth < minWidth) {
      if (currentDirection.includes('w')) {
        newLeft = startLeft + startWidth - minWidth;
      }
      newWidth = minWidth;
    }

    // Handle minimum height constraint
    if (newHeight < minHeight) {
      if (currentDirection.includes('n')) {
        newTop = startTop + startHeight - minHeight;
      }
      newHeight = minHeight;
    }

    // Handle maximum constraints
    newWidth = Math.min(newWidth, maxWidth);
    newHeight = Math.min(newHeight, maxHeight);

    // Keep window within viewport
    newTop = Math.max(0, newTop);

    options.onResize?.(newWidth, newHeight, newLeft, newTop, currentDirection);
  }

  function handleMouseUp() {
    if (!isResizing) return;
    isResizing = false;

    const rect = node.getBoundingClientRect();
    options.onEnd?.(rect.width, rect.height, rect.left, rect.top);

    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);

    document.body.classList.remove('resizing');
  }

  return {
    update(newOptions: ResizableOptions) {
      Object.assign(options, newOptions);
    },
    destroy() {
      handles.forEach(handle => {
        handle.removeEventListener('mousedown', handleMouseDown);
        handle.remove();
      });
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }
  };
}
