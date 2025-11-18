#!/usr/bin/env tsx
/**
 * Plugin Data Transformation Verification
 * 
 * Verifies that all plugins correctly handle data transformation
 * from UnifiedDataSet format to their expected formats.
 */

import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';
import { DataExtractor } from '@/plugins/presentation/helpers/DataExtractor';

// Test UnifiedDataSet samples
const testUnifiedDataSets: Record<string, UnifiedDataSet> = {
  // Simple object data
  simpleObject: {
    id: 'test-1',
    name: 'Simple Object',
    type: 'tabular',
    schema: { type: 'object', properties: {} },
    metadata: {},
    data: [{
      id: 'point-0',
      timestamp: new Date().toISOString(),
      value: { title: 'Test', value: 100 },
      metadata: {}
    }]
  },
  
  // Array of objects
  arrayOfObjects: {
    id: 'test-2',
    name: 'Array of Objects',
    type: 'tabular',
    schema: { type: 'array', items: { type: 'object' } },
    metadata: {},
    data: [
      { id: 'point-0', timestamp: new Date().toISOString(), value: { name: 'A', count: 10 }, metadata: {} },
      { id: 'point-1', timestamp: new Date().toISOString(), value: { name: 'B', count: 20 }, metadata: {} },
      { id: 'point-2', timestamp: new Date().toISOString(), value: { name: 'C', count: 30 }, metadata: {} }
    ]
  },
  
  // Object with arrays (time series)
  timeSeriesObject: {
    id: 'test-3',
    name: 'Time Series Object',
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
  
  // Numeric object (for pie charts)
  numericObject: {
    id: 'test-4',
    name: 'Numeric Object',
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
  },
  
  // Plain array
  plainArray: {
    id: 'test-5',
    name: 'Plain Array',
    type: 'array',
    schema: { type: 'array', items: { type: 'number' } },
    metadata: {},
    data: [
      { id: 'point-0', timestamp: new Date().toISOString(), value: 10, metadata: {} },
      { id: 'point-1', timestamp: new Date().toISOString(), value: 20, metadata: {} },
      { id: 'point-2', timestamp: new Date().toISOString(), value: 30, metadata: {} }
    ]
  }
};

interface VerificationResult {
  dataSet: string;
  extracted: any;
  isValid: boolean;
  type: string;
  issues: string[];
}

function verifyDataExtraction(): void {
  console.log('🔍 Verifying Data Transformation for All Plugins\n');
  console.log('='.repeat(70));
  
  const results: VerificationResult[] = [];
  
  for (const [dataSetName, unifiedData] of Object.entries(testUnifiedDataSets)) {
    console.log(`\n📦 Testing Dataset: ${dataSetName}`);
    console.log(`   Type: ${unifiedData.type}`);
    console.log(`   Data Points: ${unifiedData.data.length}`);
    
    const extracted = DataExtractor.extract(unifiedData);
    const issues: string[] = [];
    let isValid = true;
    
    // Verify extraction
    if (extracted === undefined || extracted === null) {
      issues.push('Extracted data is undefined or null');
      isValid = false;
    }
    
    // Check type
    const extractedType = typeof extracted;
    console.log(`   Extracted Type: ${extractedType}`);
    
    if (extractedType === 'object' && extracted !== null) {
      if (Array.isArray(extracted)) {
        console.log(`   Array Length: ${extracted.length}`);
        if (extracted.length === 0) {
          issues.push('Extracted array is empty');
          isValid = false;
        }
      } else {
        const keys = Object.keys(extracted);
        console.log(`   Object Keys: ${keys.join(', ')}`);
        if (keys.length === 0) {
          issues.push('Extracted object has no keys');
          isValid = false;
        }
      }
    }
    
    // Verify structure based on expected format
    if (dataSetName === 'simpleObject' && typeof extracted !== 'object') {
      issues.push('Expected object but got ' + typeof extracted);
      isValid = false;
    }
    
    if (dataSetName === 'arrayOfObjects' && !Array.isArray(extracted) && typeof extracted !== 'object') {
      issues.push('Expected array or object but got ' + typeof extracted);
      isValid = false;
    }
    
    if (dataSetName === 'timeSeriesObject' && typeof extracted !== 'object') {
      issues.push('Expected object with arrays but got ' + typeof extracted);
      isValid = false;
    }
    
    if (dataSetName === 'numericObject' && typeof extracted !== 'object') {
      issues.push('Expected numeric object but got ' + typeof extracted);
      isValid = false;
    }
    
    results.push({
      dataSet: dataSetName,
      extracted,
      isValid,
      type: extractedType,
      issues
    });
    
    if (isValid) {
      console.log(`   ✅ Extraction successful`);
    } else {
      console.log(`   ❌ Extraction issues: ${issues.join(', ')}`);
    }
  }
  
  // Summary
  console.log('\n\n' + '='.repeat(70));
  console.log('📋 Verification Summary:\n');
  
  const totalTests = results.length;
  const passedTests = results.filter(r => r.isValid).length;
  const failedTests = totalTests - passedTests;
  
  console.log(`  Total datasets tested: ${totalTests}`);
  console.log(`  ✅ Passed: ${passedTests}`);
  console.log(`  ❌ Failed: ${failedTests}`);
  console.log(`  Success rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  
  if (failedTests > 0) {
    console.log('\n  Issues found:');
    results.filter(r => !r.isValid).forEach(r => {
      console.log(`    - ${r.dataSet}: ${r.issues.join(', ')}`);
    });
  }
  
  // Test DataExtractor methods
  console.log('\n\n🔧 Testing DataExtractor Methods:\n');
  
  const testDataSet = testUnifiedDataSets.simpleObject;
  console.log(`  isUnifiedDataSet(): ${DataExtractor.isUnifiedDataSet(testDataSet) ? '✅' : '❌'}`);
  
  const extracted = DataExtractor.extract(testDataSet);
  if (typeof extracted === 'object' && extracted !== null) {
    console.log(`  extractField('title'): ${DataExtractor.extractField(testDataSet, 'title') !== undefined ? '✅' : '❌'}`);
    console.log(`  extractFields(['title', 'value']): ${Object.keys(DataExtractor.extractFields(testDataSet, ['title', 'value'])).length > 0 ? '✅' : '❌'}`);
  }
  
  console.log('\n' + '='.repeat(70));
  
  process.exit(failedTests > 0 ? 1 : 0);
}

// Run verification
verifyDataExtraction();

