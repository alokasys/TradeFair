/**
 * Gives every content item and passage question without an `id` one, writes
 * it into its file, then validates every file the way the seed does. A file
 * it can't read is left untouched.
 *
 * Run with: npm run content:pin-ids
 */
import { writeFileSync } from 'node:fs';
import { contentFiles, formatContentFile, loadContentItems, pinIds, readContentFile } from './content-items.js';
import { CONTENT_PASSAGES_DIR, formatPassageFile, loadPassageItems, readPassageFile } from './content-passages.js';

const files = [
  ...contentFiles().map((path) => ({ path, file: readContentFile(path), format: formatContentFile as (f: never) => string, passageId: undefined })),
  ...contentFiles(CONTENT_PASSAGES_DIR).map((path) => {
    const file = readPassageFile(path);
    return { path, file, format: formatPassageFile as (f: never) => string, passageId: file.id };
  }),
];
const used = new Set(files.flatMap(({ file }) => (Array.isArray(file.items) ? file.items.map((i) => i?.id).filter(Boolean) : [])));

let pinned = 0;
for (const { path, file, format, passageId } of files) {
  const shapeOk =
    typeof file.skillId === 'string' && Array.isArray(file.items) && file.items.every((i) => typeof i?.prompt?.text === 'string');
  if (!shapeOk) {
    process.stderr.write(`Skipped ${path}: needs a skillId and items that each have prompt.text\n`);
    continue;
  }
  const n = pinIds(file, used, passageId);
  if (n) writeFileSync(path, format(file as never));
  pinned += n;
}
process.stdout.write(`Pinned ${pinned} new id${pinned === 1 ? '' : 's'}.\n`);
loadContentItems();
loadPassageItems();
process.stdout.write('All content files are valid.\n');
