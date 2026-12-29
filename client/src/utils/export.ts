import type { NoteItem, PublicBoard } from '@shared/types';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function exportBoardAsMarkdown(
  board: PublicBoard,
  notes: NoteItem[],
  anonymousLabel: string
): void {
  const lines: string[] = [];
  lines.push(`# ${board.title}`);
  if (board.subtitle) {
    lines.push('', `> ${board.subtitle}`);
  }
  lines.push(
    '',
    `- **Board Code**: \`${board.slug}\``,
    `- **Layout**: ${board.layout}`,
    `- **Total Notes**: ${notes.length}`,
    `- **Exported**: ${new Date().toLocaleString()}`,
    ''
  );

  const renderNote = (note: NoteItem) => {
    const author = note.author.trim() || anonymousLabel;
    const pinMark = note.pinned ? '📌 ' : '';
    const reactions = [
      `👍 ${note.reactions?.like?.length ?? 0}`,
      `❤️ ${note.reactions?.love?.length ?? 0}`,
      `💡 ${note.reactions?.idea?.length ?? 0}`,
      `👏 ${note.reactions?.clap?.length ?? 0}`,
    ].join('  ');

    lines.push(`### ${pinMark}${author}`);
    lines.push(`*${formatDate(note.createdAt)}*`);
    lines.push('');
    if (note.content) {
      lines.push(note.content);
      lines.push('');
    }
    if (note.imageDataUrl) {
      lines.push('*(附有圖片 / Contains attached image)*');
      lines.push('');
    }
    lines.push(`Reactions: ${reactions}`);
    lines.push('', '---', '');
  };

  if (board.layout === 'shelf' && board.columns.length > 0) {
    for (const col of [...board.columns].sort((a, b) => a.order - b.order)) {
      const colNotes = notes.filter((n) => n.columnId === col.id);
      lines.push(`## ${col.title} (${colNotes.length})`, '');
      if (colNotes.length === 0) {
        lines.push('*(無留言 / No notes)*', '');
      } else {
        colNotes.forEach(renderNote);
      }
    }
    const uncategorized = notes.filter(
      (n) => !n.columnId || !board.columns.some((c) => c.id === n.columnId)
    );
    if (uncategorized.length > 0) {
      lines.push('## Uncategorized', '');
      uncategorized.forEach(renderNote);
    }
  } else {
    notes.forEach(renderNote);
  }

  triggerDownload(`${board.slug}-notes.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ');
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportBoardAsCsv(
  board: PublicBoard,
  notes: NoteItem[],
  anonymousLabel: string
): void {
  const columnMap = new Map(board.columns.map((c) => [c.id, c.title]));
  const header = [
    'Column',
    'Author',
    'Pinned',
    'Color',
    'Content',
    'HasImage',
    'Like',
    'Love',
    'Idea',
    'Clap',
    'CreatedAt',
  ];

  const rows = notes.map((note) => [
    escapeCsvCell(note.columnId ? columnMap.get(note.columnId) || note.columnId : ''),
    escapeCsvCell(note.author.trim() || anonymousLabel),
    note.pinned ? 'Yes' : 'No',
    note.color,
    escapeCsvCell(note.content),
    note.imageDataUrl ? 'Yes' : 'No',
    String(note.reactions?.like?.length ?? 0),
    String(note.reactions?.love?.length ?? 0),
    String(note.reactions?.idea?.length ?? 0),
    String(note.reactions?.clap?.length ?? 0),
    escapeCsvCell(formatDate(note.createdAt)),
  ]);

  // Prepend UTF-8 BOM for proper Traditional Chinese rendering in Excel
  const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  triggerDownload(`${board.slug}-notes.csv`, csv, 'text/csv;charset=utf-8');
}
