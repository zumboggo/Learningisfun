import { useRef, useState } from 'react';
import {
  csvSources,
  exportSources,
  importMedia,
  inspectSources,
  type SourcePackage,
} from '@/services/source-package';
import { saveSource, type Source, type SourceRecord } from '@/services/generated-sources';
export function SourceTransfer({
  owner,
  deck,
  records,
  draft,
}: {
  owner: string;
  deck: string;
  records: SourceRecord[];
  draft: Source;
}) {
  const [pkg, setPackage] = useState<SourcePackage>(),
    [report, setReport] = useState(''),
    [busy, working] = useState(false);
  const base = useRef(new Map<string, string>());
  async function read(file?: File) {
    setPackage(undefined);
    if (!file) return;
    try {
      if (file.size > 40_000_000) throw Error('Split packages larger than 40 MB.');
      const text = await file.text();
      const p: SourcePackage = file.name.toLowerCase().endsWith('.csv')
        ? { format: 'lif-sources', version: 1, sources: await csvSources(text) }
        : JSON.parse(text);
      const info = inspectSources(p, records);
      base.current = new Map(records.map((r) => [r.source.id, r.revision]));
      setReport(
        info.added +
          ' new · ' +
          info.updated +
          ' updated · ' +
          info.matches +
          ' matching targets · ' +
          info.archived +
          ' archived · ' +
          info.missing.length +
          ' missing attachments. Matching IDs retain their reviews.',
      );
      if (!info.missing.length) setPackage(p);
    } catch (e) {
      setReport((e as Error).message);
    }
  }
  async function apply() {
    if (!pkg || busy) return;
    working(true);
    let saved = 0;
    try {
      for (const s of await importMedia(owner, deck, pkg)) {
        const old = records.find((r) => r.source.id === s.id);
        if (JSON.stringify(s) !== JSON.stringify(old?.source))
          await saveSource(owner, deck, s, base.current.get(s.id) || '');
        saved++;
      }
      setReport(saved + ' sources processed.');
      setPackage(undefined);
    } catch (e) {
      setReport(
        saved +
          ' sources processed. ' +
          (e as Error).message +
          ' Reopen the file to compare your current sources.',
      );
      setPackage(undefined);
    } finally {
      working(false);
    }
  }
  async function download(sources: Source[]) {
    try {
      const p = await exportSources(owner, deck, sources);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'learning-sources.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      setReport((e as Error).message);
    }
  }
  return (
    <details>
      <summary>Import and export sources</summary>
      <label>
        Source package or cloze CSV
        <input type="file" accept=".json,.csv" onChange={(e) => void read(e.target.files?.[0])} />
      </label>
      <p role="status">{report}</p>
      <div className="source-tools">
        {pkg && (
          <button disabled={busy} onClick={() => void apply()}>
            Apply reviewed import
          </button>
        )}
        <button onClick={() => void download([draft])}>Export current draft</button>
        <button
          disabled={!records.length}
          onClick={() => void download(records.map((r) => r.source))}
        >
          Export saved sources
        </button>
      </div>
    </details>
  );
}
