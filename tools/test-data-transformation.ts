#!/usr/bin/env tsx
/**
 * Data Transformation Test Script
 * 
 * Tests data transformation for all plugins to ensure they correctly handle
 * UnifiedDataSet format and extract data properly.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';
import { DataAdapterRegistry } from '@/core/data-adapters';
import { EChartsAdapter } from '@/core/data-adapters';

// Test data samples
const testDataSets: Record<string, UnifiedDataSet> = {
  // Simple array of objects
  simpleArray: {
    id: 'test-1',
    name: 'Simple Array Data',
    type: 'tabular',
    data: [
      { timestamp: '2024-01-01', value: 100 },
      { timestamp: '2024-01-02', value: 150 },
      { timestamp: '2024-01-03', value: 200 }
    ].map((item, index) => ({
      id: `point-${index}`,
      timestamp: new Date().toISOString(),
      value: item,
      metadata: {}
    }))
  },
  
  // Object with arrays (time series)
  timeSeries: {
    id: 'test-2',
    name: 'Time Series Data',
    type: 'time-series',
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
  
  // Object with numeric fields (pie chart)
  pieChartData: {
    id: 'test-3',
    name: 'Pie Chart Data',
    type: 'categorical',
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
  },
  
  // Array of objects with name/value
  nameValuePairs: {
    id: 'test-4',
    name: 'Name-Value Pairs',
    type: 'categorical',
    data: [
      { name: 'Category A', value: 100 },
      { name: 'Category B', value: 200 },
      { name: 'Category C', value: 150 }
    ].map((item, index) => ({
      id: `point-${index}`,
      timestamp: new Date().toISOString(),
      value: item,
      metadata: {}
    }))
  }
};

// Test chart types
const chartTypes = ['bar', 'line', 'pie', 'scatter', 'area', 'funnel'];

interface TestResult {
  dataSet: string;
  chartType: string;
  success: boolean;
  error?: string;
  result?: any;
}

function testDataTransformation(): void {
  console.log('🔍 Testing Data Transformation for All Plugins\n');
  console.log('='.repeat(60));
  
  const results: TestResult[] = [];
  
  // Test ECharts adapter
  console.log('\n📊 Testing ECharts Adapter:\n');
  const echartsAdapter = DataAdapterRegistry.get('echarts') as EChartsAdapter;
  
  if (!echartsAdapter) {
    console.error('❌ ECharts adapter not found!');
    return;
  }
  
  for (const [dataSetName, dataSet] of Object.entries(testDataSets)) {
    console.log(`\n  Dataset: ${dataSetName}`);
    console.log(`  Type: ${dataSet.type}`);
    console.log(`  Data points: ${dataSet.data.length}`);
    
    for (const chartType of chartTypes) {
      if (!echartsAdapter.canHandle(chartType)) {
        console.log(`    ⏭️  ${chartType}: Not supported by ECharts adapter`);
        continue;
      }
      
      try {
        const result = echartsAdapter.adapt(dataSet, chartType, {
          dataFormat: {
            xField: 'timestamp',
            yField: 'value'
          }
        });
        
        const hasSeries = result && result.series && Array.isArray(result.series) && result.series.length > 0;
        const hasData = hasSeries && result.series[0].data && result.series[0].data.length > 0;
        
        if (hasData) {
          console.log(`    ✅ ${chartType}: Success (${result.series[0].data.length} data points)`);
          results.push({
            dataSet: dataSetName,
            chartType,
            success: true,
            result: {
              seriesCount: result.series?.length || 0,
              dataPoints: result.series?.[0]?.data?.length || 0
            }
          });
        } else {
          console.log(`    ⚠️  ${chartType}: No data in result`);
          results.push({
            dataSet: dataSetName,
            chartType,
            success: false,
            error: 'No data in result'
          });
        }
      } catch (error) {
        console.log(`    ❌ ${chartType}: Error - ${error instanceof Error ? error.message : String(error)}`);
        results.push({
          dataSet: dataSetName,
          chartType,
          success: false,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }
  }
  
  // Test Universal adapter
  console.log('\n\n🌐 Testing Universal Adapter:\n');
  const universalAdapter = DataAdapterRegistry.get('universal');
  
  if (universalAdapter) {
    for (const [dataSetName, dataSet] of Object.entries(testDataSets)) {
      try {
        const result = universalAdapter.adapt(dataSet, 'bar', {
          chartType: 'bar',
          dataFormat: {
            xField: 'timestamp',
            yField: 'value'
          }
        });
        
        const hasSeries = result && result.series && Array.isArray(result.series) && result.series.length > 0;
        
        if (hasSeries) {
          console.log(`  ✅ ${dataSetName}: Success`);
        } else {
          console.log(`  ⚠️  ${dataSetName}: No series in result`);
        }
      } catch (error) {
        console.log(`  ❌ ${dataSetName}: Error - ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  
  // Summary
  console.log('\n\n' + '='.repeat(60));
  console.log('📋 Test Summary:\n');
  
  const totalTests = results.length;
  const passedTests = results.filter(r => r.success).length;
  const failedTests = totalTests - passedTests;
  
  console.log(`  Total tests: ${totalTests}`);
  console.log(`  ✅ Passed: ${passedTests}`);
  console.log(`  ❌ Failed: ${failedTests}`);
  console.log(`  Success rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  
  if (failedTests > 0) {
    console.log('\n  Failed tests:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`    - ${r.dataSet} → ${r.chartType}: ${r.error}`);
    });
  }
  
  console.log('\n' + '='.repeat(60));
  
  // Exit with error code if any tests failed
  process.exit(failedTests > 0 ? 1 : 0);
}

// Run tests
testDataTransformation();

