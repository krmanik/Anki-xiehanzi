/**
 * Pictures on the Learn pages: the Ink Brush cast and landscapes (painted by
 * ink_cast, copied by `scripts/learn-art.py` into `static/img/learn/`), and
 * one ink_cast picture per topic (`scripts/learn-icons.py`).
 */
import { base } from '$app/paths';

/** One landscape per chapter. */
const LAND: Record<string, string> = { '1': 'meadow', '2': 'courtyard', '3': 'lakeside', '4': 'market', '5': 'city', '6': 'karst' };

export const landSrc = (level: string): string => `${base}/img/learn/land/${LAND[level] ?? 'meadow'}.webp`;

export type CastPose = 'teacher-lin-wave' | 'anna-cheer' | 'mark-cheer' | 'chen-jia-read' | 'paul-point' | 'mark-rest' | 'anna-read';
export const castSrc = (pose: CastPose): string => `${base}/img/learn/cast/${pose}.webp`;

/** A topic's picture, 112 px square. */
export const topicIconSrc = (icon: string): string => `${base}/img/learn/topics/${icon}.webp`;
