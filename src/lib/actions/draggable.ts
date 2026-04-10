export interface DraggableOptions {
  handle?: string;
  onStart?: (x: number, y: number) => void;
  onMove?: (x: number, y: number) => void;
  onEnd?: (x: number, y: number) => void;
  bounds?: { minX?: number; minY?: number; maxX?: number; maxY?: number };
}

export function draggable(node: HTMLElement, options: DraggableOptions = {}) {
  let startX = 0;
  let startY = 0;
  let initialX = 0;
  let initialY = 0;
  let isDragging = false;

  const handle = options.handle ? node.querySelector(options.handle) as HTMLElement : node;
  if (!handle) return;

  function handleMouseDown(e: MouseEvent) {
    // Only left click
    if (e.button !== 0) return;

    // Check if click is on a button or interactive element
    const target = e.target as HTMLElement;
    if (target.closest('.csd-button, button, input, select, textarea')) return;

    e.preventDefault();
    isDragging = true;

    startX = e.clientX;
    startY = e.clientY;

    const rect = node.getBoundingClientRect();
    initialX = rect.left;
    initialY = rect.top;

    options.onStart?.(initialX, initialY);

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    // Show overlay to prevent iframe interference
    document.body.classList.add('dragging');
  }

  function handleMouseMove(e: MouseEvent) {
    if (!isDragging) return;

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    let newX = initialX + deltaX;
    let newY = initialY + deltaY;

    // Apply bounds
    if (options.bounds) {
      if (options.bounds.minX !== undefined) newX = Math.max(options.bounds.minX, newX);
      if (options.bounds.minY !== undefined) newY = Math.max(options.bounds.minY, newY);
      if (options.bounds.maxX !== undefined) newX = Math.min(options.bounds.maxX, newX);
      if (options.bounds.maxY !== undefined) newY = Math.min(options.bounds.maxY, newY);
    }

    // Keep window within viewport
    newY = Math.max(0, newY);

    options.onMove?.(newX, newY);
  }

  function handleMouseUp(e: MouseEvent) {
    if (!isDragging) return;
    isDragging = false;

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    let newX = initialX + deltaX;
    let newY = Math.max(0, initialY + deltaY);

    options.onEnd?.(newX, newY);

    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);

    document.body.classList.remove('dragging');
  }

  handle.addEventListener('mousedown', handleMouseDown);
  handle.style.cursor = 'default';

  return {
    update(newOptions: DraggableOptions) {
      Object.assign(options, newOptions);
    },
    destroy() {
      handle.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }
  };
}
