import type { ShopManifest } from '$lib/shop';
import { readData } from '$lib/server/data';

export const load = () => ({ manifest: readData<ShopManifest>('shop.json') });
