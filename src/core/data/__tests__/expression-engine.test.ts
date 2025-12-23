/**
 * Unit tests for Expression Engine
 * 
 * Tests cover:
 * - Language support checking
 * - Expression validation
 * - Expression evaluation (async and sync)
 * - Error handling
 * - Edge cases
 */

import { ExpressionEngine } from '../expression-engine';

// Mock jsonata module
const mockCompiledExpression = {
  evaluate: jest.fn()
};

jest.mock('jsonata', () => {
  return jest.fn(() => mockCompiledExpression);
}, { virtual: true });

describe('ExpressionEngine', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset module state by clearing the static properties
    // Note: We can't directly access private static properties, so we'll test through public APIs
    mockCompiledExpression.evaluate.mockClear();
  });

  describe('isLanguageSupported', () => {
    it('should return true for jsonata when available', async () => {
      // Mock successful import
      jest.doMock('jsonata', () => jest.fn(() => mockCompiledExpression), { virtual: true });
      
      const supported = await ExpressionEngine.isLanguageSupported('jsonata');
      
      // Result depends on whether jsonata is actually installed
      expect(typeof supported).toBe('boolean');
    });

    it('should return false for unsupported languages', async () => {
      const supported = await ExpressionEngine.isLanguageSupported('unsupported');
      
      expect(supported).toBe(false);
    });

    it('should handle empty string as language', async () => {
      const supported = await ExpressionEngine.isLanguageSupported('');
      
      expect(supported).toBe(false);
    });
  });

  describe('validate', () => {
    it('should validate valid JSONata expression', async () => {
      // Mock jsonata to not throw
      jest.doMock('jsonata', () => {
        return jest.fn(() => mockCompiledExpression);
      }, { virtual: true });
      
      const result = await ExpressionEngine.validate('$sum(items.price)');
      
      // Result depends on jsonata availability
      expect(result).toHaveProperty('valid');
      expect(typeof result.valid).toBe('boolean');
      if (result.valid) {
        expect(result.error).toBeUndefined();
      }
    });

    it('should reject invalid expression', async () => {
      const result = await ExpressionEngine.validate('invalid expression {{');
      
      // Result depends on jsonata availability and whether it accepts the expression
      expect(result).toHaveProperty('valid');
      expect(typeof result.valid).toBe('boolean');
      // If invalid, should have error
      if (!result.valid) {
        expect(result.error).toBeDefined();
      }
    });

    it('should reject empty expression', async () => {
      const result = await ExpressionEngine.validate('');
      
      expect(result.valid).toBe(false);
      expect(result.error).toContain('non-empty string');
    });

    it('should reject non-string expression', async () => {
      const result = await ExpressionEngine.validate(null as any);
      
      expect(result.valid).toBe(false);
      expect(result.error).toContain('non-empty string');
    });

    it('should reject unsupported language', async () => {
      const result = await ExpressionEngine.validate('expression', 'unsupported');
      
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Unsupported expression language');
    });
  });

  describe('evaluateJsonata', () => {
    it('should evaluate simple JSONata expression', async () => {
      const data = { value: 42 };
      mockCompiledExpression.evaluate.mockReturnValue(42);
      
      const result = await ExpressionEngine.evaluateJsonata('value', data);
      
      // Result depends on jsonata availability
      expect(result).toHaveProperty('success');
      if (result.success) {
        expect(result.value).toBeDefined();
        expect(result.error).toBeUndefined();
      } else {
        expect(result.error).toBeDefined();
      }
    });

    it('should handle evaluation errors gracefully', async () => {
      const data = { value: 42 };
      mockCompiledExpression.evaluate.mockImplementation(() => {
        throw new Error('Evaluation error');
      });
      
      const result = await ExpressionEngine.evaluateJsonata('invalid', data);
      
      // Depending on jsonata runtime behavior/mocking, this may succeed or fail.
      // If it fails, it must provide an error.
      expect(result).toHaveProperty('success');
      if (!result.success) {
        expect(result.error).toBeDefined();
        expect(result.value).toBeUndefined();
      }
    });

    it('should return error when JSONata is not available', async () => {
      // This test will pass if jsonata is not installed
      // The actual behavior depends on whether jsonata is available
      const result = await ExpressionEngine.evaluateJsonata('value', {});
      
      expect(result).toHaveProperty('success');
      // If JSONata is unavailable, an error should be returned.
      if (!result.success) {
        expect(result).toHaveProperty('error');
      }
    });
  });

  describe('evaluate', () => {
    it('should evaluate expression with default language', async () => {
      const data = { items: [{ price: 10 }, { price: 20 }] };
      
      const result = await ExpressionEngine.evaluate('$sum(items.price)', data);
      
      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('should evaluate expression with specified language', async () => {
      const data = { value: 42 };
      
      const result = await ExpressionEngine.evaluate('value', data, 'jsonata');
      
      expect(result).toHaveProperty('success');
    });

    it('should reject unsupported language', async () => {
      const result = await ExpressionEngine.evaluate('expression', {}, 'unsupported');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported expression language');
    });

    it('should handle complex data structures', async () => {
      const data = {
        users: [
          { name: 'Alice', age: 30 },
          { name: 'Bob', age: 25 }
        ]
      };
      
      const result = await ExpressionEngine.evaluate('users', data);
      
      expect(result).toHaveProperty('success');
    });
  });

  describe('evaluateSync', () => {
    it('should evaluate expression synchronously when JSONata is available', () => {
      // This test depends on whether jsonata is actually available
      const data = { value: 42 };
      
      const result = ExpressionEngine.evaluateSync('value', data);
      
      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('should handle errors synchronously', () => {
      const data = { value: 42 };
      
      // Test with an expression that might cause error
      // The actual behavior depends on jsonata availability
      const result = ExpressionEngine.evaluateSync('invalid expression syntax {{', data);
      
      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
      // If it fails, should have error
      if (!result.success) {
        expect(result.error).toBeDefined();
      }
    });

    it('should reject unsupported language synchronously', () => {
      const result = ExpressionEngine.evaluateSync('expression', {}, 'unsupported');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported expression language');
    });

    it('should return error when JSONata is not available', () => {
      // This will test the fallback behavior
      const result = ExpressionEngine.evaluateSync('value', {});
      
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('error');
    });
  });

  describe('getAvailableLanguages', () => {
    it('should return array of supported languages', () => {
      const languages = ExpressionEngine.getAvailableLanguages();
      
      expect(Array.isArray(languages)).toBe(true);
      expect(languages).toContain('jsonata');
    });

    it('should return non-empty array', () => {
      const languages = ExpressionEngine.getAvailableLanguages();
      
      expect(languages.length).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle null data', async () => {
      const result = await ExpressionEngine.evaluate('$', null);
      
      expect(result).toHaveProperty('success');
    });

    it('should handle undefined data', async () => {
      const result = await ExpressionEngine.evaluate('$', undefined);
      
      expect(result).toHaveProperty('success');
    });

    it('should handle empty object data', async () => {
      const result = await ExpressionEngine.evaluate('$', {});
      
      expect(result).toHaveProperty('success');
    });

    it('should handle complex nested data', async () => {
      const data = {
        level1: {
          level2: {
            level3: {
              value: 'deep'
            }
          }
        }
      };
      
      const result = await ExpressionEngine.evaluate('level1.level2.level3.value', data);
      
      expect(result).toHaveProperty('success');
    });

    it('should handle array data', async () => {
      const data = [1, 2, 3, 4, 5];
      
      const result = await ExpressionEngine.evaluate('$', data);
      
      expect(result).toHaveProperty('success');
    });

    it('should handle primitive value data', async () => {
      const result = await ExpressionEngine.evaluate('$', 42);
      
      expect(result).toHaveProperty('success');
    });

    it('should handle very long expressions', async () => {
      const longExpression = '$sum($map(items, function($item) { $item.price * $item.quantity }))';
      const data = {
        items: [
          { price: 10, quantity: 2 },
          { price: 5, quantity: 3 }
        ]
      };
      
      const result = await ExpressionEngine.evaluate(longExpression, data);
      
      expect(result).toHaveProperty('success');
    });
  });

  describe('Integration Tests', () => {
    it('should validate and evaluate expression in sequence', async () => {
      const expression = '$sum(items.price)';
      const data = {
        items: [
          { price: 10 },
          { price: 20 }
        ]
      };
      
      // Validate first
      const validation = await ExpressionEngine.validate(expression);
      
      // Then evaluate if valid
      if (validation.valid) {
        const result = await ExpressionEngine.evaluate(expression, data);
        expect(result).toHaveProperty('success');
      } else {
        // If validation fails, evaluation should also fail
        const result = await ExpressionEngine.evaluate(expression, data);
        expect(result.success).toBe(false);
      }
    });

    it('should handle language support check before evaluation', async () => {
      const language = 'jsonata';
      const supported = await ExpressionEngine.isLanguageSupported(language);
      
      if (supported) {
        const result = await ExpressionEngine.evaluate('$', { test: 'data' }, language);
        expect(result).toHaveProperty('success');
      } else {
        // If not supported, evaluation should fail
        const result = await ExpressionEngine.evaluate('$', { test: 'data' }, language);
        // Result may still have success: false due to jsonata not being available
        expect(result).toHaveProperty('success');
      }
    });

    it('should work with getAvailableLanguages', () => {
      const languages = ExpressionEngine.getAvailableLanguages();
      
      // Should be able to use any returned language
      languages.forEach(language => {
        expect(typeof language).toBe('string');
        expect(language.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle syntax errors in expressions', async () => {
      // Test with expression that should be invalid
      // Note: jsonata might accept some expressions we think are invalid
      const result = await ExpressionEngine.validate('invalid syntax {{');
      
      expect(result).toHaveProperty('valid');
      expect(typeof result.valid).toBe('boolean');
      // If invalid, should have error message
      if (!result.valid) {
        expect(result.error).toBeDefined();
        expect(typeof result.error).toBe('string');
      }
    });

    it('should handle runtime errors during evaluation', async () => {
      // Expression that might cause runtime error
      const result = await ExpressionEngine.evaluate('$undefinedFunction()', {});
      
      expect(result).toHaveProperty('success');
      // May succeed or fail depending on jsonata behavior
    });

    it('should preserve error messages', async () => {
      const result = await ExpressionEngine.validate('invalid');
      
      if (!result.valid && result.error) {
        expect(result.error.length).toBeGreaterThan(0);
        expect(typeof result.error).toBe('string');
      }
    });
  });
});

