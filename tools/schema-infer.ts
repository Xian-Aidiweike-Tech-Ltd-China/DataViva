#!/usr/bin/env tsx

/**
 * Schema Inference Tool
 * 
 * Automatically generates data source schemas from sample JSON data.
 * 
 * Usage:
 *   yarn schema-infer sample-data.json --output schema.json
 *   yarn schema-infer --endpoint https://api.example.com/data --output schema.json
 */

import * as fs from 'fs';
import * as path from 'path';
import { DataSourceSchema } from '../src/core/schemas/DataSourceSchema';

/**
 * Infer schema from data
 */
function inferSchema(data: any): { dataSchema: DataSourceSchema; dataMapping?: any } {
  const schema = inferSchemaRecursive(data, 'root');
  const dataMapping = suggestDataMapping(data);

  return {
    dataSchema: schema,
    dataMapping: Object.keys(dataMapping).length > 0 ? dataMapping : undefined
  };
}

/**
 * Recursively infer schema structure
 */
function inferSchemaRecursive(data: any, name: string): DataSourceSchema {
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return {
        type: 'array',
        itemType: 'string'
      };
    }

    const firstItem = data[0];
    const itemType = getBasicType(firstItem);

    // Simple array of primitives
    if (itemType !== 'object') {
      return {
        type: 'array',
        itemType
      };
    }

    // Array of objects - infer structure from first item
    if (typeof firstItem === 'object' && firstItem !== null) {
      const itemFields: Record<string, 'string' | 'number' | 'boolean' | 'date' | DataSourceSchema> = {};
      
      for (const [key, val] of Object.entries(firstItem)) {
        const fieldType = getBasicType(val);
        itemFields[key] = fieldType;
      }

      return {
        type: 'array',
        itemType: 'object',
        itemFields
      };
    }

    // Array of arrays (coordinates)
    if (Array.isArray(firstItem) && firstItem.length === 2 && 
        typeof firstItem[0] === 'number' && typeof firstItem[1] === 'number') {
      return {
        type: 'array',
        itemType: 'array',
        items: {
          type: 'array',
          itemType: 'number',
          constraints: {
            minLength: 2,
            maxLength: 2
          }
        }
      };
    }

    return {
      type: 'array',
      itemType: 'string'
    };
  }

  if (typeof data === 'object' && data !== null) {
    const fields: Record<string, any> = {};
    
    for (const [key, value] of Object.entries(data)) {
      const fieldType = getBasicType(value);
      
      if (Array.isArray(value)) {
        const itemType = value.length > 0 ? getBasicType(value[0]) : 'string';
        if (itemType === 'object' && value.length > 0) {
          const itemFields: Record<string, any> = {};
          const firstItem = value[0];
          if (typeof firstItem === 'object' && firstItem !== null) {
            for (const [itemKey, itemVal] of Object.entries(firstItem)) {
              itemFields[itemKey] = getBasicType(itemVal);
            }
          }
          fields[key] = {
            type: 'array',
            itemType: 'object',
            itemFields
          };
        } else {
          fields[key] = {
            type: 'array',
            itemType
          };
        }
      } else if (typeof value === 'object' && value !== null) {
        // Nested object - recurse
        const nestedSchema = inferSchemaRecursive(value, key);
        fields[key] = nestedSchema;
      } else {
        fields[key] = {
          type: fieldType
        };
      }
    }

    return {
      type: 'object',
      fields,
      required: Object.keys(fields)
    };
  }

  // Primitive value
  return {
    type: 'object',
    fields: {
      value: {
        type: getBasicType(data)
      }
    },
    required: ['value']
  };
}

/**
 * Get basic type from value
 */
function getBasicType(value: any): 'string' | 'number' | 'boolean' | 'date' {
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (value instanceof Date) return 'date';
  return 'string';
}

/**
 * Suggest data mapping based on field names
 */
function suggestDataMapping(data: any): any {
  const mapping: any = {};

  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const fields = Object.keys(data);

    // Find xField candidates
    const xCandidates = fields.filter(f => 
      /^(time|date|timestamp|x|label|category|name)$/i.test(f)
    );
    if (xCandidates.length > 0) {
      mapping.xField = xCandidates[0];
    }

    // Find yField candidates
    const yCandidates = fields.filter(f => 
      /^(value|count|y|data|amount|quantity)$/i.test(f)
    );
    if (yCandidates.length > 0) {
      mapping.yField = yCandidates[0];
    }

    // Find nameField candidates
    const nameCandidates = fields.filter(f => 
      /^(name|label|title|category|status)$/i.test(f)
    );
    if (nameCandidates.length > 0) {
      mapping.nameField = nameCandidates[0];
    }

    // Find valueField candidates
    const valueCandidates = fields.filter(f => 
      /^(value|count|amount|quantity|number)$/i.test(f)
    );
    if (valueCandidates.length > 0) {
      mapping.valueField = valueCandidates[0];
    }

    // Check for coordinate fields
    if (fields.includes('x') && fields.includes('y')) {
      mapping.coordinateFields = ['x', 'y'];
    } else if (fields.includes('longitude') && fields.includes('latitude')) {
      mapping.coordinateFields = ['longitude', 'latitude'];
    }
  }

  return mapping;
}

/**
 * Main CLI
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log(`
Schema Inference Tool

Automatically generates data source schemas from sample JSON data.

Usage:
  yarn schema-infer <data-file> --output <schema-file>
  yarn schema-infer --endpoint <url> --output <schema-file>

Examples:
  yarn schema-infer sample-data.json --output schema.json
  yarn schema-infer --endpoint https://api.example.com/data --output schema.json

Options:
  --output, -o    Output file path for generated schema
  --endpoint, -e  Fetch sample data from API endpoint
`);
    process.exit(0);
  }

  let data: any;
  let outputFile: string | null = null;

  // Parse arguments
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--output' || args[i] === '-o') {
      outputFile = args[i + 1];
      i++;
    } else if (args[i] === '--endpoint' || args[i] === '-e') {
      const endpoint = args[i + 1];
      if (!endpoint) {
        console.error('Error: Endpoint URL required');
        process.exit(1);
      }
      // Note: In production, you'd use fetch/axios here
      console.error('Error: --endpoint not yet implemented. Please provide a JSON file.');
      process.exit(1);
    } else if (!args[i].startsWith('--')) {
      // Assume it's a file path
      const filePath = path.isAbsolute(args[i]) 
        ? args[i] 
        : path.join(process.cwd(), args[i]);

      if (!fs.existsSync(filePath)) {
        console.error(`Error: File not found: ${filePath}`);
        process.exit(1);
      }

      try {
        const content = fs.readFileSync(filePath, 'utf8');
        data = JSON.parse(content);
      } catch (error) {
        console.error(`Error: Failed to parse JSON file: ${error instanceof Error ? error.message : String(error)}`);
        process.exit(1);
      }
    }
  }

  if (!data) {
    console.error('Error: No data provided. Please specify a JSON file or use --endpoint');
    process.exit(1);
  }

  try {
    const result = inferSchema(data);

    const output = JSON.stringify(result, null, 2);

    if (outputFile) {
      fs.writeFileSync(outputFile, output);
      console.log(`✅ Schema generated: ${outputFile}`);
      if (result.dataMapping) {
        console.log(`💡 Suggested data mapping: ${JSON.stringify(result.dataMapping)}`);
      }
    } else {
      console.log(output);
    }
  } catch (error) {
    console.error(`❌ Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

