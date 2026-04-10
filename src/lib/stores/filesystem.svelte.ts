import type { FilesData, GamesData, LinksData, FileItem } from '$lib/types/filesystem';

function createFilesystemStore() {
  let files = $state<FilesData | null>(null);
  let games = $state<GamesData | null>(null);
  let links = $state<LinksData | null>(null);
  let currentPath = $state('/home/user');
  let isLoading = $state(false);

  async function loadFiles() {
    if (files) return files;
    isLoading = true;
    try {
      const res = await fetch('/data/files.json');
      files = await res.json();
      return files;
    } catch (e) {
      console.error('Failed to load files.json:', e);
      return null;
    } finally {
      isLoading = false;
    }
  }

  async function loadGames() {
    if (games) return games;
    isLoading = true;
    try {
      const res = await fetch('/data/games.json');
      games = await res.json();
      return games;
    } catch (e) {
      console.error('Failed to load games.json:', e);
      return null;
    } finally {
      isLoading = false;
    }
  }

  async function loadLinks() {
    if (links) return links;
    isLoading = true;
    try {
      const res = await fetch('/data/links.json');
      links = await res.json();
      return links;
    } catch (e) {
      console.error('Failed to load links.json:', e);
      return null;
    } finally {
      isLoading = false;
    }
  }

  function getHomeContents(): FileItem[] {
    return files?.home ?? [];
  }

  function createFolder(name: string): boolean {
    if (!files) return false;

    // Check for invalid characters
    const validPattern = /^[A-Za-z0-9 '.-]+$/;
    if (!validPattern.test(name)) return false;

    // Check if folder exists
    if (files.home.some(f => f.name === name)) return false;

    files.home.push({
      name,
      format: 'folder',
      type: 'folder',
      contents: ''
    });

    return true;
  }

  function deleteFolder(name: string): boolean {
    if (!files) return false;

    const index = files.home.findIndex(f => f.name === name);
    if (index === -1) return false;

    files.home.splice(index, 1);
    return true;
  }

  function setCurrentPath(path: string) {
    currentPath = path;
  }

  return {
    get files() { return files; },
    get games() { return games; },
    get links() { return links; },
    get currentPath() { return currentPath; },
    get isLoading() { return isLoading; },
    loadFiles,
    loadGames,
    loadLinks,
    getHomeContents,
    createFolder,
    deleteFolder,
    setCurrentPath
  };
}

export const filesystemStore = createFilesystemStore();
