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

    it('should handle array indices with dot notation', () => {
      const obj = { items: [{ value: 1 }, { value: 2 }] };
      
      expect(getNestedValue(obj, 'items.0.value')).toBe(1);
      expect(getNestedValue(obj, 'items.1.value')).toBe(2);
    });

    it('should handle array indices with bracket notation', () => {
      const obj = { 
        materials: [{ data: [1, 2, 3] }, { data: [4, 5, 6] }],
        items: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }]
      };
      
      expect(getNestedValue(obj, 'materials[0].data')).toEqual([1, 2, 3]);
      expect(getNestedValue(obj, 'materials[1].data')).toEqual([4, 5, 6]);
      expect(getNestedValue(obj, 'materials[0].data[0]')).toBe(1);
      expect(getNestedValue(obj, 'materials[1].data[2]')).toBe(6);
      expect(getNestedValue(obj, 'items[0].name')).toBe('A');
      expect(getNestedValue(obj, 'items[1].value')).toBe(20);
    });

    it('should handle mixed dot and bracket notation', () => {
      const obj = {
        user: {
          profile: {
            items: [{ id: 1, name: 'Item 1' }, { id: 2, name: 'Item 2' }]
          }
        }
      };
      
      expect(getNestedValue(obj, 'user.profile.items[0].name')).toBe('Item 1');
      expect(getNestedValue(obj, 'user.profile.items[1].id')).toBe(2);
    });

    it('should return undefined for out-of-bounds array indices', () => {
      const obj = { items: [{ value: 1 }] };
      
      expect(getNestedValue(obj, 'items[5].value')).toBeUndefined();
      expect(getNestedValue(obj, 'items[-1].value')).toBeUndefined();
    });

    it('should handle nested arrays with bracket notation', () => {
      const obj = {
        matrix: [
          [[1, 2], [3, 4]],
          [[5, 6], [7, 8]]
        ]
      };
      
      expect(getNestedValue(obj, 'matrix[0][0]')).toEqual([1, 2]);
      expect(getNestedValue(obj, 'matrix[1][1][0]')).toBe(7);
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

    it('should handle array indices with dot notation', () => {
      const obj: any = { items: [] };
      
      setNestedValue(obj, 'items.0.value', 1);
      
      expect(obj.items[0].value).toBe(1);
    });

    it('should handle array indices with bracket notation', () => {
      const obj: any = {};
      
      setNestedValue(obj, 'materials[0].data', [1, 2, 3]);
      setNestedValue(obj, 'materials[1].data', [4, 5, 6]);
      setNestedValue(obj, 'items[0].name', 'Item A');
      setNestedValue(obj, 'items[0].value', 10);
      
      expect(obj.materials[0].data).toEqual([1, 2, 3]);
      expect(obj.materials[1].data).toEqual([4, 5, 6]);
      expect(obj.items[0].name).toBe('Item A');
      expect(obj.items[0].value).toBe(10);
    });

    it('should create arrays when setting array indices', () => {
      const obj: any = {};
      
      setNestedValue(obj, 'data[0]', 'first');
      setNestedValue(obj, 'data[1]', 'second');
      
      expect(Array.isArray(obj.data)).toBe(true);
      expect(obj.data[0]).toBe('first');
      expect(obj.data[1]).toBe('second');
    });

    it('should handle mixed dot and bracket notation', () => {
      const obj: any = {};
      
      setNestedValue(obj, 'user.profile.items[0].name', 'Item 1');
      setNestedValue(obj, 'user.profile.items[1].id', 2);
      
      expect(obj.user.profile.items[0].name).toBe('Item 1');
      expect(obj.user.profile.items[1].id).toBe(2);
    });

    it('should handle nested arrays with bracket notation', () => {
      const obj: any = {};
      
      setNestedValue(obj, 'matrix[0][0]', [1, 2]);
      setNestedValue(obj, 'matrix[0][1]', [3, 4]);
      
      expect(obj.matrix[0][0]).toEqual([1, 2]);
      expect(obj.matrix[0][1]).toEqual([3, 4]);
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

    it('should handle array indices with bracket notation', () => {
      const obj = {
        materials: [{ data: [1, 2, 3] }],
        items: [{ name: 'A' }]
      };
      
      expect(hasNestedValue(obj, 'materials[0].data')).toBe(true);
      expect(hasNestedValue(obj, 'materials[1].data')).toBe(false);
      expect(hasNestedValue(obj, 'items[0].name')).toBe(true);
      expect(hasNestedValue(obj, 'items[0].value')).toBe(false);
    });
  });

  // Note: deleteNestedValue is not implemented in DataAccessUtils
  // Tests removed as function doesn't exist
});

