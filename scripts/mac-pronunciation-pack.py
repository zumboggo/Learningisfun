#!/usr/bin/env python3
"""Create a private-study LIF pronunciation pack with installed macOS voices."""
import argparse
import csv
import hashlib
import os
from pathlib import Path
import platform
import subprocess
import tempfile


def render(text, voice, role, variant, folder):
    """Use a content address so changing the text, voice or reading creates a new clip."""
    identity = '\0'.join(('mac-aac-v1', platform.mac_ver()[0], voice, role, variant, text))
    name = hashlib.sha256(identity.encode()).hexdigest()[:24] + '.m4a'
    dest = folder / name
    if dest.is_file() and dest.stat().st_size > 0:
        return name
    with tempfile.TemporaryDirectory(dir=folder) as stage:
        src = Path(stage) / 'utterance.txt'
        pcm = Path(stage) / 'utterance.aiff'
        output = Path(stage) / 'utterance.m4a'
        src.write_text(text, encoding='utf-8')
        subprocess.run(['/usr/bin/say', '-v', voice, '-f', str(src), '-o', str(pcm)], check=True)
        subprocess.run(['/usr/bin/afconvert', '-f', 'm4af', '-d', 'aac', '-b', '48000',
                        str(pcm), str(output)], check=True)
        if output.stat().st_size < 256:
            raise ValueError('The voice returned an empty recording.')
        os.replace(output, dest)
    return name


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('csv', type=Path, help='UTF-8 vocabulary CSV with word and meaning columns')
    ap.add_argument('output', type=Path, help='Output folder for vocabulary.csv and M4A files')
    ap.add_argument('--voice', default='Tingting', help='Installed target voice (see say -v "?")')
    ap.add_argument('--meaning-voice', default='Samantha')
    ap.add_argument('--language', default='zh-CN')
    ap.add_argument('--translation-language', default='en-US')
    ap.add_argument('--examples', action='store_true')
    ap.add_argument('--meanings', action='store_true')
    args = ap.parse_args()
    if platform.system() != 'Darwin':
        ap.error('Run this tool on macOS.')
    output = args.output / 'vocabulary.csv'
    if output.resolve() == args.csv.resolve():
        ap.error('Choose an output folder separate from the source CSV.')
    with args.csv.open(encoding='utf-8-sig', newline='') as src:
        reader = csv.DictReader(src)
        if not {'word', 'meaning'}.issubset(reader.fieldnames or []):
            ap.error('Use word and meaning column headers.')
        original = list(reader.fieldnames)
        rows = list(reader)
    if not rows or any(not (r.get('word') or '').strip() or not (r.get('meaning') or '').strip() for r in rows):
        ap.error('Every vocabulary row needs a word and a meaning.')
    args.output.mkdir(parents=True, exist_ok=True)
    for row in rows:
        row['language'] = row.get('language') or args.language
        row['translation_language'] = row.get('translation_language') or args.translation_language
        voice = args.voice
        if row['language'] != args.language or row['translation_language'] != args.translation_language:
            ap.error('Use a single language pair per pack and select the matching voices.')
        row['audio_filename'] = render(row['word'], voice, 'word', row.get('variant',''), args.output)
        if args.examples and row.get('example'):
            row['example_audio_filename'] = render(row['example'], voice, 'sentence', '', args.output)
        if args.meanings:
            row['meaning_audio_filename'] = render(row['meaning'], args.meaning_voice, 'meaning', '', args.output)
    fields = list(dict.fromkeys(original + [k for row in rows for k in row]))
    with tempfile.NamedTemporaryFile(mode='w', dir=args.output, encoding='utf-8', newline='', delete=False) as temp:
        writer = csv.DictWriter(temp, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    os.replace(temp.name, output)
    print(f'{len(rows)} vocabulary rows ready in {output}. Select the matching M4A files during LIF import.')


if __name__ == '__main__':
    main()
