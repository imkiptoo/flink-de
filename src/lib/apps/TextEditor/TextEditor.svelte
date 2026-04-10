<script lang="ts">
  import { FilePlus, FolderOpen, Save, X, ZoomIn, ZoomOut, WrapText, Eye, Search, Replace, Undo, Redo, FileText, ChevronDown, ChevronUp } from 'lucide-svelte';
  import { marked } from 'marked';
  import { windowsStore } from '$lib/stores';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  interface EditorTab {
    id: string;
    fileName: string;
    content: string;
    isDirty: boolean;
    undoStack: string[];
    redoStack: string[];
  }

  let { windowId }: Props = $props();

  // Tab management
  let tabs = $state<EditorTab[]>([{
    id: crypto.randomUUID(),
    fileName: 'Untitled',
    content: '',
    isDirty: false,
    undoStack: [],
    redoStack: []
  }]);
  let activeTabId = $state(tabs[0].id);

  // Get active tab
  const activeTab = $derived(tabs.find(t => t.id === activeTabId) ?? tabs[0]);

  // Editor state
  let fontSize = $state(12);
  let wordWrap = $state(false);
  let showPreview = $state(false);
  let lineNum = $state(1);
  let colNum = $state(0);
  let statusMessage = $state('');
  let fileInput: HTMLInputElement;
  let textareaEl: HTMLTextAreaElement;

  // Find/Replace state
  let showFindReplace = $state(false);
  let findText = $state('');
  let replaceText = $state('');
  let findCaseSensitive = $state(false);
  let findMatchCount = $state(0);
  let currentMatchIndex = $state(0);

  // Go to line state
  let showGoToLine = $state(false);
  let goToLineNumber = $state('');

  // Recent files
  let recentFiles = $state<string[]>([]);

  // Check if markdown file
  const isMarkdown = $derived(activeTab.fileName.endsWith('.md'));

  // Rendered markdown
  const renderedContent = $derived(isMarkdown ? marked(activeTab.content) as string : '');

  // Word count
  const wordCount = $derived(() => {
    const text = activeTab.content.trim();
    if (!text) return 0;
    return text.split(/\s+/).length;
  });

  // Character count
  const charCount = $derived(activeTab.content.length);

  // Line count
  const lineCount = $derived(activeTab.content.split('\n').length);

  function updateActiveContent(newContent: string) {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab) {
      // Save to undo stack
      if (tab.content !== newContent) {
        tab.undoStack.push(tab.content);
        tab.redoStack = [];
        if (tab.undoStack.length > 100) tab.undoStack.shift();
      }
      tab.content = newContent;
      tab.isDirty = true;
    }
  }

  function createNewTab() {
    const newTab: EditorTab = {
      id: crypto.randomUUID(),
      fileName: 'Untitled',
      content: '',
      isDirty: false,
      undoStack: [],
      redoStack: []
    };
    tabs = [...tabs, newTab];
    activeTabId = newTab.id;
    statusMessage = 'New file created';
  }

  function closeTab(tabId: string) {
    const tab = tabs.find(t => t.id === tabId);
    if (tab?.isDirty) {
      if (!confirm(`${tab.fileName} has unsaved changes. Close anyway?`)) {
        return;
      }
    }

    if (tabs.length === 1) {
      // Reset the tab instead of closing
      tabs[0] = {
        id: crypto.randomUUID(),
        fileName: 'Untitled',
        content: '',
        isDirty: false,
        undoStack: [],
        redoStack: []
      };
      activeTabId = tabs[0].id;
    } else {
      const index = tabs.findIndex(t => t.id === tabId);
      tabs = tabs.filter(t => t.id !== tabId);
      if (activeTabId === tabId) {
        activeTabId = tabs[Math.max(0, index - 1)].id;
      }
    }
  }

  function selectTab(tabId: string) {
    activeTabId = tabId;
  }

  function newFile() {
    createNewTab();
    showPreview = false;
  }

  function openFile() {
    fileInput?.click();
  }

  function handleFileSelect(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;

      // Check if file is already open
      const existingTab = tabs.find(t => t.fileName === file.name);
      if (existingTab) {
        activeTabId = existingTab.id;
        return;
      }

      // Create new tab for the file
      const newTab: EditorTab = {
        id: crypto.randomUUID(),
        fileName: file.name,
        content,
        isDirty: false,
        undoStack: [],
        redoStack: []
      };
      tabs = [...tabs, newTab];
      activeTabId = newTab.id;

      // Add to recent files
      if (!recentFiles.includes(file.name)) {
        recentFiles = [file.name, ...recentFiles.slice(0, 9)];
      }

      statusMessage = `File opened: ${file.name}`;

      // Auto-show preview for markdown files
      if (file.name.endsWith('.md')) {
        showPreview = true;
      }
    };
    reader.readAsText(file);
    input.value = ''; // Reset for same file selection
  }

  function saveFile() {
    const content = activeTab.content.replace(/\n/g, '\r\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeTab.fileName;
    a.click();
    URL.revokeObjectURL(url);

    const tab = tabs.find(t => t.id === activeTabId);
    if (tab) tab.isDirty = false;
    statusMessage = `File saved as: ${activeTab.fileName}`;
  }

  function closeEditor() {
    windowsStore.closeWindow('ed');
  }

  function increaseFontSize() {
    fontSize = Math.min(fontSize + 1, 32);
  }

  function decreaseFontSize() {
    fontSize = Math.max(fontSize - 1, 8);
  }

  function toggleWordWrap() {
    wordWrap = !wordWrap;
  }

  function togglePreview() {
    showPreview = !showPreview;
  }

  function updatePosition(e: Event) {
    const textarea = e.target as HTMLTextAreaElement;
    const text = textarea.value.substring(0, textarea.selectionStart);
    const lines = text.split('\n');
    lineNum = lines.length;
    colNum = lines[lines.length - 1].length;
    statusMessage = '';
  }

  function renameFile() {
    const newName = prompt('Enter new file name:', activeTab.fileName);
    if (newName) {
      const tab = tabs.find(t => t.id === activeTabId);
      if (tab) {
        tab.fileName = newName;
        tab.isDirty = true;
      }
      windowsStore.updateWindowTitle('ed', newName);

      // Auto-show preview for markdown files
      if (newName.endsWith('.md')) {
        showPreview = true;
      } else {
        showPreview = false;
      }
    }
  }

  // Undo/Redo
  function undo() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab && tab.undoStack.length > 0) {
      tab.redoStack.push(tab.content);
      tab.content = tab.undoStack.pop()!;
    }
  }

  function redo() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab && tab.redoStack.length > 0) {
      tab.undoStack.push(tab.content);
      tab.content = tab.redoStack.pop()!;
    }
  }

  // Find functions
  function toggleFindReplace() {
    showFindReplace = !showFindReplace;
    if (showFindReplace) {
      showGoToLine = false;
    }
  }

  function findNext() {
    if (!findText) return;

    const content = activeTab.content;
    const searchContent = findCaseSensitive ? content : content.toLowerCase();
    const searchTerm = findCaseSensitive ? findText : findText.toLowerCase();

    // Find all matches
    const matches: number[] = [];
    let pos = 0;
    while ((pos = searchContent.indexOf(searchTerm, pos)) !== -1) {
      matches.push(pos);
      pos++;
    }

    findMatchCount = matches.length;

    if (matches.length === 0) {
      statusMessage = 'No matches found';
      return;
    }

    // Find next match from cursor position
    const cursorPos = textareaEl?.selectionEnd ?? 0;
    let nextIndex = matches.findIndex(m => m >= cursorPos);
    if (nextIndex === -1) nextIndex = 0;

    currentMatchIndex = nextIndex + 1;

    // Select the match
    if (textareaEl) {
      textareaEl.focus();
      textareaEl.setSelectionRange(matches[nextIndex], matches[nextIndex] + findText.length);
    }

    statusMessage = `Match ${currentMatchIndex} of ${findMatchCount}`;
  }

  function findPrevious() {
    if (!findText) return;

    const content = activeTab.content;
    const searchContent = findCaseSensitive ? content : content.toLowerCase();
    const searchTerm = findCaseSensitive ? findText : findText.toLowerCase();

    // Find all matches
    const matches: number[] = [];
    let pos = 0;
    while ((pos = searchContent.indexOf(searchTerm, pos)) !== -1) {
      matches.push(pos);
      pos++;
    }

    findMatchCount = matches.length;

    if (matches.length === 0) {
      statusMessage = 'No matches found';
      return;
    }

    // Find previous match from cursor position
    const cursorPos = textareaEl?.selectionStart ?? 0;
    let prevIndex = -1;
    for (let i = matches.length - 1; i >= 0; i--) {
      if (matches[i] < cursorPos) {
        prevIndex = i;
        break;
      }
    }
    if (prevIndex === -1) prevIndex = matches.length - 1;

    currentMatchIndex = prevIndex + 1;

    // Select the match
    if (textareaEl) {
      textareaEl.focus();
      textareaEl.setSelectionRange(matches[prevIndex], matches[prevIndex] + findText.length);
    }

    statusMessage = `Match ${currentMatchIndex} of ${findMatchCount}`;
  }

  function replaceCurrent() {
    if (!findText || !textareaEl) return;

    const start = textareaEl.selectionStart;
    const end = textareaEl.selectionEnd;
    const selectedText = activeTab.content.substring(start, end);

    const matchesFind = findCaseSensitive
      ? selectedText === findText
      : selectedText.toLowerCase() === findText.toLowerCase();

    if (matchesFind) {
      const newContent = activeTab.content.substring(0, start) + replaceText + activeTab.content.substring(end);
      updateActiveContent(newContent);
      textareaEl.setSelectionRange(start, start + replaceText.length);
      findNext();
    } else {
      findNext();
    }
  }

  function replaceAll() {
    if (!findText) return;

    const flags = findCaseSensitive ? 'g' : 'gi';
    const regex = new RegExp(findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
    const newContent = activeTab.content.replace(regex, replaceText);
    const count = (activeTab.content.match(regex) || []).length;

    updateActiveContent(newContent);
    statusMessage = `Replaced ${count} occurrences`;
    findMatchCount = 0;
    currentMatchIndex = 0;
  }

  // Go to line
  function toggleGoToLine() {
    showGoToLine = !showGoToLine;
    if (showGoToLine) {
      showFindReplace = false;
    }
  }

  function goToLine() {
    const line = parseInt(goToLineNumber);
    if (isNaN(line) || line < 1) return;

    const lines = activeTab.content.split('\n');
    const targetLine = Math.min(line, lines.length);

    let pos = 0;
    for (let i = 0; i < targetLine - 1; i++) {
      pos += lines[i].length + 1;
    }

    if (textareaEl) {
      textareaEl.focus();
      textareaEl.setSelectionRange(pos, pos);
      // Scroll to position
      const lineHeight = fontSize * 1.5;
      textareaEl.scrollTop = (targetLine - 1) * lineHeight;
    }

    lineNum = targetLine;
    colNum = 0;
    showGoToLine = false;
    goToLineNumber = '';
    statusMessage = `Jumped to line ${targetLine}`;
  }

  // Keyboard shortcuts
  function handleKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 's':
          e.preventDefault();
          saveFile();
          break;
        case 'f':
          e.preventDefault();
          showFindReplace = true;
          showGoToLine = false;
          break;
        case 'h':
          e.preventDefault();
          showFindReplace = true;
          showGoToLine = false;
          break;
        case 'g':
          e.preventDefault();
          showGoToLine = true;
          showFindReplace = false;
          break;
        case 'n':
          e.preventDefault();
          newFile();
          break;
        case 'o':
          e.preventDefault();
          openFile();
          break;
        case 'z':
          if (!e.shiftKey) {
            e.preventDefault();
            undo();
          }
          break;
        case 'y':
          e.preventDefault();
          redo();
          break;
      }
    }

    if (e.key === 'Escape') {
      showFindReplace = false;
      showGoToLine = false;
    }

    if (e.key === 'F3') {
      e.preventDefault();
      if (e.shiftKey) {
        findPrevious();
      } else {
        findNext();
      }
    }
  }

  onMount(() => {
    textareaEl?.focus();
  });
</script>

<svelte:window on:keydown={handleKeydown} />

<input
  type="file"
  bind:this={fileInput}
  onchange={handleFileSelect}
  style="display: none;"
  accept=".txt,.md,.js,.ts,.css,.html,.json,.xml,.yaml,.yml,.svg"
/>

<ul class="menu-bar">
  <li class="menu-item dropdown">
    File
    <div class="dropdown-content">
      <button class="dropdown-item" onclick={newFile}>New <span class="shortcut">Ctrl+N</span></button>
      <button class="dropdown-item" onclick={openFile}>Open... <span class="shortcut">Ctrl+O</span></button>
      <button class="dropdown-item" onclick={saveFile}>Save As... <span class="shortcut">Ctrl+S</span></button>
      <hr class="dropdown-divider" />
      {#if recentFiles.length > 0}
        <span class="dropdown-label">Recent Files</span>
        {#each recentFiles.slice(0, 5) as file}
          <button class="dropdown-item recent">{file}</button>
        {/each}
        <hr class="dropdown-divider" />
      {/if}
      <button class="dropdown-item" onclick={closeEditor}>Exit</button>
    </div>
  </li>
  <li class="menu-item dropdown">
    Edit
    <div class="dropdown-content">
      <button class="dropdown-item" onclick={undo} disabled={activeTab.undoStack.length === 0}>Undo <span class="shortcut">Ctrl+Z</span></button>
      <button class="dropdown-item" onclick={redo} disabled={activeTab.redoStack.length === 0}>Redo <span class="shortcut">Ctrl+Y</span></button>
      <hr class="dropdown-divider" />
      <button class="dropdown-item" onclick={toggleFindReplace}>Find/Replace <span class="shortcut">Ctrl+F</span></button>
      <button class="dropdown-item" onclick={toggleGoToLine}>Go to Line <span class="shortcut">Ctrl+G</span></button>
    </div>
  </li>
  <li class="menu-item dropdown">
    View
    <div class="dropdown-content">
      <button class="dropdown-item" onclick={increaseFontSize}>Zoom In</button>
      <button class="dropdown-item" onclick={decreaseFontSize}>Zoom Out</button>
      <button class="dropdown-item" onclick={toggleWordWrap}>
        {wordWrap ? '✓' : ''} Word Wrap
      </button>
      {#if isMarkdown}
        <hr class="dropdown-divider" />
        <button class="dropdown-item" onclick={togglePreview}>
          {showPreview ? '✓' : ''} Markdown Preview
        </button>
      {/if}
    </div>
  </li>
</ul>

<div class="toolbar">
  <div class="toolbar-left">
    <button class="toolbar-button" onclick={newFile} title="New (Ctrl+N)">
      <FilePlus size={16} />
    </button>
    <button class="toolbar-button" onclick={openFile} title="Open (Ctrl+O)">
      <FolderOpen size={16} />
    </button>
    <button class="toolbar-button" onclick={saveFile} title="Save (Ctrl+S)">
      <Save size={16} />
    </button>
    <div class="toolbar-divider"></div>
    <button class="toolbar-button" onclick={undo} title="Undo (Ctrl+Z)" disabled={activeTab.undoStack.length === 0}>
      <Undo size={16} />
    </button>
    <button class="toolbar-button" onclick={redo} title="Redo (Ctrl+Y)" disabled={activeTab.redoStack.length === 0}>
      <Redo size={16} />
    </button>
    <div class="toolbar-divider"></div>
    <button class="toolbar-button" onclick={toggleFindReplace} title="Find/Replace (Ctrl+F)" class:active={showFindReplace}>
      <Search size={16} />
    </button>
  </div>
  <div class="toolbar-right">
    <button class="toolbar-button" onclick={decreaseFontSize} title="Decrease Font Size">
      <ZoomOut size={16} />
    </button>
    <button class="toolbar-button" onclick={increaseFontSize} title="Increase Font Size">
      <ZoomIn size={16} />
    </button>
    <button class="toolbar-button" onclick={toggleWordWrap} title="Toggle Word Wrap" class:active={wordWrap}>
      <WrapText size={16} />
    </button>
    {#if isMarkdown}
      <button class="toolbar-button" onclick={togglePreview} title="Toggle Preview" class:active={showPreview}>
        <Eye size={16} />
      </button>
    {/if}
  </div>
</div>

<!-- Tab bar -->
{#if tabs.length > 1 || tabs[0].fileName !== 'Untitled'}
<div class="tab-bar">
  {#each tabs as tab}
    <div
      class="tab"
      class:active={tab.id === activeTabId}
      onclick={() => selectTab(tab.id)}
      onkeydown={(e) => e.key === 'Enter' && selectTab(tab.id)}
      role="tab"
      tabindex="0"
    >
      <FileText size={12} />
      <span class="tab-name">{tab.fileName}{tab.isDirty ? ' •' : ''}</span>
      <button class="tab-close" onclick={(e) => { e.stopPropagation(); closeTab(tab.id); }} title="Close">
        <X size={12} />
      </button>
    </div>
  {/each}
  <button class="tab-add" onclick={createNewTab} title="New Tab">
    <FilePlus size={14} />
  </button>
</div>
{/if}

<!-- Find/Replace panel -->
{#if showFindReplace}
<div class="find-replace-panel">
  <div class="find-row">
    <Search size={14} />
    <input
      type="text"
      class="find-input"
      placeholder="Find..."
      bind:value={findText}
      onkeydown={(e) => e.key === 'Enter' && findNext()}
    />
    <button class="find-btn" onclick={findPrevious} title="Previous (Shift+F3)">
      <ChevronUp size={14} />
    </button>
    <button class="find-btn" onclick={findNext} title="Next (F3)">
      <ChevronDown size={14} />
    </button>
    <label class="find-option">
      <input type="checkbox" bind:checked={findCaseSensitive} />
      Aa
    </label>
    {#if findMatchCount > 0}
      <span class="find-count">{currentMatchIndex}/{findMatchCount}</span>
    {/if}
  </div>
  <div class="find-row">
    <Replace size={14} />
    <input
      type="text"
      class="find-input"
      placeholder="Replace with..."
      bind:value={replaceText}
      onkeydown={(e) => e.key === 'Enter' && replaceCurrent()}
    />
    <button class="find-btn text" onclick={replaceCurrent}>Replace</button>
    <button class="find-btn text" onclick={replaceAll}>Replace All</button>
  </div>
  <button class="find-close" onclick={() => showFindReplace = false}>
    <X size={14} />
  </button>
</div>
{/if}

<!-- Go to Line panel -->
{#if showGoToLine}
<div class="goto-panel">
  <span>Go to line:</span>
  <input
    type="number"
    class="goto-input"
    bind:value={goToLineNumber}
    onkeydown={(e) => e.key === 'Enter' && goToLine()}
    min="1"
    max={lineCount}
    placeholder="1"
  />
  <span class="goto-hint">/ {lineCount}</span>
  <button class="find-btn text" onclick={goToLine}>Go</button>
  <button class="find-close" onclick={() => showGoToLine = false}>
    <X size={14} />
  </button>
</div>
{/if}

<div class="editor-container">
  <textarea
    class="text-area editor-area"
    bind:this={textareaEl}
    bind:value={activeTab.content}
    oninput={(e) => {
      updateActiveContent((e.target as HTMLTextAreaElement).value);
      updatePosition(e);
    }}
    onclick={updatePosition}
    onkeyup={updatePosition}
    style:font-size="{fontSize}px"
    style:white-space={wordWrap ? 'pre-wrap' : 'pre'}
    spellcheck="false"
  ></textarea>

  {#if showPreview && isMarkdown}
    <div class="editor-preview visible lh-175 padded-lg">
      {@html renderedContent}
    </div>
  {/if}
</div>

<div class="status-bar">
  <div class="status-bar-content">
    <span class="status-bar-label">{statusMessage}</span>
  </div>
  <div class="status-bar-content">
    <span class="status-bar-label">{wordCount()} words</span>
    <span class="status-bar-label">{charCount} chars</span>
    <button class="status-bar-label btn" onclick={renameFile}>
      {activeTab.fileName}
    </button>
    <button class="status-bar-label btn" onclick={toggleGoToLine}>
      Ln {lineNum}, Col {colNum}
    </button>
  </div>
</div>

<style>
  .editor-preview :global(pre) {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    padding: 1em;
    border-radius: 8px;
    overflow-x: auto;
  }

  .editor-preview :global(code) {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: monospace;
  }

  .editor-preview :global(pre code) {
    background: none;
    padding: 0;
  }

  .toolbar-divider {
    width: 1px;
    height: 20px;
    background-color: rgba(var(--contrast-2-rgb), 0.2);
    margin: 0 4px;
  }

  .toolbar-button.active {
    background-color: rgba(var(--accent-rgb), 0.2);
  }

  .shortcut {
    float: right;
    opacity: 0.5;
    font-size: 11px;
    margin-left: 16px;
  }

  .dropdown-label {
    display: block;
    font-size: 11px;
    color: rgba(var(--text-color-rgb), 0.5);
    padding: 4px 8px;
  }

  .dropdown-item.recent {
    font-size: 12px;
    padding-left: 16px;
  }

  /* Tab bar */
  .tab-bar {
    display: flex;
    align-items: center;
    background-color: rgba(var(--contrast-2-rgb), 0.03);
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    overflow-x: auto;
    flex-shrink: 0;
  }

  .tab {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px 6px 12px;
    font-size: 12px;
    border-right: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    white-space: nowrap;
    max-width: 180px;
  }

  .tab:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.05);
  }

  .tab.active {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .tab-name {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tab-close {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2px;
    border-radius: 4px;
    opacity: 0.5;
  }

  .tab-close:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.2);
    opacity: 1;
  }

  .tab-add {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 6px 12px;
    opacity: 0.6;
  }

  .tab-add:hover {
    opacity: 1;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
  }

  /* Find/Replace panel */
  .find-replace-panel,
  .goto-panel {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 12px;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    position: relative;
    flex-shrink: 0;
  }

  .goto-panel {
    flex-direction: row;
    align-items: center;
  }

  .find-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .find-input {
    flex: 1;
    padding: 4px 8px;
    font-size: 12px;
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    border: 1px solid rgba(var(--contrast-2-rgb), 0.15);
    border-radius: 4px;
    color: var(--text-color);
    outline: none;
  }

  .find-input:focus {
    border-color: var(--accent-color);
  }

  .goto-input {
    width: 80px;
    padding: 4px 8px;
    font-size: 12px;
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    border: 1px solid rgba(var(--contrast-2-rgb), 0.15);
    border-radius: 4px;
    color: var(--text-color);
    outline: none;
  }

  .goto-hint {
    font-size: 12px;
    opacity: 0.5;
  }

  .find-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    border-radius: 4px;
  }

  .find-btn:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.15);
  }

  .find-btn.text {
    padding: 4px 12px;
    font-size: 12px;
  }

  .find-option {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    padding: 4px 8px;
    border-radius: 4px;
    cursor: pointer;
  }

  .find-option:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .find-option input {
    display: none;
  }

  .find-option:has(input:checked) {
    background-color: rgba(var(--accent-rgb), 0.2);
  }

  .find-count {
    font-size: 11px;
    opacity: 0.6;
    min-width: 50px;
    text-align: center;
  }

  .find-close {
    position: absolute;
    top: 8px;
    right: 8px;
    padding: 4px;
    border-radius: 4px;
    opacity: 0.6;
  }

  .find-close:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.15);
    opacity: 1;
  }
</style>
