import { readFileSync } from 'node:fs';

/** A file of `static/data/`, read while the site is built: its words go into the page's HTML. */
export const readData = <T>(path: string): T => JSON.parse(readFileSync(`static/data/${path}`, 'utf8')) as T;
