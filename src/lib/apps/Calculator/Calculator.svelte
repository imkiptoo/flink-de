<script lang="ts">
  import { Copy, History, X, ChevronDown, ChevronUp } from 'lucide-svelte';
  import { onMount } from 'svelte';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  let display = $state('');
  let memory = $state(0);
  let history = $state<{ expression: string; result: string }[]>([]);
  let showHistory = $state(false);
  let showScientific = $state(false);
  let lastAnswer = $state(0);
  let inputEl: HTMLInputElement;

  function append(value: string) {
    if (display === 'Error') display = '';
    display += value;
  }

  function calculate() {
    if (!display) return;
    try {
      let expression = display;
      // Replace scientific functions with Math equivalents
      expression = expression
        .replace(/sin\(/g, 'Math.sin(')
        .replace(/cos\(/g, 'Math.cos(')
        .replace(/tan\(/g, 'Math.tan(')
        .replace(/asin\(/g, 'Math.asin(')
        .replace(/acos\(/g, 'Math.acos(')
        .replace(/atan\(/g, 'Math.atan(')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/ln\(/g, 'Math.log(')
        .replace(/sqrt\(/g, 'Math.sqrt(')
        .replace(/pow\(/g, 'Math.pow(')
        .replace(/abs\(/g, 'Math.abs(')
        .replace(/π/g, 'Math.PI')
        .replace(/e(?![a-z])/g, 'Math.E')
        .replace(/\^/g, '**')
        .replace(/ANS/g, String(lastAnswer));

      // Safe evaluation
      const result = new Function(`return ${expression}`)();
      const resultStr = Number.isInteger(result) ? String(result) : String(parseFloat(result.toFixed(10)));

      // Add to history
      history = [...history, { expression: display, result: resultStr }].slice(-50);
      lastAnswer = result;
      display = resultStr;
    } catch (e) {
      display = 'Error';
    }
  }

  function clear() {
    display = '';
  }

  function clearAll() {
    display = '';
    memory = 0;
  }

  function backspace() {
    if (display === 'Error') {
      display = '';
    } else {
      display = display.slice(0, -1);
    }
  }

  function percentage() {
    try {
      const value = new Function(`return ${display}`)();
      display = String(value / 100);
    } catch (e) {
      display = 'Error';
    }
  }

  function negate() {
    if (display && display !== 'Error') {
      if (display.startsWith('-')) {
        display = display.slice(1);
      } else {
        display = '-' + display;
      }
    }
  }

  // Memory functions
  function memoryClear() {
    memory = 0;
  }

  function memoryRecall() {
    display += String(memory);
  }

  function memoryAdd() {
    try {
      const value = new Function(`return ${display}`)();
      memory += value;
    } catch (e) {}
  }

  function memorySubtract() {
    try {
      const value = new Function(`return ${display}`)();
      memory -= value;
    } catch (e) {}
  }

  function memoryStore() {
    try {
      const value = new Function(`return ${display}`)();
      memory = value;
    } catch (e) {}
  }

  function copyResult() {
    if (display && display !== 'Error') {
      navigator.clipboard.writeText(display);
    }
  }

  function useHistoryItem(item: { expression: string; result: string }) {
    display = item.result;
  }

  function clearHistory() {
    history = [];
  }

  // Keyboard support
  function handleKeydown(e: KeyboardEvent) {
    const key = e.key;

    if (key >= '0' && key <= '9') {
      append(key);
    } else if (['+', '-', '*', '/', '(', ')', '.', '^'].includes(key)) {
      append(key);
    } else if (key === 'Enter' || key === '=') {
      e.preventDefault();
      calculate();
    } else if (key === 'Backspace') {
      backspace();
    } else if (key === 'Escape' || key === 'c' || key === 'C') {
      clear();
    } else if (key === '%') {
      percentage();
    }
  }

  // Standard calculator buttons
  const standardButtons = [
    ['MC', 'MR', 'M+', 'M-', 'MS'],
    ['Del', '(', ')', '%', 'C'],
    ['7', '8', '9', '/', '±'],
    ['4', '5', '6', '*', '^'],
    ['1', '2', '3', '-', 'sqrt('],
    ['0', '.', '=', '+', 'ANS']
  ];

  // Scientific buttons
  const scientificButtons = [
    ['sin(', 'cos(', 'tan(', 'log(', 'ln('],
    ['asin(', 'acos(', 'atan(', 'abs(', 'pow('],
    ['π', 'e', '(', ')', '^']
  ];

  function handleButton(btn: string) {
    switch (btn) {
      case 'C':
        clear();
        break;
      case 'AC':
        clearAll();
        break;
      case 'Del':
        backspace();
        break;
      case '=':
        calculate();
        break;
      case '%':
        percentage();
        break;
      case '±':
        negate();
        break;
      case 'MC':
        memoryClear();
        break;
      case 'MR':
        memoryRecall();
        break;
      case 'M+':
        memoryAdd();
        break;
      case 'M-':
        memorySubtract();
        break;
      case 'MS':
        memoryStore();
        break;
      default:
        append(btn);
    }
  }

  function isOperator(btn: string) {
    return ['+', '-', '*', '/', '=', '^'].includes(btn);
  }

  function isMemory(btn: string) {
    return ['MC', 'MR', 'M+', 'M-', 'MS'].includes(btn);
  }

  function isFunction(btn: string) {
    return btn.endsWith('(') || btn === 'π' || btn === 'e' || btn === 'ANS';
  }

  onMount(() => {
    inputEl?.focus();
  });
</script>

<div class="calc-container" onkeydown={handleKeydown}>
  <div class="calc-display-row">
    <input
      type="text"
      class="calc-input"
      bind:value={display}
      bind:this={inputEl}
      placeholder="0"
      onkeydown={handleKeydown}
    />
    <button class="calc-icon-btn" onclick={copyResult} title="Copy result">
      <Copy size={14} />
    </button>
    <button class="calc-icon-btn" onclick={() => showHistory = !showHistory} title="History">
      <History size={14} />
    </button>
  </div>

  {#if memory !== 0}
    <div class="calc-memory-indicator">M = {memory}</div>
  {/if}

  {#if showHistory}
    <div class="calc-history">
      <div class="calc-history-header">
        <span>History</span>
        <button class="calc-history-clear" onclick={clearHistory}>Clear</button>
      </div>
      <div class="calc-history-list">
        {#if history.length === 0}
          <div class="calc-history-empty">No history yet</div>
        {:else}
          {#each [...history].reverse() as item}
            <button class="calc-history-item" onclick={() => useHistoryItem(item)}>
              <span class="calc-history-expr">{item.expression}</span>
              <span class="calc-history-result">= {item.result}</span>
            </button>
          {/each}
        {/if}
      </div>
    </div>
  {/if}

  <button class="calc-mode-toggle" onclick={() => showScientific = !showScientific}>
    {showScientific ? 'Standard' : 'Scientific'}
    {#if showScientific}
      <ChevronUp size={14} />
    {:else}
      <ChevronDown size={14} />
    {/if}
  </button>

  {#if showScientific}
    <div class="calc-scientific">
      {#each scientificButtons as row}
        <div class="calc-row scientific">
          {#each row as btn}
            <button
              class="calc-button function"
              onclick={() => handleButton(btn)}
            >
              {btn}
            </button>
          {/each}
        </div>
      {/each}
    </div>
  {/if}

  {#each standardButtons as row, i}
    <div class="calc-row" class:memory-row={i === 0}>
      {#each row as btn}
        <button
          class="calc-button"
          class:operator={isOperator(btn)}
          class:memory={isMemory(btn)}
          class:function={isFunction(btn)}
          onclick={() => handleButton(btn)}
        >
          {btn}
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .calc-container {
    display: flex;
    flex-direction: column;
    padding: 0.5em;
    height: 100%;
    gap: 2px;
  }

  .calc-display-row {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 4px;
  }

  .calc-input {
    flex: 1;
    height: 52px;
    padding: 0 12px;
    font-size: 24px;
    font-family: monospace;
    text-align: right;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
    color: var(--text-color);
    border: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    border-radius: 8px;
  }

  .calc-icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 52px;
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    border: 1px solid transparent;
    border-radius: 8px;
    color: rgba(var(--contrast-2-rgb), 0.5);
    transition: background-color 0.1s, color 0.1s;
  }

  .calc-icon-btn:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.2);
    color: var(--text-color);
  }

  .calc-memory-indicator {
    font-size: 11px;
    color: var(--accent-color);
    text-align: right;
    padding: 0 4px;
    margin-bottom: 4px;
  }

  .calc-mode-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 6px;
    font-size: 12px;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
    border-radius: 4px;
    color: var(--text-color);
    margin-bottom: 4px;
  }

  .calc-mode-toggle:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .calc-scientific {
    margin-bottom: 4px;
  }

  .calc-row {
    display: flex;
    gap: 3px;
    flex: 1;
    min-height: 0;
  }

  .calc-row.memory-row {
    flex: 0.6;
  }

  .calc-row.scientific {
    flex: 0 0 auto;
    margin-bottom: 2px;
  }

  .calc-button {
    flex: 1;
    font-size: 14px;
    font-family: inherit;
    border: 0;
    border-radius: 6px;
    background-color: rgba(var(--contrast-2-rgb), 0.1);
    color: var(--text-color);
    cursor: pointer;
    transition: background-color 0.1s;
  }

  .calc-button:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.2);
  }

  .calc-button:active {
    background-color: rgba(var(--contrast-2-rgb), 0.25);
  }

  .calc-button.operator {
    background-color: rgba(var(--accent-rgb), 0.2);
  }

  .calc-button.operator:hover {
    background-color: rgba(var(--accent-rgb), 0.3);
  }

  .calc-button.memory {
    font-size: 11px;
    background-color: rgba(var(--contrast-2-rgb), 0.05);
  }

  .calc-button.memory:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.15);
  }

  .calc-button.function {
    font-size: 12px;
    background-color: rgba(var(--accent-rgb), 0.1);
  }

  .calc-button.function:hover {
    background-color: rgba(var(--accent-rgb), 0.2);
  }

  .calc-history {
    background-color: rgba(var(--contrast-2-rgb), 0.05);
    border: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    border-radius: 8px;
    margin-bottom: 8px;
    max-height: 150px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .calc-history-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    font-size: 12px;
    font-weight: bold;
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.1);
  }

  .calc-history-clear {
    font-size: 11px;
    color: var(--accent-color);
    padding: 2px 8px;
    border-radius: 4px;
  }

  .calc-history-clear:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .calc-history-list {
    overflow-y: auto;
    flex: 1;
  }

  .calc-history-empty {
    padding: 16px;
    text-align: center;
    color: rgba(var(--text-color-rgb), 0.5);
    font-size: 12px;
  }

  .calc-history-item {
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding: 8px 12px;
    font-size: 12px;
    text-align: left;
    border-bottom: 1px solid rgba(var(--contrast-2-rgb), 0.05);
  }

  .calc-history-item:hover {
    background-color: rgba(var(--contrast-2-rgb), 0.1);
  }

  .calc-history-expr {
    color: rgba(var(--text-color-rgb), 0.7);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 60%;
  }

  .calc-history-result {
    font-weight: bold;
    color: var(--accent-color);
  }
</style>
