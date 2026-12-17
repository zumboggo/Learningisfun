import type JSZip from 'jszip';

export interface ExportFile {
  path: string;
  read: (limit: number) => Promise<Uint8Array>;
}

const tooLarge = () => Error('Preview limit reached. Choose a smaller folder (2 MB per note, 50 MB of text, 12 MB per image preview).');

// Stop at actual bytes inflated. Do not rely on size metadata supplied by the ZIP.
// JSZip exposes internalStream on entries but omits it from the entry declaration.
function readEntry(entry: JSZip.JSZipObject, limit: number): Promise<Uint8Array> {
  const file = entry as JSZip.JSZipObject & {
    internalStream(type: 'uint8array'): JSZip.JSZipStreamHelper<Uint8Array>;
  };
  return new Promise((resolve, reject) => {
    const stream = file.internalStream('uint8array');
    const chunks: Uint8Array[] = [];
    let size = 0;
    stream.on('data', chunk => {
      size += chunk.byteLength;
      if (size > limit) {
        stream.pause();
        reject(tooLarge());
        return;
      }
      chunks.push(chunk);
    }).on('error', reject).on('end', () => {
      if (size > limit) return;
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      resolve(bytes);
    }).resume();
  });
}

export async function exportFiles(files: File[], folder: boolean): Promise<ExportFile[]> {
  if (folder) {
    if (files.some(f => !f.webkitRelativePath)) throw Error('Select the extracted export folder or choose a ZIP.');
    return files.map(file => ({
      path: file.webkitRelativePath.split('/').slice(1).join('/'),
      read: async limit => {
        if (file.size > limit) throw tooLarge();
        return new Uint8Array(await file.arrayBuffer());
      },
    }));
  }
  const [zip] = files;
  if (!zip || !/\.zip$/i.test(zip.name)) throw Error('Choose a Capacities ZIP or its extracted folder.');
  if (zip.size > 100_000_000) throw Error('For ZIPs over 100 MB, unzip the export and choose the folder instead.');
  const { default: JSZip } = await import('jszip');
  const archive = await JSZip.loadAsync(await zip.arrayBuffer()).catch(() => {
    throw Error('Could not open this ZIP. Try choosing the extracted folder.');
  });
  return Object.values(archive.files).filter(entry => !entry.dir).map(entry => ({
    path: entry.unsafeOriginalName ?? entry.name,
    read: limit => readEntry(entry, limit),
  }));
}

// Never pass a Markdown URL or embedded HTML to the browser.
export async function imagePreview(file: ExportFile) {
  const bytes = await file.read(12_000_000);
  const has = (...signature: number[]) => signature.every((b, i) => bytes[i] === b);
  const type = has(137,80,78,71,13,10,26,10) ? 'image/png'
    : has(255,216,255) ? 'image/jpeg'
    : has(71,73,70,56) ? 'image/gif'
    : has(82,73,70,70) && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP' ? 'image/webp'
    : '';
  if (!type) throw Error('Preview supports PNG, JPEG, GIF and WebP images up to 12 MB.');
  return new Blob([bytes.slice()], { type });
}
