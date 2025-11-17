#!/usr/bin/env tsx

/**
 * Interactive Plugin Creator
 * 
 * Makes plugin development as easy as possible with a guided, interactive experience.
 * Just run: yarn create-plugin-interactive
 */

import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

interface PluginConfig {
  name: string;
  type: 'presentation' | 'data-source' | 'utility' | 'theme' | 'extension';
  pluginType: string;
  description: string;
  author: string;
  version: string;
  hasVueComponent: boolean;
  hasUtils: boolean;
  hasTypes: boolean;
  hasSchema: boolean;
  hasTests: boolean;
}

class InteractivePluginCreator {
  private rl: readline.Interface;
  private config: Partial<PluginConfig> = {};

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  private question(query: string): Promise<string> {
    return new Promise((resolve) => {
      this.rl.question(query, resolve);
    });
  }

  private async askYesNo(query: string, defaultValue: boolean = false): Promise<boolean> {
    const defaultText = defaultValue ? 'Y/n' : 'y/N';
    const answer = await this.question(`${query} (${defaultText}): `);
    if (!answer.trim()) return defaultValue;
    return /^[yY]/.test(answer.trim());
  }

  async start(): Promise<void> {
    console.log('\n🚀 Welcome to the Interactive Plugin Creator!\n');
    console.log('This tool will guide you through creating a new plugin step by step.\n');
    console.log('Press Enter to use default values (shown in brackets).\n');

    try {
      // Step 1: Plugin name
      await this.askPluginName();

      // Step 2: Plugin type
      await this.askPluginType();

      // Step 3: Plugin subtype
      await this.askPluginSubtype();

      // Step 4: Description
      await this.askDescription();

      // Step 5: Author
      await this.askAuthor();

      // Step 6: Version
      await this.askVersion();

      // Step 7: Additional features
      await this.askAdditionalFeatures();

      // Step 8: Confirm and create
      await this.confirmAndCreate();

    } catch (error) {
      console.error('\n❌ Error:', error);
      process.exit(1);
    } finally {
      this.rl.close();
    }
  }

  private async askPluginName(): Promise<void> {
    let name = '';
    while (!name) {
      name = await this.question('📝 Plugin name (e.g., my-chart, data-table): ');
      name = name.trim().toLowerCase();
      
      if (!name) {
        console.log('❌ Plugin name is required!');
        continue;
      }

      if (!/^[a-z][a-z0-9-]*$/.test(name)) {
        console.log('❌ Name must be lowercase, start with a letter, and contain only letters, numbers, and hyphens');
        name = '';
        continue;
      }

      // Check if plugin already exists
      let pluginTypeDir: string;
      if (this.config.type === 'data-source') {
        pluginTypeDir = 'data-source';
      } else if (this.config.type === 'utility') {
        pluginTypeDir = 'utility';
      } else if (this.config.type === 'theme') {
        pluginTypeDir = 'theme';
      } else if (this.config.type === 'extension') {
        pluginTypeDir = 'extension';
      } else {
        pluginTypeDir = 'presentation';
      }
      const pluginDir = path.join(
        process.cwd(),
        'src',
        'plugins',
        pluginTypeDir,
        `${name}-plugin`
      );

      if (fs.existsSync(pluginDir)) {
        console.log(`❌ Plugin "${name}" already exists at: ${pluginDir}`);
        const overwrite = await this.askYesNo('   Do you want to overwrite it?', false);
        if (!overwrite) {
          name = '';
          continue;
        }
      }
    }

    this.config.name = name;
    console.log(`✅ Plugin name: ${name}\n`);
  }

  private async askPluginType(): Promise<void> {
    console.log('📦 Plugin type:');
    console.log('   1. Presentation (visual, audial, haptic, and other presentation modalities - charts, tables, maps, audio alerts, etc.)');
    console.log('   2. Data Source (plugins that fetch/transform data)');
    console.log('   3. Utility (background services, input handlers, utilities)');
    console.log('   4. Theme (styling, colors, fonts, visual themes)');
    console.log('   5. Extension (platform extensions, middleware, hooks)');
    
    const answer = await this.question('   Choose (1-5) [1]: ');
    const choice = answer.trim() || '1';

    if (choice === '1') {
      this.config.type = 'presentation';
    } else if (choice === '2') {
      this.config.type = 'data-source';
    } else if (choice === '3') {
      this.config.type = 'utility';
    } else if (choice === '4') {
      this.config.type = 'theme';
    } else if (choice === '5') {
      this.config.type = 'extension';
    } else {
      console.log('❌ Invalid choice, defaulting to presentation');
      this.config.type = 'presentation';
    }

    console.log(`✅ Plugin type: ${this.config.type}\n`);
  }

  private async askPluginSubtype(): Promise<void> {
    if (this.config.type === 'utility') {
      console.log('🔧 Utility plugin subtype:');
      console.log('   1. input - Input handlers (voice, keyboard, etc.)');
      console.log('   2. service - Background services');
      console.log('   3. processor - Data processors');
      console.log('   4. custom - Custom utility type');
      
      const answer = await this.question('   Choose (1-4) [1]: ');
      const choice = answer.trim() || '1';

      const types: Record<string, string> = {
        '1': 'input',
        '2': 'service',
        '3': 'processor',
        '4': 'custom'
      };

      this.config.pluginType = types[choice] || 'input';
    } else if (this.config.type === 'theme') {
      console.log('🎨 Theme plugin subtype:');
      console.log('   1. color - Color themes');
      console.log('   2. font - Font themes');
      console.log('   3. style - Style themes');
      console.log('   4. complete - Complete theme packages');
      console.log('   5. custom - Custom theme type');
      
      const answer = await this.question('   Choose (1-5) [1]: ');
      const choice = answer.trim() || '1';

      const types: Record<string, string> = {
        '1': 'color',
        '2': 'font',
        '3': 'style',
        '4': 'complete',
        '5': 'custom'
      };

      this.config.pluginType = types[choice] || 'color';
    } else if (this.config.type === 'extension') {
      console.log('🔌 Extension plugin subtype:');
      console.log('   1. middleware - Middleware/interceptors');
      console.log('   2. auth - Authentication providers');
      console.log('   3. export - Export handlers');
      console.log('   4. import - Import handlers');
      console.log('   5. hook - Platform hooks');
      console.log('   6. custom - Custom extension type');
      
      const answer = await this.question('   Choose (1-6) [1]: ');
      const choice = answer.trim() || '1';

      const types: Record<string, string> = {
        '1': 'middleware',
        '2': 'auth',
        '3': 'export',
        '4': 'import',
        '5': 'hook',
        '6': 'custom'
      };

      this.config.pluginType = types[choice] || 'middleware';
    } else if (this.config.type === 'presentation') {
      console.log('🎨 Plugin subtype:');
      console.log('   1. chart - Charts and graphs');
      console.log('   2. map - Maps and geographic visualizations');
      console.log('   3. table - Data tables');
      console.log('   4. kpi - Key performance indicators');
      console.log('   5. control - UI controls (buttons, inputs, etc.)');
      console.log('   6. navigation - Navigation components');
      console.log('   7. custom - Custom visualization type');
      
      const answer = await this.question('   Choose (1-7) [1]: ');
      const choice = answer.trim() || '1';

      const types: Record<string, string> = {
        '1': 'chart',
        '2': 'map',
        '3': 'table',
        '4': 'kpi',
        '5': 'control',
        '6': 'navigation',
        '7': 'custom'
      };

      this.config.pluginType = types[choice] || 'chart';
    } else {
      console.log('📊 Data source type:');
      console.log('   1. http - HTTP/REST API');
      console.log('   2. websocket - WebSocket connection');
      console.log('   3. database - Database connection');
      console.log('   4. file - File-based data');
      console.log('   5. static - Static data');
      console.log('   6. custom - Custom data source');
      
      const answer = await this.question('   Choose (1-6) [1]: ');
      const choice = answer.trim() || '1';

      const types: Record<string, string> = {
        '1': 'http',
        '2': 'websocket',
        '3': 'database',
        '4': 'file',
        '5': 'static',
        '6': 'custom'
      };

      this.config.pluginType = types[choice] || 'http';
    }

    console.log(`✅ Plugin subtype: ${this.config.pluginType}\n`);
  }

  private async askDescription(): Promise<void> {
    const defaultDesc = `A ${this.config.pluginType} plugin`;
    const answer = await this.question(`📄 Description [${defaultDesc}]: `);
    this.config.description = answer.trim() || defaultDesc;
    console.log(`✅ Description: ${this.config.description}\n`);
  }

  private async askAuthor(): Promise<void> {
    const defaultAuthor = 'Developer';
    const answer = await this.question(`👤 Author [${defaultAuthor}]: `);
    this.config.author = answer.trim() || defaultAuthor;
    console.log(`✅ Author: ${this.config.author}\n`);
  }

  private async askVersion(): Promise<void> {
    const defaultVersion = '1.0.0';
    const answer = await this.question(`🔢 Version [${defaultVersion}]: `);
    this.config.version = answer.trim() || defaultVersion;
    console.log(`✅ Version: ${this.config.version}\n`);
  }

  private async askAdditionalFeatures(): Promise<void> {
    console.log('✨ Additional features (you can add these later if needed):\n');

    this.config.hasVueComponent = await this.askYesNo('   Include Vue component?', false);
    this.config.hasUtils = await this.askYesNo('   Include utility functions?', false);
    this.config.hasTypes = await this.askYesNo('   Include TypeScript types?', true);
    this.config.hasSchema = await this.askYesNo('   Include configuration schema?', true);
    this.config.hasTests = await this.askYesNo('   Include test files?', true);

    console.log('');
  }

  private async confirmAndCreate(): Promise<void> {
    console.log('\n📋 Plugin Configuration Summary:\n');
    console.log(`   Name:        ${this.config.name}`);
    console.log(`   Type:        ${this.config.type}`);
    console.log(`   Subtype:     ${this.config.pluginType}`);
    console.log(`   Description: ${this.config.description}`);
    console.log(`   Author:      ${this.config.author}`);
    console.log(`   Version:     ${this.config.version}`);
    console.log(`   Vue Component: ${this.config.hasVueComponent ? 'Yes' : 'No'}`);
    console.log(`   Utils:         ${this.config.hasUtils ? 'Yes' : 'No'}`);
    console.log(`   Types:         ${this.config.hasTypes ? 'Yes' : 'No'}`);
    console.log(`   Schema:        ${this.config.hasSchema ? 'Yes' : 'No'}`);
    console.log(`   Tests:         ${this.config.hasTests ? 'Yes' : 'No'}`);

    const proceed = await this.askYesNo('\n   Create plugin with these settings?', true);
    
    if (!proceed) {
      console.log('\n❌ Plugin creation cancelled.');
      return;
    }

    console.log('\n🚀 Creating plugin...\n');
    await this.createPlugin();
  }

  private async createPlugin(): Promise<void> {
    const creator = new PluginCreator(this.config as PluginConfig);
    await creator.create();
    
    console.log('\n✅ Plugin created successfully!\n');
    console.log('📝 Next steps:');
    console.log(`   1. Open: src/plugins/${this.config.type}/${this.config.name}-plugin/src/index.ts`);
    console.log('   2. Add your plugin logic in the render() and update() methods');
    console.log('   3. Your plugin is already registered and ready to use!');
    console.log('   4. Run "yarn dev" to test your plugin\n');
  }
}

// Reuse the existing PluginCreator class but enhance it
class PluginCreator {
  private config: PluginConfig;
  private pluginDir: string;
  private templateDir: string;

  constructor(config: PluginConfig) {
    this.config = config;
    let pluginTypeDir: string;
    if (config.type === 'data-source') {
      pluginTypeDir = 'data-source';
    } else if (config.type === 'utility') {
      pluginTypeDir = 'utility';
    } else if (config.type === 'theme') {
      pluginTypeDir = 'theme';
    } else if (config.type === 'extension') {
      pluginTypeDir = 'extension';
    } else {
      pluginTypeDir = 'presentation';
    }
    this.pluginDir = path.join(process.cwd(), 'src', 'plugins', pluginTypeDir, `${config.name}-plugin`);
    this.templateDir = path.join(process.cwd(), 'src', 'plugins', 'templates');
  }

  async create(): Promise<void> {
    // Create plugin directory
    this.createDirectory();
    
    // Copy template files
    await this.copyTemplateFiles();
    
    // Update files with plugin-specific content
    this.updatePackageJson();
    this.updateMainPluginFile();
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
    
    if (this.config.hasTests) {
      this.createTests();
    }
    
    // Auto-register plugin
    this.registerPlugin();
  }

  private createDirectory(): void {
    if (fs.existsSync(this.pluginDir)) {
      // Remove existing directory if overwriting
      fs.rmSync(this.pluginDir, { recursive: true, force: true });
    }
    fs.mkdirSync(this.pluginDir, { recursive: true });
    console.log(`   📁 Created directory: ${this.pluginDir}`);
  }

  private async copyTemplateFiles(): Promise<void> {
    let templateName: string;
    if (this.config.type === 'data-source') {
      templateName = 'data-source-plugin-template';
    } else if (this.config.type === 'utility') {
      templateName = 'utility-plugin-template';
    } else if (this.config.type === 'theme') {
      templateName = 'theme-plugin-template';
    } else if (this.config.type === 'extension') {
      templateName = 'extension-plugin-template';
    } else {
      templateName = 'presentation-plugin-template';
    }
    
    const templatePath = path.join(this.templateDir, templateName);
    
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found: ${templatePath}`);
    }

    this.copyDirectory(templatePath, this.pluginDir);
    console.log(`   📋 Copied template files from: ${templateName}`);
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
    if (!fs.existsSync(packageJsonPath)) {
      // Create package.json if it doesn't exist
      const packageJson = {
        name: `${this.config.name}-plugin`,
        version: this.config.version,
        description: this.config.description,
        author: this.config.author,
        main: './src/index.ts',
        types: './src/index.ts'
      };
      fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
    } else {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      packageJson.name = `${this.config.name}-plugin`;
      packageJson.description = this.config.description;
      packageJson.author = this.config.author;
      packageJson.version = this.config.version;
      fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
    }
    console.log(`   📦 Updated package.json`);
  }

  private updateMainPluginFile(): void {
    const pluginFilePath = path.join(this.pluginDir, 'src', 'index.ts');
    if (!fs.existsSync(pluginFilePath)) {
      throw new Error(`Plugin file not found: ${pluginFilePath}`);
    }

    let content = fs.readFileSync(pluginFilePath, 'utf8');
    
    // Replace placeholders
    const className = this.toPascalCase(this.config.name);
    content = content.replace(/MyPresentationPlugin/g, className);
    content = content.replace(/MyPlugin/g, className);
    content = content.replace(/my-visualization-plugin/g, this.config.name);
    content = content.replace(/my-plugin/g, this.config.name);
    content = content.replace(/My Visualization Plugin/g, this.toTitleCase(this.config.name));
    content = content.replace(/My Plugin/g, this.toTitleCase(this.config.name));
    content = content.replace(/Plugin description/g, this.config.description);
    content = content.replace(/A template visualization plugin/g, this.config.description);
    content = content.replace(/Your Name/g, this.config.author);
    content = content.replace(/1\.0\.0/g, this.config.version);
    
    // Update plugin type
    if (this.config.pluginType !== 'custom') {
      content = content.replace(/type: 'chart'/g, `type: '${this.config.pluginType}'`);
    }
    
    fs.writeFileSync(pluginFilePath, content);
    console.log(`   🔧 Updated main plugin file`);
  }

  private updatePluginList(): void {
    const pluginListPath = path.join(this.pluginDir, 'plugin-list.ts');
    if (!fs.existsSync(pluginListPath)) {
      // Create plugin-list.ts if it doesn't exist
      const className = this.toPascalCase(this.config.name);
      const content = `import ${className} from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: '${this.config.name}',
  name: '${this.toTitleCase(this.config.name)}',
  category: '${this.config.type === 'data-source' ? 'data-source' : 'visualization'}',
  type: '${this.config.pluginType}',
  description: '${this.config.description}',
  capabilities: ['render', 'update', 'resize'],
  importPath: './src/index',
  icon: '📊',
  tags: ['${this.config.pluginType}'],
  author: '${this.config.author}',
  version: '${this.config.version}'
};

export const pluginClass = ${className};

export default { pluginList, pluginClass };
`;
      fs.writeFileSync(pluginListPath, content);
    } else {
      let content = fs.readFileSync(pluginListPath, 'utf8');
      const className = this.toPascalCase(this.config.name);
      content = content.replace(/MyPresentationPlugin/g, className);
      content = content.replace(/my-visualization-plugin/g, this.config.name);
      content = content.replace(/My Visualization Plugin/g, this.toTitleCase(this.config.name));
      content = content.replace(/Plugin description/g, this.config.description);
      content = content.replace(/Your Name/g, this.config.author);
      content = content.replace(/1\.0\.0/g, this.config.version);
      content = content.replace(/type: 'chart'/g, `type: '${this.config.pluginType}'`);
      fs.writeFileSync(pluginListPath, content);
    }
    console.log(`   📝 Updated plugin-list.ts`);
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
import { defineProps } from 'vue';

const props = defineProps<{
  config: any;
  data: any;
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
    console.log(`   🎨 Created Vue component: ${componentName}.vue`);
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
    console.log(`   🛠️ Created utils directory and functions`);
  }

  private createTypes(): void {
    const typesDir = path.join(this.pluginDir, 'src', 'types');
    fs.mkdirSync(typesDir, { recursive: true });
    
    const className = this.toPascalCase(this.config.name);
    const typesContent = `// Type definitions for ${this.config.name} plugin

export interface ${className}Config {
  title?: string;
  data?: any[];
  styles?: {
    backgroundColor?: string;
    color?: string;
    fontSize?: string;
  };
}

export interface ${className}Data {
  id: string;
  value: number;
  label: string;
  timestamp?: number;
}

export interface ${className}Options {
  width?: number;
  height?: number;
  theme?: string;
}
`;

    fs.writeFileSync(path.join(typesDir, 'index.ts'), typesContent);
    console.log(`   📝 Created types directory and definitions`);
  }

  private createSchema(): void {
    const schemasDir = path.join(this.pluginDir, 'src', 'schemas');
    fs.mkdirSync(schemasDir, { recursive: true });
    
    const className = this.toPascalCase(this.config.name);
    const schemaContent = `// JSON Schema for ${this.config.name} plugin

export const ${className}Schema = {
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

export function validate${className}Config(config: any): { isValid: boolean; errors?: string[] } {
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
    console.log(`   📋 Created schema directory and validation`);
  }

  private createTests(): void {
    const testsDir = path.join(this.pluginDir, 'tests');
    fs.mkdirSync(testsDir, { recursive: true });
    
    const className = this.toPascalCase(this.config.name);
    const testContent = `import ${className} from '../src/index';

describe('${className}', () => {
  let plugin: ${className};

  beforeEach(() => {
    plugin = new ${className}();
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
    console.log(`   🧪 Created test file`);
  }

  private registerPlugin(): void {
    const pluginIndexPath = path.join(process.cwd(), 'src', 'plugins', 'index.ts');
    if (!fs.existsSync(pluginIndexPath)) {
      console.log(`   ⚠️  Plugin index file not found, skipping auto-registration`);
      console.log(`   📝 Please manually register your plugin in src/plugins/index.ts`);
      return;
    }

    let content = fs.readFileSync(pluginIndexPath, 'utf8');
    let pluginTypeDir: string;
    if (this.config.type === 'data-source') {
      pluginTypeDir = 'data-source';
    } else if (this.config.type === 'utility') {
      pluginTypeDir = 'utility';
    } else if (this.config.type === 'theme') {
      pluginTypeDir = 'theme';
    } else if (this.config.type === 'extension') {
      pluginTypeDir = 'extension';
    } else {
      pluginTypeDir = 'presentation';
    }
    const importPath = `./${pluginTypeDir}/${this.config.name}-plugin/plugin-list`;
    
    // Generate import name (e.g., myChartPluginList from my-chart)
    // Pattern: kebab-case -> camelCase + PluginList
    const importName = this.config.name
      .split('-')
      .map((part, index) => index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1))
      .join('') + 'PluginList';
    
    const pluginId = this.config.name;

    // Check if already registered
    if (content.includes(importPath)) {
      console.log(`   ℹ️  Plugin already registered in index.ts`);
      return;
    }

    // Add import - find the right section
    const importStatement = `import ${importName} from '${importPath}';`;
    
    // Find where to add the import (after the last import in the appropriate section)
    if (this.config.type === 'data-source') {
      // Add after last data source import
      const dataSourceImports = content.match(/(\/\/ Data source plugins[\s\S]*?)(?=\/\/|export)/);
      if (dataSourceImports) {
        const insertPos = dataSourceImports.index! + dataSourceImports[1].length;
        content = content.slice(0, insertPos) + importStatement + '\n' + content.slice(insertPos);
      } else {
        // Fallback: add before export
        const exportIndex = content.indexOf('export const pluginLists');
        content = content.slice(0, exportIndex) + importStatement + '\n\n' + content.slice(exportIndex);
      }
    } else if (this.config.type === 'utility') {
      // Add after last utility import, or create utility section
      const utilityImports = content.match(/(\/\/ Utility plugins[\s\S]*?)(?=\/\/|export)/);
      if (utilityImports) {
        const insertPos = utilityImports.index! + utilityImports[1].length;
        content = content.slice(0, insertPos) + importStatement + '\n' + content.slice(insertPos);
      } else {
        // Add utility section after data source plugins
        const dataSourceSection = content.match(/(\/\/ Data source plugins[\s\S]*?)(?=\/\/|export)/);
        if (dataSourceSection) {
          const insertPos = dataSourceSection.index! + dataSourceSection[1].length;
          content = content.slice(0, insertPos) + '\n// Utility plugins\n' + importStatement + '\n' + content.slice(insertPos);
        } else {
          // Fallback: add before export
          const exportIndex = content.indexOf('export const pluginLists');
          content = content.slice(0, exportIndex) + '// Utility plugins\n' + importStatement + '\n\n' + content.slice(exportIndex);
        }
      }
    } else if (this.config.type === 'theme') {
      // Add after last theme import, or create theme section
      const themeImports = content.match(/(\/\/ Theme plugins[\s\S]*?)(?=\/\/|export)/);
      if (themeImports) {
        const insertPos = themeImports.index! + themeImports[1].length;
        content = content.slice(0, insertPos) + importStatement + '\n' + content.slice(insertPos);
      } else {
        // Add theme section after utility plugins
        const utilitySection = content.match(/(\/\/ Utility plugins[\s\S]*?)(?=\/\/|export)/);
        if (utilitySection) {
          const insertPos = utilitySection.index! + utilitySection[1].length;
          content = content.slice(0, insertPos) + '\n// Theme plugins\n' + importStatement + '\n' + content.slice(insertPos);
        } else {
          // Fallback: add before export
          const exportIndex = content.indexOf('export const pluginLists');
          content = content.slice(0, exportIndex) + '// Theme plugins\n' + importStatement + '\n\n' + content.slice(exportIndex);
        }
      }
    } else if (this.config.type === 'extension') {
      // Add after last extension import, or create extension section
      const extensionImports = content.match(/(\/\/ Extension plugins[\s\S]*?)(?=\/\/|export)/);
      if (extensionImports) {
        const insertPos = extensionImports.index! + extensionImports[1].length;
        content = content.slice(0, insertPos) + importStatement + '\n' + content.slice(insertPos);
      } else {
        // Add extension section after theme plugins
        const themeSection = content.match(/(\/\/ Theme plugins[\s\S]*?)(?=\/\/|export)/);
        if (themeSection) {
          const insertPos = themeSection.index! + themeSection[1].length;
          content = content.slice(0, insertPos) + '\n// Extension plugins\n' + importStatement + '\n' + content.slice(insertPos);
        } else {
          // Fallback: add before export
          const exportIndex = content.indexOf('export const pluginLists');
          content = content.slice(0, exportIndex) + '// Extension plugins\n' + importStatement + '\n\n' + content.slice(exportIndex);
        }
      }
    } else {
      // Add after last presentation import
      const presentationImports = content.match(/(\/\/ Presentation plugins[\s\S]*?)(?=\/\/ Data source|export)/);
      if (presentationImports) {
        const insertPos = presentationImports.index! + presentationImports[1].length;
        content = content.slice(0, insertPos) + importStatement + '\n' + content.slice(insertPos);
      } else {
        // Fallback: add before export
        const exportIndex = content.indexOf('export const pluginLists');
        content = content.slice(0, exportIndex) + importStatement + '\n\n' + content.slice(exportIndex);
      }
    }

    // Add to pluginLists array
    const pluginListsMatch = content.match(/export const pluginLists = \[([\s\S]*?)\];/);
    if (pluginListsMatch) {
      const listsContent = pluginListsMatch[1];
      const newEntry = `  ${importName}.pluginList,`;
      // Add before the closing bracket
      content = content.replace(
        /export const pluginLists = \[([\s\S]*?)\];/,
        `export const pluginLists = [${listsContent}${newEntry}\n];`
      );
    }

    // Add to pluginClasses object
    const pluginClassesMatch = content.match(/export const pluginClasses = \{([\s\S]*?)\};/);
    if (pluginClassesMatch) {
      const classesContent = pluginClassesMatch[1];
      const newEntry = `  '${pluginId}': ${importName}.pluginClass,`;
      // Add before the closing brace
      content = content.replace(
        /export const pluginClasses = \{([\s\S]*?)\};/,
        `export const pluginClasses = {${classesContent}${newEntry}\n};`
      );
    }

    fs.writeFileSync(pluginIndexPath, content);
    console.log(`   ✅ Auto-registered plugin in src/plugins/index.ts`);
  }

  private toPascalCase(str: string): string {
    return str.replace(/(^|-)([a-z])/g, (_, __, letter) => letter.toUpperCase());
  }

  private toTitleCase(str: string): string {
    return str.replace(/(^|-)([a-z])/g, (_, __, letter) => 
      (str.indexOf(letter) === 0 ? '' : ' ') + letter.toUpperCase());
  }
}

// Main entry point
async function main() {
  const creator = new InteractivePluginCreator();
  await creator.start();
}

if (require.main === module) {
  main().catch(console.error);
}

