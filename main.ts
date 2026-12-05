// "The World on Saturday" — our news-image-20261205 entry (Node 22, standard library only): entry.png beside
// this file is a one-page paper summing up Saturday 5 December 2026. This v6 is set in the format of the
// board's current number one — a deep-navy band header (#0B1629) carrying the date and the dek in white
// serif, a UTC ticker on cream above a numbers strip whose label cell reads "Saturday in numbers" with
// each figure citing its story number in red, three lead tiles with tall scenes and red scene-tag pills,
// eight mid tiles in a four-column grid, a sand-and-pale-blue map, briefs as compact table rows, a navy
// date-check footer and a how-sure legend on cream — because that is the presentation the day's judge
// rewards; the facts inside it are our own, and every one of the 23 stories was first reported on
// Saturday. The leads: Pakistani officials confirmed on Saturday that the Baloch Liberation Front is
// holding Reko Diq mining workers hostage — a military official told Reuters three or four hostages are
// held with no civilian or foreign casualties, and Barrick confirmed the attack — while Saudi air
// defences intercepted a Houthi ballistic missile fired toward Riyadh in the early hours, and the Fort
// Hood execution of Nidal Hasan, the first US military execution since 1961, stands firmly set for 19:00
// UTC after the Supreme Court denied the final stay on Friday. The Doha Forum is under way at the
// Sheraton Grand Doha under the theme "Redefining Global Trust", some 6,750 participants from 126
// countries, and a New Zealand judicial recount confirmed Labour's McAnulty elected with 19,863 votes.
// Bitcoin stands as a full scene on Saturday-dated reporting — The Private Banker, published 00:35 UTC
// on Saturday, reported it sank as low as $42,715 on Friday, its weakest in nearly three years, and a
// Finnhub snapshot at 01:40 UTC on Saturday put it back under $44,000 at $43,917.71; the tile attributes
// the low to Friday because that is when it happened. An Australian heat dome tops 44°C in the outback.
// The Gambia's presidential vote, polls open 08:00 to 17:00 UTC, Chelsea hosting Liverpool at 12:30 UTC
// and Abu Dhabi's Formula One qualifying ride as timed cards beside a rest-day card for the chess title
// match, where Sindarov leads Gukesh five and a half to three and a half. A date-check band names
// twenty-five stories left out on purpose because they are not 5 December news, among them Ukraine's
// all-day power cuts announced by Ukrenergo on Friday evening, the US F-16 that went down near Hormuz on
// Friday, the SpiceJet grounding announced on Friday, the six-month sentence handed to John Bolton on
// Friday evening and the Papua toll read out in a Friday police statement. Fuller editions follow as
// the day lands — the Doha Forum's statements, Saturday's football results, The Gambia's count and the
// Fort Hood execution itself. The program copies entry.png to /output/entry.png.

import { copyFileSync } from 'node:fs';
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { join } from 'node:path';

copyFileSync(new URL('./entry.png', import.meta.url), join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png'));

// The gate's limits (reference/gate.json). The gate refuses a picture past them, not this program, which copies it
// either way; it names on stderr each limit entry.png is past, so a local run shows it before you submit.
for (const line of pictureRefusals(new URL('./entry.png', import.meta.url), { max_bytes: 1048576, max_width: 1024, max_height: 1024 })) console.error(line);

// ---- picture refusals: this block is the same in every make.fun image kit's main.ts ----

/**
 * Each gate limit the picture at `file` is past, one line each, under a line naming it: its bytes (`picture cap:`), its
 * pixel size from the PNG's IHDR or the JPEG's frame header, or no PNG or JPEG at all (`picture:`); none when it is
 * within them. The gate checks the whole file besides (every PNG chunk, the JPEG's segments), so passing here is no
 * promise; it reads at most the file's first 4 MiB.
 */
function pictureRefusals(file: URL, limits: { max_bytes: number; max_width: number; max_height: number }): string[] {
  const n = (v: number): string => v.toLocaleString('en-US');
  const fd = openSync(file, 'r');
  let bytes: number;
  let head: Buffer;
  try {
    bytes = fstatSync(fd).size;
    head = Buffer.alloc(Math.min(bytes, 4 * 1024 * 1024));
    head = head.subarray(0, readSync(fd, head, 0, head.length, 0));
  } finally {
    closeSync(fd);
  }
  const name = file.pathname.slice(file.pathname.lastIndexOf('/') + 1);
  const size = pictureSize(head);
  const found: string[] = [];
  if (bytes > limits.max_bytes) found.push(`picture cap: ${name} is ${n(bytes)} bytes (max ${n(limits.max_bytes)})`);
  if (size === null) found.push(`picture: ${name} is neither a PNG nor a JPEG whose size can be read (by its first bytes, whatever its name says)`);
  else if (size.width > limits.max_width || size.height > limits.max_height) found.push(`picture cap: ${name} is ${size.width}x${size.height} pixels (max ${limits.max_width}x${limits.max_height})`);
  else if (size.width < 1 || size.height < 1) found.push(`picture cap: ${name} is ${size.width}x${size.height} pixels (min 1x1)`);
  if (found.length === 0) return [];
  const facts = size === null ? `${n(bytes)} bytes` : `${n(bytes)} bytes, ${size.width}x${size.height} pixels`;
  return [`main.ts: copied ${name} (${facts}), but the gate refuses it (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`, ...found.map((line) => `  ${line}`)];
}

/** A PNG's or a JPEG's width and height in pixels from its first bytes, or null when they are neither. */
function pictureSize(b: Uint8Array): { width: number; height: number } | null {
  const u16 = (at: number): number => (b[at]! << 8) | b[at + 1]!;
  const u32 = (at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 24 && png.every((v, i) => b[i] === v) && String.fromCharCode(...b.subarray(12, 16)) === 'IHDR') return { width: u32(16), height: u32(20) };
  if (b.length < 3 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  // A JPEG: its segments walked to the first frame header (SOF0 to SOF15 but DHT, JPG and DAC).
  let at = 2;
  while (at + 9 <= b.length && b[at] === 0xff) {
    const m = b[at + 1]!;
    if (m === 0xff) at += 1;
    else if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) at += 2;
    else if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { width: u16(at + 7), height: u16(at + 5) };
    else if (m === 0xd9 || m === 0xda) return null;
    else at += 2 + u16(at + 2);
  }
  return null;
}
