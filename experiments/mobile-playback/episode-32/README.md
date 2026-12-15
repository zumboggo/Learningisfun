# Episode 32 native playback at phone width

The assembled flagship was tested on an Apple M4 using desktop Chromium and WebKit at 390 × 844 CSS pixels. The ordinary reader harness and native rehearsal each ran six warm scenarios on the same first choice route. Each distinct shot was mounted before sampling. The controls covered conversation, Alden scratching his head, Victor noticing Alden, the near miss, the door handle, and three back/next pairs around the near miss.

| Warm scenario, p95 ms | Chromium ordinary | Chromium rehearsal | WebKit ordinary | WebKit rehearsal |
| --- | ---: | ---: | ---: | ---: |
| Conversation | 17.6 | 17.6 | 18 | 18 |
| Head scratch | 17.7 | 17.6 | 18 | 18 |
| Cat notices | 17.7 | 17.7 | 18 | 18 |
| Near miss | 17.6 | 17.6 | 18 | 18 |
| Door handle | 17.6 | 17.6 | 18 | 18 |
| Back/next ×3 | 17.6 | 17.6 | 18 | 18 |

| Pooled callbacks | Count | Median ms | p95 ms | p99 ms | >33.4 ms | >50 ms | >100 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium ordinary | 954 | 16.7 | 17.6 | 17.7 | 0 | 0 | 0 |
| Chromium rehearsal | 948 | 16.7 | 17.6 | 17.8 | 0 | 0 | 0 |
| WebKit ordinary | 953 | 17 | 18 | 18 | 0 | 0 | 0 |
| WebKit rehearsal | 949 | 17 | 18 | 19 | 3 | 0 | 0 |

The source was the fully assembled `supportive-32/cinematic-preview.json`, 3,961,148 bytes (2,750,344 gzipped), SHA-256 `578d8701c8fd743edfade56dde49c820228c54f6418c4bff36f9363cdd05ce88`. Its consulate art is embedded. The release-build native renderer was Learning is Fun `7a92c1f779`, with imported-source SHA-256 `5aadab3d14890e5951bae0ae8c87e503d20704f97f9d90a413784ebfff29c002`. Samples measure wall time between successive animation-frame callbacks over 2.2–2.9 seconds per scenario. The rehearsal's native slider supplied the four fixed-time images below. The stage benchmark bypasses the host reading UI and audio. Physical devices, voice playback, extended thermals and network delivery require separate checks. There were zero browser page errors. [Raw intervals](intervals.json.gz) · [Per-case results](outcomes.json) · [Source and browser versions](provenance.json)

![Head scratch, notice, near miss and door at matched rehearsal times](controls.webp)

## Reproduce

Use the same assembled episode or the public package if its digest matches the one above. A current-only build uses the installed renderer from the working tree. The separate older comparison in the parent report targets Episode 31.

```sh
node experiments/mobile-playback/build.mjs RUN_DIR /path/to/supportive-32.json current
node experiments/mobile-playback/measure.mjs RUN_DIR /path/to/playwright/index.mjs episode32
node experiments/mobile-playback/archive.mjs RUN_DIR REPORT_DIR
```
