const filename = (title: string, name: string) =>
  [name, title]
    .filter(Boolean)
    .join(' - ')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .slice(0, 140)
    .trim() || 'Draft';
function download(blob: Blob, file: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function copyDraft(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.append(helper);
    try {
      helper.select();
      if (!document.execCommand('copy')) throw Error('Select the writing and copy it manually.');
    } finally {
      helper.remove();
    }
  }
}

const xml = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
export async function wordFile(title: string, name: string, text: string) {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const paragraph = (s: string, heading = false) =>
    '<w:p><w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/></w:pPr><w:r><w:rPr>' +
    (heading ? '<w:b/><w:sz w:val="32"/>' : '<w:sz w:val="24"/>') +
    '</w:rPr><w:t xml:space="preserve">' +
    xml(s).replace(/\t/g, '</w:t><w:tab/><w:t xml:space="preserve">') +
    '</w:t></w:r></w:p>';
  zip.file(
    '[Content_Types].xml',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  );
  zip.file(
    '_rels/.rels',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  zip.file(
    'word/document.xml',
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      paragraph(title, true) +
      (name ? paragraph(name) : '') +
      text
        .split(/\r\n?|\n/)
        .map((s) => paragraph(s))
        .join('') +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:bottom="1440" w:left="1440" w:right="1440"/></w:sectPr></w:body></w:document>',
  );
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
export async function exportWord(title: string, name: string, text: string) {
  const bytes = await wordFile(title, name, text);
  download(
    new Blob([new Uint8Array(bytes)], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }),
    filename(title, name) + '.docx',
  );
}

// Keep ordinary Latin text selectable. Render lines that require device fonts
// using the browser's shaping engine, so mixed-script paragraphs survive export.
export async function pdfFile(title: string, name: string, text: string) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.TimesRoman),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(title);
  pdf.setAuthor(name);
  const ink = rgb(0.1, 0.15, 0.19),
    width = 459;
  let page = pdf.addPage([595, 842]),
    y = 770;
  function number() {
    page.drawText(String(pdf.getPageCount()), { font: regular, size: 10, x: 516, y: 35, color: ink });
  }
  async function paragraph(raw: string, heading = false) {
    const font = heading ? bold : regular,
      size = heading ? 17 : 12,
      leading = heading ? 27 : 20;
    const s = raw.replace(/\t/g, '    ').replace(/[\u0000-\u001f]/g, '');
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      font.encodeText(s);
    } catch {
      const canvas = document.createElement('canvas');
      canvas.width = width * 3;
      canvas.height = leading * 3;
      ctx = canvas.getContext('2d');
      if (!ctx) throw Error('Unable to render these characters. Export a Word document instead.');
      ctx.scale(3, 3);
      ctx.font = heading ? 'bold 17px sans-serif' : '12px serif';
    }
    const measure = (str: string) => (ctx ? ctx.measureText(str).width : font.widthOfTextAtSize(str, size));
    const draw = async (line: string) => {
      if (y < 70) {
        number();
        page = pdf.addPage([595, 842]);
        y = 770;
      }
      if (line && ctx) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, width, leading);
        ctx.fillStyle = '#192630';
        ctx.fillText(line, 0, size + 2, width);
        const image = await pdf.embedPng(ctx.canvas.toDataURL('image/png'));
        page.drawImage(image, { x: 68, y: y - (leading - size - 2), width, height: leading });
      } else if (line) page.drawText(line, { font, size, x: 68, y, color: ink });
      y -= leading;
    };
    let line = '';
    for (const token of s.match(/\S+|\s+/gu) || []) {
      if (line && measure(line + token) > width) {
        await draw(line);
        line = '';
      }
      if (measure(token) > width) {
        const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(token);
        for (const { segment } of segments) {
          if (line && measure(line + segment) > width) {
            await draw(line);
            line = '';
          }
          line += segment;
        }
      } else line += token;
    }
    await draw(line);
    y -= 4;
  }
  await paragraph(title, true);
  if (name) await paragraph(name);
  y -= 8;
  for (const p of text.split(/\r\n?|\n/)) await paragraph(p);
  number();
  return pdf.save();
}
export async function exportPdf(title: string, name: string, text: string) {
  const bytes = await pdfFile(title, name, text);
  download(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), filename(title, name) + '.pdf');
}
