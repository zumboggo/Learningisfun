import { useEffect, useRef, useState } from 'react';
import {
  episodeReadiness,
  removeOpeningFilm,
  prepareEpisode,
  removeEpisode,
  type EpisodePack,
} from '@/services/episode-download';
import type { EpisodeEdition } from '@/services/episode-edition';
export default function EpisodeDownload({
  owner,
  e,
  pack,
  bytes,
}: {
  owner: string;
  e: EpisodeEdition;
  pack: EpisodePack;
  bytes: ArrayBuffer;
}) {
  const [state, show] =
      useState<Awaited<ReturnType<typeof episodeReadiness>>>(),
    [status, tell] = useState(''),
    [busy, setBusy] = useState(false),
    [includeFilm, setIncludeFilm] = useState(true);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    let valid = true;
    void episodeReadiness(owner, e, pack)
      .then((v) => {
        if (valid) show(v);
      })
      .catch(() => {
        if (valid) tell('Offline storage unavailable.');
      });
    return () => {
      valid = false;
      controller.current?.abort();
    };
  }, [owner, e, pack]);
  async function prepare() {
    if (controller.current) return;
    const token = new AbortController();
    controller.current = token;
    setBusy(true);
    tell('Preparing screens and personal vocabulary…');
    try {
      const result = await prepareEpisode(
        owner,
        e,
        pack,
        bytes,
        token.signal,
        (n, f) =>
          tell(n + ' recordings checked' + (f ? ' · ' + f + ' to retry' : '')),
        includeFilm,
      );
      show(result);
      tell(
        result.ready
          ? 'Ready for offline viewing.'
          : 'Some files still need to be prepared.',
      );
    } catch (err) {
      tell(
        token.signal.aborted
          ? 'Paused. Download again to finish.'
          : (err as Error).message,
      );
      show(await episodeReadiness(owner, e, pack).catch(() => undefined));
    } finally {
      controller.current = null;
      setBusy(false);
    }
  }
  return (
    <section className="episode-download">
      <h3>Offline viewing</h3>
      <p>
        {state?.ready ? 'Downloaded · ' : ''}
        {state
          ? state.downloaded +
            ' / ' +
            state.available +
            ' recordings · ' +
            (state.bytes / 1000000).toFixed(1) +
            ' MB'
          : 'Checking this device…'}
      </p>
      {state?.hasFilm && (
        <>
          <label>
            <input
              type="checkbox"
              checked={includeFilm}
              disabled={busy}
              onChange={(ev) => setIncludeFilm(ev.target.checked)}
            />{' '}
            Include the optional opening film
          </label>
          <p>
            Opening film ·{' '}
            {state.filmReady ? 'stored on this device' : 'available online'}
          </p>
          {state.filmReady && (
            <button
              disabled={busy}
              onClick={() =>
                void removeOpeningFilm(owner, e, pack)
                  .then(() => episodeReadiness(owner, e, pack))
                  .then(show)
                  .catch(() => tell('Could not remove the opening film.'))
              }
            >
              Remove opening film
            </button>
          )}
        </>
      )}
      <button disabled={busy} onClick={() => void prepare()}>
        {state?.ready ? 'Check download' : 'Prepare offline'}
      </button>
      {busy && (
        <button onClick={() => controller.current?.abort()}>
          Pause download
        </button>
      )}
      {!!state?.bytes && !busy && (
        <button
          onClick={() =>
            void removeEpisode(owner, e)
              .then(() => episodeReadiness(owner, e, pack))
              .then((v) => {
                show(v);
                tell('Download removed. Your place and saved lines are kept.');
              })
              .catch(() => tell('Could not remove the download.'))
          }
        >
          Remove episode download
        </button>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
