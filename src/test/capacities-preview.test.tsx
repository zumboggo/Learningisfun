import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import JSZip from 'jszip';
import { inspectCapacities } from '@/features/notes/capacities-preview';
import { exportFiles, imagePreview } from '@/features/notes/capacities-files';
import { CapacitiesPreview } from '@/features/notes/CapacitiesPreview';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const entry = (path: string, text = '') => ({ path, read: vi.fn(async () => new TextEncoder().encode(text)) });
const inspect = (files: ReturnType<typeof entry>[]) => inspectCapacities(files, new Set(['2026-12-15']));
async function zipFile(archive: JSZip) {
  const bytes = await archive.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' });
  return Object.assign(new File([], 'Capacities.zip'), { arrayBuffer: async () => bytes });
}

it('maps pages, days and templates and checks paths without reading image bytes', async () => {
  const image = entry('Main/Images/Media/图 (1).png');
  const result = await inspect([
    entry('Main/Pages/Reading.md', '---\r\ntitle: "Two books"\r\ntags: [Reading, "Class notes"]\r\n---\r\n# Two books\n#朋友 #reading\n![图](../Images/Media/%E5%9B%BE%20(1).png)\n[[Tomorrow|later]]'),
    entry('Main/DailyNotes/2026-12-15.md', '---\ntags:\n  - Reading\n  - Ethics\n---\n#Todo\n[page](../Pages/Reading.md#Key)'),
    entry('Main/Templates/Tomorrow.md', '## Morning'),
    entry('Main/Books/Book.md', 'A custom type'),
    entry('Main/Images/Media/other.jpg'), image, entry('Main/Collection.csv'),
  ]);
  expect(result.notes.map(n => n.kind)).toEqual(['Page', 'Daily note', 'Template', 'Other']);
  expect(result.notes[0]).toMatchObject({ title: 'Two books', tags: ['reading', 'class notes', '朋友'] });
  expect(result.notes[1]).toMatchObject({ day: '2026-12-15', tags: ['reading','ethics','todo'] });
  expect(result.notes[1].issues.join(' ')).toContain('already has LIF notes');
  expect(result.notes[1].issues.join(' ')).toContain('#Todo');
  expect(result.notes[0].links.map(l => l.path)).toEqual([image.path, 'Main/Templates/Tomorrow.md']);
  expect(result.matched).toBe(3);
  expect(result.unlinked).toEqual(['Main/Images/Media/other.jpg']);
  expect(result.otherFiles).toEqual(['Main/Collection.csv']);
  expect(image.read).not.toHaveBeenCalled();
});

it('flags collisions, broken, ambiguous, external and escaped links instead of guessing or fetching', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const r = await inspect([
    entry('Pages/Start.md', '[[One]] ![a](a.jpg) ![remote](https://example.org/private.jpg) [bad](../../escape.md)'),
    entry('A/Pages/One.md'), entry('B/Pages/One.md'), entry('Else/a.jpg'),
    entry('Daily Notes/2026-02-30.md'), entry('Pages/2026-01-01.md'),
    entry('A/DailyNotes/2026-02-01.md'), entry('B/DailyNotes/2026-02-01.md'),
    entry('DailyNotes/2026-02-02.md', '---\ndate: 2026-02-03\n---\ntext'),
  ]);
  expect(r.notes[0].links.map(l => l.issue)).toEqual(['Ambiguous', 'Missing', 'Not fetched', 'Outside export']);
  expect(r.notes[1].issues).toContain('Repeated title');
  expect(r.notes[3].day).toBeUndefined();
  expect(r.notes[4].kind).toBe('Page');
  expect(r.notes[5].issues).toContain('Multiple notes for this date');
  expect(r.notes.at(-1)?.day).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
});

it('applies limits to inflated data, detects unsafe names and refuses non-note archives', async () => {
  const zip = new JSZip();
  zip.file('Pages/Test.md', 'x'.repeat(100000));
  const files = await exportFiles([await zipFile(zip)], false);
  await expect(files[0].read(500)).rejects.toThrow(/limit/);
  await expect(inspect([entry('../x.md')])).rejects.toThrow(/Unsafe/);
  await expect(inspect([entry('x.md'), entry('x.md')])).rejects.toThrow(/Duplicate/);
  await expect(inspect([entry('notes-backup.json')])).rejects.toThrow(/No Markdown/);
  await expect(exportFiles([{ name: 'large.zip', size: 100_000_001 } as File], false)).rejects.toThrow(/unzip/);
  await expect(imagePreview(entry('fake.jpg', '<svg onload="alert(1)">'))).rejects.toThrow(/Preview supports/);
});

it('keeps folder structure and reads a raster preview only on request', async () => {
  const file = Object.defineProperties(new File([], 'image.png'), {
    webkitRelativePath: { value: 'Export/Images/image.png' },
    arrayBuffer: { value: vi.fn(async () => new Uint8Array([137,80,78,71,13,10,26,10]).buffer) },
  });
  const files = await exportFiles([file], true);
  expect(files[0].path).toBe('Images/image.png');
  expect(file.arrayBuffer).not.toHaveBeenCalled();
  expect((await imagePreview(files[0])).type).toBe('image/png');
});

it('shows a ZIP as inert text, filters it and clears it without calling the network', async () => {
  const zip = new JSZip();
  zip.file('Pages/Safe.md', '# Example\n<img src="https://example.org/x">\n#Todo');
  zip.file('Pages/Next.md', '# Second');
  const file = await zipFile(zip);
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  render(<CapacitiesPreview occupiedDays={new Set()} />);
  fireEvent.change(screen.getByLabelText('Capacities ZIP'), { target: { files: [file] } });
  await screen.findByText(/Found 2 Markdown files/);
  expect(screen.getByText(/<img src=/)).toBeInTheDocument();
  expect(document.querySelector('img')).toBeNull();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Next' } });
  expect(screen.getByRole('heading', { name: 'Second' })).toBeInTheDocument();
  fireEvent.click(screen.getByText('Clear preview'));
  expect(screen.queryByText(/Found 2 Markdown files/)).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});
