#!/usr/bin/env tsx

/**
 * Dashboard Configuration Validator
 * 
 * This tool validates dashboard JSON files against the comprehensive schema
 * to ensure they conform to the expected structure and catch configuration errors.
 * 
 * Usage:
 *   npm run validate-dashboard
 *   npx tsx tools/dashboard-validator.ts [dashboard-file]
 */

import * as fs from 'fs';
import * as path from 'path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  fileSize: number;
  optimizationSuggestions: string[];
}

class DashboardValidator {
  private ajv: Ajv;
  private schema: any;

  constructor() {
    this.ajv = new Ajv({ allErrors: true, verbose: true });
    addFormats(this.ajv);
    this.loadSchema();
  }

  private loadSchema(): void {
    try {
      const schemaPath = path.join(process.cwd(), 'public', 'dashboard-schema.json');
      const schemaContent = fs.readFileSync(schemaPath, 'utf8');
      this.schema = JSON.parse(schemaContent);
    } catch (error) {
      throw new Error(`Failed to load schema: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async validateDashboard(dashboardPath: string): Promise<ValidationResult> {
    const result: ValidationResult = {
      isValid: false,
      errors: [],
      warnings: [],
      fileSize: 0,
      optimizationSuggestions: []
    };

    try {
      // Read dashboard file
      const dashboardContent = fs.readFileSync(dashboardPath, 'utf8');
      const dashboard = JSON.parse(dashboardContent);
      result.fileSize = Buffer.byteLength(dashboardContent, 'utf8');

      // Validate against schema
      const validate = this.ajv.compile(this.schema);
      const isValid = validate(dashboard);

      if (!isValid) {
        result.errors = validate.errors?.map(error => 
          `${error.instancePath || 'root'}: ${error.message}`
        ) || ['Unknown validation error'];
      } else {
        result.isValid = true;
      }

      // Additional checks and optimizations
      this.checkOptimizations(dashboard, result);

    } catch (error) {
      result.errors.push(`File error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return result;
  }

  private checkOptimizations(dashboard: any, result: ValidationResult): void {
    // Check for redundant styles
    this.checkRedundantStyles(dashboard, result);
    
    // Check for missing schema references
    this.checkSchemaReferences(dashboard, result);
    
    // Check for inefficient positioning
    this.checkPositioningEfficiency(dashboard, result);
    
    // Check for theme token usage
    this.checkThemeTokenUsage(dashboard, result);
    
    // Check for file size optimization
    this.checkFileSizeOptimization(dashboard, result);
  }

  private checkRedundantStyles(dashboard: any, result: ValidationResult): void {
    const styleMap = new Map<string, number>();
    
    const collectStyles = (obj: any, path: string = '') => {
      if (typeof obj === 'object' && obj !== null) {
        if (obj.styles || obj.headerStyle || obj.cardStyle || obj.contentStyle) {
          const styleKey = JSON.stringify({
            styles: obj.styles,
            headerStyle: obj.headerStyle,
            cardStyle: obj.cardStyle,
            contentStyle: obj.contentStyle
          });
          styleMap.set(styleKey, (styleMap.get(styleKey) || 0) + 1);
        }
        
        for (const [key, value] of Object.entries(obj)) {
          if (typeof value === 'object') {
            collectStyles(value, `${path}.${key}`);
          }
        }
      }
    };

    collectStyles(dashboard);

    // Find redundant styles
    for (const [style, count] of styleMap.entries()) {
      if (count > 2) {
        result.optimizationSuggestions.push(
          `Redundant styles found (used ${count} times): Consider moving to theme.commonStyles`
        );
      }
    }
  }

  private checkSchemaReferences(dashboard: any, result: ValidationResult): void {
    const checkPluginConfigs = (obj: any, path: string = '') => {
      if (typeof obj === 'object' && obj !== null) {
        if (obj.config && !obj.config.$schema) {
          result.warnings.push(
            `Plugin config at ${path} missing $schema reference for validation`
          );
        }
        
        for (const [key, value] of Object.entries(obj)) {
          if (typeof value === 'object') {
            checkPluginConfigs(value, `${path}.${key}`);
          }
        }
      }
    };

    checkPluginConfigs(dashboard);
  }

  private checkPositioningEfficiency(dashboard: any, result: ValidationResult): void {
    const checkPositions = (obj: any, path: string = '') => {
      if (typeof obj === 'object' && obj !== null) {
        if (obj.position) {
          const pos = obj.position;
          if (pos.x !== undefined && pos.y !== undefined && pos.w !== undefined && pos.h !== undefined) {
            if (!pos.gridColumn && !pos.gridRow) {
              result.optimizationSuggestions.push(
                `Legacy positioning at ${path}: Consider using gridColumn/gridRow for better responsiveness`
              );
            }
          }
        }
        
        for (const [key, value] of Object.entries(obj)) {
          if (typeof value === 'object') {
            checkPositions(value, `${path}.${key}`);
          }
        }
      }
    };

    checkPositions(dashboard);
  }

  private checkThemeTokenUsage(dashboard: any, result: ValidationResult): void {
    if (!dashboard.theme?.tokens) {
      result.optimizationSuggestions.push(
        'Consider using theme.tokens for centralized color, spacing, and typography definitions'
      );
    }

    // Check for hardcoded colors that could use theme tokens
    const hardcodedColors = this.findHardcodedColors(dashboard);
    if (hardcodedColors.length > 0) {
      result.optimizationSuggestions.push(
        `Found ${hardcodedColors.length} hardcoded colors: Consider using theme tokens instead`
      );
    }
  }

  private findHardcodedColors(obj: any): string[] {
    const colors: string[] = [];
    
    const checkValue = (value: any) => {
      if (typeof value === 'string' && /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value)) {
        colors.push(value);
      } else if (typeof value === 'object' && value !== null) {
        for (const v of Object.values(value)) {
          checkValue(v);
        }
      }
    };

    checkValue(obj);
    return [...new Set(colors)];
  }

  private checkFileSizeOptimization(dashboard: any, result: ValidationResult): void {
    const sizeKB = result.fileSize / 1024;
    
    if (sizeKB > 100) {
      result.optimizationSuggestions.push(
        `Large file size (${sizeKB.toFixed(1)}KB): Consider splitting into multiple files or using references`
      );
    }

    // Check for repeated data
    const repeatedData = this.findRepeatedData(dashboard);
    if (repeatedData.length > 0) {
      result.optimizationSuggestions.push(
        `Found repeated data patterns: Consider extracting to shared data sources`
      );
    }
  }

  private findRepeatedData(obj: any): string[] {
    const dataMap = new Map<string, number>();
    const repeated: string[] = [];
    
    const checkValue = (value: any, path: string = '') => {
      if (Array.isArray(value) && value.length > 3) {
        const key = JSON.stringify(value);
        const count = (dataMap.get(key) || 0) + 1;
        dataMap.set(key, count);
        
        if (count > 1) {
          repeated.push(path);
        }
      } else if (typeof value === 'object' && value !== null) {
        for (const [k, v] of Object.entries(value)) {
          checkValue(v, `${path}.${k}`);
        }
      }
    };

    checkValue(obj);
    return repeated;
  }

  generateReport(result: ValidationResult, filePath: string): void {
    console.log('📊 Dashboard Validation Report\n');
    console.log('=' .repeat(80));
    console.log(`File: ${filePath}`);
    console.log(`Size: ${(result.fileSize / 1024).toFixed(1)}KB`);
    console.log(`Status: ${result.isValid ? '✅ Valid' : '❌ Invalid'}\n`);

    if (result.errors.length > 0) {
      console.log('❌ Errors:');
      result.errors.forEach(error => console.log(`  - ${error}`));
      console.log('');
    }

    if (result.warnings.length > 0) {
      console.log('⚠️  Warnings:');
      result.warnings.forEach(warning => console.log(`  - ${warning}`));
      console.log('');
    }

    if (result.optimizationSuggestions.length > 0) {
      console.log('💡 Optimization Suggestions:');
      result.optimizationSuggestions.forEach(suggestion => console.log(`  - ${suggestion}`));
      console.log('');
    }

    if (result.isValid && result.optimizationSuggestions.length === 0) {
      console.log('🎉 Dashboard is valid and optimized!');
    }
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  const dashboardPath = args[0] || 'public/demo-dashboard-optimized.json';
  
  if (!fs.existsSync(dashboardPath)) {
    console.error(`❌ Dashboard file not found: ${dashboardPath}`);
    process.exit(1);
  }

  try {
    const validator = new DashboardValidator();
    const result = await validator.validateDashboard(dashboardPath);
    validator.generateReport(result, dashboardPath);
    
    if (!result.isValid) {
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Validation error:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { DashboardValidator, ValidationResult };
