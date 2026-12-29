import { Firestore } from '@google-cloud/firestore';
import type { BoardRecord, NoteItem, PublicBoard } from '../../shared/types.js';
import { toPublicBoard } from '../../shared/types.js';
import type { BoardPatch, BoardStore } from './types.js';

export class FirestoreStore implements BoardStore {
  readonly mode = 'firestore' as const;
  private readonly db: Firestore;
  private readonly boardsCollection = 'boards';

  constructor() {
    this.db = new Firestore({
      ignoreUndefinedProperties: true,
    });
  }

  private boardRef(slug: string) {
    return this.db.collection(this.boardsCollection).doc(slug);
  }

  private notesRef(slug: string) {
    return this.boardRef(slug).collection('notes');
  }

  async listBoards(): Promise<PublicBoard[]> {
    const snap = await this.db
      .collection(this.boardsCollection)
      .orderBy('updatedAt', 'desc')
      .get();

    const results = await Promise.all(
      snap.docs.map(async (doc) => {
        const record = doc.data() as BoardRecord;
        const countSnap = await this.notesRef(record.slug).count().get();
        return toPublicBoard(record, countSnap.data().count);
      })
    );
    return results;
  }

  async getBoard(slug: string): Promise<BoardRecord | null> {
    const doc = await this.boardRef(slug).get();
    if (!doc.exists) return null;
    return doc.data() as BoardRecord;
  }

  async createBoard(board: BoardRecord): Promise<PublicBoard> {
    const ref = this.boardRef(board.slug);
    await this.db.runTransaction(async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists) {
        throw new Error('BOARD_EXISTS');
      }
      tx.set(ref, board);
    });
    return toPublicBoard(board, 0);
  }

  async updateBoard(slug: string, patch: BoardPatch): Promise<PublicBoard | null> {
    const ref = this.boardRef(slug);
    const updatedAt = new Date().toISOString();
    const updated = await this.db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) return null;
      const existing = doc.data() as BoardRecord;
      const next: BoardRecord = { ...existing, ...patch, updatedAt };
      tx.set(ref, next);
      return next;
    });
    if (!updated) return null;
    const countSnap = await this.notesRef(slug).count().get();
    return toPublicBoard(updated, countSnap.data().count);
  }

  async listNotes(slug: string): Promise<NoteItem[]> {
    const snap = await this.notesRef(slug).get();
    const list = snap.docs.map((doc) => doc.data() as NoteItem);
    return list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  async createNote(note: NoteItem): Promise<NoteItem> {
    const boardRef = this.boardRef(note.boardSlug);
    const noteRef = this.notesRef(note.boardSlug).doc(note.id);
    await this.db.runTransaction(async (tx) => {
      const boardDoc = await tx.get(boardRef);
      if (!boardDoc.exists) {
        throw new Error('BOARD_NOT_FOUND');
      }
      tx.set(noteRef, note);
      tx.update(boardRef, { updatedAt: new Date().toISOString() });
    });
    return note;
  }

  async updateNote(
    slug: string,
    noteId: string,
    updater: (note: NoteItem) => NoteItem
  ): Promise<NoteItem | null> {
    const noteRef = this.notesRef(slug).doc(noteId);
    const boardRef = this.boardRef(slug);
    return this.db.runTransaction(async (tx) => {
      const doc = await tx.get(noteRef);
      if (!doc.exists) return null;
      const next = updater(doc.data() as NoteItem);
      tx.set(noteRef, next);
      tx.update(boardRef, { updatedAt: new Date().toISOString() });
      return next;
    });
  }

  async deleteNote(slug: string, noteId: string): Promise<boolean> {
    const noteRef = this.notesRef(slug).doc(noteId);
    const boardRef = this.boardRef(slug);
    return this.db.runTransaction(async (tx) => {
      const doc = await tx.get(noteRef);
      if (!doc.exists) return false;
      tx.delete(noteRef);
      tx.update(boardRef, { updatedAt: new Date().toISOString() });
      return true;
    });
  }
}
