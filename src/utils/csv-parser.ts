import type { CsvMapping, CsvPreview } from '@/types';

/** Escape one value according to RFC 4180 so decks import cleanly into Anki and similar apps. */
export function escapeCsvField(value: string): string {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildFlashcardDeckCsv(cards: Array<{
  front: string;
  back: string;
  frontMarkdown?: string;
  backMarkdown?: string;
  hint?: string;
  tags?: string[];
}>): string {
  const rows = cards.map(card => [
    card.frontMarkdown || card.front,
    card.backMarkdown || card.back,
    card.hint || '',
    (card.tags || []).join(' '),
  ]);
  return [['Front', 'Back', 'Hint', 'Tags'], ...rows]
    .map(row => row.map(escapeCsvField).join(','))
    .join('\r\n');
}

export interface ClassFlashcardExportRow {
  deckTitle: string;
  front: string;
  back: string;
  frontMarkdown?: string;
  backMarkdown?: string;
  hint?: string;
  tags?: string[];
}

/** Combine every assigned deck into one CSV while preserving its source deck. */
export function buildClassFlashcardCsv(cards: ClassFlashcardExportRow[]): string {
  const rows = cards.map(card => [
    card.deckTitle,
    card.frontMarkdown || card.front,
    card.backMarkdown || card.back,
    card.hint || '',
    (card.tags || []).join(' '),
  ]);
  return [['Deck', 'Front', 'Back', 'Hint', 'Tags'], ...rows]
    .map(row => row.map(escapeCsvField).join(','))
    .join('\r\n');
}

/** Quizlet's paste importer accepts a tab between term/definition and a new row per card. */
export function buildQuizletImportText(cards: ClassFlashcardExportRow[]): string {
  const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();
  return cards
    .map(card => `${oneLine(card.frontMarkdown || card.front)}\t${oneLine(card.backMarkdown || card.back)}`)
    .join('\n');
}

/** Parse CSV records while preserving line breaks inside quoted card fields. */
export function parseCsvRows(content: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;
  const finishField = () => { row.push(current.trim()); current = ''; };
  const finishRow = () => {
    finishField();
    if (row.length > 1 || row.some(value => value.length > 0)) rows.push(row);
    row = [];
  };

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (ch === '"') {
      if (inQuotes && content[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      finishField();
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && content[i + 1] === '\n') i++;
      finishRow();
    } else {
      current += ch;
    }
  }
  if (current.length || row.length) finishRow();
  return rows;
}

export function parseCsvLine(line: string, delimiter = ','): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const KNOWN_FRONT_HEADERS = ['front', 'term', 'question', 'word', 'english', 'hanzi', 'kanji'];
const KNOWN_BACK_HEADERS = ['back', 'definition', 'answer', 'meaning', 'translation', 'pinyin', 'reading'];
const KNOWN_EXAMPLE_HEADERS = ['example', 'examples', 'sentence', 'usage', 'sample'];
// 'example' is deliberately absent from `hint`: it belongs on the back of the
// card alongside the definition, and mapping it here too would duplicate it.
type OptionalCsvField = Exclude<keyof CsvMapping, 'front' | 'back'>;

const OPTIONAL_FIELD_HEADERS: Record<OptionalCsvField, string[]> = {
  hint: ['hint', 'clue'],
  tags: ['tags', 'tag', 'category', 'categories'],
  source: ['source', 'lesson', 'unit'],
  initialStatus: ['initialstatus', 'status', 'startingstatus'],
};

/** Blank line between parts so a definition and an example stay visually distinct. */
export const BACK_SEPARATOR = '\n\n';

/** Combine the mapped back columns of one row into a single card back. */
export function joinBackValues(row: Record<string, string>, columns: string[]): string {
  return columns
    .map(column => (row[column] || '').trim())
    .filter(Boolean)
    .join(BACK_SEPARATOR);
}

export function detectMapping(headers: string[]): CsvMapping | null {
  const lower = headers.map(h => h.toLowerCase().trim());
  const frontIdx = lower.findIndex(h => KNOWN_FRONT_HEADERS.includes(h));
  const meaningIdx=lower.findIndex(h=>['back','meaning','definition','translation','answer'].includes(h));
  const backIdx = meaningIdx>=0?meaningIdx:lower.findIndex(h => KNOWN_BACK_HEADERS.includes(h));
  const exampleIdx = lower.findIndex(h => KNOWN_EXAMPLE_HEADERS.includes(h));
  const optional = detectOptionalMappings(headers);

  if (frontIdx >= 0 && backIdx >= 0) {
    const back = [headers[backIdx]];
    if (!lower.some(h=>['language','pinyin','reverse'].includes(h)||h.endsWith('_filename')) && exampleIdx >= 0 && exampleIdx !== backIdx && exampleIdx !== frontIdx) {
      back.push(headers[exampleIdx]);
    }
    return { front: headers[frontIdx], back, ...optional };
  }
  if (lower.length >= 2) {
    // Unrecognised headers: assume column 1 is the term and columns 2-3 are the
    // definition and its example.
    return { front: headers[0], back: headers.slice(1, 3), ...optional };
  }
  return null;
}

function detectOptionalMappings(headers: string[]): Partial<CsvMapping> {
  const lower = headers.map(h => h.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));
  const output: Partial<CsvMapping> = {};
  for (const [field, candidates] of Object.entries(OPTIONAL_FIELD_HEADERS) as Array<[OptionalCsvField, string[]]>) {
    const idx = lower.findIndex(h => candidates.includes(h));
    if (idx >= 0) output[field] = headers[idx];
  }
  return output;
}

export function parseCsvContent(
  content: string,
  mapping: CsvMapping | null,
): CsvPreview {
  const cleaned = content.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/, 1)[0] || '';
  const delimiter = (firstLine.match(/\t/g)?.length || 0) > (firstLine.match(/,/g)?.length || 0) ? '\t' : ',';
  const records = parseCsvRows(cleaned, delimiter);
  if (records.length === 0) {
    return { headers: [], rows: [], totalRows: 0, invalidRows: 0, emptyRows: 0, duplicates: 0, longFields: 0 };
  }

  const headers = records[0];
  const autoMapping = mapping || detectMapping(headers);
  if (!autoMapping) {
    return { headers, rows: [], totalRows: 0, invalidRows: 0, emptyRows: 0, duplicates: 0, longFields: 0 };
  }

  const frontIdx = headers.indexOf(autoMapping.front);
  const backIdxs = autoMapping.back.map(column => headers.indexOf(column)).filter(idx => idx >= 0);

  const rows: Record<string, string>[] = [];
  const seen = new Set<string>();
  let invalidRows = 0;
  let emptyRows = 0;
  let duplicates = 0;
  let longFields = 0;

  for (let i = 1; i < records.length; i++) {
    const values = records[i];
    const front = values[frontIdx]?.trim() || '';
    const back = backIdxs
      .map(idx => values[idx]?.trim() || '')
      .filter(Boolean)
      .join(BACK_SEPARATOR);

    if (!front && !back) {
      emptyRows++;
      continue;
    }
    if (!front || !back) {
      invalidRows++;
      continue;
    }
    if (front.length > 5000 || back.length > 5000) {
      longFields++;
    }

    const key = `${front}|||${back}`;
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);

    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx]?.trim() || '';
    });
    rows.push(row);
  }

  return {
    headers,
    rows,
    totalRows: records.length - 1,
    invalidRows,
    emptyRows,
    duplicates,
    longFields,
  };
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file, 'UTF-8');
  });
}
