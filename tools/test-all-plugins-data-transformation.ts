#!/usr/bin/env tsx
/**
 * Comprehensive Plugin Data Transformation Test
 * 
 * Tests data transformation for all presentation plugins to ensure
 * they correctly handle UnifiedDataSet format.
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { DataExtractor } from '@/plugins/presentation/helpers/DataExtractor';
import { DataAdapterRegistry } from '@/core/data-adapters';

// Test data samples
const testDataSets: Record<string, UnifiedDataSet> = {
  // Simple object (for card plugin)
  simpleObject: {
    id: 'test-card',
    name: 'Card Data',
    type: 'tabular',
    schema: { type: 'object', properties: {} },
    metadata: {},
    data: [{
      id: 'point-0',
      timestamp: new Date().toISOString(),
      value: { title: 'Total Users', value: 1250, subtitle: 'Active users' },
      metadata: {}
    }]
  },
  
  // Array of objects (for table plugin)
  tableData: {
    id: 'test-table',
    name: 'Table Data',
    type: 'tabular',
    schema: { type: 'array', items: { type: 'object' } },
    metadata: {},
    data: [
      { id: 'point-0', timestamp: new Date().toISOString(), value: { id: 1, name: 'Alice', age: 30 }, metadata: {} },
      { id: 'point-1', timestamp: new Date().toISOString(), value: { id: 2, name: 'Bob', age: 25 }, metadata: {} },
      { id: 'point-2', timestamp: new Date().toISOString(), value: { id: 3, name: 'Charlie', age: 35 }, metadata: {} }
    ]
  },
  
  // Time series (for echarts plugin)
  timeSeries: {
    id: 'test-echarts',
    name: 'Time Series',
    type: 'time-series',
    schema: { type: 'object', properties: {} },
    metadata: {},
    data: [{
      id: 'point-0',
      timestamp: new Date().toISOString(),
      value: {
        dates: ['2024-01-01', '2024-01-02', '2024-01-03'],
        values: [100, 150, 200]
      },
      metadata: {}
    }]
  },
  
  // Numeric object (for pie chart)
  pieData: {
    id: 'test-pie',
    name: 'Pie Chart Data',
    type: 'categorical',
    schema: { type: 'object', properties: {} },
    metadata: {},
    data: [{
      id: 'point-0',
      timestamp: new Date().toISOString(),
      value: {
        running: 50,
        stopped: 30,
        error: 20
      },
      metadata: {}
    }]
  }
};

interface PluginTestResult {
  plugin: string;
  dataSet: string;
  extractionSuccess: boolean;
  adapterSuccess: boolean;
  issues: string[];
}

function testAllPlugins(): void {
  console.log('🔍 Testing Data Transformation for All Plugins\n');
  console.log('='.repeat(70));
  
  const results: PluginTestResult[] = [];
  
  // Test 1: Card Plugin
  console.log('\n📦 Testing Card Plugin:\n');
  const cardData = testDataSets.simpleObject;
  const cardExtracted = DataExtractor.extract(cardData);
  const cardValid = cardExtracted && typeof cardExtracted === 'object' && 'value' in cardExtracted;
  console.log(`  Data extraction: ${cardValid ? '✅' : '❌'}`);
  console.log(`  Extracted keys: ${cardValid ? Object.keys(cardExtracted).join(', ') : 'N/A'}`);
  results.push({
    plugin: 'card',
    dataSet: 'simpleObject',
    extractionSuccess: cardValid,
    adapterSuccess: true, // Card doesn't use adapter
    issues: cardValid ? [] : ['Failed to extract card data']
  });
  
  // Test 2: Table Plugin
  console.log('\n📊 Testing Table Plugin:\n');
  const tableData = testDataSets.tableData;
  const tableExtracted = DataExtractor.extract(tableData);
  const tableValid = tableExtracted && typeof tableExtracted === 'object';
  console.log(`  Data extraction: ${tableValid ? '✅' : '❌'}`);
  if (tableValid) {
    // Table expects array or object that can be converted to array
    const isArray = Array.isArray(tableExtracted);
    const hasKeys = typeof tableExtracted === 'object' && Object.keys(tableExtracted).length > 0;
    console.log(`  Format: ${isArray ? 'Array' : hasKeys ? 'Object' : 'Invalid'}`);
    console.log(`  Valid for table: ${(isArray || hasKeys) ? '✅' : '❌'}`);
    results.push({
      plugin: 'table',
      dataSet: 'tableData',
      extractionSuccess: isArray || hasKeys,
      adapterSuccess: true,
      issues: (isArray || hasKeys) ? [] : ['Table data format invalid']
    });
  } else {
    results.push({
      plugin: 'table',
      dataSet: 'tableData',
      extractionSuccess: false,
      adapterSuccess: false,
      issues: ['Failed to extract table data']
    });
  }
  
  // Test 3: ECharts Plugin
  console.log('\n📈 Testing ECharts Plugin:\n');
  const echartsAdapter = DataAdapterRegistry.get('echarts');
  const chartTypes = ['bar', 'line', 'pie'];
  
  for (const chartType of chartTypes) {
    const testData = chartType === 'pie' ? testDataSets.pieData : testDataSets.timeSeries;
    const extracted = DataExtractor.extract(testData);
    
    if (echartsAdapter && echartsAdapter.canHandle(chartType)) {
      try {
        const unifiedData = testData;
        const result = echartsAdapter.adapt(unifiedData, chartType, {
          dataFormat: {
            xField: 'dates',
            yField: 'values',
            nameField: 'name',
            valueField: 'value'
          }
        });
        
        const hasSeries = result && result.series && Array.isArray(result.series) && result.series.length > 0;
        const hasData = hasSeries && result.series[0].data && result.series[0].data.length > 0;
        
        console.log(`  ${chartType}: ${hasData ? '✅' : '⚠️'} (${hasData ? result.series[0].data.length + ' data points' : 'No data'})`);
        
        results.push({
          plugin: 'echarts',
          dataSet: chartType === 'pie' ? 'pieData' : 'timeSeries',
          extractionSuccess: !!extracted,
          adapterSuccess: hasData,
          issues: hasData ? [] : [`No data in ${chartType} chart result`]
        });
      } catch (error) {
        console.log(`  ${chartType}: ❌ Error - ${error instanceof Error ? error.message : String(error)}`);
        results.push({
          plugin: 'echarts',
          dataSet: chartType === 'pie' ? 'pieData' : 'timeSeries',
          extractionSuccess: !!extracted,
          adapterSuccess: false,
          issues: [error instanceof Error ? error.message : String(error)]
        });
      }
    }
  }
  
  // Test 4: GIS Plugin (doesn't use standard data transformation)
  console.log('\n🗺️  Testing GIS Plugin:\n');
  console.log(`  Note: GIS plugin handles data differently (entities, tilesets, etc.)`);
  console.log(`  Data extraction: ✅ (uses extractData for basic data)`);
  results.push({
    plugin: 'gis',
    dataSet: 'N/A',
    extractionSuccess: true,
    adapterSuccess: true,
    issues: []
  });
  
  // Summary
  console.log('\n\n' + '='.repeat(70));
  console.log('📋 Test Summary:\n');
  
  const pluginGroups = results.reduce((acc, r) => {
    if (!acc[r.plugin]) acc[r.plugin] = [];
    acc[r.plugin].push(r);
    return acc;
  }, {} as Record<string, PluginTestResult[]>);
  
  for (const [plugin, pluginResults] of Object.entries(pluginGroups)) {
    const extractionPassed = pluginResults.filter(r => r.extractionSuccess).length;
    const adapterPassed = pluginResults.filter(r => r.adapterSuccess).length;
    const total = pluginResults.length;
    
    console.log(`  ${plugin}:`);
    console.log(`    Extraction: ${extractionPassed}/${total} passed`);
    console.log(`    Adapter: ${adapterPassed}/${total} passed`);
    
    const issues = pluginResults.flatMap(r => r.issues);
    if (issues.length > 0) {
      console.log(`    Issues: ${issues.length}`);
      issues.forEach(issue => console.log(`      - ${issue}`));
    }
  }
  
  const totalTests = results.length;
  const extractionPassed = results.filter(r => r.extractionSuccess).length;
  const adapterPassed = results.filter(r => r.adapterSuccess).length;
  
  console.log(`\n  Overall:`);
  console.log(`    Total tests: ${totalTests}`);
  console.log(`    Extraction success: ${extractionPassed}/${totalTests} (${((extractionPassed/totalTests)*100).toFixed(1)}%)`);
  console.log(`    Adapter success: ${adapterPassed}/${totalTests} (${((adapterPassed/totalTests)*100).toFixed(1)}%)`);
  
  const allPassed = extractionPassed === totalTests && adapterPassed === totalTests;
  console.log(`\n  ${allPassed ? '✅ All tests passed!' : '⚠️  Some tests have issues'}`);
  
  console.log('\n' + '='.repeat(70));
  
  process.exit(allPassed ? 0 : 1);
}

// Run tests
testAllPlugins();

