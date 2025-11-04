import { SimilarityService } from './similarity.service';

describe('SimilarityService', () => {
  let service: SimilarityService;

  beforeEach(() => {
    service = new SimilarityService();
  });

  describe('isDerivative', () => {
    it('should return true for same stems', () => {
      expect(service.isDerivative('running', 'run')).toBe(true);
    });

    it('should return true when word appears in tokens', () => {
      expect(service.isDerivative('ice', 'ice cream')).toBe(true);
    });

    it('should return false for unrelated words', () => {
      expect(service.isDerivative('cat', 'dog')).toBe(false);
    });
  });

  describe('isSimilar', () => {
    it('should return true for close short words', () => {
      expect(service.isSimilar('car', 'cars')).toBe(true);
    });

    it('should return true for minor typos', () => {
      expect(service.isSimilar('running', 'runing')).toBe(true);
    });

    it('should return false for completely different words', () => {
      expect(service.isSimilar('banana', 'apple')).toBe(false);
    });
  });
});
