#!/usr/bin/env tsx

/**
 * Schema Simplification Tool
 * 
 * Converts old schema format to new simplified format:
 * - Removes redundant `name` fields
 * - Replaces `properties` with `fields`
 * - Converts nested `items` to `itemType` shortcuts
 * - Uses `itemFields` for object arrays
 * 
 * Usage:
 *   yarn schema-simplify <input-file> --output <output-file>
 *   yarn schema-simplify <input-file> --in-place
 */

import * as fs from 'fs';
import * as path from 'path';

interface FieldSchema {
  name?: string;
  type: string;
  description?: string;
  required?: boolean;
  items?: FieldSchema;
  properties?: Record<string, FieldSchema>;
  itemType?: string;
  itemFields?: Record<string, any>;
  constraints?: any;
}

interface DataSourceSchema {
  type: string;
  description?: string;
  properties?: Record<string, FieldSchema>;
  fields?: Record<string, FieldSchema>;
  items?: FieldSchema;
  itemType?: string;
  itemFields?: Record<string, any>;
  required?: string[];
}

/**
 * Simplify a field schema
 */
function simplifyField(field: FieldSchema, fieldName: string): any {
  const simplified: any = {
    type: field.type
  };

  // Copy description if present
  if (field.description) {
    simplified.description = field.description;
  }

  // Copy required if present
  if (field.required !== undefined) {
    simplified.required = field.required;
  }

  // Copy constraints if present
  if (field.constraints) {
    simplified.constraints = field.constraints;
  }

  // Handle arrays
  if (field.type === 'array') {
    if (field.items) {
      // Check if it's a simple type (no nested structure)
      if (field.items.type && !field.items.properties && !field.items.items) {
        // Simple array - use itemType
        simplified.itemType = field.items.type;
        if (field.items.constraints) {
          simplified.constraints = { ...simplified.constraints, ...field.items.constraints };
        }
      } else if (field.items.type === 'object' && field.items.properties) {
        // Object array - use itemFields
        simplified.itemType = 'object';
        const itemFields: Record<string, any> = {};
        for (const [propName, propSchema] of Object.entries(field.items.properties)) {
          if (propSchema.type === 'array' && propSchema.items) {
            // Nested array in object
            if (propSchema.items.type && !propSchema.items.properties) {
              itemFields[propName] = {
                type: 'array',
                itemType: propSchema.items.type
              };
            } else {
              itemFields[propName] = simplifyField(propSchema, propName);
            }
          } else {
            // Simple field - just use type string
            itemFields[propName] = propSchema.type;
          }
        }
        simplified.itemFields = itemFields;
      } else {
        // Complex nested structure - keep items but simplify
        simplified.items = simplifyField(field.items, 'item');
      }
    }
  } else if (field.type === 'object' && field.properties) {
    // Object with properties - convert to fields format
    const fields: Record<string, any> = {};
    for (const [propName, propSchema] of Object.entries(field.properties)) {
      fields[propName] = simplifyField(propSchema, propName);
    }
    simplified.fields = fields;
  }

  return simplified;
}

/**
 * Simplify a data source schema
 */
function simplifySchema(schema: DataSourceSchema): any {
  const simplified: any = {
    type: schema.type
  };

  if (schema.description) {
    simplified.description = schema.description;
  }

  if (schema.required) {
    simplified.required = schema.required;
  }

  // Convert properties to fields
  const properties = schema.properties || schema.fields;
  if (properties) {
    const fields: Record<string, any> = {};
    for (const [fieldName, fieldSchema] of Object.entries(properties)) {
      fields[fieldName] = simplifyField(fieldSchema, fieldName);
    }
    simplified.fields = fields;
  }

  // Handle array root schema
  if (schema.type === 'array' && schema.items) {
    if (schema.items.type && !schema.items.properties && !schema.items.items) {
      // Simple array - use itemType
      simplified.itemType = schema.items.type;
    } else if (schema.items.type === 'object' && schema.items.properties) {
      // Object array - use itemFields
      simplified.itemType = 'object';
      const itemFields: Record<string, any> = {};
      for (const [propName, propSchema] of Object.entries(schema.items.properties)) {
        itemFields[propName] = propSchema.type;
      }
      simplified.itemFields = itemFields;
    } else {
      // Complex - keep items but simplify
      simplified.items = simplifyField(schema.items, 'item');
    }
  }

  return simplified;
}

/**
 * Simplify a data source configuration
 */
function simplifyDataSource(dataSource: any): any {
  const simplified = { ...dataSource };

  if (dataSource.dataSchema) {
    simplified.dataSchema = simplifySchema(dataSource.dataSchema);
  }

  return simplified;
}

/**
 * Main function
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log(`
Schema Simplification Tool

Converts old schema format to new simplified format:
- Removes redundant name fields
- Replaces properties with fields
- Converts nested items to itemType shortcuts
- Uses itemFields for object arrays

Usage:
  yarn schema-simplify <input-file> --output <output-file>
  yarn schema-simplify <input-file> --in-place

Examples:
  yarn schema-simplify dataSources.json --output dataSources-simplified.json
  yarn schema-simplify dataSources.json --in-place
`);
    process.exit(0);
  }

  const inputFile = args[0];
  const inPlace = args.includes('--in-place');
  const outputIndex = args.indexOf('--output');
  const outputFile = outputIndex >= 0 && args[outputIndex + 1] 
    ? args[outputIndex + 1] 
    : null;

  if (!inPlace && !outputFile) {
    console.error('Error: Either --output or --in-place must be specified');
    process.exit(1);
  }

  const inputPath = path.isAbsolute(inputFile) 
    ? inputFile 
    : path.join(process.cwd(), inputFile);

  if (!fs.existsSync(inputPath)) {
    console.error(`Error: File not found: ${inputPath}`);
    process.exit(1);
  }

  try {
    const content = fs.readFileSync(inputPath, 'utf8');
    const data = JSON.parse(content);

    // Handle different input formats
    let simplified: any;
    if (Array.isArray(data)) {
      simplified = data.map(item => simplifyDataSource(item));
    } else if (typeof data === 'object' && data !== null) {
      if (data.dataSchema) {
        // Single data source
        simplified = simplifyDataSource(data);
      } else {
        // Object with multiple data sources
        simplified = {};
        for (const [key, value] of Object.entries(data)) {
          simplified[key] = simplifyDataSource(value as any);
        }
      }
    } else {
      console.error('Error: Invalid JSON structure');
      process.exit(1);
    }

    const output = JSON.stringify(simplified, null, 2);
    const finalOutputPath = inPlace ? inputPath : outputFile!;

    fs.writeFileSync(finalOutputPath, output);
    console.log(`✅ Schema simplified: ${finalOutputPath}`);
    
    // Show statistics
    const originalSize = fs.statSync(inputPath).size;
    const newSize = fs.statSync(finalOutputPath).size;
    const reduction = ((originalSize - newSize) / originalSize * 100).toFixed(1);
    console.log(`📊 Size: ${originalSize} → ${newSize} bytes (${reduction}% reduction)`);
  } catch (error) {
    console.error(`❌ Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

