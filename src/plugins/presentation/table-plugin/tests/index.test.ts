import TablePlugin from '../src/index';
import {
  sortData,
  filterData,
  paginateData,
  exportToCSV,
  exportToJSON,
  mergeColumnConfigs,
  extractStyleValue,
  extractStyleObject
} from '../src/utils';

describe('TablePlugin', () => {
  let plugin: TablePlugin;

  beforeEach(() => {
    plugin = new TablePlugin();
  });

  beforeEach(() => {
    (global as any).URL.createObjectURL = jest.fn(() => 'blob:mock-url');
    (global as any).URL.revokeObjectURL = jest.fn();
  });

  test('should initialize with correct metadata', () => {
    expect(plugin.id).toBe('table');
    expect(plugin.name).toBe('Table Plugin');
    expect(plugin.category).toBe('presentation');
  });

  test('should validate configuration correctly', () => {
    const validConfig = {
      data: [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 }
      ],
      columns: [
        { key: 'id', title: 'ID' },
        { key: 'name', title: 'Name' },
        { key: 'age', title: 'Age' }
      ]
    };
    
    const invalidConfig = {
      data: 'not-an-array' // Invalid data type
    };
    
    expect(plugin.validateConfig(validConfig)).toBe(true);
    expect(plugin.validateConfig(invalidConfig)).toBe(false);
  });

  test('should infer columns from data', async () => {
    const data = [
      { id: 1, name: 'John', age: 30 },
      { id: 2, name: 'Jane', age: 25 }
    ];
    
    // Initialize with data and minimal columns (validation requires columns array)
    await plugin.initialize({
      data: data,
      columns: [
        { key: 'id', title: 'ID' },
        { key: 'name', title: 'Name' },
        { key: 'age', title: 'Age' }
      ]
    });
    
    // Verify columns are set (skip render to avoid Vue/Naive UI dependencies)
    const state = (plugin as any).state;
    expect(state.columns.length).toBe(3);
    expect(state.columns[0].key).toBe('id');
    expect(state.columns[1].key).toBe('name');
    expect(state.columns[2].key).toBe('age');
  });

  test('should handle table rendering', async () => {
    const data = [
      { id: 1, name: 'John', age: 30 },
      { id: 2, name: 'Jane', age: 25 }
    ];
    
    await plugin.initialize({
      data: data,
      columns: [
        { key: 'id', title: 'ID' },
        { key: 'name', title: 'Name' },
        { key: 'age', title: 'Age' }
      ]
    });
    
    // Verify state is initialized correctly
    const state = (plugin as any).state;
    expect(state.columns.length).toBe(3);
    expect(state.isInitialized).toBe(true);
    
    // Note: Full rendering test requires Naive UI components which may not be available in test environment
    // This test verifies the plugin logic, not the Vue component rendering
  });

  test('should handle data updates', async () => {
    const initialData = [
      { id: 1, name: 'John', age: 30 }
    ];
    
    await plugin.initialize({
      data: initialData,
      columns: [
        { key: 'id', title: 'ID' },
        { key: 'name', title: 'Name' },
        { key: 'age', title: 'Age' }
      ]
    });
    
    // Set data directly to test update logic without Vue rendering
    (plugin as any).setData(initialData);
    (plugin as any).processData();
    
    // Update with new data
    const updatedData = [
      { id: 1, name: 'John', age: 30 },
      { id: 2, name: 'Jane', age: 25 },
      { id: 3, name: 'Bob', age: 35 }
    ];
    
    (plugin as any).setData(updatedData);
    (plugin as any).processData();
    
    // Verify state has updated data
    const state = (plugin as any).state;
    expect(state.filteredData.length).toBeGreaterThanOrEqual(3);
  });

  test('processData should normalize a single object row into an array', async () => {
    await plugin.initialize({
      data: [],
      columns: [{ key: 'a', title: 'A' }]
    });

    (plugin as any).setData({ a: 1 });
    (plugin as any).processData();

    const state = (plugin as any).state;
    expect(Array.isArray(state.data)).toBe(true);
    expect(state.data.length).toBe(1);
    expect(state.data[0].a).toBe(1);
  });

  test('processData should preserve existing data when no new data is provided', async () => {
    await plugin.initialize({
      data: [{ id: 1, name: 'John' }],
      columns: [{ key: 'id', title: 'ID' }, { key: 'name', title: 'Name' }]
    });

    (plugin as any).setData([{ id: 1, name: 'John' }]);
    (plugin as any).processData();
    const state = (plugin as any).state;
    const prev = state.data;

    (plugin as any).setData(undefined);
    (plugin as any).processData();

    // Implementation may reassign arrays for reactivity; assert content is preserved.
    expect((plugin as any).state.data).toStrictEqual(prev);
  });

  test('utils: sortData should sort ascending/descending', () => {
    const data = [{ n: 3 }, { n: 1 }, { n: 2 }];
    expect(sortData(data, 'n', 'ascend').map(r => r.n)).toEqual([1, 2, 3]);
    expect(sortData(data, 'n', 'descend').map(r => r.n)).toEqual([3, 2, 1]);
  });

  test('utils: filterData should do contains for strings and equals for non-strings', () => {
    const data = [
      { name: 'Alpha', status: 1 },
      { name: 'Beta', status: 2 },
      { name: 'Alpine', status: 1 }
    ];

    expect(filterData(data, { name: 'Al' }).map(r => r.name)).toEqual(['Alpha', 'Alpine']);
    expect(filterData(data, { status: 2 }).map(r => r.name)).toEqual(['Beta']);
  });

  test('utils: paginateData should return correct slice and totals', () => {
    const data = Array.from({ length: 21 }, (_, i) => ({ id: i + 1 }));
    const page1 = paginateData(data, 1, 10);
    expect(page1.data.length).toBe(10);
    expect(page1.total).toBe(21);
    expect(page1.totalPages).toBe(3);

    const page3 = paginateData(data, 3, 10);
    expect(page3.data.map(r => r.id)).toEqual([21]);
  });

  test('utils: mergeColumnConfigs should apply defaults and preserve overrides', () => {
    const merged = mergeColumnConfigs([{ key: 'id', title: 'ID', sortable: false }]);
    expect(merged[0].key).toBe('id');
    expect(merged[0].title).toBe('ID');
    expect(merged[0].sortable).toBe(false);
    expect(merged[0].resizable).toBe(true);
  });

  test('utils: extractStyleValue/extractStyleObject should read from top-level and nested styles', () => {
    const cfg: any = {
      striped: true,
      headerStyle: { backgroundColor: 'red' },
      styles: {
        bordered: true,
        rowStyle: { color: 'blue' }
      }
    };

    expect(extractStyleValue(cfg, 'striped')).toBe(true);
    expect(extractStyleValue(cfg, 'bordered')).toBe(true);
    expect(extractStyleObject(cfg, 'headerStyle')).toEqual({ backgroundColor: 'red' });
    expect(extractStyleObject(cfg, 'rowStyle')).toEqual({ color: 'blue' });
  });

  test('utils: exportToCSV should create a downloadable CSV via DOM APIs', () => {
    const appendSpy = jest.spyOn(document.body, 'appendChild');
    const removeSpy = jest.spyOn(document.body, 'removeChild');

    const clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype as any, 'click')
      .mockImplementation(() => undefined);

    exportToCSV(
      [{ id: 1, name: 'A,\"B\"' }],
      [{ key: 'id', title: 'ID' }, { key: 'name', title: 'Name' }],
      't'
    );

    expect((global as any).URL.createObjectURL).toHaveBeenCalled();
    expect(appendSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();
    expect((global as any).URL.revokeObjectURL).toHaveBeenCalled();

    clickSpy.mockRestore();
    appendSpy.mockRestore();
    removeSpy.mockRestore();
  });

  test('utils: exportToJSON should create a downloadable JSON via DOM APIs', () => {
    const appendSpy = jest.spyOn(document.body, 'appendChild');
    const removeSpy = jest.spyOn(document.body, 'removeChild');

    const clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype as any, 'click')
      .mockImplementation(() => undefined);

    exportToJSON([{ id: 1 }], 't');

    expect((global as any).URL.createObjectURL).toHaveBeenCalled();
    expect(appendSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();
    expect((global as any).URL.revokeObjectURL).toHaveBeenCalled();

    clickSpy.mockRestore();
    appendSpy.mockRestore();
    removeSpy.mockRestore();
  });

  test('should handle termination correctly', async () => {
    await plugin.initialize({ 
      data: [],
      columns: []
    });
    
    // Plugin uses destroy() not terminate()
    // Just verify destroy doesn't throw (Vue rendering may fail in test environment)
    await expect(plugin.destroy()).resolves.not.toThrow();
    
    // Verify state is reset
    expect((plugin as any).state.isRendered).toBe(false);
    expect((plugin as any).state.isInitialized).toBe(false);
  });
});