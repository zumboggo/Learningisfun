// Capture real Chrome UI frames and a copy of the reader's Web Audio output.
import { writeFile } from 'node:fs/promises';
export async function walkthrough(ctx, base) {
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 412, height: 915 });
  try {
    await page.goto(base + '#/read/wrong-train');
    await page.getByRole('button', { name: 'Next sentence' }).waitFor();
    await page.getByRole('button', { name: 'Reading preferences' }).click();
    await page.getByRole('button', { name: 'Immersion', exact: true }).click();
    await page.getByText('Appearance', { exact: true }).click();
    const size = page.getByLabel('Source text size', { exact: true });
    await size.focus();
    await size.press('Home');
    for (let i = 0; i < 16; i++) await size.press('ArrowRight');
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await recordReaderUI(
      page,
      'docs/design/sentence-reader/walkthrough.webm',
      async () => {
        const click = (name) =>
            page.getByRole('button', { name, exact: true }).click(),
          beat = () => page.waitForTimeout(800);
        await beat();
        for (const label of ['Pinyin', 'Meanings', 'Translation']) {
          await click(label);
          await beat();
        }
        await click('Listen');
        await page.getByRole('button', { name: 'Stop', exact: true }).waitFor();
        await page
          .getByRole('button', { name: 'Listen', exact: true })
          .waitFor();
        await page.keyboard.press('ArrowRight');
        await beat();
        await page.locator('.sr-word').first().click();
        await beat();
        await click('Save to my vocabulary');
        await page
          .getByText('Saved to Words from Reading.', { exact: true })
          .waitFor();
        await beat();
        await click('Close dialog');
        await page.keyboard.press('ArrowRight');
        await beat();
      },
    );
  } finally {
    await page.close();
  }
}

export async function recordReaderUI(page, destination, interact, captureMedia = false) {
  await page.evaluate((captureMedia) => {
    const canvas = document.createElement('canvas');
    canvas.width = 412;
    canvas.height = 915;
    const mic = new AudioContext(),
      mix = mic.createMediaStreamDestination();
    const original = AudioNode.prototype.connect;
    const taps = new Map();
    const play = HTMLMediaElement.prototype.play, captured = new WeakSet();
    if(captureMedia)HTMLMediaElement.prototype.play=function(){
      if(this instanceof HTMLAudioElement&&!captured.has(this)){const source=mic.createMediaElementSource(this);source.connect(mix);source.connect(mic.destination);captured.add(this);void mic.resume();}
      return play.call(this);
    };
    AudioNode.prototype.connect = function (...args) {
      const out = original.apply(this, args);
      if (args[0] instanceof AudioDestinationNode && this.context !== mic) {
        let dest = taps.get(this.context);
        if (!dest) {
          dest = this.context.createMediaStreamDestination();
          mic.createMediaStreamSource(dest.stream).connect(mix);
          taps.set(this.context, dest);
        }
        original.call(this, dest);
      }
      return out;
    };
    document.addEventListener('click', () => void mic.resume(), {
      once: true,
      capture: true,
    });
    const stream = canvas.captureStream(10);
    stream.addTrack(mix.stream.getAudioTracks()[0]);
    const rec = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8,opus',
      videoBitsPerSecond: 480000,
    });
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    let resolve;
    const result = new Promise((r) => (resolve = r));
    rec.onstop = async () => {
      AudioNode.prototype.connect = original;
      if(captureMedia)HTMLMediaElement.prototype.play=play;
      stream.getTracks().forEach((t) => t.stop());
      await mic.close();
      const data = await new Blob(chunks).arrayBuffer();
      resolve(Array.from(new Uint8Array(data)));
    };
    window.readerCapture = {
      draw: async (src) => {
        const im = new Image();
        im.src = src;
        await im.decode();
        canvas.getContext('2d').drawImage(im, 0, 0);
      },
      start: () => rec.start(),
      finish: () => {
        rec.stop();
        return result;
      },
    };
  }, captureMedia);
  let running = true;
  const frame = async () => {
    const b = await page.screenshot({ type: 'jpeg', quality: 75 });
    await page.evaluate(
      (s) => window.readerCapture.draw(s),
      'data:image/jpeg;base64,' + b.toString('base64'),
    );
  };
  await frame();
  await page.evaluate(() => window.readerCapture.start());
  const frames = (async () => {
    while (running) {
      await frame();
      await page.waitForTimeout(100);
    }
  })();
  try {
    await interact();
  } finally {
    running = false;
    await frames;
  }
  const bytes = await page.evaluate(() => window.readerCapture.finish());
  await writeFile(destination, Buffer.from(bytes));
  console.log(
    'Recorded real UI plus local Mandarin audio:',
    bytes.length,
    'bytes.',
  );
}
