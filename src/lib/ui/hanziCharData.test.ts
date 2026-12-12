import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { charDataLoader, charDataUrl, clearCharDataCache, loadCharData } from './hanziCharData';

const DATA = { strokes: ['M 0 0'], medians: [[[0, 0]]] };

function ok() {
	return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(DATA) });
}

describe('hanziCharData', () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		clearCharDataCache();
		fetchMock = vi.fn(ok);
		vi.stubGlobal('fetch', fetchMock);
	});
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('uses the same CDN file as Hanzi Writer', () => {
		expect(charDataUrl('写')).toBe('https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/写.json');
	});

	it('fetches a character once and returns the same promise after that', async () => {
		const a = loadCharData('写');
		const b = loadCharData('写');
		expect(b).toBe(a);
		await expect(a).resolves.toEqual(DATA);
		expect(loadCharData('写')).toBe(a);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		loadCharData('汉');
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('forgets a failed fetch so the next call tries again', async () => {
		fetchMock.mockImplementationOnce(() => Promise.reject(new Error('offline')));
		const failed = loadCharData('字');
		await expect(failed).rejects.toThrow('offline');
		const retry = loadCharData('字');
		expect(retry).not.toBe(failed);
		await expect(retry).resolves.toEqual(DATA);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('treats an HTTP error as a failure and evicts it', async () => {
		fetchMock.mockImplementationOnce(() => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) }));
		await expect(loadCharData('㐀')).rejects.toThrow('404');
		await expect(loadCharData('㐀')).resolves.toEqual(DATA);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('calls back like Hanzi Writer expects', async () => {
		const onLoad = vi.fn();
		const onError = vi.fn();
		charDataLoader('写', onLoad, onError);
		charDataLoader('写', onLoad, onError);
		await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(2));
		expect(onLoad).toHaveBeenCalledWith(DATA);
		expect(onError).not.toHaveBeenCalled();
		expect(fetchMock).toHaveBeenCalledTimes(1);

		fetchMock.mockImplementationOnce(() => Promise.reject(new Error('offline')));
		charDataLoader('汉', onLoad, onError);
		await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
	});
});
