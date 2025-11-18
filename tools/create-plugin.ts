#!/usr/bin/env tsx

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

interface PluginConfig {
  name: string;
  type: 'visualization' | 'data-source' | 'utility';
  pluginType: 'chart' | 'map' | 'table' | 'kpi' | 'ai-insight' | 'vr-scene' | 'control' | 'navigation' | 'custom';
  description: string;
  author: string;
  version: string;
  hasVueComponent: boolean;
  hasUtils: boolean;
  hasTypes: boolean;
  hasSchema: boolean;
}

class PluginCreator {
  private config: PluginConfig;
  private pluginDir: string;
  private templateDir: string;

  constructor(config: PluginConfig) {
    this.config = config;
    this.pluginDir = path.join(process.cwd(), 'src', 'plugins', config.type, `${config.name}-plugin`);
    this.templateDir = path.join(process.cwd(), 'src', 'plugins', 'templates');
  }

  async create(): Promise<void> {
    console.log(`🚀 Creating ${this.config.type} plugin: ${this.config.name}`);
    
    try {
      // Create plugin directory
      this.createDirectory();
      
      // Copy template files
      await this.copyTemplateFiles();
      
      // Update package.json
      this.updatePackageJson();
      
      // Update main plugin file
      this.updateMainPluginFile();
      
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
      console.log(`   2. npm run dev`);
      console.log(`   3. Start developing your plugin!`);
      
    } catch (error) {
      console.error('❌ Error creating plugin:', error);
      process.exit(1);
    }
  }

  private createDirectory(): void {
    if (fs.existsSync(this.pluginDir)) {
      throw new Error(`Plugin directory already exists: ${this.pluginDir}`);
    }
    fs.mkdirSync(this.pluginDir, { recursive: true });
    console.log(`📁 Created directory: ${this.pluginDir}`);
  }

  private async copyTemplateFiles(): Promise<void> {
    const templateName = this.config.type === 'visualization' 
      ? 'visualization-plugin-template' 
      : 'data-source-plugin-template';
    
    const templatePath = path.join(this.templateDir, templateName);
    
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found: ${templatePath}`);
    }

    // Copy all files from template
    this.copyDirectory(templatePath, this.pluginDir);
    console.log(`📋 Copied template files from: ${templateName}`);
  }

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

  private updatePackageJson(): void {
    const packageJsonPath = path.join(this.pluginDir, 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    
    packageJson.name = `${this.config.name}-plugin`;
    packageJson.description = this.config.description;
    packageJson.author = this.config.author;
    packageJson.version = this.config.version;
    
    // Remove the visualization-platform dependency since it's a local project
    if (packageJson.dependencies && packageJson.dependencies['visualization-platform']) {
      delete packageJson.dependencies['visualization-platform'];
    }
    
    fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
    console.log(`📦 Updated package.json`);
  }

  private updateMainPluginFile(): void {
    const pluginFilePath = path.join(this.pluginDir, 'src', 'index.ts');
    let content = fs.readFileSync(pluginFilePath, 'utf8');
    
    // Replace placeholders
    content = content.replace(/MyPlugin/g, this.toPascalCase(this.config.name));
    content = content.replace(/my-plugin/g, this.config.name);
    content = content.replace(/My Plugin/g, this.toTitleCase(this.config.name));
    content = content.replace(/Plugin description/g, this.config.description);
    content = content.replace(/Your Name/g, this.config.author);
    content = content.replace(/1\.0\.0/g, this.config.version);
    
    // Update plugin type
    if (this.config.pluginType !== 'custom') {
      content = content.replace(/type: 'chart'/g, `type: '${this.config.pluginType}'`);
    }
    
    // Update category
    content = content.replace(/category: 'visualization'/g, `category: '${this.config.type}'`);
    
    fs.writeFileSync(pluginFilePath, content);
    console.log(`🔧 Updated main plugin file`);
  }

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

  private installDependencies(): void {
    try {
      process.chdir(this.pluginDir);
      execSync('npm install', { stdio: 'inherit' });
      console.log(`📦 Installed dependencies`);
    } catch (error) {
      console.warn('⚠️ Failed to install dependencies. Please run "npm install" manually.');
    }
  }

  private toPascalCase(str: string): string {
    return str.replace(/(^|-)([a-z])/g, (_, __, letter) => letter.toUpperCase());
  }

  private toTitleCase(str: string): string {
    return str.replace(/(^|-)([a-z])/g, (_, __, letter) => 
      (str.indexOf(letter) === 0 ? '' : ' ') + letter.toUpperCase());
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
🚀 Plugin Creator

Usage: npm run create-plugin [options]

Options:
  --name <name>              Plugin name (required)
  --type <type>              Plugin type: visualization, data-source, utility (default: visualization)
  --plugin-type <type>       Plugin subtype: chart, map, table, kpi, ai-insight, vr-scene, control, navigation, custom (default: chart)
  --description <desc>       Plugin description (default: "A plugin")
  --author <author>          Plugin author (default: "Developer")
  --version <version>        Plugin version (default: "1.0.0")
  --vue-component           Include Vue component
  --utils                   Include utility functions
  --types                   Include TypeScript types
  --schema                  Include JSON schema
  --help, -h                Show this help

Examples:
  npm run create-plugin --name my-chart --type visualization --plugin-type chart --vue-component --utils --types --schema
  npm run create-plugin --name api-source --type data-source --description "API data source plugin"
  npm run create-plugin --name my-utility --type utility --utils --types
`);
    process.exit(0);
  }

  // Parse arguments
  const config: PluginConfig = {
    name: '',
    type: 'visualization',
    pluginType: 'chart',
    description: 'A plugin',
    author: 'Developer',
    version: '1.0.0',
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
        config.type = args[++i] as 'visualization' | 'data-source' | 'utility';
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
