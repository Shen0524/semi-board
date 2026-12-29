import type {
  CreateBoardInput,
  CreateNoteInput,
  NoteItem,
  PublicBoard,
  ReactionKey,
  UpdateBoardInput,
  UpdateNoteInput,
} from '@shared/types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string
  ) {
    super(code);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // empty body
  }

  if (!res.ok) {
    const code =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : 'GENERIC';
    throw new ApiError(res.status, code);
  }

  return data as T;
}

export function getVisitorId(): string {
  const key = 'semi-board-visitor-id';
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = `v-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'v-session';
  }
}

export function getHostToken(slug: string): string | null {
  try {
    return sessionStorage.getItem(`semi-host-token:${slug}`);
  } catch {
    return null;
  }
}

export function setHostToken(slug: string, token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(`semi-host-token:${slug}`, token);
    } else {
      sessionStorage.removeItem(`semi-host-token:${slug}`);
    }
  } catch {
    // ignore
  }
}

export function listBoards(): Promise<{ boards: PublicBoard[]; storage: 'json' | 'firestore' }> {
  return request('/api/boards');
}

export function createBoard(
  input: CreateBoardInput
): Promise<{ board: PublicBoard; hostToken: string }> {
  return request('/api/boards', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getBoard(
  slug: string
): Promise<{ board: PublicBoard; notes: NoteItem[]; storage: 'json' | 'firestore' }> {
  return request(`/api/boards/${encodeURIComponent(slug)}`);
}

export function verifyBoardPin(slug: string, pin: string): Promise<{ hostToken: string }> {
  return request(`/api/boards/${encodeURIComponent(slug)}/verify-pin`, {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
}

export function updateBoard(
  slug: string,
  patch: UpdateBoardInput,
  hostToken: string
): Promise<{ board: PublicBoard }> {
  return request(`/api/boards/${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    headers: { 'X-Host-Token': hostToken },
    body: JSON.stringify(patch),
  });
}

export function createNote(slug: string, input: CreateNoteInput): Promise<{ note: NoteItem }> {
  return request(`/api/boards/${encodeURIComponent(slug)}/notes`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function toggleReaction(
  slug: string,
  noteId: string,
  reaction: ReactionKey,
  visitorId: string
): Promise<{ note: NoteItem }> {
  return request(
    `/api/boards/${encodeURIComponent(slug)}/notes/${encodeURIComponent(noteId)}/react`,
    {
      method: 'POST',
      body: JSON.stringify({ reaction, visitorId }),
    }
  );
}

export function updateNote(
  slug: string,
  noteId: string,
  patch: UpdateNoteInput,
  hostToken: string
): Promise<{ note: NoteItem }> {
  return request(`/api/boards/${encodeURIComponent(slug)}/notes/${encodeURIComponent(noteId)}`, {
    method: 'PATCH',
    headers: { 'X-Host-Token': hostToken },
    body: JSON.stringify(patch),
  });
}

export function deleteNote(
  slug: string,
  noteId: string,
  hostToken: string
): Promise<{ ok: boolean }> {
  return request(`/api/boards/${encodeURIComponent(slug)}/notes/${encodeURIComponent(noteId)}`, {
    method: 'DELETE',
    headers: { 'X-Host-Token': hostToken },
  });
}
