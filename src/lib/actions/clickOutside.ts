export interface ClickOutsideOptions {
  callback: () => void;
  exclude?: string[];
}

export function clickOutside(node: HTMLElement, options: ClickOutsideOptions) {
  function handleClick(e: MouseEvent) {
    const target = e.target as HTMLElement;

    // Check if click is inside the node
    if (node.contains(target)) return;

    // Check if click is on excluded elements
    if (options.exclude) {
      for (const selector of options.exclude) {
        if (target.closest(selector)) return;
      }
    }

    options.callback();
  }

  // Delay adding listener to prevent immediate trigger
  setTimeout(() => {
    document.addEventListener('mousedown', handleClick);
  }, 0);

  return {
    update(newOptions: ClickOutsideOptions) {
      options = newOptions;
    },
    destroy() {
      document.removeEventListener('mousedown', handleClick);
    }
  };
}
