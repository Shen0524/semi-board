import crypto from 'node:crypto';
import type { BoardRecord, NoteItem } from '../shared/types.js';
import { hashPin } from './auth.js';
import type { BoardStore } from './storage/index.js';

export async function seedDemoBoardIfEmpty(store: BoardStore): Promise<void> {
  const existing = await store.listBoards();
  if (existing.length > 0) return;

  const now = Date.now();
  const { hash, salt } = hashPin('1234');
  const slug = 'demo-seminar';

  const colTakeaways = 'takeaways';
  const colQuestions = 'questions';
  const colActions = 'actions';

  const demoBoard: BoardRecord = {
    slug,
    title: 'AI 教學工作坊共創看板',
    subtitle: '掃描 QR Code 分享今天的靈感、提問與行動計畫',
    layout: 'shelf',
    locked: false,
    columns: [
      { id: colTakeaways, title: '核心收穫 / Key Takeaways', order: 0 },
      { id: colQuestions, title: '延伸提問 / Open Questions', order: 1 },
      { id: colActions, title: '行動想法 / Next Steps', order: 2 },
    ],
    createdAt: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
    updatedAt: new Date(now - 1000 * 60 * 5).toISOString(),
    pinHash: hash,
    pinSalt: salt,
  };

  await store.createBoard(demoBoard);

  const sampleNotes: NoteItem[] = [
    {
      id: crypto.randomUUID(),
      boardSlug: slug,
      columnId: colTakeaways,
      author: '林講師',
      content:
        '歡迎大家掃描右上角 QR Code 加入討論！點擊右下角「新增便利貼」即可留言，也能選擇卡片顏色或直接拍照分享筆記。',
      color: 'ivory',
      pinned: true,
      reactions: { like: ['seed-1', 'seed-2', 'seed-3'], love: ['seed-1', 'seed-4'], idea: [], clap: ['seed-2'] },
      createdAt: new Date(now - 1000 * 60 * 50).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      boardSlug: slug,
      columnId: colTakeaways,
      author: 'Mei-Ling',
      content: '把複雜概念拆成「提問 → 小組貼文 → 即時收斂」三拍，全班參與度明顯比單純口頭問答高很多。',
      color: 'sage',
      pinned: false,
      reactions: { like: ['seed-2', 'seed-5'], love: ['seed-3'], idea: ['seed-1', 'seed-4', 'seed-6'], clap: [] },
      createdAt: new Date(now - 1000 * 60 * 35).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      boardSlug: slug,
      columnId: colQuestions,
      author: '匿名學員',
      content: '如果研討會超過 120 人同時掃碼留言，主持人怎麼快速把相似的提問歸類並安排 Q&A 順序？',
      color: 'sky',
      pinned: false,
      reactions: { like: ['seed-1', 'seed-4'], love: [], idea: ['seed-2', 'seed-3'], clap: [] },
      createdAt: new Date(now - 1000 * 60 * 22).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      boardSlug: slug,
      columnId: colActions,
      author: 'Jason Chen',
      content: '下週部門讀書會想試用 Shelf 三欄模式，結束後直接用主持人模式匯出 Markdown 整理會議紀錄！',
      color: 'terracotta',
      pinned: false,
      reactions: { like: ['seed-3'], love: ['seed-2'], idea: ['seed-5'], clap: ['seed-1', 'seed-4'] },
      createdAt: new Date(now - 1000 * 60 * 10).toISOString(),
    },
  ];

  for (const note of sampleNotes) {
    await store.createNote(note);
  }
}
