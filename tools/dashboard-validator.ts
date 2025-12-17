#!/usr/bin/env tsx

/**
 * Dashboard Configuration Validator
 * 
 * This tool validates dashboard JSON files against the comprehensive schema
 * to ensure they conform to the expected structure and catch configuration errors.
 * 
 * Usage:
 *   npm run validate-dashboard
 *   npx tsx tools/dashboard-validator.ts [dashboard-file] [schema-path]
 * 
 * Environment Variables:
 *   DASHBOARD_SCHEMA_PATH - Path to dashboard schema file (default: public/dashboard-schema.json)
 *                           Can be absolute or relative to project root
 * 
 * Examples:
 *   # Use default schema path
 *   npx tsx tools/dashboard-validator.ts public/demo-dashboard.json
 * 
 *   # Use custom schema path via argument
 *   npx tsx tools/dashboard-validator.ts public/demo-dashboard.json public/custom-schema.json
 * 
 *   # Use custom schema path via environment variable
 *   DASHBOARD_SCHEMA_PATH=public/custom-schema.json npx tsx tools/dashboard-validator.ts public/demo-dashboard.json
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
  private schemaBasePath: string = '';

  constructor() {
    // Configure AJV to support external schema references
    this.ajv = new Ajv({ 
      allErrors: true, 
      verbose: true
    });
    addFormats(this.ajv);
    this.loadSchema();
  }

  /**
   * Convert an AJV error object into a more human‑friendly message.
   */
  private formatAjvError(error: any): string {
    const path = error.instancePath || 'root';
    const location = path === '' ? 'root' : path;

    switch (error.keyword) {
      case 'additionalProperties': {
        const prop = error.params?.additionalProperty;
        if (prop) {
          return `${location}: property "${prop}" is not allowed by the schema (remove it or add it to the schema definition).`;
        }
        return `${location}: contains properties that are not allowed by the schema.`;
      }
      case 'required': {
        const missing = error.params?.missingProperty;
        if (missing) {
          return `${location}: missing required property "${missing}".`;
        }
        return `${location}: missing required property.`;
      }
      case 'type': {
        const expected = error.params?.type;
        if (expected) {
          return `${location}: invalid type, expected "${expected}".`;
        }
        return `${location}: invalid type.`;
      }
      case 'enum': {
        const allowed = error.params?.allowedValues;
        if (Array.isArray(allowed)) {
          return `${location}: value must be one of ${JSON.stringify(allowed)}.`;
        }
        return `${location}: value is not in the allowed set.`;
      }
      case 'pattern': {
        const pattern = error.params?.pattern;
        if (pattern) {
          return `${location}: value does not match required pattern ${pattern}.`;
        }
        return `${location}: value does not match required pattern.`;
      }
      default: {
        return `${location}: ${error.message || 'validation error'}`;
      }
    }
  }


  /**
   * Recursively load all $ref references in a schema (synchronous version)
   */
  private loadSchemaReferencesSync(schema: any, baseDir: string): void {
    if (typeof schema !== 'object' || schema === null) {
      return;
    }

    // Check for $ref that points to external files
    if (schema.$ref && typeof schema.$ref === 'string' && !schema.$ref.startsWith('#')) {
      // External reference (not internal #/definitions reference)
      const originalBasePath = this.schemaBasePath;
      this.schemaBasePath = baseDir;
      try {
        const externalSchema = this.loadExternalSchemaSync(schema.$ref);
        // Add the external schema to AJV so it can be referenced
        const schemaId = schema.$ref;
        this.ajv.addSchema(externalSchema, schemaId);
      } catch (err) {
        console.warn(`Warning: Could not load external schema ${schema.$ref}:`, err);
      } finally {
        this.schemaBasePath = originalBasePath;
      }
    }

    // Recursively process all properties
    for (const key in schema) {
      if (Array.isArray(schema[key])) {
        for (const item of schema[key]) {
          this.loadSchemaReferencesSync(item, baseDir);
        }
      } else if (typeof schema[key] === 'object') {
        this.loadSchemaReferencesSync(schema[key], baseDir);
      }
    }
  }

  /**
   * Load external schema files referenced via $ref (synchronous version)
   */
  private loadExternalSchemaSync(uri: string): object {
    try {
      // Resolve relative paths
      let schemaPath: string;
      if (path.isAbsolute(uri)) {
        schemaPath = uri;
      } else if (uri.startsWith('http://') || uri.startsWith('https://')) {
        // For HTTP/HTTPS URLs, you would need to fetch them
        throw new Error(`HTTP/HTTPS schema URLs are not supported: ${uri}`);
      } else {
        // Relative to schema base path or current working directory
        schemaPath = this.schemaBasePath 
          ? path.resolve(this.schemaBasePath, uri)
          : path.resolve(process.cwd(), uri);
      }

      if (!fs.existsSync(schemaPath)) {
        throw new Error(`Schema file not found: ${schemaPath}`);
      }

      const schemaContent = fs.readFileSync(schemaPath, 'utf8');
      const schema = JSON.parse(schemaContent);
      
      // Recursively load any external references in this schema
      this.loadSchemaReferencesSync(schema, path.dirname(schemaPath));
      
      return schema;
    } catch (error) {
      throw new Error(`Failed to load external schema ${uri}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load schema files from a manifest (similar to split dashboard files)
   */
  private loadSchemaFromManifest(manifestPath: string): any {
    try {
      const manifestContent = fs.readFileSync(manifestPath, 'utf8');
      const manifest = JSON.parse(manifestContent);

      if (manifest.mode !== 'split' || !manifest.files) {
        throw new Error('Manifest must have mode: "split" and a "files" property');
      }

      const baseDir = path.dirname(manifestPath);
      const combinedSchema: any = {
        $schema: manifest.$schema || 'http://json-schema.org/draft-07/schema#',
        title: manifest.title,
        description: manifest.description,
        type: 'object',
        definitions: {},
        properties: {},
        required: manifest.required || []
      };

      // Load and merge schema files
      if (manifest.files.definitions) {
        const defsPath = path.resolve(baseDir, manifest.files.definitions);
        const defsContent = fs.readFileSync(defsPath, 'utf8');
        const defs = JSON.parse(defsContent);
        Object.assign(combinedSchema.definitions, defs.definitions || defs);
      }

      if (manifest.files.properties) {
        const propsPath = path.resolve(baseDir, manifest.files.properties);
        const propsContent = fs.readFileSync(propsPath, 'utf8');
        const props = JSON.parse(propsContent);
        Object.assign(combinedSchema.properties, props.properties || props);
      }

      // Load additional schema parts if specified
      if (manifest.files.additional) {
        const additionalFiles = Array.isArray(manifest.files.additional) 
          ? manifest.files.additional 
          : [manifest.files.additional];
        
        for (const file of additionalFiles) {
          const filePath = path.resolve(baseDir, file);
          const fileContent = fs.readFileSync(filePath, 'utf8');
          const fileSchema = JSON.parse(fileContent);
          
          // Merge definitions
          if (fileSchema.definitions) {
            Object.assign(combinedSchema.definitions, fileSchema.definitions);
          }
          
          // Merge properties
          if (fileSchema.properties) {
            Object.assign(combinedSchema.properties, fileSchema.properties);
          }
        }
      }

      return combinedSchema;
    } catch (error) {
      throw new Error(`Failed to load schema from manifest: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private loadSchema(): void {
    try {
      // Schema path can be configured via environment variable DASHBOARD_SCHEMA_PATH
      // Default: public/dashboard-schema.json
      const schemaPathEnv = process.env.DASHBOARD_SCHEMA_PATH;
      const schemaPath = schemaPathEnv 
        ? path.isAbsolute(schemaPathEnv) 
          ? schemaPathEnv 
          : path.join(process.cwd(), schemaPathEnv)
        : path.join(process.cwd(), 'public', 'dashboard-schema.json');
      
      if (!fs.existsSync(schemaPath)) {
        throw new Error(`Schema file not found: ${schemaPath}`);
      }

      // Check if it's a manifest file (for split schemas)
      const schemaContent = fs.readFileSync(schemaPath, 'utf8');
      const parsed = JSON.parse(schemaContent);
      
      if (parsed.mode === 'split' && parsed.files) {
        // Load from manifest
        this.schema = this.loadSchemaFromManifest(schemaPath);
        this.schemaBasePath = path.dirname(schemaPath);
      } else {
        // Load single schema file
        this.schema = parsed;
        this.schemaBasePath = path.dirname(schemaPath);
      }

      // Pre-load all external references synchronously
      this.loadSchemaReferencesSync(this.schema, this.schemaBasePath);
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
        result.errors =
          validate.errors?.map((error) => this.formatAjvError(error)) ||
          ['Unknown validation error'];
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
  const dashboardPath = args[0] || 'public/demo-dashboard.json';
  
  // Schema path can be provided as second argument or via environment variable
  if (args[1]) {
    process.env.DASHBOARD_SCHEMA_PATH = args[1];
  }
  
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
