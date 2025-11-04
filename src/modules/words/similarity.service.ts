import { Injectable } from '@nestjs/common';
import { distance as levDistance } from 'fastest-levenshtein';
import * as natural from 'natural';

@Injectable()
export class SimilarityService {
  private stemmer = natural.PorterStemmer;

  private normalize(s: string) {
    return s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, '')
      .trim();
  }

  private stem(s: string) {
    return this.stemmer.stem(this.normalize(s));
  }

  /** True if guess uses the same stem, or contains the word as a token */
  isDerivative(word: string, guess: string): boolean {
    const w = this.normalize(word);
    const g = this.normalize(guess);

    if (w === g) return false;

    // same stem?
    if (this.stem(w) === this.stem(g)) return true;

    // token containment (“ice-cream” vs “ice cream”, “runner” vs “run”)
    const tokens = new Set(g.split(/\s+/));
    if (tokens.has(w)) return true;

    return false;
  }

  /** “Close enough” similarity for near-miss guesses */
  isSimilar(word: string, guess: string): boolean {
    const w = this.normalize(word);
    const g = this.normalize(guess);
    if (!w || !g) return false;

    const dist = levDistance(w, g);

    // simple thresholds; tweak as you playtest
    if (w.length <= 4) return dist <= 1;
    if (w.length <= 7) return dist <= 2;
    return dist <= 3;
  }
}
