import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { parseEpub, resolvePath } from '$lib/reader/epub';

const OPF = (extra = '') => `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/">
<metadata><dc:title>故事</dc:title><dc:creator>鲁迅</dc:creator><meta name="cover" content="cov"/></metadata>
<manifest><item id="a" href="text/a%20b.xhtml" media-type="application/xhtml+xml"/><item id="c" href="text/c.xhtml" media-type="application/xhtml+xml"/>
<item id="cov" href="img/c.jpg" media-type="image/jpeg"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>${extra}</manifest>
<spine toc="ncx"><itemref idref="a"/><itemref idref="c"/></spine></package>`;

async function epub(files: Record<string, string>): Promise<Uint8Array> {
	const zip = new JSZip();
	zip.file('META-INF/container.xml', '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>');
	for (const [path, body] of Object.entries(files)) zip.file(path, body);
	return zip.generateAsync({ type: 'uint8array' });
}
const xhtml = (body: string) => `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>x</title><style>p{}</style></head><body>${body}</body></html>`;

describe('EPUB', () => {
	it('reads chapters, headings, pictures and an anchor inside a file; pinyin over the text and scripts stay out', async () => {
		const book = await parseEpub(
			await epub({
				'OEBPS/book.opf': OPF(),
				'OEBPS/toc.ncx': `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap>
					<navPoint><navLabel><text>第一章</text></navLabel><content src="text/a%20b.xhtml"/></navPoint>
					<navPoint><navLabel><text>第二章</text></navLabel><content src="text/a%20b.xhtml#two"/></navPoint>
					<navPoint><navLabel><text>第三章</text></navLabel><content src="text/c.xhtml"/></navPoint></navMap></ncx>`,
				'OEBPS/text/a b.xhtml': xhtml('<h1>第一章</h1><p>他<ruby>走<rt>zǒu</rt></ruby>了。<script>alert(1)</script></p><img src="../img/p.png"/><div id="two"><h2>第二章</h2><p>下<b>雨</b>了<br/>天黑了</p></div>'),
				'OEBPS/text/c.xhtml': xhtml('<p>完</p>'),
				'OEBPS/img/c.jpg': 'jpg',
				'OEBPS/img/p.png': 'png'
			}),
			'file'
		);
		expect([book.title, book.author]).toEqual(['故事', '鲁迅']);
		expect(book.toc).toEqual([{ title: '第一章', at: 0 }, { title: '第二章', at: 1 }, { title: '第三章', at: 2 }]);
		expect(book.sections[0].blocks).toEqual([{ t: '第一章', h: true }, { t: '他走了。' }, { t: '', img: 'OEBPS/img/p.png' }]);
		expect(book.sections[1].blocks).toEqual([{ t: '第二章', h: true }, { t: '下雨了' }, { t: '天黑了' }]);
		expect([...book.images!.keys()]).toEqual(['OEBPS/img/p.png']);
		expect(book.cover?.type).toBe('image/jpeg');
	});
	it('reads a chapter that is not valid XML, and names it by its heading when there are no contents', async () => {
		const book = await parseEpub(await epub({ 'OEBPS/book.opf': OPF(), 'OEBPS/text/a b.xhtml': '<html><body><h1>开头</h1><p>你好&nbsp;<br>再见</body></html>' }), 'file');
		expect(book.sections[0]).toEqual({ title: '开头', blocks: [{ t: '开头', h: true }, { t: '你好' }, { t: '再见' }] });
	});
	it('says why a file does not open', async () => {
		await expect(parseEpub(new Uint8Array([1, 2, 3]), 'x')).rejects.toThrow(/damaged/);
		await expect(parseEpub(await epub({ 'OEBPS/book.opf': OPF(), 'META-INF/encryption.xml': '<e/>' }), 'x')).rejects.toThrow(/copy-protected/);
	});
	it('resolves paths', () => expect(resolvePath('a/b/', '../c%20d/e.png#x')).toBe('a/c d/e.png'));
});
