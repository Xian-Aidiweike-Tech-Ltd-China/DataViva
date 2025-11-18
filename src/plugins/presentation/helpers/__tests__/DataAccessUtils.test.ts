/**
 * Unit tests for DataAccessUtils
 */

import {
  getNestedValue,
  setNestedValue,
  hasNestedValue
} from '../DataAccessUtils';

describe('DataAccessUtils', () => {
  describe('getNestedValue', () => {
    it('should get nested value', () => {
      const obj = { a: { b: { c: 42 } } };
      
      expect(getNestedValue(obj, 'a.b.c')).toBe(42);
    });

    it('should return undefined for invalid path', () => {
      const obj = { a: 1 };
      
      expect(getNestedValue(obj, 'invalid.path')).toBeUndefined();
    });

    it('should return undefined for invalid path', () => {
      const obj = { a: 1 };
      
      expect(getNestedValue(obj, 'invalid.path')).toBeUndefined();
    });

    it('should handle array indices', () => {
      const obj = { items: [{ value: 1 }, { value: 2 }] };
      
      expect(getNestedValue(obj, 'items.0.value')).toBe(1);
      expect(getNestedValue(obj, 'items.1.value')).toBe(2);
    });
  });

  describe('setNestedValue', () => {
    it('should set nested value', () => {
      const obj: any = {};
      
      setNestedValue(obj, 'a.b.c', 42);
      
      expect(obj.a.b.c).toBe(42);
    });

    it('should create intermediate objects', () => {
      const obj: any = {};
      
      setNestedValue(obj, 'x.y.z', 'value');
      
      expect(obj.x).toBeDefined();
      expect(obj.x.y).toBeDefined();
      expect(obj.x.y.z).toBe('value');
    });

    it('should handle array indices', () => {
      const obj: any = { items: [] };
      
      setNestedValue(obj, 'items.0.value', 1);
      
      expect(obj.items[0].value).toBe(1);
    });
  });

  describe('hasNestedValue', () => {
    it('should check if nested value exists', () => {
      const obj = { a: { b: { c: 42 } } };
      
      expect(hasNestedValue(obj, 'a.b.c')).toBe(true);
      expect(hasNestedValue(obj, 'a.b.d')).toBe(false);
    });

    it('should handle null values', () => {
      const obj = { a: { b: null } };
      
      expect(hasNestedValue(obj, 'a.b')).toBe(true);
    });
  });

  // Note: deleteNestedValue is not implemented in DataAccessUtils
  // Tests removed as function doesn't exist
});

