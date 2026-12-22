import { parseCatalog } from '$lib/books';
import { readData } from '$lib/server/data';

export const load = () => ({ catalog: parseCatalog(readData('books.json')) });
