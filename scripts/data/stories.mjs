/** What `build-stories.mjs` puts in the library. Add a story only with a licence that allows it. */

/** Storybooks Canada stories under CC BY. The other eleven there are CC BY-NC: not for this site. */
export const PICTURE_IDS = [
	'0001', '0004', '0006', '0008', '0027', '0052', '0066', '0072', '0087', '0089', '0095', '0110', '0111', '0141', '0156',
	'0158', '0201', '0210', '0243', '0262', '0291', '0294', '0296', '0302', '0315', '0324', '0327', '0337', '0342'
];

const cma = (id, accession, title, artist, date, crop) => ({
	id,
	title,
	artist,
	date,
	museum: 'Cleveland Museum of Art',
	licence: 'CC0',
	url: `https://clevelandart.org/art/${accession}`,
	image: `https://openaccess-cdn.clevelandart.org/${accession}/${accession}_print.jpg`,
	crop
});

/** Behind the page's heading. */
export const HERO = cma('132926', '1955.37.4', 'The Stream of Wuling', 'Zha Shibiao', '1684', '3180x2340+100+90');

/** Behind the reader's opening panel (`/tools/reader`). */
export const READER = cma('137211', '1962.157.8', 'Landscapes in Various Styles after Old Masters', 'Mei Qing', '1690', '2700x2080+620+70');

/**
 * Modern classics whose authors died before 1963 (public domain in China) and which were
 * published before 1931, or were already free in China in 1996 (public domain in the US).
 * `from` and `to` are the first and last words of the text on the Wikisource page.
 */
export const CLASSICS = [
	{ id: 'luohuasheng', page: '落花生 (許地山)', title: '落花生', en: 'The Peanut', author: '许地山', lived: '1893–1941', year: 1922, spelling: 'The old particle 底 is printed as 的', from: '我们屋后有半亩', to: '印在我心版上。', cover: cma('151026', '1982.68.10', 'Illustrating Old Poems: A Scholar at a Table', 'Hua Yan', '1745', '2020x2690+1080+90') },
	{ id: 'chabuduo', page: '差不多先生傳', title: '差不多先生传', en: 'Mr. About-the-Same', author: '胡适', lived: '1891–1962', year: 1924, from: '你知道中国最有名', to: '懒人国了。', cover: cma('148384', '1975.95', 'Scholar Watching the Waterfall', 'Luo Ping', '1764', '1420x1893+90+800') },
	{ id: 'yijian-xiaoshi', page: '一件小事', title: '一件小事', en: 'A Small Incident', author: '鲁迅', lived: '1881–1936', year: 1919, from: '我从乡下跑到京城里', to: '我的勇气和希望。', cover: cma('132922', '1955.37.11', 'Snowy Landscape', 'Zha Shibiao', '1684', '1780x2373+1420+100') },
	{ id: 'xiao-heigou', page: '小黑狗', title: '小黑狗', en: 'The Little Black Dog', author: '萧红', lived: '1911–1942', year: 1933, from: '像从前一样，大狗', to: '苍蝇在飞……', cover: cma('173634', '1915.700', 'Dog Watching', 'Song dynasty', '960–1279', '1450x1933+1400+960') },
	{ id: 'congcong', page: '匆匆', title: '匆匆', en: 'Gone Too Soon', author: '朱自清', lived: '1898–1948', year: 1922, from: '燕子去了', to: '一去不复返呢？', cover: cma('148241', '1975.22.6', 'Album of Miscellaneous Subjects, Leaf 6', 'Fan Qi', 'early 1650s', '735x980+1790+480') },
	{ id: 'zaibie-kangqiao', page: '再別康橋', title: '再别康桥', en: 'Saying Goodbye to Cambridge Again', author: '徐志摩', lived: '1897–1931', year: 1928, verse: true, from: '轻轻的我走了', to: '不带走一片云彩。', cover: cma('152549', '1985.365', 'Willows', 'Song dynasty', '1100s', '1330x1773+680+560') },
	{ id: 'lilun', page: '立論', title: '立论', en: 'On Expressing an Opinion', author: '鲁迅', lived: '1881–1936', year: 1925, from: '我梦见自己', to: 'hehehehe。”’', cover: cma('149623', '1979.27.2.18', 'Scholar Reading in a Thatched Hut by a Waterfall', 'Chen Hongshou', '1598–1652', '2010x2680+150+380') },
	{ id: 'congmingren', page: '聰明人和傻子和奴才', title: '聪明人和傻子和奴才', en: 'The Wise Man, the Fool and the Slave', author: '鲁迅', lived: '1881–1936', year: 1925, from: '奴才总不过是', to: '似的回答他。', cover: cma('132928', '1955.37.6', 'Traveling in Autumn Mountains', 'Zha Shibiao', '1684', '1650x2200+130+100') },
	{ id: 'kong-yiji', page: '孔乙己', title: '孔乙己', en: 'Kong Yiji', author: '鲁迅', lived: '1881–1936', year: 1919, from: '鲁镇的酒店的格局', to: '的确死了。', cover: cma('149624', '1979.27.2.19', 'Scholar with Staff and Brush', 'Chen Hongshou', '1598–1652', '2390x3187+470+140') },
	{ id: 'guxiang', page: '故鄉', title: '故乡', en: 'My Old Home', author: '鲁迅', lived: '1881–1936', year: 1921, from: '我冒了严寒', to: '也便成了路。', cover: cma('153351', '1986.49.3', 'Landscape', 'Zhai Dakun', '1775', '2430x3240+90+80') }
];
