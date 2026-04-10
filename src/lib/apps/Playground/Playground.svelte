<script lang="ts">
  import { Play, Trash2, RotateCw, Settings, Terminal, Download, Maximize2, Minimize2, FolderOpen, Save, Plus, FileCode, Copy, Check } from 'lucide-svelte';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  interface Project {
    id: string;
    name: string;
    html: string;
    css: string;
    js: string;
  }

  interface ConsoleEntry {
    type: 'log' | 'warn' | 'error' | 'info';
    message: string;
    timestamp: Date;
  }

  // Code templates
  const TEMPLATES: Record<string, { name: string; html: string; css: string; js: string }> = {
    blank: {
      name: 'Blank',
      html: `<!DOCTYPE html>
<html>
<head>
  <title>My Page</title>
</head>
<body>
  <h1>Hello, World!</h1>
</body>
</html>`,
      css: `body {
  font-family: sans-serif;
  padding: 20px;
}`,
      js: `// Your JavaScript here`
    },
    bootstrap: {
      name: 'Bootstrap 5',
      html: `<!DOCTYPE html>
<html>
<head>
  <title>Bootstrap Page</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
  <div class="container py-4">
    <h1 class="mb-4">Bootstrap Example</h1>
    <div class="card">
      <div class="card-body">
        <h5 class="card-title">Card title</h5>
        <p class="card-text">Some quick example text.</p>
        <button class="btn btn-primary">Go somewhere</button>
      </div>
    </div>
  </div>
  <` + `script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></` + `script>
</body>
</html>`,
      css: `/* Custom styles */`,
      js: `// Bootstrap JS is loaded via CDN`
    },
    animation: {
      name: 'CSS Animation',
      html: `<!DOCTYPE html>
<html>
<head>
  <title>Animation Demo</title>
</head>
<body>
  <div class="container">
    <div class="box"></div>
    <div class="box delay-1"></div>
    <div class="box delay-2"></div>
  </div>
</body>
</html>`,
      css: `body {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  margin: 0;
  background: #1a1a2e;
}

.container {
  display: flex;
  gap: 20px;
}

.box {
  width: 50px;
  height: 50px;
  background: linear-gradient(45deg, #e94560, #0f3460);
  border-radius: 10px;
  animation: bounce 1s ease-in-out infinite;
}

.delay-1 { animation-delay: 0.2s; }
.delay-2 { animation-delay: 0.4s; }

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-30px); }
}`,
      js: `// Animation is pure CSS!`
    },
    canvas: {
      name: 'Canvas Drawing',
      html: `<!DOCTYPE html>
<html>
<head>
  <title>Canvas Demo</title>
</head>
<body>
  <canvas id="canvas" width="400" height="300"></canvas>
</body>
</html>`,
      css: `body {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  margin: 0;
  background: #333;
}

canvas {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.3);
}`,
      js: `const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Draw some shapes
ctx.fillStyle = '#3498db';
ctx.fillRect(50, 50, 100, 80);

ctx.fillStyle = '#e74c3c';
ctx.beginPath();
ctx.arc(250, 100, 50, 0, Math.PI * 2);
ctx.fill();

ctx.strokeStyle = '#2ecc71';
ctx.lineWidth = 3;
ctx.beginPath();
ctx.moveTo(100, 200);
ctx.lineTo(300, 200);
ctx.stroke();

console.log('Canvas drawn!');`
    },
    flexbox: {
      name: 'Flexbox Layout',
      html: `<!DOCTYPE html>
<html>
<head>
  <title>Flexbox Demo</title>
</head>
<body>
  <div class="container">
    <div class="item">1</div>
    <div class="item">2</div>
    <div class="item">3</div>
    <div class="item">4</div>
    <div class="item">5</div>
  </div>
</body>
</html>`,
      css: `body {
  margin: 0;
  padding: 20px;
  background: #2c3e50;
}

.container {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  justify-content: center;
}

.item {
  width: 80px;
  height: 80px;
  background: #3498db;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-family: sans-serif;
  border-radius: 8px;
  transition: transform 0.3s, background 0.3s;
}

.item:hover {
  transform: scale(1.1);
  background: #2980b9;
}`,
      js: `console.log('Hover over the boxes!');`
    },
    form: {
      name: 'Form Example',
      html: `<!DOCTYPE html>
<html>
<head>
  <title>Form Demo</title>
</head>
<body>
  <form id="myForm">
    <h2>Contact Form</h2>
    <div class="form-group">
      <label for="name">Name</label>
      <input type="text" id="name" required>
    </div>
    <div class="form-group">
      <label for="email">Email</label>
      <input type="email" id="email" required>
    </div>
    <div class="form-group">
      <label for="message">Message</label>
      <textarea id="message" rows="4" required></textarea>
    </div>
    <button type="submit">Submit</button>
  </form>
</body>
</html>`,
      css: `body {
  font-family: sans-serif;
  background: #f5f5f5;
  display: flex;
  justify-content: center;
  padding: 20px;
}

form {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  width: 100%;
  max-width: 400px;
}

h2 {
  margin-top: 0;
  color: #333;
}

.form-group {
  margin-bottom: 15px;
}

label {
  display: block;
  margin-bottom: 5px;
  color: #666;
}

input, textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 14px;
  box-sizing: border-box;
}

input:focus, textarea:focus {
  outline: none;
  border-color: #3498db;
}

button {
  width: 100%;
  padding: 12px;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 5px;
  font-size: 16px;
  cursor: pointer;
}

button:hover {
  background: #2980b9;
}`,
      js: `document.getElementById('myForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const message = document.getElementById('message').value;

  console.log('Form submitted!');
  console.log('Name:', name);
  console.log('Email:', email);
  console.log('Message:', message);

  alert('Form submitted! Check the console.');
});`
    }
  };

  // Project management
  let projects = $state<Project[]>([{
    id: crypto.randomUUID(),
    name: 'Untitled',
    html: TEMPLATES.blank.html,
    css: TEMPLATES.blank.css,
    js: TEMPLATES.blank.js
  }]);
  let activeProjectId = $state(projects[0].id);
  let activeProject = $derived(projects.find(p => p.id === activeProjectId) || projects[0]);

  let htmlCode = $state(TEMPLATES.blank.html);
  let cssCode = $state(TEMPLATES.blank.css);
  let jsCode = $state(TEMPLATES.blank.js);

  let activeTab = $state<'html' | 'css' | 'js'>('html');
  let liveReload = $state(true);
  let tabSpaces = $state(2);
  let showConsole = $state(false);
  let consoleOutput = $state<ConsoleEntry[]>([
    { type: 'info', message: 'Welcome to the Playground console.', timestamp: new Date() }
  ]);
  let statusMessage = $state('');
  let isVertical = $state(false);
  let showSettings = $state(false);
  let isFullscreen = $state(false);
  let showTemplates = $state(false);
  let autoSave = $state(true);
  let fontSize = $state(14);
  let showLineNumbers = $state(true);
  let copied = $state(false);

  let previewFrame: HTMLIFrameElement;
  let reloadTimeout: ReturnType<typeof setTimeout>;
  let saveTimeout: ReturnType<typeof setTimeout>;

  // Sync code with active project
  $effect(() => {
    if (activeProject) {
      htmlCode = activeProject.html;
      cssCode = activeProject.css;
      jsCode = activeProject.js;
    }
  });

  function saveToProject() {
    const idx = projects.findIndex(p => p.id === activeProjectId);
    if (idx !== -1) {
      projects[idx] = {
        ...projects[idx],
        html: htmlCode,
        css: cssCode,
        js: jsCode
      };
    }
  }

  function runCode() {
    if (!previewFrame) return;

    const startTime = performance.now();

    try {
      const doc = previewFrame.contentDocument;
      if (!doc) return;

      // Clear previous content
      doc.open();
      doc.write(htmlCode);
      doc.close();

      // Add CSS
      const style = doc.createElement('style');
      style.textContent = cssCode;
      doc.head?.appendChild(style);

      // Intercept console methods
      const consoleScript = doc.createElement('script');
      consoleScript.textContent = `
        (function() {
          const originalLog = console.log;
          const originalWarn = console.warn;
          const originalError = console.error;
          const originalInfo = console.info;

          function sendToParent(type, args) {
            window.parent.postMessage({
              type: 'console',
              logType: type,
              message: Array.from(args).map(a => {
                if (typeof a === 'object') return JSON.stringify(a, null, 2);
                return String(a);
              }).join(' ')
            }, '*');
          }

          console.log = function(...args) { sendToParent('log', args); originalLog.apply(console, args); };
          console.warn = function(...args) { sendToParent('warn', args); originalWarn.apply(console, args); };
          console.error = function(...args) { sendToParent('error', args); originalError.apply(console, args); };
          console.info = function(...args) { sendToParent('info', args); originalInfo.apply(console, args); };

          window.onerror = function(msg, url, line, col, error) {
            sendToParent('error', ['Error: ' + msg + ' (line ' + line + ')']);
          };
        })();
      `;
      doc.head?.appendChild(consoleScript);

      // Add user JS
      const script = doc.createElement('script');
      script.textContent = jsCode;
      doc.body?.appendChild(script);

      const elapsed = Math.round(performance.now() - startTime);
      statusMessage = `Page loaded successfully (${elapsed}ms)`;
    } catch (e) {
      const error = e as Error;
      consoleOutput = [...consoleOutput, { type: 'error', message: error.message, timestamp: new Date() }];
      statusMessage = 'Page loaded with errors. See Console for info.';
    }
  }

  function clearOutput() {
    if (!previewFrame) return;
    const doc = previewFrame.contentDocument;
    if (doc) {
      doc.open();
      doc.write('');
      doc.close();
    }
    statusMessage = 'Page contents cleared';
  }

  function clearConsole() {
    consoleOutput = [];
  }

  function handleCodeChange() {
    saveToProject();

    if (liveReload) {
      clearTimeout(reloadTimeout);
      reloadTimeout = setTimeout(runCode, 500);
    }

    if (autoSave) {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(saveToLocalStorage, 1000);
    }
  }

  function toggleOrientation() {
    isVertical = !isVertical;
  }

  function handleKeyDown(e: KeyboardEvent) {
    // Ctrl/Cmd + S to save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      saveToLocalStorage();
      statusMessage = 'Project saved';
      return;
    }

    // Ctrl/Cmd + Enter to run
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.target as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const spaces = ' '.repeat(tabSpaces);

      if (activeTab === 'html') {
        htmlCode = htmlCode.substring(0, start) + spaces + htmlCode.substring(end);
      } else if (activeTab === 'css') {
        cssCode = cssCode.substring(0, start) + spaces + cssCode.substring(end);
      } else if (activeTab === 'js') {
        jsCode = jsCode.substring(0, start) + spaces + jsCode.substring(end);
      }

      // Restore cursor position
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + tabSpaces;
      }, 0);
    }
  }

  const currentCode = $derived(
    activeTab === 'html' ? htmlCode :
    activeTab === 'css' ? cssCode :
    jsCode
  );

  const lineCount = $derived(currentCode.split('\n').length);

  function setCurrentCode(value: string) {
    if (activeTab === 'html') htmlCode = value;
    else if (activeTab === 'css') cssCode = value;
    else jsCode = value;
    handleCodeChange();
  }

  function loadTemplate(templateId: string) {
    const template = TEMPLATES[templateId];
    if (template) {
      htmlCode = template.html;
      cssCode = template.css;
      jsCode = template.js;
      saveToProject();
      showTemplates = false;
      runCode();
      statusMessage = `Loaded "${template.name}" template`;
    }
  }

  function createNewProject() {
    const newProject: Project = {
      id: crypto.randomUUID(),
      name: `Project ${projects.length + 1}`,
      html: TEMPLATES.blank.html,
      css: TEMPLATES.blank.css,
      js: TEMPLATES.blank.js
    };
    projects = [...projects, newProject];
    activeProjectId = newProject.id;
    runCode();
  }

  function downloadProject() {
    // Create a combined HTML file
    const fullHtml = htmlCode
      .replace('</head>', `<style>\n${cssCode}\n</style>\n</head>`)
      .replace('</body>', `<` + `script>\n${jsCode}\n</` + `script>\n</body>`);

    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject?.name || 'playground'}.html`;
    a.click();
    URL.revokeObjectURL(url);
    statusMessage = 'Project downloaded';
  }

  function copyCode() {
    const code = activeTab === 'html' ? htmlCode : activeTab === 'css' ? cssCode : jsCode;
    navigator.clipboard.writeText(code);
    copied = true;
    setTimeout(() => copied = false, 2000);
  }

  function saveToLocalStorage() {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('playground-projects', JSON.stringify(projects));
      localStorage.setItem('playground-active', activeProjectId);
      localStorage.setItem('playground-settings', JSON.stringify({
        liveReload, tabSpaces, autoSave, fontSize, showLineNumbers, isVertical
      }));
    }
  }

  function loadFromLocalStorage() {
    if (typeof localStorage !== 'undefined') {
      const savedProjects = localStorage.getItem('playground-projects');
      if (savedProjects) {
        try {
          projects = JSON.parse(savedProjects);
        } catch {}
      }

      const savedActive = localStorage.getItem('playground-active');
      if (savedActive && projects.some(p => p.id === savedActive)) {
        activeProjectId = savedActive;
      }

      const savedSettings = localStorage.getItem('playground-settings');
      if (savedSettings) {
        try {
          const settings = JSON.parse(savedSettings);
          liveReload = settings.liveReload ?? true;
          tabSpaces = settings.tabSpaces ?? 2;
          autoSave = settings.autoSave ?? true;
          fontSize = settings.fontSize ?? 14;
          showLineNumbers = settings.showLineNumbers ?? true;
          isVertical = settings.isVertical ?? false;
        } catch {}
      }
    }
  }

  // Listen for console messages from iframe
  function handleMessage(e: MessageEvent) {
    if (e.data?.type === 'console') {
      consoleOutput = [...consoleOutput, {
        type: e.data.logType,
        message: e.data.message,
        timestamp: new Date()
      }];
    }
  }

  onMount(() => {
    loadFromLocalStorage();
    window.addEventListener('message', handleMessage);
    setTimeout(runCode, 100);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  });
</script>

<div class="toolbar pg-toolbar">
  <div class="toolbar-left">
    <button
      class="pg-button"
      class:active={activeTab === 'html'}
      onclick={() => activeTab = 'html'}
    >
      HTML
    </button>
    <button
      class="pg-button"
      class:active={activeTab === 'css'}
      onclick={() => activeTab = 'css'}
    >
      CSS
    </button>
    <button
      class="pg-button"
      class:active={activeTab === 'js'}
      onclick={() => activeTab = 'js'}
    >
      JS
    </button>

    <div class="pg-sel-divider"></div>

    <button class="pg-button" onclick={runCode} title="Run (Ctrl+Enter)">
      <Play size={14} />
      <label>Run</label>
    </button>
    <button class="pg-button" onclick={clearOutput} title="Clear Output">
      <Trash2 size={14} />
    </button>
    <button class="pg-button" onclick={copyCode} title="Copy Code">
      {#if copied}
        <Check size={14} />
      {:else}
        <Copy size={14} />
      {/if}
    </button>
  </div>

  <div class="toolbar-right">
    <div class="dropdown">
      <button class="pg-button" onclick={() => showTemplates = !showTemplates} title="Templates">
        <FileCode size={14} />
        <label>Templates</label>
      </button>
      {#if showTemplates}
        <div class="dropdown-content" style="right: 0; top: 36px; min-width: 180px;">
          {#each Object.entries(TEMPLATES) as [id, template]}
            <button class="dropdown-item" onclick={() => loadTemplate(id)}>
              {template.name}
            </button>
          {/each}
        </div>
      {/if}
    </div>
    <button class="pg-button" onclick={createNewProject} title="New Project">
      <Plus size={14} />
    </button>
    <button class="pg-button" onclick={downloadProject} title="Download">
      <Download size={14} />
    </button>
    <button class="pg-button" onclick={toggleOrientation} title="Toggle Layout">
      <RotateCw size={14} />
    </button>
    <button class="pg-button" onclick={() => showConsole = !showConsole} title="Console" class:active={showConsole}>
      <Terminal size={14} />
      {#if consoleOutput.length > 0}
        <span class="badge">{consoleOutput.length}</span>
      {/if}
    </button>
    <button class="pg-button" onclick={() => isFullscreen = !isFullscreen} title="Fullscreen Preview">
      {#if isFullscreen}
        <Minimize2 size={14} />
      {:else}
        <Maximize2 size={14} />
      {/if}
    </button>
    <div class="dropdown">
      <button class="pg-button" title="Settings" onclick={() => showSettings = !showSettings}>
        <Settings size={14} />
      </button>
      {#if showSettings}
        <div class="dropdown-content" style="right: 0; top: 36px; min-width: 220px;">
          <div style="padding: 8px;">
            <div class="form-control">
              <label>Tab spaces</label>
              <select class="select-box" bind:value={tabSpaces} style="width: 60px;">
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
              </select>
            </div>
            <div class="form-control">
              <label>Font size</label>
              <select class="select-box" bind:value={fontSize} style="width: 60px;">
                <option value={12}>12</option>
                <option value={14}>14</option>
                <option value={16}>16</option>
                <option value={18}>18</option>
              </select>
            </div>
            <div class="form-control toggle-row">
              <input type="checkbox" id="live-reload" bind:checked={liveReload} />
              <label for="live-reload">Live reload</label>
            </div>
            <div class="form-control toggle-row">
              <input type="checkbox" id="auto-save" bind:checked={autoSave} />
              <label for="auto-save">Auto save</label>
            </div>
            <div class="form-control toggle-row">
              <input type="checkbox" id="line-numbers" bind:checked={showLineNumbers} />
              <label for="line-numbers">Line numbers</label>
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>

<div class="pg-view" class:column={isVertical} class:fullscreen-preview={isFullscreen}>
  {#if !isFullscreen}
    <div class="pg-editor">
      <div class="editor-wrapper">
        {#if showLineNumbers}
          <div class="line-numbers" style="font-size: {fontSize}px;">
            {#each Array(lineCount) as _, i}
              <div class="line-number">{i + 1}</div>
            {/each}
          </div>
        {/if}
        <textarea
          class="text-area"
          style="font-size: {fontSize}px;"
          value={currentCode}
          oninput={(e) => setCurrentCode((e.target as HTMLTextAreaElement).value)}
          onkeydown={handleKeyDown}
          spellcheck="false"
        ></textarea>
      </div>
    </div>
  {/if}

  <div class="pg-frame" class:fullscreen={isFullscreen}>
    <iframe
      bind:this={previewFrame}
      class="wh-100"
      title="Preview"
      style="border: 0; background: #fff;"
      sandbox="allow-scripts allow-same-origin"
    ></iframe>

    {#if showConsole}
      <div class="pg-console">
        <div class="console-header">
          <span>Console</span>
          <button class="console-clear" onclick={clearConsole} title="Clear console">
            <Trash2 size={12} />
          </button>
        </div>
        <ul class="pg-con">
          {#each consoleOutput as entry}
            <li class="console-entry {entry.type}">
              <span class="console-type">[{entry.type}]</span>
              <span class="console-message">{entry.message}</span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</div>

<div class="status-bar">
  <div class="status-bar-content">
    <span class="status-bar-label">{statusMessage}</span>
  </div>
  <div class="status-bar-content">
    <span class="status-bar-label">Lines: {lineCount}</span>
    <span class="status-bar-label">Tab: {tabSpaces}</span>
    <span class="status-bar-label">Live: {liveReload ? 'On' : 'Off'}</span>
    <span class="status-bar-label">Auto-save: {autoSave ? 'On' : 'Off'}</span>
  </div>
</div>

<style>
  .pg-toolbar {
    flex-wrap: wrap;
  }

  .badge {
    font-size: 10px;
    background: rgb(var(--accent));
    color: white;
    border-radius: 50%;
    width: 16px;
    height: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-left: 4px;
  }

  .editor-wrapper {
    display: flex;
    height: 100%;
    overflow: hidden;
  }

  .line-numbers {
    background: var(--bg-secondary);
    padding: 8px 0;
    text-align: right;
    user-select: none;
    color: var(--text-secondary);
    font-family: monospace;
    border-right: 1px solid var(--border-color, rgba(255,255,255,0.1));
    overflow: hidden;
  }

  .line-number {
    padding: 0 8px;
    line-height: 1.5;
  }

  .text-area {
    flex: 1;
    resize: none;
    font-family: monospace;
    line-height: 1.5;
    padding: 8px;
    tab-size: 2;
  }

  .dropdown {
    position: relative;
  }

  .dropdown-content {
    position: absolute;
    background: var(--bg-primary);
    border: 1px solid var(--border-color, rgba(255,255,255,0.1));
    border-radius: 4px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    z-index: 100;
  }

  .dropdown-item {
    display: block;
    width: 100%;
    padding: 8px 12px;
    text-align: left;
    font-size: 13px;
    background: none;
    border: none;
    color: var(--text-primary);
    cursor: pointer;
  }

  .dropdown-item:hover {
    background: var(--bg-secondary);
  }

  .toggle-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .toggle-row input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: rgb(var(--accent));
  }

  .toggle-row label {
    margin: 0;
  }

  .fullscreen-preview .pg-editor {
    display: none;
  }

  .pg-frame.fullscreen {
    flex: 1;
  }

  .console-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 8px;
    background: rgba(0,0,0,0.3);
    font-size: 12px;
    font-weight: bold;
  }

  .console-clear {
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 2px;
    display: flex;
  }

  .console-clear:hover {
    color: var(--text-primary);
  }

  .console-entry {
    display: flex;
    gap: 8px;
    padding: 2px 8px;
    font-family: monospace;
    font-size: 12px;
    border-bottom: 1px solid rgba(255,255,255,0.05);
  }

  .console-entry.log { color: #fff; }
  .console-entry.info { color: #3498db; }
  .console-entry.warn { color: #f39c12; }
  .console-entry.error { color: #e74c3c; }

  .console-type {
    opacity: 0.6;
    min-width: 50px;
  }

  .pg-con {
    max-height: 150px;
    overflow-y: auto;
  }

  .pg-button.active {
    background: rgb(var(--accent));
    color: white;
  }
</style>
