import type { Request, Response } from 'express';
import type { SseEvent } from '../shared/types.js';

const boardClients = new Map<string, Set<Response>>();

export function subscribeBoard(slug: string, req: Request, res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let set = boardClients.get(slug);
  if (!set) {
    set = new Set<Response>();
    boardClients.set(slug, set);
  }
  set.add(res);

  res.write(`data: ${JSON.stringify({ type: 'heartbeat', timestamp: new Date().toISOString() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(keepAlive);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    const current = boardClients.get(slug);
    if (current) {
      current.delete(res);
      if (current.size === 0) {
        boardClients.delete(slug);
      }
    }
  });
}

export function broadcastBoardEvent(slug: string, event: SseEvent): void {
  const clients = boardClients.get(slug);
  if (!clients || clients.size === 0) return;
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}
