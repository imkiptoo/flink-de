<script lang="ts">
  import { terminalStore } from '$lib/stores/terminal.svelte';
  import { settingsStore } from '$lib/stores';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  let inputValue = $state('');
  let inputEl: HTMLInputElement;
  let terminalEl: HTMLDivElement;
  let completions = $state<string[]>([]);
  let completionIndex = $state(0);
  let showCompletions = $state(false);

  function scrollToBottom() {
    if (terminalEl) {
      terminalEl.scrollTop = terminalEl.scrollHeight;
    }
  }

  $effect(() => {
    // Scroll when buffer changes
    const len = terminalStore.buffer.length;
    scrollToBottom();
  });

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      showCompletions = false;
      terminalStore.executeCommand(inputValue);
      inputValue = '';
      scrollToBottom();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (showCompletions && completions.length > 0) {
        completionIndex = Math.max(0, completionIndex - 1);
      } else {
        inputValue = terminalStore.getHistoryPrev();
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (showCompletions && completions.length > 0) {
        completionIndex = Math.min(completions.length - 1, completionIndex + 1);
      } else {
        inputValue = terminalStore.getHistoryNext();
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      handleTabCompletion();
    } else if (e.key === 'Escape') {
      showCompletions = false;
    } else if (e.ctrlKey) {
      switch (e.key.toLowerCase()) {
        case 'c':
          // Cancel current input
          inputValue = '';
          showCompletions = false;
          break;
        case 'l':
          e.preventDefault();
          terminalStore.clear();
          break;
        case 'u':
          e.preventDefault();
          inputValue = '';
          break;
      }
    }
  }

  function handleTabCompletion() {
    const comps = terminalStore.getCompletions(inputValue);

    if (comps.length === 0) {
      return;
    }

    if (comps.length === 1) {
      // Single completion - auto-complete
      const parts = inputValue.split(' ');
      parts[parts.length - 1] = comps[0];
      inputValue = parts.join(' ') + ' ';
      showCompletions = false;
    } else {
      // Multiple completions - show list
      completions = comps;
      completionIndex = 0;
      showCompletions = true;
    }
  }

  function selectCompletion(completion: string) {
    const parts = inputValue.split(' ');
    parts[parts.length - 1] = completion;
    inputValue = parts.join(' ') + ' ';
    showCompletions = false;
    inputEl?.focus();
  }

  function focusInput() {
    inputEl?.focus();
  }

  onMount(() => {
    inputEl?.focus();
  });

  const prompt = $derived(terminalStore.getPrompt());
</script>

<div
  class="terminal-content"
  bind:this={terminalEl}
  onclick={focusInput}
  role="application"
  aria-label="Terminal"
>
  <ul id="buffer">
    {#each terminalStore.buffer as line}
      {#if line.type === 'input'}
        <li>
          <span class="ps">
            <span style="color: #1aec0f;">{settingsStore.settings.userName.toLowerCase()}@flink-de</span>:<span style="color: #3f7e90; font-weight: bold;">~</span>$
          </span>
          <span class="term-input"> {line.content}</span>
        </li>
      {:else if line.type === 'neofetch'}
        {#each line.content.split('\n') as neofetchLine}
          <li><pre>{@html neofetchLine.replace(/(\w+@flink-de)/g, '<span style="color: #fce94f;">$1</span>').replace(/(OS|Kernel|Uptime|Packages|Resolution|Shell|DE|Terminal|Theme|Icons):/g, '<span style="color: #fce94f;">$1</span>:')}</pre></li>
        {/each}
      {:else if line.type === 'error'}
        <li style="color: #ff6b6b;">{line.content}</li>
      {:else if line.type === 'html'}
        <li>{@html line.content}</li>
      {:else}
        <li><pre>{line.content}</pre></li>
      {/if}
    {/each}
  </ul>

  {#if showCompletions && completions.length > 0}
    <div class="completions">
      {#each completions as completion, i}
        <button
          class="completion-item"
          class:selected={i === completionIndex}
          onclick={() => selectCompletion(completion)}
        >
          {completion}
        </button>
      {/each}
    </div>
  {/if}

  <div class="terminal-prompt">
    <span class="ps">
      <span style="color: #1aec0f;">{settingsStore.settings.userName.toLowerCase()}@flink-de</span>:<span style="color: #3f7e90; font-weight: bold;">~</span>$
    </span>
    <input
      type="text"
      class="terminal-prompt-input"
      bind:this={inputEl}
      bind:value={inputValue}
      onkeydown={handleKeyDown}
      autocomplete="off"
      spellcheck="false"
    />
    <span class="bc"></span>
  </div>
</div>

<style>
  .completions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 8px;
    background-color: rgba(0, 0, 0, 0.8);
    border: 1px solid rgba(255, 255, 255, 0.1);
    margin: 4px 0;
  }

  .completion-item {
    padding: 2px 8px;
    font-size: 12px;
    font-family: monospace;
    color: #aaaaaa;
    border-radius: 2px;
  }

  .completion-item:hover,
  .completion-item.selected {
    background-color: rgba(255, 255, 255, 0.1);
    color: #ffffff;
  }
</style>
