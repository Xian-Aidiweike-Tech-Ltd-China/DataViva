#!/usr/bin/env tsx

/**
 * Plugin Creator - Command Line Version
 * 
 * Creates a new plugin with the specified configuration.
 * This script generates all necessary files following the plugin architecture:
 * - Uses metadata.ts as the single source of truth
 * - Generates plugin-list.ts that imports from metadata.ts
 * - Supports all plugin types: presentation, data-source, data-preparation, utility, theme, extension
 * - Follows the three-layer architecture (Core, Presentation, Data Source)
 * 
 * Usage:
 *   yarn create-plugin --name my-plugin --type presentation --plugin-type chart
 * 
 * @see docs/plugin-development/README.md for more information
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

/**
 * Plugin configuration interface
 */
interface PluginConfig {
  name: string;
  type: 'presentation' | 'data-source' | 'data-preparation' | 'utility' | 'theme' | 'extension';
  pluginType: 'chart' | 'map' | 'table' | 'kpi' | 'ai-insight' | 'vr-scene' | 'control' | 'navigation' | 'custom' | string;
  description: string;
  author: string;
  version: string;
  hasVueComponent: boolean;
  hasUtils: boolean;
  hasTypes: boolean;
  hasSchema: boolean;
}

/**
 * Plugin Creator Class
 * 
 * Handles the creation of new plugins following the established architecture.
 * Ensures all generated code follows the three-layer architecture and uses
 * metadata.ts as the single source of truth.
 */
class PluginCreator {
  private config: PluginConfig;
  private pluginDir: string;
  private templateDir: string;

  /**
   * Creates a new PluginCreator instance
   * @param config - Plugin configuration
   */
  constructor(config: PluginConfig) {
    this.config = config;
    
    // Determine plugin type directory
    let pluginTypeDir: string;
    if (config.type === 'data-source') {
      pluginTypeDir = 'data-source';
    } else if (config.type === 'data-preparation') {
      pluginTypeDir = 'data-preparation';
    } else if (config.type === 'utility') {
      pluginTypeDir = 'utility';
    } else if (config.type === 'theme') {
      pluginTypeDir = 'theme';
    } else if (config.type === 'extension') {
      pluginTypeDir = 'extension';
    } else {
      // Default to presentation (also handles 'visualization' for backward compatibility)
      pluginTypeDir = 'presentation';
    }
    
    this.pluginDir = path.join(process.cwd(), 'src', 'plugins', pluginTypeDir, `${config.name}-plugin`);
    this.templateDir = path.join(process.cwd(), 'src', 'plugins', 'templates');
  }

  /**
   * Creates a new plugin with all necessary files
   * 
   * This method orchestrates the entire plugin creation process:
   * 1. Creates plugin directory
   * 2. Copies template files
   * 3. Updates all configuration files
   * 4. Creates optional directories (components, utils, types, schemas)
   * 5. Creates test files
   * 6. Installs dependencies
   * 
   * @throws Error if plugin creation fails
   */
  async create(): Promise<void> {
    console.log(`🚀 Creating ${this.config.type} plugin: ${this.config.name}`);
    
    try {
      // Create plugin directory
      this.createDirectory();
      
      // Copy template files
      await this.copyTemplateFiles();
      
      // Update package.json
      this.updatePackageJson();
      
      // Update metadata.ts (create or update)
      this.updateMetadataFile();
      
      // Update main plugin file
      this.updateMainPluginFile();
      
      // Update plugin-list.ts
      this.updatePluginList();
      
      // Create additional files based on options
      if (this.config.hasVueComponent) {
        this.createVueComponent();
      }
      
      if (this.config.hasUtils) {
        this.createUtils();
      }
      
      if (this.config.hasTypes) {
        this.createTypes();
      }
      
      if (this.config.hasSchema) {
        this.createSchema();
      }
      
      // Create tests
      this.createTests();
      
      // Install dependencies
      this.installDependencies();
      
      console.log(`✅ Plugin created successfully at: ${this.pluginDir}`);
      console.log(`📝 Next steps:`);
      console.log(`   1. cd ${this.pluginDir}`);
      console.log(`   2. yarn dev`);
      console.log(`   3. Start developing your plugin!`);
      console.log(`\n💡 Your plugin will be automatically discovered - no manual registration needed!`);
      
    } catch (error) {
      console.error('❌ Error creating plugin:', error);
      process.exit(1);
    }
  }

  /**
   * Creates the plugin directory
   * @throws Error if directory already exists
   */
  private createDirectory(): void {
    if (fs.existsSync(this.pluginDir)) {
      throw new Error(`Plugin directory already exists: ${this.pluginDir}`);
    }
    fs.mkdirSync(this.pluginDir, { recursive: true });
    console.log(`📁 Created directory: ${this.pluginDir}`);
  }

  /**
   * Copies template files based on plugin type
   * @throws Error if template not found
   */
  private async copyTemplateFiles(): Promise<void> {
    let templateName: string;
    if (this.config.type === 'data-source') {
      templateName = 'data-source-plugin-template';
    } else if (this.config.type === 'data-preparation') {
      templateName = 'data-preparation-plugin-template';
    } else if (this.config.type === 'utility') {
      templateName = 'utility-plugin-template';
    } else if (this.config.type === 'theme') {
      templateName = 'theme-plugin-template';
    } else if (this.config.type === 'extension') {
      templateName = 'extension-plugin-template';
    } else {
      // Default to presentation (also handles 'visualization' for backward compatibility)
      templateName = 'presentation-plugin-template';
    }
    
    const templatePath = path.join(this.templateDir, templateName);
    
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found: ${templatePath}\n   Available templates: ${fs.readdirSync(this.templateDir).filter(f => f.includes('template')).join(', ')}`);
    }

    // Copy all files from template
    this.copyDirectory(templatePath, this.pluginDir);
    console.log(`📋 Copied template files from: ${templateName}`);
  }

  /**
   * Recursively copies a directory and all its contents
   * @param src - Source directory path
   * @param dest - Destination directory path
   */
  private copyDirectory(src: string, dest: string): void {
    const entries = fs.readdirSync(src, { withFileTypes: true });
    
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      
      if (entry.isDirectory()) {
        fs.mkdirSync(destPath, { recursive: true });
        this.copyDirectory(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  /**
   * Updates package.json with plugin-specific information
   * Removes dataviva dependency as it's a local project
   */
  private updatePackageJson(): void {
    const packageJsonPath = path.join(this.pluginDir, 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    
    packageJson.name = `${this.config.name}-plugin`;
    packageJson.description = this.config.description;
    packageJson.author = this.config.author;
    packageJson.version = this.config.version;
    
    // Remove the dataviva dependency since it's a local project
    if (packageJson.dependencies && packageJson.dependencies['dataviva']) {
      delete packageJson.dependencies['dataviva'];
    }
    
    fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
    console.log(`📦 Updated package.json`);
  }

  /**
   * Creates or updates metadata.ts file
   * This file serves as the single source of truth for plugin metadata
   * and is imported by both the plugin class and plugin-list.ts
   */
  private updateMetadataFile(): void {
    const metadataFilePath = path.join(this.pluginDir, 'src', 'metadata.ts');
    if (!fs.existsSync(metadataFilePath)) {
      // Create metadata.ts if it doesn't exist
      const className = this.toPascalCase(this.config.name);
      const schemaName = `${className}Schema`;
      const hasSchema = this.config.hasSchema;
      
      const metadataContent = `/**
 * ${this.toTitleCase(this.config.name)} Plugin Metadata
 * 
 * This file contains the plugin metadata - the single source of truth.
 * It's imported by both the plugin class and plugin-list.ts to avoid duplication.
 */

import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
${hasSchema ? `import { ${schemaName} } from './schemas';` : ''}

export const PLUGIN_METADATA: PluginMetadata = {
  id: '${this.config.name}',
  name: '${this.toTitleCase(this.config.name)}',
  version: '${this.config.version}',
  type: '${this.config.pluginType}' as PluginType,
  description: '${this.config.description.replace(/'/g, "\\'")}',
  author: '${this.config.author.replace(/'/g, "\\'")}',
  capabilities: ['render', 'update', 'resize'],
  category: '${this.config.type === 'data-source' ? 'data-source' : 'presentation'}',
  ${hasSchema ? `configSchema: ${schemaName}` : `configSchema: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      data: { type: 'array' }
    }
  }`}
};
`;
      fs.writeFileSync(metadataFilePath, metadataContent);
      console.log(`📋 Created metadata.ts`);
    } else {
      // Update existing metadata.ts
      let content = fs.readFileSync(metadataFilePath, 'utf8');
      content = content.replace(/my-visualization-plugin/g, this.config.name);
      content = content.replace(/my-plugin/g, this.config.name);
      content = content.replace(/My Visualization Plugin/g, this.toTitleCase(this.config.name));
      content = content.replace(/My Plugin/g, this.toTitleCase(this.config.name));
      content = content.replace(/Plugin description/g, this.config.description);
      content = content.replace(/A template.*plugin/g, this.config.description);
      content = content.replace(/Your Name/g, this.config.author);
      content = content.replace(/0\.1\.0/g, this.config.version);
      content = content.replace(/1\.0\.0/g, this.config.version);
      
      if (this.config.pluginType !== 'custom') {
        content = content.replace(/type: 'chart'/g, `type: '${this.config.pluginType}'`);
      }
      
      content = content.replace(/category: 'presentation'/g, `category: '${this.config.type === 'data-source' ? 'data-source' : 'presentation'}'`);
      content = content.replace(/category: 'visualization'/g, `category: '${this.config.type === 'data-source' ? 'data-source' : 'presentation'}'`);
      
      fs.writeFileSync(metadataFilePath, content);
      console.log(`📋 Updated metadata.ts`);
    }
  }

  /**
   * Updates the main plugin file (src/index.ts)
   * Replaces all template placeholders with actual plugin information
   * Ensures the plugin uses metadata.ts as the single source of truth
   */
  private updateMainPluginFile(): void {
    const pluginFilePath = path.join(this.pluginDir, 'src', 'index.ts');
    let content = fs.readFileSync(pluginFilePath, 'utf8');
    
    // Replace placeholders
    content = content.replace(/MyPlugin/g, this.toPascalCase(this.config.name));
    content = content.replace(/MyPresentationPlugin/g, this.toPascalCase(this.config.name));
    content = content.replace(/MyDataSourcePlugin/g, this.toPascalCase(this.config.name));
    content = content.replace(/my-plugin/g, this.config.name);
    content = content.replace(/my-visualization-plugin/g, this.config.name);
    content = content.replace(/my-data-source-plugin/g, this.config.name);
    content = content.replace(/My Plugin/g, this.toTitleCase(this.config.name));
    content = content.replace(/My Visualization Plugin/g, this.toTitleCase(this.config.name));
    content = content.replace(/Plugin description/g, this.config.description);
    content = content.replace(/Your Name/g, this.config.author);
    content = content.replace(/1\.0\.0/g, this.config.version);
    content = content.replace(/0\.1\.0/g, this.config.version);
    
    // Update plugin type
    if (this.config.pluginType !== 'custom') {
      content = content.replace(/type: 'chart'/g, `type: '${this.config.pluginType}'`);
    }
    
    // Update category
    content = content.replace(/category: 'visualization'/g, `category: '${this.config.type === 'data-source' ? 'data-source' : 'presentation'}'`);
    content = content.replace(/category: 'presentation'/g, `category: '${this.config.type === 'data-source' ? 'data-source' : 'presentation'}'`);
    
    // Update to use metadata.ts if not already
    if (!content.includes('PLUGIN_METADATA') && !content.includes('from \'./metadata\'')) {
      // Replace metadata definition with import
      const metadataImport = `import { PLUGIN_METADATA } from './metadata';\n`;
      const classMatch = content.match(/export default class \w+/);
      if (classMatch) {
        // Find where imports end and add metadata import
        const importEnd = content.lastIndexOf('import');
        const importLineEnd = content.indexOf('\n', importEnd);
        if (importLineEnd > 0) {
          content = content.slice(0, importLineEnd + 1) + metadataImport + content.slice(importLineEnd + 1);
        }
      }
      
      // Replace metadata object with reference
      content = content.replace(/readonly metadata: PluginMetadata = \{[\s\S]*?\};/g, 'readonly metadata = PLUGIN_METADATA;');
    }
    
    fs.writeFileSync(pluginFilePath, content);
    console.log(`🔧 Updated main plugin file`);
  }

  /**
   * Creates a Vue component file and index.ts export
   * Only called if hasVueComponent is true
   */
  private createVueComponent(): void {
    const componentsDir = path.join(this.pluginDir, 'src', 'components');
    fs.mkdirSync(componentsDir, { recursive: true });
    
    const componentName = this.toPascalCase(this.config.name);
    const componentContent = `<template>
  <div class="${this.config.name}-component">
    <h3>{{ config.title || '${this.toTitleCase(this.config.name)}' }}</h3>
    <div class="content">
      <!-- Your component content here -->
      <p>Data points: {{ data?.length || 0 }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineProps, defineEmits } from 'vue';

const props = defineProps<{
  config: any;
  data: any;
}>();

const emit = defineEmits<{
  event: [data: any];
}>();

// Component logic here
</script>

<style scoped>
.${this.config.name}-component {
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  background: white;
}

.content {
  margin-top: 1rem;
}
</style>`;

    fs.writeFileSync(path.join(componentsDir, `${componentName}.vue`), componentContent);
    
    // Create index.ts for components
    const indexContent = `export { default as ${componentName} } from './${componentName}.vue';
`;
    fs.writeFileSync(path.join(componentsDir, 'index.ts'), indexContent);
    
    console.log(`🎨 Created Vue component: ${componentName}.vue`);
  }

  /**
   * Creates utility functions directory and index.ts
   * Only called if hasUtils is true
   */
  private createUtils(): void {
    const utilsDir = path.join(this.pluginDir, 'src', 'utils');
    fs.mkdirSync(utilsDir, { recursive: true });
    
    const utilsContent = `// Utility functions for ${this.config.name} plugin

export function formatData(data: any): any {
  // Add your data formatting logic here
  return data;
}

export function validateConfig(config: any): boolean {
  // Add your config validation logic here
  return true;
}

export function processData(data: any): any {
  // Add your data processing logic here
  return data;
}
`;

    fs.writeFileSync(path.join(utilsDir, 'index.ts'), utilsContent);
    console.log(`🛠️ Created utils directory and functions`);
  }

  /**
   * Creates TypeScript types directory and index.ts
   * Only called if hasTypes is true
   */
  private createTypes(): void {
    const typesDir = path.join(this.pluginDir, 'src', 'types');
    fs.mkdirSync(typesDir, { recursive: true });
    
    const typesContent = `// Type definitions for ${this.config.name} plugin

export interface ${this.toPascalCase(this.config.name)}Config {
  title?: string;
  data?: any[];
  styles?: {
    backgroundColor?: string;
    color?: string;
    fontSize?: string;
  };
}

export interface ${this.toPascalCase(this.config.name)}Data {
  id: string;
  value: number;
  label: string;
  timestamp?: number;
}

export interface ${this.toPascalCase(this.config.name)}Options {
  width?: number;
  height?: number;
  theme?: string;
}
`;

    fs.writeFileSync(path.join(typesDir, 'index.ts'), typesContent);
    console.log(`📝 Created types directory and definitions`);
  }

  /**
   * Creates JSON schema directory and validation functions
   * Only called if hasSchema is true
   */
  private createSchema(): void {
    const schemasDir = path.join(this.pluginDir, 'src', 'schemas');
    fs.mkdirSync(schemasDir, { recursive: true });
    
    const schemaContent = `// JSON Schema for ${this.config.name} plugin

export const ${this.toPascalCase(this.config.name)}Schema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Plugin title',
      default: '${this.toTitleCase(this.config.name)}'
    },
    data: {
      type: 'array',
      description: 'Data to display',
      items: {
        type: 'object',
        additionalProperties: true
      }
    },
    styles: {
      type: 'object',
      properties: {
        backgroundColor: { type: 'string' },
        color: { type: 'string' },
        fontSize: { type: 'string' }
      }
    }
  },
  required: ['data'],
  additionalProperties: false
};

export function validate${this.toPascalCase(this.config.name)}Config(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!config.data || !Array.isArray(config.data)) {
    errors.push('Data must be an array');
  }
  
  if (config.title && typeof config.title !== 'string') {
    errors.push('Title must be a string');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}
`;

    fs.writeFileSync(path.join(schemasDir, 'index.ts'), schemaContent);
    console.log(`📋 Created schema directory and validation`);
  }

  /**
   * Creates test files directory and index.test.ts
   * Tests are created for all plugins regardless of hasTests flag
   */
  private createTests(): void {
    const testsDir = path.join(this.pluginDir, 'tests');
    fs.mkdirSync(testsDir, { recursive: true });
    
    const testContent = `import ${this.toPascalCase(this.config.name)} from '../src/index';

describe('${this.toPascalCase(this.config.name)}', () => {
  let plugin: ${this.toPascalCase(this.config.name)};

  beforeEach(() => {
    plugin = new ${this.toPascalCase(this.config.name)}();
  });

  it('should initialize correctly', async () => {
    await plugin.initialize({ title: 'Test' });
    expect(plugin.getConfig().title).toBe('Test');
  });

  it('should render without errors', async () => {
    const container = document.createElement('div');
    await plugin.render(container, []);
    expect(container.children.length).toBeGreaterThan(0);
  });

  it('should update correctly', async () => {
    const container = document.createElement('div');
    await plugin.render(container, []);
    
    await plugin.update([{ id: '1', value: 100 }]);
    expect(plugin.getData()).toBeDefined();
  });

  it('should destroy correctly', async () => {
    const container = document.createElement('div');
    await plugin.render(container, []);
    await plugin.destroy();
    
    expect(plugin.getData()).toBeUndefined();
  });
});
`;

    fs.writeFileSync(path.join(testsDir, 'index.test.ts'), testContent);
    console.log(`🧪 Created test file`);
  }

  /**
   * Creates or updates plugin-list.ts file
   * This file uses metadata.ts as the single source of truth
   * Only plugin-list specific fields (importPath, icon, tags) are defined here
   */
  private updatePluginList(): void {
    const pluginListPath = path.join(this.pluginDir, 'plugin-list.ts');
    if (!fs.existsSync(pluginListPath)) {
      // Create plugin-list.ts if it doesn't exist
      const className = this.toPascalCase(this.config.name);
      const content = `/**
 * ${this.toTitleCase(this.config.name)} Plugin List Configuration
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 * 
 * No plugin instantiation needed - metadata is imported statically!
 */

import ${className} from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields (id, name, version, type, description, author, capabilities, category, configSchema)
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'presentation',
  // Plugin-list specific fields only
  importPath: './src/index',
  icon: '📊',
  tags: ['${this.config.pluginType}']
};

export const pluginClass = ${className};

export default { pluginList, pluginClass };
`;
      fs.writeFileSync(pluginListPath, content);
      console.log(`📌 Created plugin-list.ts`);
    } else {
      // Update existing plugin-list.ts to use metadata.ts
      let content = fs.readFileSync(pluginListPath, 'utf8');
      const className = this.toPascalCase(this.config.name);
      
      // Check if already using metadata.ts
      if (!content.includes('PLUGIN_METADATA') || !content.includes('from \'./src/metadata\'')) {
        // Replace with new format
        const newContent = `/**
 * ${this.toTitleCase(this.config.name)} Plugin List Configuration
 * 
 * This file uses metadata from metadata.ts as the single source of truth.
 * Only plugin-list specific fields (importPath, icon, tags) are defined here.
 * 
 * No plugin instantiation needed - metadata is imported statically!
 */

import ${className} from './src/index';
import { PLUGIN_METADATA } from './src/metadata';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  // Spread all metadata fields (id, name, version, type, description, author, capabilities, category, configSchema)
  ...PLUGIN_METADATA,
  // Ensure category is defined (required by PluginListConfig)
  category: PLUGIN_METADATA.category || 'presentation',
  // Plugin-list specific fields only
  importPath: './src/index',
  icon: '📊',
  tags: ['${this.config.pluginType}']
};

export const pluginClass = ${className};

export default { pluginList, pluginClass };
`;
        fs.writeFileSync(pluginListPath, newContent);
        console.log(`📌 Updated plugin-list.ts to use metadata.ts`);
      } else {
        // Just update placeholders
        content = content.replace(/MyPresentationPlugin/g, className);
        content = content.replace(/MyPlugin/g, className);
        content = content.replace(/my-visualization-plugin/g, this.config.name);
        content = content.replace(/my-plugin/g, this.config.name);
        content = content.replace(/My Visualization Plugin/g, this.toTitleCase(this.config.name));
        content = content.replace(/My Plugin/g, this.toTitleCase(this.config.name));
        fs.writeFileSync(pluginListPath, content);
        console.log(`📌 Updated plugin-list.ts`);
      }
    }
  }

  /**
   * Installs plugin dependencies using yarn 4
   * @see User rules: Always use yarn 4
   */
  private installDependencies(): void {
    try {
      const originalCwd = process.cwd();
      process.chdir(this.pluginDir);
      
      // Use yarn 4 as per project rules
      execSync('yarn install', { stdio: 'inherit' });
      console.log(`📦 Installed dependencies`);
      
      process.chdir(originalCwd);
    } catch (error) {
      console.warn('⚠️ Failed to install dependencies. Please run "yarn install" manually.');
      process.chdir(process.cwd()); // Ensure we're back in the original directory
    }
  }

  /**
   * Converts a kebab-case string to PascalCase
   * @param str - String in kebab-case (e.g., 'my-plugin')
   * @returns String in PascalCase (e.g., 'MyPlugin')
   */
  private toPascalCase(str: string): string {
    return str.replace(/(^|-)([a-z])/g, (_, __, letter) => letter.toUpperCase());
  }

  /**
   * Converts a kebab-case string to Title Case
   * @param str - String in kebab-case (e.g., 'my-plugin')
   * @returns String in Title Case (e.g., 'My Plugin')
   */
  private toTitleCase(str: string): string {
    return str
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
}

/**
 * CLI Interface
 * Parses command-line arguments and creates a plugin
 */
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
🚀 Plugin Creator

Usage: npm run create-plugin [options]

Options:
  --name <name>              Plugin name (required, lowercase with hyphens)
  --type <type>              Plugin type: presentation, data-source, data-preparation, utility, theme, extension (default: presentation)
  --plugin-type <type>       Plugin subtype: chart, map, table, kpi, ai-insight, vr-scene, control, navigation, custom (default: chart)
  --description <desc>       Plugin description (default: "A plugin")
  --author <author>          Plugin author (default: "Your Name")
  --version <version>        Plugin version (default: "0.1.0")
  --vue-component           Include Vue component
  --utils                   Include utility functions
  --types                   Include TypeScript types
  --schema                  Include JSON schema
  --help, -h                Show this help

Examples:
  yarn create-plugin --name my-chart --type presentation --plugin-type chart --vue-component --utils --types --schema
  yarn create-plugin --name api-source --type data-source --description "API data source plugin"
  yarn create-plugin --name my-utility --type utility --utils --types
`);
    process.exit(0);
  }

  // Parse arguments
  const config: PluginConfig = {
    name: '',
    type: 'presentation', // Default to presentation (was 'visualization' for backward compatibility)
    pluginType: 'chart',
    description: 'A plugin',
    author: 'Your Name',
    version: '0.1.0',
    hasVueComponent: false,
    hasUtils: false,
    hasTypes: false,
    hasSchema: false
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--name':
        config.name = args[++i];
        break;
      case '--type':
        const typeArg = args[++i];
        // Support both 'visualization' (legacy) and 'presentation' (current)
        if (typeArg === 'visualization') {
          config.type = 'presentation';
        } else {
          config.type = typeArg as 'presentation' | 'data-source' | 'data-preparation' | 'utility' | 'theme' | 'extension';
        }
        break;
      case '--plugin-type':
        config.pluginType = args[++i] as any;
        break;
      case '--description':
        config.description = args[++i];
        break;
      case '--author':
        config.author = args[++i];
        break;
      case '--version':
        config.version = args[++i];
        break;
      case '--vue-component':
        config.hasVueComponent = true;
        break;
      case '--utils':
        config.hasUtils = true;
        break;
      case '--types':
        config.hasTypes = true;
        break;
      case '--schema':
        config.hasSchema = true;
        break;
    }
  }

  if (!config.name) {
    console.error('❌ Error: Plugin name is required. Use --name <name>');
    process.exit(1);
  }

  // Validate plugin name
  if (!/^[a-z][a-z0-9-]*$/.test(config.name)) {
    console.error('❌ Error: Plugin name must be lowercase, start with a letter, and contain only letters, numbers, and hyphens');
    process.exit(1);
  }

  const creator = new PluginCreator(config);
  await creator.create();
}

if (require.main === module) {
  main().catch(console.error);
}
