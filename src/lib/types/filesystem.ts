export interface FileItem {
  name: string;
  format: string;
  type: 'folder' | 'file' | 'link' | '';
  link?: string;
  contents?: FileItem[] | '';
}

export interface FilesData {
  home: FileItem[];
}

export interface GameItem {
  name: string;
  icon: string;
  link: string;
  width: string;
  height: string;
}

export interface GamesData {
  credits: { name: string; site: string }[];
  games: GameItem[];
}

export interface LinkItem {
  name: string;
  icon: string;
  link: string;
}

export interface LinksData {
  links: LinkItem[];
}
