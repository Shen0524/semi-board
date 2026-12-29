export type BoardLayout = 'wall' | 'shelf';

export type NoteColor =
  | 'ivory'
  | 'sage'
  | 'terracotta'
  | 'sky'
  | 'sand'
  | 'lavender';

export type ReactionKey = 'like' | 'love' | 'idea' | 'clap';

export const NOTE_COLORS: NoteColor[] = [
  'ivory',
  'sage',
  'terracotta',
  'sky',
  'sand',
  'lavender',
];

export const REACTION_KEYS: ReactionKey[] = ['like', 'love', 'idea', 'clap'];

export interface BoardColumn {
  id: string;
  title: string;
  order: number;
}

export interface NoteItem {
  id: string;
  boardSlug: string;
  columnId: string | null;
  author: string;
  content: string;
  color: NoteColor;
  imageDataUrl?: string;
  pinned: boolean;
  reactions: Record<ReactionKey, string[]>;
  createdAt: string;
}

export interface PublicBoard {
  slug: string;
  title: string;
  subtitle: string;
  layout: BoardLayout;
  locked: boolean;
  columns: BoardColumn[];
  createdAt: string;
  updatedAt: string;
  noteCount?: number;
}

export interface BoardRecord extends PublicBoard {
  pinHash: string;
  pinSalt: string;
}

export type SseEvent =
  | { type: 'note_created'; note: NoteItem }
  | { type: 'note_updated'; note: NoteItem }
  | { type: 'note_deleted'; noteId: string }
  | { type: 'board_updated'; board: PublicBoard }
  | { type: 'heartbeat'; timestamp: string };

export interface CreateBoardInput {
  title: string;
  subtitle?: string;
  slug?: string;
  layout: BoardLayout;
  columns?: string[];
  pin: string;
}

export interface CreateNoteInput {
  columnId?: string | null;
  author?: string;
  content?: string;
  color: NoteColor;
  imageDataUrl?: string;
}

export interface UpdateBoardInput {
  title?: string;
  subtitle?: string;
  layout?: BoardLayout;
  locked?: boolean;
  columns?: BoardColumn[];
}

export interface UpdateNoteInput {
  pinned?: boolean;
  columnId?: string | null;
}

export function toPublicBoard(record: BoardRecord, noteCount?: number): PublicBoard {
  const { pinHash: _hash, pinSalt: _salt, ...rest } = record;
  return noteCount === undefined ? rest : { ...rest, noteCount };
}

export function createEmptyReactions(): Record<ReactionKey, string[]> {
  return { like: [], love: [], idea: [], clap: [] };
}
