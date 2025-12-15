/**
 * Tests for High Cohesion Architecture
 * 
 * High Cohesion means that elements within a module are closely related
 * and work together to achieve a single, well-defined purpose.
 * 
 * This test suite verifies:
 * 1. Module responsibility clarity
 * 2. Related functionality grouping
 * 3. Clear module boundaries
 * 4. Focused implementations
 */

import * as fs from 'fs';
import * as path from 'path';

describe('High Cohesion Architecture', () => {
  const coreDir = path.join(__dirname, '..');
  
  describe('Module Responsibility Clarity', () => {
    it('should have clear module responsibilities', () => {
      const modules = [
        'data-adapters',
        'api-gateway',
        'data-preparation',
        'event-bus',
        'plugin-system',
        'render-engine',
        'data',
        'data-sources',
        'hot-reload',
        'platform'
      ];
      
      modules.forEach((name) => {
        const modulePath = path.join(coreDir, name);
        expect(fs.existsSync(modulePath)).toBe(true);
        expect(fs.statSync(modulePath).isDirectory()).toBe(true);
      });
    });
    
    it('should have focused module exports', () => {
      // Test data-adapters module
      const dataAdaptersIndex = path.join(coreDir, 'data-adapters', 'index.ts');
      expect(fs.existsSync(dataAdaptersIndex)).toBe(true);
      const dataAdaptersContent = fs.readFileSync(dataAdaptersIndex, 'utf-8');
      
      // Should export adapter-related types and classes
      expect(dataAdaptersContent).toContain('DataAdapter');
      expect(dataAdaptersContent).toContain('BaseDataAdapter');
      // NOTE: UniversalDataAdapter and EChartsAdapter moved to echarts plugin
      // expect(dataAdaptersContent).toContain('UniversalDataAdapter');
      // expect(dataAdaptersContent).toContain('EChartsAdapter');
      
      // Should not export unrelated functionality
      expect(dataAdaptersContent).not.toContain('ApiGateway');
      expect(dataAdaptersContent).not.toContain('PluginRegistry');
      
      // Test api-gateway module
      const apiGatewayIndex = path.join(coreDir, 'api-gateway', 'index.ts');
      expect(fs.existsSync(apiGatewayIndex)).toBe(true);
      const apiGatewayContent = fs.readFileSync(apiGatewayIndex, 'utf-8');
      
      // Should export gateway-related types and classes
      expect(apiGatewayContent).toContain('ApiGateway');
      expect(apiGatewayContent).toContain('AuthProvider');
      expect(apiGatewayContent).toContain('RateLimiter');
      expect(apiGatewayContent).toContain('RequestRouter');
      
      // Should not export unrelated functionality
      expect(apiGatewayContent).not.toContain('DataAdapter');
      expect(apiGatewayContent).not.toContain('PluginLoader');
    });
  });
  
  describe('Related Functionality Grouping', () => {
    it('should group related data adapter functionality together', () => {
      const dataAdaptersDir = path.join(coreDir, 'data-adapters');
      const files = fs.readdirSync(dataAdaptersDir);
      
      // All files should be related to data adaptation
      const adapterFiles = files.filter(f => 
        f.endsWith('.ts') && 
        !f.endsWith('.test.ts') && 
        !f.startsWith('__')
      );
      
      adapterFiles.forEach(file => {
        const filePath = path.join(dataAdaptersDir, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        
        // Should contain adapter-related concepts
        const isAdapterRelated = 
          content.includes('adapter') ||
          content.includes('Adapter') ||
          content.includes('UnifiedDataSet') ||
          content.includes('mapping') ||
          content.includes('pattern') ||
          content.includes('chart') ||
          content.includes('data');
        
        expect(isAdapterRelated).toBe(true);
      });
    });
    
    it('should group related API gateway functionality together', () => {
      const apiGatewayDir = path.join(coreDir, 'api-gateway');
      const files = fs.readdirSync(apiGatewayDir);
      
      // All files should be related to API gateway
      const gatewayFiles = files.filter(f => 
        f.endsWith('.ts') && 
        !f.endsWith('.test.ts') && 
        !f.startsWith('__')
      );
      
      gatewayFiles.forEach(file => {
        const filePath = path.join(apiGatewayDir, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        
        // Should contain gateway-related concepts
        const isGatewayRelated = 
          content.includes('api') ||
          content.includes('API') ||
          content.includes('gateway') ||
          content.includes('Gateway') ||
          content.includes('route') ||
          content.includes('Route') ||
          content.includes('request') ||
          content.includes('Request') ||
          content.includes('auth') ||
          content.includes('Auth') ||
          content.includes('rate') ||
          content.includes('Rate') ||
          content.includes('monitor') ||
          content.includes('Monitor') ||
          content.includes('logger') ||
          content.includes('Logger');
        
        expect(isGatewayRelated).toBe(true);
      });
    });
    
    it('should group related data preparation functionality together', () => {
      const dataPrepDir = path.join(coreDir, 'data-preparation');
      const subdirs = fs.readdirSync(dataPrepDir).filter(f => {
        const fullPath = path.join(dataPrepDir, f);
        return fs.statSync(fullPath).isDirectory();
      });
      
      // Should have subdirectories for different preparation aspects
      expect(subdirs).toContain('cleaning');
      expect(subdirs).toContain('transformation');
      expect(subdirs).toContain('aggregation');
      expect(subdirs).toContain('validation');
      expect(subdirs).toContain('caching');
      expect(subdirs).toContain('base');
      expect(subdirs).toContain('pipeline');
      
      // Each subdirectory should contain related functionality
      subdirs.forEach(subdir => {
        const subdirPath = path.join(dataPrepDir, subdir);
        const files = fs.readdirSync(subdirPath).filter(f => f.endsWith('.ts'));
        
        files.forEach(file => {
          const filePath = path.join(subdirPath, file);
          const content = fs.readFileSync(filePath, 'utf-8');
          
          // Should contain data preparation-related concepts
          const isDataPrepRelated = 
            content.includes('data') ||
            content.includes('Data') ||
            content.includes('preparation') ||
            content.includes('Preparation') ||
            content.includes('UnifiedDataSet') ||
            content.includes('plugin') ||
            content.includes('Plugin');
          
          expect(isDataPrepRelated).toBe(true);
        });
      });
    });
  });
  
  describe('Clear Module Boundaries', () => {
    it('should have clear boundaries between modules', () => {
      const modules = [
        'data-adapters',
        'api-gateway',
        'data-preparation',
        'event-bus',
        'plugin-system',
        'render-engine'
      ];
      
      modules.forEach(moduleName => {
        const modulePath = path.join(coreDir, moduleName);
        expect(fs.existsSync(modulePath)).toBe(true);
        
        // Each module should have its own index.ts
        const indexPath = path.join(modulePath, 'index.ts');
        expect(fs.existsSync(indexPath)).toBe(true);
        
        // Each module should have its own directory structure
        const files = fs.readdirSync(modulePath);
        expect(files.length).toBeGreaterThan(0);
      });
    });
    
    it('should not have circular dependencies between core modules', () => {
      // This is a structural test - we check that modules don't import from each other
      // in a circular way by examining import statements
      
      const modules = [
        'data-adapters',
        'api-gateway',
        'data-preparation',
        'event-bus',
        'plugin-system'
      ];
      
      const moduleImports: Record<string, string[]> = {};
      
      modules.forEach(moduleName => {
        const modulePath = path.join(coreDir, moduleName);
        const indexPath = path.join(modulePath, 'index.ts');
        
        if (fs.existsSync(indexPath)) {
          const content = fs.readFileSync(indexPath, 'utf-8');
          const imports: string[] = [];
          
          // Extract imports from other core modules
          modules.forEach(otherModule => {
            if (otherModule !== moduleName) {
              const importPattern = new RegExp(`from ['"].*${otherModule}`, 'g');
              if (importPattern.test(content)) {
                imports.push(otherModule);
              }
            }
          });
          
          moduleImports[moduleName] = imports;
        }
      });
      
      // Check for circular dependencies
      // A circular dependency would mean: A -> B -> C -> A
      // This is a simplified check - full cycle detection would require graph traversal
      const hasDirectCircular = Object.entries(moduleImports).some(([module, imports]) => {
        return imports.some(importedModule => {
          const importedImports = moduleImports[importedModule] || [];
          return importedImports.includes(module);
        });
      });
      
      // We expect some cross-module imports (e.g., plugin-system using event-bus)
      // but not circular ones
      expect(hasDirectCircular).toBe(false);
    });
  });
  
  describe('Focused Implementations', () => {
    it('should have focused class implementations', () => {
      // NOTE: UniversalDataMapper has been moved to echarts plugin
      // Test data adapters - should focus on data conversion
      // const universalDataMapperPath = path.join(coreDir, 'data-adapters', 'UniversalDataMapper.ts');
      // if (fs.existsSync(universalDataMapperPath)) {
      //   const content = fs.readFileSync(universalDataMapperPath, 'utf-8');
      //   
      //   // Should focus on data mapping
      //   expect(content).toContain('map');
      //   expect(content).toContain('data');
      //   expect(content).toContain('UnifiedDataSet');
      //   
      //   // Should not contain unrelated concerns
      //   expect(content).not.toContain('render');
      //   expect(content).not.toContain('plugin');
      //   expect(content).not.toContain('api');
      // }
      
      // Test BaseDataAdapter interface instead
      const baseAdapterPath = path.join(coreDir, 'data-adapters', 'index.ts');
      if (fs.existsSync(baseAdapterPath)) {
        const content = fs.readFileSync(baseAdapterPath, 'utf-8');
        expect(content).toContain('BaseDataAdapter');
        expect(content).toContain('DataAdapter');
      }
      
      // Test API gateway - should focus on API management
      const apiGatewayPath = path.join(coreDir, 'api-gateway', 'ApiGateway.ts');
      if (fs.existsSync(apiGatewayPath)) {
        const content = fs.readFileSync(apiGatewayPath, 'utf-8');
        
        // Should focus on API gateway concerns
        const hasRoute = content.includes('route') || content.includes('Route');
        const hasApi = content.includes('api') || content.includes('API') || content.includes('ApiGateway');
        expect(hasRoute || hasApi).toBe(true);
        
        // Should not contain unrelated concerns
        expect(content).not.toContain('dataAdapter');
        expect(content).not.toContain('UnifiedDataSet');
      }
    });
    
    it('should have single responsibility per class', () => {
      // NOTE: ECharts-specific adapters have been moved to echarts plugin
      const modules = [
        // { dir: 'data-adapters', classes: ['UniversalDataMapper', 'DataPatternDetector', 'ChartConfigHelper'] }, // Moved to echarts plugin
        { dir: 'data-adapters', classes: ['BaseDataAdapter'] }, // Only generic interface remains
        { dir: 'api-gateway', classes: ['ApiGateway', 'AuthProvider', 'RateLimiter', 'RequestRouter', 'ApiMonitor', 'RequestLogger'] },
        { dir: 'event-bus', classes: ['EventBus'] },
        { dir: 'plugin-system', classes: ['PluginRegistry', 'PluginLoader', 'PluginCommunicator'] }
      ];
      
      modules.forEach(({ dir, classes }) => {
        classes.forEach(className => {
          const classFile = path.join(coreDir, dir, `${className}.ts`);
          if (fs.existsSync(classFile)) {
            const content = fs.readFileSync(classFile, 'utf-8');
            
            // Should define the class
            expect(content).toContain(`class ${className}`);
            
            // Should have focused methods related to the class purpose
            const methods = content.match(/^\s*(public|private|protected)?\s*(async\s+)?\w+\s*\(/gm) || [];
            expect(methods.length).toBeGreaterThan(0);
          }
        });
      });
    });
  });
  
  describe('Module Organization', () => {
    it('should organize related files in the same module', () => {
      // Data adapters should have all adapter-related files
      const dataAdaptersDir = path.join(coreDir, 'data-adapters');
      const adapterFiles = fs.readdirSync(dataAdaptersDir)
        .filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts'));
      
      adapterFiles.forEach(file => {
        // All files should be in the data-adapters directory
        expect(file).toMatch(/\.ts$/);
        
        const filePath = path.join(dataAdaptersDir, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        
        // Should be related to data adaptation
        const isRelated = 
          content.includes('adapter') ||
          content.includes('Adapter') ||
          content.includes('data') ||
          content.includes('Data') ||
          content.includes('mapping') ||
          content.includes('Mapping') ||
          content.includes('pattern') ||
          content.includes('Pattern') ||
          content.includes('chart') ||
          content.includes('Chart');
        
        expect(isRelated).toBe(true);
      });
    });
    
    it('should have clear module entry points', () => {
      const modules = [
        'data-adapters',
        'api-gateway',
        'data-preparation',
        'event-bus',
        'plugin-system',
        'render-engine'
      ];
      
      modules.forEach(moduleName => {
        const modulePath = path.join(coreDir, moduleName);
        const indexPath = path.join(modulePath, 'index.ts');
        
        expect(fs.existsSync(indexPath)).toBe(true);
        
        const content = fs.readFileSync(indexPath, 'utf-8');
        
        // Should export module functionality
        expect(content).toContain('export');
        
        // Should have meaningful exports (check for various export patterns)
        const exportPatterns = [
          /export\s+(class|interface|type|const|function|default)/g,
          /export\s*\{/g,
          /export\s*\*/g
        ];
        
        let hasExports = false;
        for (const pattern of exportPatterns) {
          const matches = content.match(pattern);
          if (matches && matches.length > 0) {
            hasExports = true;
            break;
          }
        }
        
        expect(hasExports).toBe(true);
      });
    });
  });
  
  describe('Code Cohesion Metrics', () => {
    it('should have reasonable file sizes indicating focused implementations', () => {
      const maxFileSize = 5000; // lines
      
      const modules = [
        'data-adapters',
        'api-gateway',
        'event-bus',
        'plugin-system'
      ];
      
      modules.forEach(moduleName => {
        const modulePath = path.join(coreDir, moduleName);
        const files = fs.readdirSync(modulePath)
          .filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts') && !f.startsWith('__'));
        
        files.forEach(file => {
          const filePath = path.join(modulePath, file);
          const content = fs.readFileSync(filePath, 'utf-8');
          const lineCount = content.split('\n').length;
          
          // Files should not be excessively large (indicates lack of focus)
          // Allow some flexibility for complex modules
          if (lineCount > maxFileSize) {
            console.warn(`Large file detected: ${filePath} (${lineCount} lines)`);
          }
          
          // Most files should be reasonably sized
          expect(lineCount).toBeLessThan(maxFileSize * 2);
        });
      });
    });
    
    it('should have focused method counts per class', () => {
      const maxMethodsPerClass = 30; // reasonable limit for focused classes
      
      // NOTE: UniversalDataMapper has been moved to echarts plugin
      const testFiles = [
        // { dir: 'data-adapters', file: 'UniversalDataMapper.ts' }, // Moved to echarts plugin
        { dir: 'data-adapters', file: 'index.ts' }, // Test generic adapter interface
        { dir: 'api-gateway', file: 'ApiGateway.ts' },
        { dir: 'event-bus', file: 'index.ts' },
        { dir: 'plugin-system', file: 'communication.ts' }
      ];
      
      testFiles.forEach(({ dir, file }) => {
        const filePath = path.join(coreDir, dir, file);
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, 'utf-8');
          
          // Count class definitions
          const classMatches = content.match(/class\s+\w+/g) || [];
          
          classMatches.forEach((classMatch) => {
            // Extract class name
            const className = classMatch.match(/class\s+(\w+)/)?.[1];
            if (!className) return;
            
            // Find the class body (between class declaration and next class/end of file)
            const classStartIndex = content.indexOf(classMatch);
            const nextClassIndex = content.indexOf('\nclass ', classStartIndex + 1);
            const classEndIndex = nextClassIndex > -1 ? nextClassIndex : content.length;
            const classBody = content.substring(classStartIndex, classEndIndex);
            
            // Count methods within the class body only (exclude interface methods)
            // Look for method patterns that are inside the class (not in interfaces)
            const methodPattern = /^\s*(public|private|protected)?\s*(async\s+)?\w+\s*\(/gm;
            const methods = classBody.match(methodPattern) || [];
            
            // Filter out interface method signatures (they don't have access modifiers in interfaces)
            const actualMethods = methods.filter(m => {
              // Methods in classes typically have access modifiers or are constructors
              return m.includes('public') || 
                     m.includes('private') || 
                     m.includes('protected') ||
                     m.trim().startsWith('constructor') ||
                     m.trim().startsWith('async') ||
                     m.trim().match(/^\w+\s*\(/); // Method name directly
            });
            
            // Classes should not have excessive methods (indicates lack of focus)
            // Note: Some complex classes like UniversalDataMapper may have many helper methods
            // which is acceptable if they're all related to the class's single responsibility
            if (actualMethods.length > maxMethodsPerClass) {
              console.warn(`Class ${className} in ${filePath} has ${actualMethods.length} methods`);
              // For complex utility classes, we allow more methods if they're all related
              // NOTE: UniversalDataMapper has been moved to echarts plugin
              // UniversalDataMapper is a complex utility with many mapping strategies
              // if (file.includes('UniversalDataMapper')) {
              //   // This is acceptable - it's a complex mapper with many strategies
              //   expect(actualMethods.length).toBeLessThan(100); // Reasonable limit for complex utilities
              // } else {
              //   // For other classes, allow up to 2x the limit
              //   expect(actualMethods.length).toBeLessThan(maxMethodsPerClass * 2);
              // }
              
              // For all classes, allow up to 2x the limit
              expect(actualMethods.length).toBeLessThan(maxMethodsPerClass * 2);
            } else {
              // Normal case - should be within limit
              expect(actualMethods.length).toBeLessThanOrEqual(maxMethodsPerClass);
            }
          });
        }
      });
    });
  });
});

