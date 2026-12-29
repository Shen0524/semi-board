import fs from 'node:fs/promises';
import path from 'node:path';
import type { BoardRecord, NoteItem, PublicBoard } from '../../shared/types.js';
import { toPublicBoard } from '../../shared/types.js';
import type { BoardPatch, BoardStore } from './types.js';

interface JsonDatabase {
  boards: Record<string, BoardRecord>;
  notes: Record<string, NoteItem[]>;
}

export class JsonFileStore implements BoardStore {
  readonly mode = 'json' as const;
  private readonly filePath: string;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(filePath?: string) {
    this.filePath =
      filePath ||
      process.env.DATA_FILE ||
      path.resolve(process.cwd(), 'data', 'semi-board.json');
  }

  private async readDb(): Promise<JsonDatabase> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<JsonDatabase>;
      return {
        boards: parsed.boards && typeof parsed.boards === 'object' ? parsed.boards : {},
        notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        return { boards: {}, notes: {} };
      }
      throw err;
    }
  }

  private async writeDb(db: JsonDatabase): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpPath, this.filePath);
  }

  private withLock<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.writeChain.then(fn, fn);
    this.writeChain = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  async listBoards(): Promise<PublicBoard[]> {
    const db = await this.readDb();
    return Object.values(db.boards)
      .map((board) => toPublicBoard(board, (db.notes[board.slug] || []).length))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getBoard(slug: string): Promise<BoardRecord | null> {
    const db = await this.readDb();
    return db.boards[slug] ?? null;
  }

  async createBoard(board: BoardRecord): Promise<PublicBoard> {
    return this.withLock(async () => {
      const db = await this.readDb();
      if (db.boards[board.slug]) {
        const err = new Error('BOARD_EXISTS');
        throw err;
      }
      db.boards[board.slug] = board;
      db.notes[board.slug] = [];
      await this.writeDb(db);
      return toPublicBoard(board, 0);
    });
  }

  async updateBoard(slug: string, patch: BoardPatch): Promise<PublicBoard | null> {
    return this.withLock(async () => {
      const db = await this.readDb();
      const existing = db.boards[slug];
      if (!existing) return null;
      const updated: BoardRecord = {
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      db.boards[slug] = updated;
      await this.writeDb(db);
      return toPublicBoard(updated, (db.notes[slug] || []).length);
    });
  }

  async listNotes(slug: string): Promise<NoteItem[]> {
    const db = await this.readDb();
    const list = db.notes[slug] || [];
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  async createNote(note: NoteItem): Promise<NoteItem> {
    return this.withLock(async () => {
      const db = await this.readDb();
      const board = db.boards[note.boardSlug];
      if (!board) throw new Error('BOARD_NOT_FOUND');
      const notes = db.notes[note.boardSlug] || [];
      notes.unshift(note);
      db.notes[note.boardSlug] = notes;
      db.boards[note.boardSlug] = { ...board, updatedAt: new Date().toISOString() };
      await this.writeDb(db);
      return note;
    });
  }

  async updateNote(
    slug: string,
    noteId: string,
    updater: (note: NoteItem) => NoteItem
  ): Promise<NoteItem | null> {
    return this.withLock(async () => {
      const db = await this.readDb();
      const notes = db.notes[slug];
      if (!notes) return null;
      const index = notes.findIndex((n) => n.id === noteId);
      if (index === -1) return null;
      const updated = updater(notes[index]);
      notes[index] = updated;
      if (db.boards[slug]) {
        db.boards[slug] = { ...db.boards[slug], updatedAt: new Date().toISOString() };
      }
      await this.writeDb(db);
      return updated;
    });
  }

  async deleteNote(slug: string, noteId: string): Promise<boolean> {
    return this.withLock(async () => {
      const db = await this.readDb();
      const notes = db.notes[slug];
      if (!notes) return false;
      const next = notes.filter((n) => n.id !== noteId);
      if (next.length === notes.length) return false;
      db.notes[slug] = next;
      if (db.boards[slug]) {
        db.boards[slug] = { ...db.boards[slug], updatedAt: new Date().toISOString() };
      }
      await this.writeDb(db);
      return true;
    });
  }
}
