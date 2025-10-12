import { Injectable } from '@nestjs/common';
import natural from 'natural';

@Injectable()
export class WordsService {
  private stemmer = natural.PorterStemmer;
  private jw = natural.JaroWinklerDistance;

  isDerivative(target: string, guess: string): boolean {
    return (
      this.stemmer.stem(target.toLowerCase()) ===
      this.stemmer.stem(guess.toLowerCase())
    );
  }

  isSimilar(target: string, guess: string, threshold = 0.9): boolean {
    return this.jw(target.toLowerCase(), guess.toLowerCase()) >= threshold;
  }
}
