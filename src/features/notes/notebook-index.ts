import { tagsIn, type Notebook } from './model';
import { indexPages, type PageEntry } from './pages';

// One instance per immutable notebook snapshot. Opening a day needs calendar
// dates, but shouldn't join and normalize every Page or scan every hashtag.
export function notebookIndex(book: Notebook) {
  const blocks = book.blocks.filter(block => !block.deleted && block.text.trim());
  const dates = new Set(blocks.map(block => block.date));
  let entries: PageEntry[] | undefined;
  let active: PageEntry[] | undefined;
  let suggestions: string[] | undefined;

  const pages = () => entries ??= indexPages(book, tagsIn);
  const activePages = () => active ??= pages().filter(({ page }) => !page.archived && !page.trashed);
  const tags = () => suggestions ??= [...new Set([
    ...blocks.flatMap(block => tagsIn(block.text)),
    ...activePages().flatMap(entry => entry.tags),
  ])].sort();

  return { blocks, dates, pages, activePages, tags };
}
