#!/usr/bin/env tsx

/**
 * Schema Template Expander
 * 
 * Generates full data source schemas from templates with parameter substitution.
 * 
 * Usage:
 *   yarn schema-template time-series --xField time --yField value --output schema.json
 *   yarn schema-template list
 *   yarn schema-template preview time-series
 */

import * as fs from 'fs';
import * as path from 'path';

interface Template {
  template: string;
  description: string;
  parameters: Record<string, {
    type: string;
    default?: any;
    description?: string;
  }>;
  schema: any;
  dataMapping?: any;
}

/**
 * Load template from file
 */
function loadTemplate(templateName: string): Template {
  const templatePath = path.join(
    process.cwd(),
    'docs',
    'json-schema',
    'templates',
    `${templateName}.json`
  );

  if (!fs.existsSync(templatePath)) {
    throw new Error(`Template '${templateName}' not found at ${templatePath}`);
  }

  const content = fs.readFileSync(templatePath, 'utf8');
  return JSON.parse(content);
}

/**
 * Replace template variables in a value
 */
function replaceVariables(value: any, params: Record<string, any>): any {
  if (typeof value === 'string') {
    // Replace {{variable}} with parameter value
    return value.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
      return params[varName] !== undefined ? String(params[varName]) : match;
    });
  }

  if (Array.isArray(value)) {
    return value.map(item => replaceVariables(item, params));
  }

  if (typeof value === 'object' && value !== null) {
    const result: any = {};
    for (const [key, val] of Object.entries(value)) {
      const newKey = replaceVariables(key, params);
      result[newKey] = replaceVariables(val, params);
    }
    return result;
  }

  return value;
}

/**
 * Expand template with parameters
 */
function expandTemplate(template: Template, params: Record<string, any>): any {
  // Merge with defaults
  const finalParams: Record<string, any> = {};
  for (const [key, paramDef] of Object.entries(template.parameters)) {
    finalParams[key] = params[key] !== undefined ? params[key] : paramDef.default;
  }

  // Replace variables in schema
  const schema = replaceVariables(template.schema, finalParams);
  const dataMapping = template.dataMapping 
    ? replaceVariables(template.dataMapping, finalParams)
    : undefined;

  return {
    dataSchema: schema,
    dataMapping
  };
}

/**
 * List available templates
 */
function listTemplates(): void {
  const templatesDir = path.join(
    process.cwd(),
    'docs',
    'json-schema',
    'templates'
  );

  if (!fs.existsSync(templatesDir)) {
    console.error('Templates directory not found');
    process.exit(1);
  }

  const files = fs.readdirSync(templatesDir)
    .filter(f => f.endsWith('.json'))
    .map(f => f.replace('.json', ''));

  console.log('\n📋 Available Templates:\n');
  for (const templateName of files) {
    try {
      const template = loadTemplate(templateName);
      console.log(`  ${templateName}`);
      console.log(`    ${template.description}`);
      console.log(`    Parameters: ${Object.keys(template.parameters).join(', ')}`);
      console.log('');
    } catch (error) {
      console.error(`  ${templateName} (error loading)`);
    }
  }
}

/**
 * Preview template
 */
function previewTemplate(templateName: string): void {
  const template = loadTemplate(templateName);
  
  console.log(`\n📄 Template: ${templateName}\n`);
  console.log(`Description: ${template.description}\n`);
  console.log('Parameters:');
  for (const [key, param] of Object.entries(template.parameters)) {
    console.log(`  ${key}: ${param.type}${param.default ? ` (default: ${JSON.stringify(param.default)})` : ''}`);
    if (param.description) {
      console.log(`    ${param.description}`);
    }
  }
  console.log('\nExample usage:');
  const exampleParams: Record<string, any> = {};
  for (const [key, param] of Object.entries(template.parameters)) {
    if (param.default !== undefined) {
      exampleParams[key] = param.default;
    }
  }
  const example = expandTemplate(template, exampleParams);
  console.log(JSON.stringify(example, null, 2));
}

/**
 * Main CLI
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log(`
Schema Template Expander

Usage:
  yarn schema-template <template-name> [options] --output <file>
  yarn schema-template list
  yarn schema-template preview <template-name>

Examples:
  yarn schema-template time-series --xField time --yField value --output schema.json
  yarn schema-template multi-series --xField dates --seriesField materials --output schema.json
  yarn schema-template list
  yarn schema-template preview time-series
`);
    process.exit(0);
  }

  const command = args[0];

  if (command === 'list') {
    listTemplates();
    return;
  }

  if (command === 'preview') {
    if (args.length < 2) {
      console.error('Error: Template name required for preview');
      process.exit(1);
    }
    previewTemplate(args[1]);
    return;
  }

  // Generate schema from template
  const templateName = command;
  const outputIndex = args.indexOf('--output');
  const outputFile = outputIndex >= 0 && args[outputIndex + 1] 
    ? args[outputIndex + 1] 
    : null;

  // Parse parameters
  const params: Record<string, any> = {};
  for (let i = 1; i < args.length; i++) {
    if (args[i].startsWith('--') && args[i] !== '--output') {
      const key = args[i].substring(2);
      const value = args[i + 1];
      if (value && !value.startsWith('--')) {
        // Try to parse as JSON, fallback to string
        try {
          params[key] = JSON.parse(value);
        } catch {
          params[key] = value;
        }
        i++;
      }
    }
  }

  try {
    const template = loadTemplate(templateName);
    const result = expandTemplate(template, params);

    if (outputFile) {
      fs.writeFileSync(outputFile, JSON.stringify(result, null, 2));
      console.log(`✅ Schema generated: ${outputFile}`);
    } else {
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (error) {
    console.error(`❌ Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

