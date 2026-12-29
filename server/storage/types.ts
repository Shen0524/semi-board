import type { BoardRecord, NoteItem, PublicBoard } from '../../shared/types.js';

export type BoardPatch = Partial<
  Pick<BoardRecord, 'title' | 'subtitle' | 'layout' | 'locked' | 'columns'>
>;

export interface BoardStore {
  readonly mode: 'firestore' | 'json';
  listBoards(): Promise<PublicBoard[]>;
  getBoard(slug: string): Promise<BoardRecord | null>;
  createBoard(board: BoardRecord): Promise<PublicBoard>;
  updateBoard(slug: string, patch: BoardPatch): Promise<PublicBoard | null>;
  listNotes(slug: string): Promise<NoteItem[]>;
  createNote(note: NoteItem): Promise<NoteItem>;
  updateNote(
    slug: string,
    noteId: string,
    updater: (note: NoteItem) => NoteItem
  ): Promise<NoteItem | null>;
  deleteNote(slug: string, noteId: string): Promise<boolean>;
}
