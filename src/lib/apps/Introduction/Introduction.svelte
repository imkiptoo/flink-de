<script lang="ts">
  import { ExternalLink, BookOpen, Terminal as TerminalIcon, Palette, FileText, Keyboard, Lightbulb, Search, ChevronRight, X, Check } from 'lucide-svelte';
  import { marked } from 'marked';
  import { windowsStore, settingsStore } from '$lib/stores';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  type Tab = 'welcome' | 'commands' | 'toolkit' | 'changelog' | 'shortcuts' | 'tips' | 'tutorial';
  let activeTab = $state<Tab>('welcome');
  let showToast = $state(true);
  let searchQuery = $state('');
  let showSearch = $state(false);

  // Tutorial state
  let tutorialStep = $state(0);
  let tutorialCompleted = $state<boolean[]>([]);

  const tutorialSteps = [
    {
      title: 'Welcome to flink-de!',
      description: 'This is a fake operating system running in your browser. Let\'s take a quick tour to learn the basics.',
      action: null
    },
    {
      title: 'The Desktop',
      description: 'The main area is your desktop. You can drag windows around, resize them, and minimize or maximize them using the title bar buttons.',
      action: null
    },
    {
      title: 'The Panel',
      description: 'At the bottom is the panel (taskbar). It shows your pinned apps and currently open windows. Click to switch between windows.',
      action: null
    },
    {
      title: 'App Drawer',
      description: 'Click the grid icon on the left of the panel to open the App Drawer. This shows all available applications.',
      action: 'openDrawer'
    },
    {
      title: 'System Tray',
      description: 'On the right side of the panel, you\'ll find the system tray with Wi-Fi, sound, and brightness controls.',
      action: null
    },
    {
      title: 'Settings',
      description: 'Customize flink-de in Settings. Change themes, accent colors, wallpapers, and more!',
      action: 'openSettings'
    },
    {
      title: 'Terminal',
      description: 'Power users can use the Terminal app for command-line access. Try typing "help" to see available commands.',
      action: 'openTerminal'
    },
    {
      title: 'You\'re Ready!',
      description: 'That\'s it! Explore flink-de and have fun. Check out the other tabs for more information about commands and features.',
      action: null
    }
  ];

  // Keyboard shortcuts reference
  const keyboardShortcuts = [
    { category: 'Window Management', shortcuts: [
      { keys: 'Alt + F4', description: 'Close active window' },
      { keys: 'Super + Up', description: 'Maximize window' },
      { keys: 'Super + Down', description: 'Minimize window' },
      { keys: 'Alt + Tab', description: 'Switch between windows' },
    ]},
    { category: 'Applications', shortcuts: [
      { keys: 'Ctrl + Alt + T', description: 'Open Terminal' },
      { keys: 'Super + E', description: 'Open File Manager' },
      { keys: 'Super', description: 'Open App Drawer' },
    ]},
    { category: 'Text Editing', shortcuts: [
      { keys: 'Ctrl + C', description: 'Copy' },
      { keys: 'Ctrl + V', description: 'Paste' },
      { keys: 'Ctrl + X', description: 'Cut' },
      { keys: 'Ctrl + Z', description: 'Undo' },
      { keys: 'Ctrl + Shift + Z', description: 'Redo' },
      { keys: 'Ctrl + A', description: 'Select all' },
      { keys: 'Ctrl + S', description: 'Save' },
      { keys: 'Ctrl + F', description: 'Find' },
    ]},
    { category: 'Browser', shortcuts: [
      { keys: 'Ctrl + T', description: 'New tab' },
      { keys: 'Ctrl + W', description: 'Close tab' },
      { keys: 'Ctrl + Tab', description: 'Next tab' },
      { keys: 'Ctrl + L', description: 'Focus address bar' },
    ]},
  ];

  // Tips
  const tips = [
    { icon: '💡', title: 'Quick Launch', text: 'Press Super key or click the grid icon to quickly open the App Drawer and launch apps.' },
    { icon: '🎨', title: 'Personalize', text: 'Go to Settings > Appearance to change themes, accent colors, and wallpapers.' },
    { icon: '⌨️', title: 'Terminal Power', text: 'Use the Terminal for quick operations. Type "help" to see all available commands.' },
    { icon: '📁', title: 'File Management', text: 'The File Manager lets you browse the virtual file system. Right-click for more options.' },
    { icon: '🖼️', title: 'Screenshots', text: 'You can open images in Image Viewer. Use scroll to zoom and drag to pan.' },
    { icon: '🎮', title: 'Games', text: 'Check out the Games app for various browser-based games. Mark favorites with the star icon!' },
    { icon: '💻', title: 'Playground', text: 'Use Playground to write HTML, CSS, and JavaScript with live preview.' },
    { icon: '🔧', title: 'Customization', text: 'In Settings > Customize, you can apply custom fonts and external CSS stylesheets.' },
  ];

  let content = $state<Record<string, string>>({
    welcome: '',
    commands: '',
    toolkit: '',
    changelog: ''
  });

  const tabs: { id: Tab; label: string; file?: string; icon: typeof BookOpen }[] = [
    { id: 'welcome', label: 'Welcome', file: '/README.md', icon: BookOpen },
    { id: 'tutorial', label: 'Tutorial', icon: ChevronRight },
    { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
    { id: 'tips', label: 'Tips', icon: Lightbulb },
    { id: 'commands', label: 'Commands', file: '/COMMANDS.md', icon: TerminalIcon },
    { id: 'toolkit', label: 'Toolkit', file: '/MOCHA.md', icon: Palette },
    { id: 'changelog', label: 'Changelog', file: '/CHANGELOG.md', icon: FileText }
  ];

  const externalLinks = [
    { label: 'Source Code', url: 'https://github.com/jsagayap/flink-de' },
    { label: 'Classic Mode', url: '/classic' }
  ];

  // Filter content based on search
  const searchResults = $derived(() => {
    if (!searchQuery.trim()) return null;
    const query = searchQuery.toLowerCase();
    const results: { tab: Tab; matches: string[] }[] = [];

    Object.entries(content).forEach(([tabId, html]) => {
      if (html) {
        // Strip HTML and search
        const text = html.replace(/<[^>]*>/g, ' ').toLowerCase();
        if (text.includes(query)) {
          // Extract matching snippets
          const matches: string[] = [];
          const words = text.split(/\s+/);
          const idx = words.findIndex(w => w.includes(query));
          if (idx !== -1) {
            const start = Math.max(0, idx - 5);
            const end = Math.min(words.length, idx + 10);
            matches.push('...' + words.slice(start, end).join(' ') + '...');
          }
          results.push({ tab: tabId as Tab, matches });
        }
      }
    });

    return results;
  });

  $effect(() => {
    // Load markdown files for tabs that have them
    tabs.filter(t => t.file).forEach(async (tab) => {
      try {
        const res = await fetch(tab.file!);
        const text = await res.text();
        content[tab.id] = marked(text) as string;
      } catch (e) {
        content[tab.id] = `<p>Failed to load ${tab.file}</p>`;
      }
    });
  });

  function selectTab(tab: Tab) {
    activeTab = tab;
    showSearch = false;
    searchQuery = '';
  }

  function closeToast() {
    showToast = false;
  }

  function nextTutorialStep() {
    if (tutorialStep < tutorialSteps.length - 1) {
      tutorialCompleted[tutorialStep] = true;
      tutorialStep++;
    }
  }

  function prevTutorialStep() {
    if (tutorialStep > 0) {
      tutorialStep--;
    }
  }

  function executeTutorialAction(action: string | null) {
    if (!action) return;
    switch (action) {
      case 'openSettings':
        windowsStore.openWindow('settings');
        break;
      case 'openTerminal':
        windowsStore.openWindow('term');
        break;
      case 'openDrawer':
        // This would require access to the drawer store
        break;
    }
  }

  function toggleSearch() {
    showSearch = !showSearch;
    if (showSearch) {
      searchQuery = '';
    }
  }

  onMount(() => {
    // Mark as visited
    settingsStore.setVisited();
  });
</script>

<div class="flex-container">
  <div class="sidebar intro-sidebar">
    <div class="sidebar-header">
      <img src="/assets/logo/icon.svg" alt="flink-de" class="sidebar-logo" />
      <span class="sidebar-title">flink-de</span>
    </div>

    <ul class="sidebar-nav">
      {#each tabs as tab}
        <li>
          <button
            class="sidebar-item"
            class:active={activeTab === tab.id}
            onclick={() => selectTab(tab.id)}
          >
            <svelte:component this={tab.icon} size={16} class="sidebar-icon" />
            {tab.label}
          </button>
        </li>
      {/each}
      <hr class="sidebar-divider" />
      {#each externalLinks as link}
        <a href={link.url} target="_blank" class="sidebar-link">
          <li class="sidebar-item">
            {link.label}
            <ExternalLink size={14} class="ml-05" />
          </li>
        </a>
      {/each}
    </ul>
  </div>

  <div class="content" style="flex: 1; position: relative;">
    <!-- Search bar -->
    <div class="intro-toolbar">
      <div class="search-wrapper" class:expanded={showSearch}>
        {#if showSearch}
          <Search size={14} class="search-icon" />
          <input
            type="text"
            class="search-input"
            placeholder="Search documentation..."
            bind:value={searchQuery}
          />
          <button class="search-close" onclick={toggleSearch}>
            <X size={14} />
          </button>
        {:else}
          <button class="search-btn" onclick={toggleSearch} title="Search">
            <Search size={16} />
          </button>
        {/if}
      </div>
    </div>

    <!-- Search Results -->
    {#if showSearch && searchQuery && searchResults()}
      <div class="search-results">
        {#if searchResults()!.length === 0}
          <p class="no-results">No results found for "{searchQuery}"</p>
        {:else}
          {#each searchResults()! as result}
            <button class="search-result" onclick={() => selectTab(result.tab)}>
              <span class="result-tab">{tabs.find(t => t.id === result.tab)?.label}</span>
              <span class="result-preview">{result.matches[0]}</span>
            </button>
          {/each}
        {/if}
      </div>
    {:else}
      <div class="intro-content lh-175 padded-lg">
        {#if activeTab === 'tutorial'}
          <!-- Interactive Tutorial -->
          <div class="tutorial-container">
            <div class="tutorial-progress">
              {#each tutorialSteps as step, i}
                <div
                  class="progress-dot"
                  class:active={i === tutorialStep}
                  class:completed={tutorialCompleted[i]}
                ></div>
              {/each}
            </div>

            <div class="tutorial-card">
              <h2 class="tutorial-title">{tutorialSteps[tutorialStep].title}</h2>
              <p class="tutorial-desc">{tutorialSteps[tutorialStep].description}</p>

              {#if tutorialSteps[tutorialStep].action}
                <button
                  class="tutorial-action button"
                  onclick={() => executeTutorialAction(tutorialSteps[tutorialStep].action)}
                >
                  Try it now
                </button>
              {/if}
            </div>

            <div class="tutorial-nav">
              <button
                class="button"
                onclick={prevTutorialStep}
                disabled={tutorialStep === 0}
              >
                Previous
              </button>
              <span class="tutorial-counter">
                {tutorialStep + 1} / {tutorialSteps.length}
              </span>
              {#if tutorialStep === tutorialSteps.length - 1}
                <button class="button" onclick={() => activeTab = 'welcome'}>
                  <Check size={14} />
                  Finish
                </button>
              {:else}
                <button class="button" onclick={nextTutorialStep}>
                  Next
                </button>
              {/if}
            </div>
          </div>

        {:else if activeTab === 'shortcuts'}
          <!-- Keyboard Shortcuts -->
          <h1>Keyboard Shortcuts</h1>
          <p>Here are the keyboard shortcuts available in flink-de:</p>

          {#each keyboardShortcuts as category}
            <h3>{category.category}</h3>
            <table class="shortcuts-table">
              <thead>
                <tr>
                  <th>Shortcut</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {#each category.shortcuts as shortcut}
                  <tr>
                    <td><kbd>{shortcut.keys}</kbd></td>
                    <td>{shortcut.description}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/each}

        {:else if activeTab === 'tips'}
          <!-- Tips Section -->
          <h1>Tips & Tricks</h1>
          <p>Get the most out of flink-de with these helpful tips:</p>

          <div class="tips-grid">
            {#each tips as tip}
              <div class="tip-card">
                <span class="tip-icon">{tip.icon}</span>
                <div class="tip-content">
                  <h4 class="tip-title">{tip.title}</h4>
                  <p class="tip-text">{tip.text}</p>
                </div>
              </div>
            {/each}
          </div>

        {:else if content[activeTab]}
          {@html content[activeTab]}
        {:else}
          <p>Loading...</p>
        {/if}
      </div>
    {/if}

    {#if showToast}
      <div class="toast">
        <span>This window will only show up once on startup, you can access this anytime in the app drawer.</span>
        <button class="toast-close ml-10" onclick={closeToast}>×</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .intro-sidebar {
    min-width: 180px;
  }

  .sidebar-header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 16px 12px;
    border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  .sidebar-logo {
    width: 32px;
    height: 32px;
  }

  .sidebar-title {
    font-weight: 600;
    font-size: 14px;
  }

  .sidebar-item :global(.sidebar-icon) {
    margin-right: 8px;
    opacity: 0.7;
  }

  .intro-toolbar {
    display: flex;
    justify-content: flex-end;
    padding: 8px 16px;
    border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  .search-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .search-wrapper.expanded {
    flex: 1;
    max-width: 400px;
    background: var(--bg-secondary);
    border-radius: 4px;
    padding: 4px 8px;
  }

  .search-wrapper :global(.search-icon) {
    color: var(--text-secondary);
  }

  .search-input {
    flex: 1;
    background: none;
    border: none;
    color: var(--text-primary);
    font-size: 14px;
  }

  .search-input:focus {
    outline: none;
  }

  .search-btn, .search-close {
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 4px;
    display: flex;
  }

  .search-btn:hover, .search-close:hover {
    color: var(--text-primary);
  }

  .search-results {
    padding: 16px;
    border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  .no-results {
    color: var(--text-secondary);
    text-align: center;
    padding: 20px;
  }

  .search-result {
    display: block;
    width: 100%;
    padding: 12px;
    background: var(--bg-secondary);
    border: none;
    border-radius: 4px;
    margin-bottom: 8px;
    cursor: pointer;
    text-align: left;
  }

  .search-result:hover {
    background: var(--bg-hover, rgba(255,255,255,0.1));
  }

  .result-tab {
    font-weight: 600;
    font-size: 12px;
    color: rgb(var(--accent));
    display: block;
    margin-bottom: 4px;
  }

  .result-preview {
    font-size: 13px;
    color: var(--text-secondary);
  }

  /* Tutorial Styles */
  .tutorial-container {
    max-width: 600px;
    margin: 0 auto;
    padding: 40px 20px;
  }

  .tutorial-progress {
    display: flex;
    justify-content: center;
    gap: 8px;
    margin-bottom: 40px;
  }

  .progress-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--bg-secondary);
    transition: background 0.3s;
  }

  .progress-dot.active {
    background: rgb(var(--accent));
  }

  .progress-dot.completed {
    background: rgba(var(--accent), 0.5);
  }

  .tutorial-card {
    background: var(--bg-secondary);
    border-radius: 12px;
    padding: 40px;
    text-align: center;
    margin-bottom: 30px;
  }

  .tutorial-title {
    font-size: 24px;
    margin: 0 0 16px;
  }

  .tutorial-desc {
    font-size: 16px;
    line-height: 1.6;
    color: var(--text-secondary);
    margin: 0 0 20px;
  }

  .tutorial-action {
    background: rgb(var(--accent));
    color: white;
  }

  .tutorial-nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .tutorial-counter {
    font-size: 13px;
    color: var(--text-secondary);
  }

  /* Shortcuts Styles */
  .shortcuts-table {
    margin-bottom: 24px;
  }

  .shortcuts-table kbd {
    display: inline-block;
    padding: 4px 8px;
    font-family: monospace;
    font-size: 12px;
    background: var(--bg-secondary);
    border-radius: 4px;
    border: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  /* Tips Styles */
  .tips-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 16px;
    margin-top: 20px;
  }

  .tip-card {
    display: flex;
    gap: 12px;
    padding: 16px;
    background: var(--bg-secondary);
    border-radius: 8px;
  }

  .tip-icon {
    font-size: 24px;
  }

  .tip-content {
    flex: 1;
  }

  .tip-title {
    margin: 0 0 4px;
    font-size: 14px;
  }

  .tip-text {
    margin: 0;
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }

  /* Content Styles */
  .intro-content :global(h1) {
    margin-top: 0;
  }

  .intro-content :global(pre) {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    padding: 1em;
    border-radius: 8px;
    overflow-x: auto;
  }

  .intro-content :global(code) {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: monospace;
  }

  .intro-content :global(pre code) {
    background: none;
    padding: 0;
  }

  .intro-content :global(table) {
    border-collapse: collapse;
    width: 100%;
  }

  .intro-content :global(th),
  .intro-content :global(td) {
    border: 1px solid rgba(var(--contrast-2-rgb), 0.2);
    padding: 8px 12px;
    text-align: left;
  }

  .intro-content :global(th) {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }
</style>
