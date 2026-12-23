import type { TranscriptSegment } from "../types/api";

type Word = { word: string; start: number; end: number };
export type CaptionFrame = { start: number; end: number; words: string[] };

function splitWords(text: string) {
  if (!/[\u3040-\u30ff\u3400-\u9fff\u0e00-\u0e7f]/.test(text) || !Intl.Segmenter) {
    return text.trim().split(/\s+/).filter(Boolean);
  }
  const result: string[] = [];
  for (const part of new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)) {
    if (part.isWordLike) result.push(part.segment);
    else if (result.length && part.segment.trim()) result[result.length - 1] += part.segment;
  }
  return result;
}

// Legacy transcripts contain only segment times. Give long words more time
// and reserve a little of the segment for pauses after punctuation.
function estimate(segment: TranscriptSegment): Word[] {
  const words = splitWords(segment.text);
  const weights = words.map(word => 2 + Math.min(Array.from(word).length, 10) +
    (/[.!?۔؟。！？，,،]$/.test(word) ? 3 : 0));
  const unit = (segment.end - segment.start) / weights.reduce((a, b) => a + b, 0);
  let start = segment.start;
  return words.map((word, index) => {
    const end = index === words.length - 1 ? segment.end : start + weights[index] * unit;
    const timed = { word, start, end };
    start = end;
    return timed;
  });
}

export function captionFrames(segment: TranscriptSegment, limit = 3): CaptionFrame[] {
  if (segment.end <= segment.start || !segment.text.trim()) return [];
  const timed = segment.words;
  const valid = Array.isArray(timed) && timed.length && timed.every((entry, index) =>
    entry && typeof entry.word === "string" && entry.word.trim() &&
    Number.isFinite(entry.start) && Number.isFinite(entry.end) &&
    entry.start >= segment.start && entry.end <= segment.end && entry.end > entry.start &&
    (!index || entry.start > timed[index - 1].start));
  const words = valid ? timed : estimate(segment);
  let phrase: string[] = [];
  return words.map(({ word, start, end }, index) => {
    const previous = words[index - 1];
    if (phrase.length >= limit || phrase.join(" ").length + word.length > 23 ||
        (previous && (start - previous.end > 0.35 || /[.!?۔؟。！？]$/.test(previous.word.trim())))) {
      phrase = [];
    }
    phrase = [...phrase, word.trim()];
    return { start, end: Math.min(end, words[index + 1]?.start ?? segment.end), words: phrase };
  });
}

export function frameAt(frames: CaptionFrame[], time: number) {
  return frames.find(frame => frame.start <= time && time < frame.end);
}
