/**
 * Pictures on the Learn pages: the Ink Brush cast and landscapes (painted by
 * ink_cast, made by `scripts/learn-art.py` into `static/img/learn/`), and
 * one ink_cast picture per topic (`scripts/learn-icons.py`).
 */
import { base } from '$app/paths';

/** One landscape per chapter. */
const LAND: Record<string, string> = { '1': 'meadow', '2': 'courtyard', '3': 'lakeside', '4': 'market', '5': 'city', '6': 'karst' };

export const landSrc = (level: string): string => `${base}/img/learn/land/${LAND[level] ?? 'meadow'}.webp`;

/** Each person in a mood (pose + face), cut to the figure: feet on the bottom edge. Keep in step with `scripts/learn_cast_test.dart`. */
export type CastPose =
	| 'teacher-lin-wave'
	| 'teacher-lin-point'
	| 'teacher-lin-cheer'
	| 'anna-cheer'
	| 'anna-think'
	| 'anna-read'
	| 'mark-cheer'
	| 'mark-shrug'
	| 'chen-jia-cheer'
	| 'chen-jia-point'
	| 'chen-jia-think'
	| 'chen-jia-read'
	| 'paul-cheer'
	| 'paul-shrug';
/** A cast picture; `blink` is the same figure with the eyes shut (for `Cast.svelte`). */
export const castSrc = (pose: CastPose, blink = false): string => `${base}/img/learn/cast/${pose}${blink ? '-blink' : ''}.webp`;

/** Who reacts to an answer: the cast takes turns, so a session is not one face all along. */
const CHEER: CastPose[] = ['anna-cheer', 'mark-cheer', 'chen-jia-cheer', 'paul-cheer'];
const MISS: CastPose[] = ['mark-shrug', 'anna-think', 'paul-shrug', 'chen-jia-think'];
export const reactionPose = (ok: boolean, n: number): CastPose => (ok ? CHEER : MISS)[n % 4];

/** A topic's picture, 112 px square. */
export const topicIconSrc = (icon: string): string => `${base}/img/learn/topics/${icon}.webp`;

/** Who a pose shows. */
export type CastName = 'teacher-lin' | 'anna' | 'mark' | 'chen-jia' | 'paul';
export const castName = (pose: CastPose): CastName => pose.replace(/-(wave|point|cheer|think|read|shrug)$/, '') as CastName;

/** A line said in a speech bubble: Chinese, then English. */
export type Line = [zh: string, en: string];

/**
 * Each person keeps one voice, so a reaction sounds like them: Lin the calm
 * teacher, Anna the careful reader, Mark the joker, Chen Jia the cheerful
 * friend, Paul the coach. Short HSK 1–2 Chinese, so the line is readable too.
 */
const LINES: Record<CastName, { right: Line[]; miss: Line[] }> = {
	'teacher-lin': {
		right: [['很好。', 'Very good.'], ['对了。', "That's it."], ['不错！', 'Nicely done!']],
		miss: [['没关系。', "That's all right."], ['再看一下。', 'Have another look.']]
	},
	anna: {
		right: [['完全正确！', 'Exactly right!'], ['我也记得！', 'I remembered it too!']],
		miss: [['注意声调。', 'Mind the tone.'], ['这个很难。', 'This one is hard.']]
	},
	mark: {
		right: [['哇，厉害！', 'Whoa, nice!'], ['太酷了！', 'So cool!']],
		miss: [['哈哈，差一点！', 'Ha, so close!'], ['我也不会！', "I didn't know it either!"]]
	},
	'chen-jia': {
		right: [['太棒了！', 'Awesome!'], ['好厉害！', "You're good!"]],
		miss: [['加油！', "You've got this!"], ['下次一定行！', 'Next time for sure!']]
	},
	paul: {
		right: [['漂亮！', 'Beautiful!'], ['继续！', 'Keep going!']],
		miss: [['没事，再来！', 'No worries, again!'], ['慢慢来。', 'Take it slowly.']]
	}
};

/** What a cast member says after an answer; `n` turns the lines over so they do not repeat back to back. */
export const castLine = (pose: CastPose, ok: boolean, n: number): Line => {
	const set = LINES[castName(pose)][ok ? 'right' : 'miss'];
	return set[n % set.length];
};

/** The result screen's speaker and line. */
export function endLine(o: { learned: number; perfect: boolean; passed: boolean | null; score: number; total: number }): { pose: CastPose; line: Line } {
	if (o.passed === true) return { pose: 'teacher-lin-cheer', line: ['通过了！', 'Topic passed. Here is your seal.'] };
	if (o.passed === false) return { pose: 'mark-shrug', line: ['差一点！', 'Nearly there. Practise the red ones and try again.'] };
	if (o.perfect) return { pose: 'teacher-lin-cheer', line: ['全对！', 'Not a single miss. Perfect.'] };
	if (o.learned > 0) return { pose: 'chen-jia-cheer', line: ['今天学了新词！', `You learned ${o.learned} new word${o.learned === 1 ? '' : 's'} today.`] };
	if (o.total && o.score / o.total >= 0.8) return { pose: 'paul-cheer', line: ['做得好！', 'Well done. See you at the next review.'] };
	return { pose: 'anna-think', line: ['明天再见。', 'The misses come back soon. That is how they stick.'] };
}
