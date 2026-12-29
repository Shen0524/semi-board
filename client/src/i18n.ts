import {
  createContext,
  createElement,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from 'react';

export type Locale = 'zh-TW' | 'en';

const STORAGE_KEY = 'semi-board-locale';

const zhTW = {
  appName: 'Semi Board',
  tagline: '研討會與課堂的溫潤即時共創看板',
  heroTitle: '掃描 QR Code，讓每個靈感都落在紙上。',
  heroDesc:
    '免登入、即時同步的極簡便利貼看板。支援瀑布牆與分欄討論模式、手機拍照上傳、互動回應、大螢幕 QR 投影與一鍵匯出紀錄。',
  createBoard: '建立新看板',
  joinPlaceholder: '輸入看板代碼（如 demo-seminar）',
  joinButton: '進入',
  activeBoards: '現有看板',
  noBoardsYet: '目前還沒有任何看板，立即建立第一個討論場次吧。',
  notesCount: (n: number) => `${n} 則留言`,
  wallLayout: '自由牆 Wall',
  shelfLayout: '分欄 Shelf',
  lockedBadge: '已鎖定留言',
  openBadge: '開放留言中',
  demoHint: '範例看板 · 主持人 PIN：1234',
  backHome: '返回首頁',
  qrProject: 'QR 投影',
  hostMode: '主持人管理',
  hostActive: '主持人已解鎖',
  addNote: '新增便利貼',
  addToColumn: '新增到此欄',
  boardLockedHint: '主持人已暫停本場次的留言功能',
  liveConnected: '即時同步中',
  liveReconnecting: '重新連線中…',
  searchPlaceholder: '搜尋關鍵字或作者…',
  allColors: '全部顏色',
  emptyWallTitle: '這裡還很安靜',
  emptyWallDesc: '點擊「新增便利貼」或掃描右上角 QR Code，貼上第一則想法吧。',
  emptyColumnDesc: '尚無便利貼，點擊上方「+」開始分享。',
  noSearchResults: '找不到符合條件的便利貼。',
  anonymous: '匿名參與者',
  pinned: '已置頂',
  pinNote: '置頂',
  unpinNote: '取消置頂',
  deleteNote: '刪除',
  moveToColumn: '移至欄位',
  confirmDeleteNote: '確定要刪除這則便利貼嗎？',
  justNow: '剛剛',
  minutesAgo: (m: number) => `${m} 分鐘前`,
  hoursAgo: (h: number) => `${h} 小時前`,
  // Create board modal
  createBoardTitle: '建立新的 Semi Board',
  createBoardDesc: '設定看板標題、版面與主持人 PIN 碼，完成後即可投影 QR Code。',
  boardTitleLabel: '看板標題',
  boardTitlePlaceholder: '例如：2026 AI 教學工作坊 Q&A',
  boardSubtitleLabel: '引導提問 / 副標題',
  boardSubtitlePlaceholder: '例如：寫下你最想帶回課堂的一個做法',
  boardSlugLabel: '自訂網址代碼（選填）',
  boardSlugPlaceholder: '留空將自動產生（限英數與連字號）',
  layoutLabel: '版面模式',
  wallLayoutDesc: '自由瀑布流排列，適合腦力激盪與靈感牆',
  shelfLayoutDesc: '依主題直欄分類，適合研討會收穫與 Q&A',
  columnsLabel: '討論欄位',
  addColumn: '新增欄位',
  columnPlaceholder: (n: number) => `欄位 ${n} 名稱`,
  hostPinLabel: '主持人 PIN 碼（4–12 碼）',
  hostPinPlaceholder: '用於管理留言、切換版面與匯出',
  cancel: '取消',
  createAndEnter: '建立並進入看板',
  creating: '建立中…',
  // Note composer modal
  composerTitle: '貼上新的便利貼',
  composerSubtitle: '無需登入，送出後所有人畫面會即時同步更新。',
  columnSelectLabel: '選擇欄位',
  authorLabel: '暱稱（留空則顯示為匿名）',
  authorPlaceholder: '例如：小王 / Dr. Lin',
  contentLabel: '留言內容',
  contentPlaceholder: '分享你的想法、提問、筆記或行動計畫…',
  colorLabel: '便利貼色調',
  imageLabel: '附圖 / 現場拍照（選填）',
  uploadImage: '選擇圖片或拍照',
  removeImage: '移除圖片',
  compressingImage: '圖片壓縮中…',
  imageTip: '會自動壓縮至適合手機與投影瀏覽的大小',
  submitNote: '貼上看板',
  submitting: '傳送中…',
  // QR Projector modal
  qrTitle: '掃描 QR Code 加入討論',
  qrScanHint: '使用手機相機掃描即可直接留言，無需安裝或登入',
  copyLink: '複製連結',
  copied: '已複製連結',
  customUrlToggle: '區網測試？自訂投影網址',
  customUrlHint: '若您在電腦本機啟動，可將網址改為電腦的區網 IP（例如 http://192.168.1.20:8080），手機連同一個 Wi-Fi 即可掃描。',
  boardCode: '看板代碼',
  closeProjector: '關閉投影',
  // Host drawer
  hostDrawerTitle: '主持人控制台',
  enterPinPrompt: '請輸入本看板的主持人 PIN 碼以解鎖管理功能。',
  demoPinNote: '提示：範例看板 demo-seminar 的預設 PIN 為 1234',
  pinPlaceholder: '輸入主持人 PIN',
  unlock: '解鎖',
  verifying: '驗證中…',
  wrongPin: 'PIN 碼錯誤，請再試一次',
  storageMode: '資料儲存模式',
  storageJson: '本機 JSON（開發模式）',
  storageFirestore: 'Cloud Firestore（雲端持久化）',
  boardSettings: '看板設定',
  saveSettings: '儲存設定',
  saved: '已儲存',
  lockBoardLabel: '暫停開放新留言（鎖定看板）',
  manageColumns: '欄位管理',
  exportData: '匯出討論紀錄',
  exportMarkdown: '下載 Markdown (.md)',
  exportCsv: '下載 CSV (.csv / Excel)',
  exportHint: '匯出包含所有欄位分類、作者、內容、時間與互動讚數。',
  lockHost: '鎖定並退出主持人模式',
  // Colors
  colorNames: {
    ivory: '暖白紙',
    sage: '鼠尾草',
    terracotta: '赤陶',
    sky: '霧藍',
    sand: '暖沙',
    lavender: '煙紫',
  },
  reactions: {
    like: '讚',
    love: '喜歡',
    idea: '好點子',
    clap: '拍手',
  },
  errors: {
    TITLE_REQUIRED: '請輸入標題',
    INVALID_PIN: 'PIN 碼長度需為 4 至 12 碼',
    BOARD_EXISTS: '這個看板代碼已經存在，請換一個',
    BOARD_NOT_FOUND: '找不到這個看板',
    BOARD_LOCKED: '看板目前處於鎖定狀態，無法留言',
    CONTENT_REQUIRED: '請輸入留言內容或附加圖片',
    INVALID_IMAGE: '圖片格式不支援或檔案過大',
    GENERIC: '操作失敗，請稍後再試',
  },
  footerNote: 'Semi Board · 溫潤研討會視覺系 · 支援 Cloud Run 與 Firestore',
  close: '關閉',
};

const en: typeof zhTW = {
  appName: 'Semi Board',
  tagline: 'A warm, real-time collaborative board for seminars & workshops',
  heroTitle: 'Scan the QR code. Bring every thought to the board.',
  heroDesc:
    'Zero-login sticky notes with live sync. Switch between Wall & Shelf layouts, snap mobile photos, react in real time, project a crisp QR code, and export takeaways.',
  createBoard: 'Create Board',
  joinPlaceholder: 'Enter board code (e.g. demo-seminar)',
  joinButton: 'Join',
  activeBoards: 'Active Boards',
  noBoardsYet: 'No boards yet. Create your first collaborative session.',
  notesCount: (n: number) => `${n} ${n === 1 ? 'note' : 'notes'}`,
  wallLayout: 'Wall',
  shelfLayout: 'Shelf',
  lockedBadge: 'Posting Locked',
  openBadge: 'Open',
  demoHint: 'Demo board · Host PIN: 1234',
  backHome: 'All Boards',
  qrProject: 'QR Mode',
  hostMode: 'Host',
  hostActive: 'Host Unlocked',
  addNote: 'Add Note',
  addToColumn: 'Add here',
  boardLockedHint: 'The host has paused new notes on this board.',
  liveConnected: 'Live',
  liveReconnecting: 'Reconnecting…',
  searchPlaceholder: 'Search notes or authors…',
  allColors: 'All colors',
  emptyWallTitle: 'A quiet canvas',
  emptyWallDesc: 'Tap "Add Note" or scan the QR code to share the first thought.',
  emptyColumnDesc: 'No notes yet. Click "+" above to start.',
  noSearchResults: 'No notes match your filter.',
  anonymous: 'Anonymous',
  pinned: 'Pinned',
  pinNote: 'Pin',
  unpinNote: 'Unpin',
  deleteNote: 'Delete',
  moveToColumn: 'Move to column',
  confirmDeleteNote: 'Delete this note permanently?',
  justNow: 'just now',
  minutesAgo: (m: number) => `${m}m ago`,
  hoursAgo: (h: number) => `${h}h ago`,
  createBoardTitle: 'Create a new Semi Board',
  createBoardDesc: 'Set a title, layout, and host PIN to get a shareable QR code.',
  boardTitleLabel: 'Board Title',
  boardTitlePlaceholder: 'e.g. 2026 AI Teaching Workshop Q&A',
  boardSubtitleLabel: 'Prompt / Subtitle',
  boardSubtitlePlaceholder: 'e.g. Share one idea you will try next week',
  boardSlugLabel: 'Custom URL Slug (optional)',
  boardSlugPlaceholder: 'Auto-generated if left blank',
  layoutLabel: 'Layout',
  wallLayoutDesc: 'Masonry stream great for open brainstorming',
  shelfLayoutDesc: 'Categorized columns ideal for seminar Q&A',
  columnsLabel: 'Columns',
  addColumn: 'Add column',
  columnPlaceholder: (n: number) => `Column ${n} title`,
  hostPinLabel: 'Host PIN (4–12 chars)',
  hostPinPlaceholder: 'Used to moderate, edit settings, and export',
  cancel: 'Cancel',
  createAndEnter: 'Create & Open',
  creating: 'Creating…',
  composerTitle: 'Post a sticky note',
  composerSubtitle: 'No sign-in required. Everyone sees your note live.',
  columnSelectLabel: 'Column',
  authorLabel: 'Display name (blank for Anonymous)',
  authorPlaceholder: 'e.g. Alex / Dr. Lin',
  contentLabel: 'Message',
  contentPlaceholder: 'Share an insight, question, or takeaway…',
  colorLabel: 'Card Color',
  imageLabel: 'Photo / Attachment (optional)',
  uploadImage: 'Upload or Take Photo',
  removeImage: 'Remove',
  compressingImage: 'Optimizing photo…',
  imageTip: 'Automatically resized for fast mobile sharing',
  submitNote: 'Post Note',
  submitting: 'Posting…',
  qrTitle: 'Scan to Join the Board',
  qrScanHint: 'Point your phone camera here to post — no app or login needed',
  copyLink: 'Copy Link',
  copied: 'Link copied',
  customUrlToggle: 'Testing on LAN? Override base URL',
  customUrlHint:
    'When running locally, replace localhost with your computer LAN IP (e.g. http://192.168.1.20:8080) so phones on the same Wi-Fi can scan.',
  boardCode: 'Board Code',
  closeProjector: 'Close',
  hostDrawerTitle: 'Host Controls',
  enterPinPrompt: 'Enter the host PIN to unlock moderation and export tools.',
  demoPinNote: 'Tip: Demo board "demo-seminar" uses PIN 1234',
  pinPlaceholder: 'Enter Host PIN',
  unlock: 'Unlock',
  verifying: 'Checking…',
  wrongPin: 'Incorrect PIN. Please try again.',
  storageMode: 'Storage Backend',
  storageJson: 'Local JSON (dev mode)',
  storageFirestore: 'Cloud Firestore',
  boardSettings: 'Board Settings',
  saveSettings: 'Save Changes',
  saved: 'Saved',
  lockBoardLabel: 'Pause new notes (lock board)',
  manageColumns: 'Columns',
  exportData: 'Export Notes',
  exportMarkdown: 'Download Markdown (.md)',
  exportCsv: 'Download CSV (.csv / Excel)',
  exportHint: 'Includes columns, authors, timestamps, content, and reactions.',
  lockHost: 'Exit Host Mode',
  colorNames: {
    ivory: 'Ivory',
    sage: 'Sage',
    terracotta: 'Terracotta',
    sky: 'Mist Blue',
    sand: 'Sand',
    lavender: 'Lavender',
  },
  reactions: {
    like: 'Like',
    love: 'Love',
    idea: 'Idea',
    clap: 'Clap',
  },
  errors: {
    TITLE_REQUIRED: 'Please enter a title.',
    INVALID_PIN: 'PIN must be 4–12 characters.',
    BOARD_EXISTS: 'That board code is already taken.',
    BOARD_NOT_FOUND: 'Board not found.',
    BOARD_LOCKED: 'This board is currently locked.',
    CONTENT_REQUIRED: 'Please enter text or attach a photo.',
    INVALID_IMAGE: 'Unsupported or oversized image.',
    GENERIC: 'Something went wrong. Please try again.',
  },
  footerNote: 'Semi Board · Editorial Workshop Design · Cloud Run & Firestore Ready',
  close: 'Close',
};

const DICT = {
  'zh-TW': zhTW,
  en,
} as const;

interface I18nContextValue {
  locale: Locale;
  t: typeof zhTW;
  toggleLocale: () => void;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'zh-TW') return saved;
    } catch {
      // ignore storage errors
    }
    return 'zh-TW';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, locale);
      document.documentElement.lang = locale === 'zh-TW' ? 'zh-Hant' : 'en';
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  const setLocale = (next: Locale) => setLocaleState(next);
  const toggleLocale = () => setLocaleState((prev) => (prev === 'zh-TW' ? 'en' : 'zh-TW'));

  return createElement(
    I18nContext.Provider,
    { value: { locale, t: DICT[locale], toggleLocale, setLocale } },
    children
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
