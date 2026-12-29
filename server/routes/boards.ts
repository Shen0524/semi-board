import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import {
  NOTE_COLORS,
  REACTION_KEYS,
  createEmptyReactions,
  toPublicBoard,
  type BoardColumn,
  type BoardLayout,
  type BoardRecord,
  type NoteColor,
  type NoteItem,
  type ReactionKey,
} from '../../shared/types.js';
import { hashPin, signHostToken, verifyHostToken, verifyPin } from '../auth.js';
import { broadcastBoardEvent, subscribeBoard } from '../sse.js';
import type { BoardStore } from '../storage/index.js';

const DATA_URL_IMAGE_RE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_DATA_URL_LENGTH = 620_000; // ~450 KB binary image

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function generateSlug(title: string): string {
  const fromTitle = sanitizeSlug(title);
  const suffix = crypto.randomBytes(2).toString('hex');
  return fromTitle ? `${fromTitle}-${suffix}` : `semi-${suffix}${crypto.randomBytes(1).toString('hex')}`;
}

function getHostToken(req: Request): string | undefined {
  const header = req.headers['x-host-token'];
  return typeof header === 'string' ? header : undefined;
}

function isValidLayout(value: unknown): value is BoardLayout {
  return value === 'wall' || value === 'shelf';
}

function isValidNoteColor(value: unknown): value is NoteColor {
  return typeof value === 'string' && (NOTE_COLORS as string[]).includes(value);
}

function isValidReaction(value: unknown): value is ReactionKey {
  return typeof value === 'string' && (REACTION_KEYS as string[]).includes(value);
}

function normalizeColumns(rawColumns: unknown): BoardColumn[] {
  if (!Array.isArray(rawColumns)) return [];
  const cleaned: BoardColumn[] = [];
  rawColumns.forEach((item, idx) => {
    if (typeof item === 'string') {
      const title = item.trim().slice(0, 60);
      if (title) {
        cleaned.push({ id: `col-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`, title, order: cleaned.length });
      }
    } else if (item && typeof item === 'object') {
      const obj = item as { id?: unknown; title?: unknown };
      const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 60) : '';
      if (title) {
        const id =
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim().slice(0, 48)
            : `col-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`;
        cleaned.push({ id, title, order: cleaned.length });
      }
    }
  });
  return cleaned.slice(0, 8);
}

function getParam(req: Request, key: string): string {
  const value = req.params[key];
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response) => {
    handler(req, res).catch((err) => {
      console.error('[api error]', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'INTERNAL_ERROR' });
      }
    });
  };
}

export function createBoardsRouter(store: BoardStore): Router {
  const router = Router();

  router.get(
    '/health',
    wrap(async (_req, res) => {
      res.json({
        ok: true,
        storage: store.mode,
        timestamp: new Date().toISOString(),
      });
    })
  );

  router.get(
    '/boards',
    wrap(async (_req, res) => {
      const boards = await store.listBoards();
      res.json({ boards, storage: store.mode });
    })
  );

  router.post(
    '/boards',
    wrap(async (req, res) => {
      const body = req.body as Record<string, unknown>;
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';
      const subtitle = typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 180) : '';
      const layout: BoardLayout = isValidLayout(body.layout) ? body.layout : 'wall';
      const pin = typeof body.pin === 'string' ? body.pin.trim() : '';

      if (!title) {
        res.status(400).json({ error: 'TITLE_REQUIRED' });
        return;
      }
      if (pin.length < 4 || pin.length > 12) {
        res.status(400).json({ error: 'INVALID_PIN' });
        return;
      }

      let slug =
        typeof body.slug === 'string' && body.slug.trim()
          ? sanitizeSlug(body.slug)
          : generateSlug(title);
      if (!slug) slug = generateSlug(title);

      let columns = normalizeColumns(body.columns);
      if (layout === 'shelf' && columns.length === 0) {
        columns = [
          { id: 'ideas', title: '想法 / Ideas', order: 0 },
          { id: 'questions', title: '提問 / Questions', order: 1 },
          { id: 'actions', title: '行動 / Actions', order: 2 },
        ];
      }

      const { hash, salt } = hashPin(pin);
      const now = new Date().toISOString();
      const record: BoardRecord = {
        slug,
        title,
        subtitle,
        layout,
        locked: false,
        columns,
        createdAt: now,
        updatedAt: now,
        pinHash: hash,
        pinSalt: salt,
      };

      try {
        const board = await store.createBoard(record);
        const hostToken = signHostToken(board.slug);
        res.status(201).json({ board, hostToken });
      } catch (err) {
        if (err instanceof Error && err.message === 'BOARD_EXISTS') {
          res.status(409).json({ error: 'BOARD_EXISTS' });
          return;
        }
        throw err;
      }
    })
  );

  router.get(
    '/boards/:slug',
    wrap(async (req, res) => {
      const slug = getParam(req, 'slug');
      const record = await store.getBoard(slug);
      if (!record) {
        res.status(404).json({ error: 'BOARD_NOT_FOUND' });
        return;
      }
      const notes = await store.listNotes(slug);
      res.json({
        board: toPublicBoard(record, notes.length),
        notes,
        storage: store.mode,
      });
    })
  );

  router.get('/boards/:slug/stream', (req, res) => {
    const slug = getParam(req, 'slug');
    subscribeBoard(slug, req, res);
  });

  router.post(
    '/boards/:slug/verify-pin',
    wrap(async (req, res) => {
      const slug = getParam(req, 'slug');
      const record = await store.getBoard(slug);
      if (!record) {
        res.status(404).json({ error: 'BOARD_NOT_FOUND' });
        return;
      }
      const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
      if (!pin || !verifyPin(pin, record.pinSalt, record.pinHash)) {
        res.status(401).json({ error: 'INVALID_PIN' });
        return;
      }
      res.json({ hostToken: signHostToken(slug) });
    })
  );

  router.patch(
    '/boards/:slug',
    wrap(async (req, res) => {
      const slug = getParam(req, 'slug');
      if (!verifyHostToken(slug, getHostToken(req))) {
        res.status(401).json({ error: 'UNAUTHORIZED' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const patch: Parameters<BoardStore['updateBoard']>[1] = {};

      if (typeof body.title === 'string') {
        const trimmed = body.title.trim().slice(0, 80);
        if (!trimmed) {
          res.status(400).json({ error: 'TITLE_REQUIRED' });
          return;
        }
        patch.title = trimmed;
      }
      if (typeof body.subtitle === 'string') {
        patch.subtitle = body.subtitle.trim().slice(0, 180);
      }
      if (isValidLayout(body.layout)) {
        patch.layout = body.layout;
      }
      if (typeof body.locked === 'boolean') {
        patch.locked = body.locked;
      }
      if (body.columns !== undefined) {
        patch.columns = normalizeColumns(body.columns);
      }

      const updated = await store.updateBoard(slug, patch);
      if (!updated) {
        res.status(404).json({ error: 'BOARD_NOT_FOUND' });
        return;
      }
      broadcastBoardEvent(slug, { type: 'board_updated', board: updated });
      res.json({ board: updated });
    })
  );

  router.post(
    '/boards/:slug/notes',
    wrap(async (req, res) => {
      const slug = getParam(req, 'slug');
      const record = await store.getBoard(slug);
      if (!record) {
        res.status(404).json({ error: 'BOARD_NOT_FOUND' });
        return;
      }
      if (record.locked) {
        res.status(403).json({ error: 'BOARD_LOCKED' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const author = typeof body.author === 'string' ? body.author.trim().slice(0, 40) : '';
      const content = typeof body.content === 'string' ? body.content.trim().slice(0, 1000) : '';
      const color: NoteColor = isValidNoteColor(body.color) ? body.color : 'ivory';

      let imageDataUrl: string | undefined;
      if (typeof body.imageDataUrl === 'string' && body.imageDataUrl.length > 0) {
        if (
          body.imageDataUrl.length > MAX_IMAGE_DATA_URL_LENGTH ||
          !DATA_URL_IMAGE_RE.test(body.imageDataUrl)
        ) {
          res.status(400).json({ error: 'INVALID_IMAGE' });
          return;
        }
        imageDataUrl = body.imageDataUrl;
      }

      if (!content && !imageDataUrl) {
        res.status(400).json({ error: 'CONTENT_REQUIRED' });
        return;
      }

      let columnId: string | null = null;
      if (typeof body.columnId === 'string' && body.columnId.trim()) {
        const exists = record.columns.some((c) => c.id === body.columnId);
        columnId = exists ? body.columnId : record.columns[0]?.id ?? null;
      } else if (record.layout === 'shelf' && record.columns.length > 0) {
        columnId = record.columns[0].id;
      }

      const note: NoteItem = {
        id: crypto.randomUUID(),
        boardSlug: slug,
        columnId,
        author,
        content,
        color,
        ...(imageDataUrl ? { imageDataUrl } : {}),
        pinned: false,
        reactions: createEmptyReactions(),
        createdAt: new Date().toISOString(),
      };

      const saved = await store.createNote(note);
      broadcastBoardEvent(slug, { type: 'note_created', note: saved });
      res.status(201).json({ note: saved });
    })
  );

  router.post(
    '/boards/:slug/notes/:noteId/react',
    wrap(async (req, res) => {
      const slug = getParam(req, 'slug');
      const noteId = getParam(req, 'noteId');
      const body = req.body as Record<string, unknown>;
      const reaction = body.reaction;
      const visitorId =
        typeof body.visitorId === 'string' ? body.visitorId.trim().slice(0, 64) : '';

      if (!isValidReaction(reaction) || !visitorId) {
        res.status(400).json({ error: 'INVALID_REACTION' });
        return;
      }

      const updated = await store.updateNote(slug, noteId, (note) => {
        const current = note.reactions?.[reaction] ? [...note.reactions[reaction]] : [];
        const idx = current.indexOf(visitorId);
        if (idx === -1) {
          current.push(visitorId);
        } else {
          current.splice(idx, 1);
        }
        return {
          ...note,
          reactions: {
            ...createEmptyReactions(),
            ...note.reactions,
            [reaction]: current,
          },
        };
      });

      if (!updated) {
        res.status(404).json({ error: 'NOTE_NOT_FOUND' });
        return;
      }

      broadcastBoardEvent(slug, { type: 'note_updated', note: updated });
      res.json({ note: updated });
    })
  );

  router.patch(
    '/boards/:slug/notes/:noteId',
    wrap(async (req, res) => {
      const slug = getParam(req, 'slug');
      const noteId = getParam(req, 'noteId');
      if (!verifyHostToken(slug, getHostToken(req))) {
        res.status(401).json({ error: 'UNAUTHORIZED' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const updated = await store.updateNote(slug, noteId, (note) => ({
        ...note,
        pinned: typeof body.pinned === 'boolean' ? body.pinned : note.pinned,
        columnId:
          body.columnId === null || typeof body.columnId === 'string'
            ? (body.columnId as string | null)
            : note.columnId,
      }));

      if (!updated) {
        res.status(404).json({ error: 'NOTE_NOT_FOUND' });
        return;
      }

      broadcastBoardEvent(slug, { type: 'note_updated', note: updated });
      res.json({ note: updated });
    })
  );

  router.delete(
    '/boards/:slug/notes/:noteId',
    wrap(async (req, res) => {
      const slug = getParam(req, 'slug');
      const noteId = getParam(req, 'noteId');
      if (!verifyHostToken(slug, getHostToken(req))) {
        res.status(401).json({ error: 'UNAUTHORIZED' });
        return;
      }

      const deleted = await store.deleteNote(slug, noteId);
      if (!deleted) {
        res.status(404).json({ error: 'NOTE_NOT_FOUND' });
        return;
      }

      broadcastBoardEvent(slug, { type: 'note_deleted', noteId });
      res.json({ ok: true, noteId });
    })
  );

  return router;
}
