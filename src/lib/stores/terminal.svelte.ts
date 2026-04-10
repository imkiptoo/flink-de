import { settingsStore } from './settings.svelte';
import { windowsStore } from './windows.svelte';
import { filesystemStore } from './filesystem.svelte';
import { APP_IDS, APP_DEFINITIONS } from '$lib/types/app';

export interface TerminalLine {
  type: 'input' | 'output' | 'error' | 'neofetch' | 'html';
  content: string;
  prompt?: string;
}

// Built-in commands list for tab completion
const COMMANDS = [
  'alias', 'cat', 'cd', 'clear', 'coffee', 'cp', 'date', 'echo', 'env', 'exit',
  'grep', 'help', 'history', 'hostname', 'image', 'ls', 'man', 'mkdir', 'mv',
  'neofetch', 'pin', 'pwd', 'rbg', 'reboot', 'rm', 'shutdown', 'sudo', 'time',
  'touch', 'unalias', 'unpin', 'uptime', 'uname', 'unset', 'whoami', 'which',
  ...APP_IDS
];

// Manual pages
const MAN_PAGES: Record<string, string> = {
  alias: 'alias - define command aliases\nUsage: alias [name=value]\nExample: alias ll="ls -la"',
  cat: 'cat - concatenate and print files\nUsage: cat [filename]\nPrints the contents of a file to the terminal.',
  cd: 'cd - change directory\nUsage: cd [directory]\nNote: Directory navigation is restricted in flink-de.',
  clear: 'clear - clear the terminal screen\nUsage: clear',
  cp: 'cp - copy files\nUsage: cp [source] [destination]\nCopies a file from source to destination.',
  date: 'date - display date and time\nUsage: date\nDisplays the current date and time.',
  echo: 'echo - display text\nUsage: echo [text]\nPrints the text to the terminal.',
  env: 'env - display environment variables\nUsage: env\nShows all environment variables.',
  exit: 'exit - close the terminal\nUsage: exit',
  grep: 'grep - search text patterns\nUsage: grep [pattern] [text]\nSearches for pattern in the given text.',
  help: 'help - display help information\nUsage: help [command]\nShows available commands or help for a specific command.',
  history: 'history - show command history\nUsage: history\nDisplays previously executed commands.',
  hostname: 'hostname - display system hostname\nUsage: hostname',
  ls: 'ls - list directory contents\nUsage: ls [options]\nOptions: -l (long format), -a (show hidden)',
  man: 'man - display manual pages\nUsage: man [command]\nShows the manual page for a command.',
  mkdir: 'mkdir - create directories\nUsage: mkdir [directory]\nCreates a new directory.',
  mv: 'mv - move/rename files\nUsage: mv [source] [destination]\nMoves or renames files.',
  neofetch: 'neofetch - display system information\nUsage: neofetch\nShows system information in a stylized format.',
  pin: 'pin - pin an app to the taskbar\nUsage: pin [app_id]\nPins an application to the taskbar.',
  pwd: 'pwd - print working directory\nUsage: pwd\nDisplays the current directory path.',
  rm: 'rm - remove files/directories\nUsage: rm [file/directory]\nRemoves files or directories.',
  sudo: 'sudo - execute as superuser\nUsage: sudo [command]\nNote: You are not in the sudoers file.',
  time: 'time - display current time\nUsage: time',
  touch: 'touch - create empty file\nUsage: touch [filename]\nCreates an empty file or updates timestamp.',
  uname: 'uname - display system information\nUsage: uname [-a]\nShows system/kernel information.',
  unalias: 'unalias - remove command alias\nUsage: unalias [name]\nRemoves a previously defined alias.',
  unpin: 'unpin - unpin an app from taskbar\nUsage: unpin [app_id]\nRemoves an application from the taskbar.',
  uptime: 'uptime - show system uptime\nUsage: uptime\nDisplays how long the system has been running.',
  which: 'which - locate a command\nUsage: which [command]\nShows the location of a command.',
  whoami: 'whoami - display current user\nUsage: whoami'
};

function createTerminalStore() {
  let buffer = $state<TerminalLine[]>([
    { type: 'output', content: 'flink-de Terminal v0.13.0-alpha' },
    { type: 'output', content: 'Type "help" for available commands or "man [command]" for detailed help.\n' }
  ]);
  let history = $state<string[]>([]);
  let historyIndex = $state(0);
  let uptime = $state(0);
  let startTime = Date.now();
  let aliases = $state<Record<string, string>>({
    'll': 'ls -l',
    'la': 'ls -a',
    'cls': 'clear'
  });
  let envVars = $state<Record<string, string>>({
    'USER': 'user',
    'HOME': '/home/user',
    'SHELL': '/bin/csh',
    'PATH': '/usr/bin:/bin:/usr/local/bin',
    'TERM': 'xterm-256color',
    'LANG': 'en_US.UTF-8',
    'PWD': '/home/user',
    'HOSTNAME': 'flink-de'
  });
  let currentDir = $state('/home/user');

  // Start uptime counter
  if (typeof window !== 'undefined') {
    setInterval(() => {
      uptime++;
    }, 1000);
  }

  function getPrompt(): string {
    const user = settingsStore.settings.userName.toLowerCase();
    envVars['USER'] = user;
    envVars['HOME'] = `/home/${user}`;
    envVars['PWD'] = currentDir;
    return `${user}@flink-de:~$ `;
  }

  function addLine(line: TerminalLine) {
    buffer.push(line);
  }

  function addOutput(content: string) {
    addLine({ type: 'output', content });
  }

  function addError(content: string) {
    addLine({ type: 'error', content });
  }

  function addHtml(content: string) {
    addLine({ type: 'html', content });
  }

  function clear() {
    buffer = [];
  }

  function formatUptime(): string {
    const seconds = uptime;
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const parts = [];
    if (days > 0) parts.push(`${days} day${days !== 1 ? 's' : ''}`);
    if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? 's' : ''}`);
    if (minutes > 0) parts.push(`${minutes} min${minutes !== 1 ? 's' : ''}`);
    if (parts.length === 0) parts.push(`${secs} sec${secs !== 1 ? 's' : ''}`);

    return parts.join(', ');
  }

  function executeCommand(input: string) {
    const user = settingsStore.settings.userName.toLowerCase();
    const prompt = getPrompt();

    // Add input to buffer
    addLine({ type: 'input', content: input, prompt });

    // Add to history
    if (input.trim()) {
      history.push(input);
      historyIndex = history.length;
    }

    // Resolve aliases
    let resolvedInput = input.trim();
    const firstWord = resolvedInput.split(' ')[0];
    if (aliases[firstWord]) {
      resolvedInput = aliases[firstWord] + resolvedInput.substring(firstWord.length);
    }

    const parts = resolvedInput.split(' ').filter(p => p);
    const cmd = parts[0] || '';
    const args = parts.slice(1);
    const allArgs = parts.slice(1).join(' ');
    const arg1 = parts[1] || '';
    const arg2 = parts[2] || '';

    switch (cmd) {
      case '':
        break;

      case 'sudo':
        addError(`${user} is not in the sudoers file. This incident will be reported.`);
        break;

      case 'neofetch':
        addLine({
          type: 'neofetch',
          content: generateNeofetch()
        });
        break;

      case 'ls': {
        const showHidden = args.includes('-a') || args.includes('-la') || args.includes('-al');
        const longFormat = args.includes('-l') || args.includes('-la') || args.includes('-al');
        const files = filesystemStore.getHomeContents();
        const builtinFiles = ['CHANGELOG.md', 'COMMANDS.md', 'MOCHA.md', 'README.md'];
        const hiddenFiles = ['.bashrc', '.profile', '.config'];

        let allFiles = [...files.map(f => f.name), ...builtinFiles];
        if (showHidden) {
          allFiles = ['.', '..', ...hiddenFiles, ...allFiles];
        }

        if (longFormat) {
          addOutput('total ' + allFiles.length);
          allFiles.forEach(f => {
            const isDir = files.find(fi => fi.name === f)?.type === 'folder' || f === '.' || f === '..';
            const perms = isDir ? 'drwxr-xr-x' : '-rw-r--r--';
            const size = isDir ? '4096' : '1024';
            addOutput(`${perms}  1 ${user} ${user}  ${size.padStart(5)} Jan  1 00:00 ${f}`);
          });
        } else {
          addOutput(allFiles.join('  '));
        }
        break;
      }

      case 'cd':
        if (!arg1 || arg1 === '~' || arg1 === '/home/' + user) {
          currentDir = `/home/${user}`;
          addOutput(''); // Silent success
        } else if (arg1 === '..') {
          addError('cd: permission denied: cannot leave home directory');
        } else {
          addError(`cd: ${arg1}: No such directory`);
        }
        break;

      case 'mkdir':
        if (!arg1) {
          addError('mkdir: missing operand');
        } else if (!/^[A-Za-z0-9 '._-]+$/.test(arg1)) {
          addError('mkdir: error: special characters not allowed');
        } else {
          const success = filesystemStore.createFolder(arg1);
          if (!success) {
            addError(`mkdir: cannot create directory '${arg1}': Directory exists`);
          }
        }
        break;

      case 'rm':
        if (!arg1) {
          addError('rm: missing operand');
        } else {
          const success = filesystemStore.deleteFolder(arg1);
          if (!success) {
            addError(`rm: cannot remove '${arg1}': No such file or directory`);
          }
        }
        break;

      case 'touch':
        if (!arg1) {
          addError('touch: missing operand');
        } else {
          addOutput(`touch: created '${arg1}'`);
        }
        break;

      case 'cp':
        if (!arg1 || !arg2) {
          addError('cp: missing operand');
        } else {
          addOutput(`'${arg1}' -> '${arg2}'`);
        }
        break;

      case 'mv':
        if (!arg1 || !arg2) {
          addError('mv: missing operand');
        } else {
          addOutput(`renamed '${arg1}' -> '${arg2}'`);
        }
        break;

      case 'pwd':
        addOutput(currentDir);
        break;

      case 'whoami':
        addOutput(user);
        break;

      case 'hostname':
        addOutput('flink-de');
        break;

      case 'uname':
        if (args.includes('-a')) {
          addOutput('flink-de flink-de 1.4-caff-1 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux');
        } else {
          addOutput('flink-de');
        }
        break;

      case 'date':
        addOutput(new Date().toString());
        break;

      case 'time':
        addOutput(new Date().toLocaleTimeString());
        break;

      case 'uptime': {
        const now = new Date();
        const hours = now.getHours().toString().padStart(2, '0');
        const mins = now.getMinutes().toString().padStart(2, '0');
        addOutput(` ${hours}:${mins}:${now.getSeconds().toString().padStart(2, '0')} up ${formatUptime()}, 1 user, load average: 0.00, 0.00, 0.00`);
        break;
      }

      case 'env':
        Object.entries(envVars).forEach(([key, value]) => {
          addOutput(`${key}=${value}`);
        });
        break;

      case 'echo':
        // Handle variable expansion
        let output = allArgs;
        output = output.replace(/\$(\w+)/g, (_, varName) => envVars[varName] || '');
        addOutput(output);
        break;

      case 'cat':
        if (!arg1) {
          addError('cat: missing operand');
        } else {
          catFile(arg1);
        }
        break;

      case 'grep':
        if (!arg1) {
          addError('grep: missing pattern');
        } else if (!arg2) {
          addError('grep: missing input');
        } else {
          const pattern = arg1;
          const text = args.slice(1).join(' ');
          const lines = text.split('\\n');
          lines.forEach(line => {
            if (line.toLowerCase().includes(pattern.toLowerCase())) {
              addOutput(line.replace(new RegExp(`(${pattern})`, 'gi'), '\x1b[31m$1\x1b[0m'));
            }
          });
        }
        break;

      case 'which':
        if (!arg1) {
          addError('which: missing argument');
        } else if (COMMANDS.includes(arg1)) {
          addOutput(`/usr/bin/${arg1}`);
        } else {
          addError(`${arg1} not found`);
        }
        break;

      case 'alias':
        if (!arg1) {
          // Show all aliases
          Object.entries(aliases).forEach(([name, value]) => {
            addOutput(`alias ${name}='${value}'`);
          });
        } else if (arg1.includes('=')) {
          // Set alias
          const [name, ...valueParts] = arg1.split('=');
          const value = valueParts.join('=').replace(/^["']|["']$/g, '');
          aliases[name] = value;
        } else {
          // Show specific alias
          if (aliases[arg1]) {
            addOutput(`alias ${arg1}='${aliases[arg1]}'`);
          } else {
            addError(`alias: ${arg1}: not found`);
          }
        }
        break;

      case 'unalias':
        if (!arg1) {
          addError('unalias: missing argument');
        } else if (aliases[arg1]) {
          delete aliases[arg1];
        } else {
          addError(`unalias: ${arg1}: not found`);
        }
        break;

      case 'man':
        if (!arg1) {
          addOutput('What manual page do you want?');
          addOutput('Usage: man [command]');
        } else if (MAN_PAGES[arg1]) {
          addOutput('');
          MAN_PAGES[arg1].split('\n').forEach(line => addOutput(line));
          addOutput('');
        } else {
          addError(`No manual entry for ${arg1}`);
        }
        break;

      case 'history':
        if (args.includes('-c')) {
          history = [];
          historyIndex = 0;
        } else {
          history.forEach((h, i) => {
            addOutput(`  ${(i + 1).toString().padStart(4)}  ${h}`);
          });
        }
        break;

      case 'clear':
        clear();
        break;

      case 'shutdown':
        addOutput('Broadcast message from root@flink-de:');
        addOutput('The system is going down for poweroff NOW!');
        setTimeout(() => {
          addOutput('');
          addOutput('Just kidding. This is a web app.');
        }, 1000);
        break;

      case 'reboot':
        addOutput('Restarting system...');
        if (typeof window !== 'undefined') {
          setTimeout(() => location.reload(), 1000);
        }
        break;

      case 'rbg':
        settingsStore.generateRandomBackground();
        addOutput('Background changed');
        break;

      case 'pin':
        if (!arg1) {
          addError('pin: missing operand');
          addOutput('Available apps: ' + APP_IDS.join(', '));
        } else if (APP_IDS.includes(arg1 as any)) {
          windowsStore.pinApp(arg1);
          addOutput(`Pinned ${arg1} to taskbar`);
        } else {
          addError(`pin: program or command '${arg1}' not found`);
        }
        break;

      case 'unpin':
        if (!arg1) {
          addError('unpin: missing operand');
        } else if (APP_IDS.includes(arg1 as any)) {
          windowsStore.unpinApp(arg1);
          addOutput(`Unpinned ${arg1} from taskbar`);
        } else {
          addError(`unpin: program or command '${arg1}' not found`);
        }
        break;

      case 'exit':
        windowsStore.closeWindow('term');
        clear();
        break;

      case 'coffee':
        const coffeeArt = [
          '    ( (',
          '     ) )',
          '  ........',
          '  |      |]',
          '  \\      /',
          '   `----\'',
          '',
          '*sips coffee* Ahh, perfect!'
        ];
        coffeeArt.forEach(line => addOutput(line));
        break;

      case 'image':
        if (!arg1) {
          addError('image: missing operand');
        } else {
          windowsStore.openWindow('image');
        }
        break;

      case 'help':
        if (arg1 && MAN_PAGES[arg1]) {
          MAN_PAGES[arg1].split('\n').forEach(line => addOutput(line));
        } else {
          addOutput('flink-de Terminal Help');
          addOutput('======================');
          addOutput('');
          addOutput('File Operations:  ls, cd, mkdir, rm, touch, cp, mv, cat, pwd');
          addOutput('System:           neofetch, uname, uptime, date, time, hostname, whoami');
          addOutput('Environment:      env, echo, alias, unalias');
          addOutput('Search:           grep, which');
          addOutput('Apps:             pin, unpin, [app_name] (e.g., calc, term, web)');
          addOutput('Other:            clear, history, help, man, coffee, rbg');
          addOutput('Power:            shutdown, reboot, exit');
          addOutput('');
          addOutput('Use "man [command]" for detailed help on a specific command.');
          addOutput('Use Tab for command completion.');
        }
        break;

      default:
        if (APP_IDS.includes(cmd as any)) {
          if (windowsStore.isWindowOpen(cmd)) {
            addError(`error: process '${cmd}' already running`);
          } else {
            windowsStore.openWindow(cmd as any);
            const appName = APP_DEFINITIONS[cmd as keyof typeof APP_DEFINITIONS]?.name || cmd;
            addOutput(`Started ${appName}`);
          }
        } else {
          addError(`csh: command not found: ${cmd}`);
          // Suggest similar commands
          const similar = COMMANDS.filter(c =>
            c.startsWith(cmd.substring(0, 2)) ||
            c.includes(cmd.substring(0, 3))
          ).slice(0, 3);
          if (similar.length > 0) {
            addOutput(`Did you mean: ${similar.join(', ')}?`);
          }
        }
    }
  }

  async function catFile(filename: string) {
    try {
      const res = await fetch(`/${filename}`);
      if (!res.ok) throw new Error('Not found');
      const text = await res.text();
      text.split('\n').forEach(line => {
        addLine({ type: 'output', content: line });
      });
    } catch {
      addError(`cat: ${filename}: No such file or directory`);
    }
  }

  function generateNeofetch(): string {
    const user = settingsStore.settings.userName.toLowerCase();
    const hasCustomCss = !!settingsStore.settings.customCss;
    const width = typeof window !== 'undefined' ? window.innerWidth : 1920;
    const height = typeof window !== 'undefined' ? window.innerHeight : 1080;
    const theme = settingsStore.settings.theme;

    return `          c   c  c      ${user}@flink-de
          K;  K; K;     -----------------------
          :0  :0 :0     OS: flink-de 2025.5.1 Dev
           k   k  k     Kernel: 1.4-caff-1
           '   '  '     Uptime: ${formatUptime()}
      .''''d''d''d'''   Packages: 55
     KXXXXXXXXXXXXXXK   Resolution: ${width}x${height}
    dXd KXXXXXXXXXXXK   Shell: csh 0.13.0-alpha
    KX  0XXXXXXXXXXXK   DE: Caffeine
    KX  0XXXXXXXXXXXK   Terminal: term
    .KXdXXXXXXXXXXXXd   Theme: Mocha ${theme}${hasCustomCss ? ' (custom)' : ''}
      dKKXXXXXXXXXXXX;  Icons: Papirus+Lucide
         OXXXXXXXXXO
          ckKKKXKkc     `;
  }

  function getHistoryPrev(): string {
    if (historyIndex > 0) {
      historyIndex--;
      return history[historyIndex] || '';
    }
    return history[0] || '';
  }

  function getHistoryNext(): string {
    if (historyIndex < history.length - 1) {
      historyIndex++;
      return history[historyIndex] || '';
    }
    historyIndex = history.length;
    return '';
  }

  function getCompletions(partial: string): string[] {
    if (!partial) return [];
    const parts = partial.split(' ');
    const lastPart = parts[parts.length - 1].toLowerCase();

    // Complete commands if it's the first word
    if (parts.length === 1) {
      return COMMANDS.filter(c => c.startsWith(lastPart));
    }

    // Complete app names for certain commands
    const cmd = parts[0];
    if (['pin', 'unpin', 'man', 'help', 'which'].includes(cmd)) {
      const completions = [...COMMANDS].filter(c => c.startsWith(lastPart));
      return completions;
    }

    // Complete filenames
    const files = filesystemStore.getHomeContents();
    return files.map(f => f.name).filter(f => f.toLowerCase().startsWith(lastPart));
  }

  return {
    get buffer() { return buffer; },
    get history() { return history; },
    getPrompt,
    executeCommand,
    clear,
    getHistoryPrev,
    getHistoryNext,
    getCompletions
  };
}

export const terminalStore = createTerminalStore();
