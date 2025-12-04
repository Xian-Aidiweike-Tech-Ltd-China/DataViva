#!/usr/bin/env tsx

/**
 * Interactive Plugin Creator
 * 
 * Makes plugin development as easy as possible with a guided, interactive experience.
 * This script generates all necessary files following the plugin architecture:
 * - Uses metadata.ts as the single source of truth
 * - Generates plugin-list.ts that imports from metadata.ts
 * - Supports all plugin types: presentation, data-source, utility, theme, extension
 * - Follows the three-layer architecture (Core, Presentation, Data Source)
 * 
 * Usage:
 *   yarn create-plugin-interactive
 * 
 * @see docs/plugin-development/README.md for more information
 */

import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

/**
 * Plugin configuration interface for interactive creator
 */
interface PluginConfig {
  name: string;
  type: 'presentation' | 'data-source' | 'utility' | 'theme' | 'extension';
  pluginType: string;
  description: string;
  author: string;
  version: string;
  complexity: 'simple' | 'medium' | 'complex';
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
    console.log('\n' + '='.repeat(70));
    console.log('🚀 Welcome to the Interactive Plugin Creator!');
    console.log('='.repeat(70));
    console.log('\nThis tool will guide you through creating a new plugin step by step.');
    console.log('Press Enter to use default values (shown in brackets).\n');

    try {
      // Step 1: Complexity level (helps guide feature selection)
      await this.askComplexity();

      // Step 2: Plugin name
      await this.askPluginName();

      // Step 3: Plugin type
      await this.askPluginType();

      // Step 4: Plugin subtype
      await this.askPluginSubtype();

      // Step 5: Description
      await this.askDescription();

      // Step 6: Author
      await this.askAuthor();

      // Step 7: Version
      await this.askVersion();

      // Step 8: Additional features (with smart defaults based on complexity)
      await this.askAdditionalFeatures();

      // Step 9: Confirm and create
      await this.confirmAndCreate();

    } catch (error) {
      console.error('\n❌ Error:', error);
      if (error instanceof Error) {
        console.error('   Details:', error.message);
      }
      process.exit(1);
    } finally {
      this.rl.close();
    }
  }

  private async askComplexity(): Promise<void> {
    console.log('📊 Plugin Complexity Level:');
    console.log('   This helps us suggest the right features for your plugin.\n');
    console.log('   1. Simple   - Basic plugin, single file, ~100 lines of code');
    console.log('                Example: Counter, simple display widget');
    console.log('   2. Medium   - Vue component, organized structure, ~400 lines');
    console.log('                Example: Card, table, chart with interactions');
    console.log('   3. Complex  - Multiple modules, external libraries, 1000+ lines');
    console.log('                Example: GIS map, 3D visualizations, complex charts\n');
    
    const answer = await this.question('   Choose complexity (1-3) [1]: ');
    const choice = answer.trim() || '1';

    if (choice === '1') {
      this.config.complexity = 'simple';
    } else if (choice === '2') {
      this.config.complexity = 'medium';
    } else if (choice === '3') {
      this.config.complexity = 'complex';
    } else {
      console.log('⚠️  Invalid choice, defaulting to simple');
      this.config.complexity = 'simple';
    }

    console.log(`✅ Complexity: ${this.config.complexity}\n`);
  }

  private async askPluginName(): Promise<void> {
    let name = '';
    while (!name) {
      name = await this.question('📝 Plugin name (e.g., my-chart, data-table, counter): ');
      name = name.trim().toLowerCase();
      
      if (!name) {
        console.log('   ❌ Plugin name is required!');
        continue;
      }

      if (!/^[a-z][a-z0-9-]*$/.test(name)) {
        console.log('   ❌ Name must be lowercase, start with a letter, and contain only letters, numbers, and hyphens');
        console.log('   ✅ Examples: my-chart, data-table, counter-widget');
        name = '';
        continue;
      }

      // Check if plugin already exists (check all possible directories)
      // Since we don't know the type yet, check all plugin directories
      const pluginTypeDirs = ['presentation', 'data-source', 'utility', 'theme', 'extension'];
      let existingPluginDir: string | null = null;
      
      for (const pluginTypeDir of pluginTypeDirs) {
        const pluginDir = path.join(
          process.cwd(),
          'src',
          'plugins',
          pluginTypeDir,
          `${name}-plugin`
        );
        if (fs.existsSync(pluginDir)) {
          existingPluginDir = pluginDir;
          break;
        }
      }

      if (existingPluginDir) {
        console.log(`   ⚠️  Plugin "${name}" already exists at: ${existingPluginDir}`);
        const overwrite = await this.askYesNo('   Do you want to overwrite it?', false);
        if (!overwrite) {
          name = '';
          continue;
        }
        console.log('   ⚠️  Existing plugin will be overwritten!');
      }
    }

    this.config.name = name;
    console.log(`✅ Plugin name: ${name}\n`);
  }

  private async askPluginType(): Promise<void> {
    console.log('📦 Plugin Category:');
    console.log('   1. Presentation - Visual/audial/haptic components (charts, tables, maps, audio alerts)');
    console.log('   2. Data Source  - Fetch and transform data (HTTP APIs, databases, files)');
    console.log('   3. Utility      - Background services, input handlers, utilities');
    console.log('   4. Theme        - Styling, colors, fonts, visual themes');
    console.log('   5. Extension    - Platform extensions, middleware, hooks\n');
    
    const answer = await this.question('   Choose category (1-5) [1]: ');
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
      console.log('   ⚠️  Invalid choice, defaulting to presentation');
      this.config.type = 'presentation';
    }

    console.log(`✅ Plugin category: ${this.config.type}\n`);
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
    const defaultDesc = `A ${this.config.pluginType || 'plugin'} plugin`;
    const answer = await this.question(`📄 Description [${defaultDesc}]: `);
    this.config.description = answer.trim() || defaultDesc;
    console.log(`✅ Description: ${this.config.description}\n`);
  }

  private async askAuthor(): Promise<void> {
    const defaultAuthor = 'Your Name';
    const answer = await this.question(`👤 Author [${defaultAuthor}]: `);
    this.config.author = answer.trim() || defaultAuthor;
    console.log(`✅ Author: ${this.config.author}\n`);
  }

  private async askVersion(): Promise<void> {
    const defaultVersion = '0.1.0';
    const answer = await this.question(`🔢 Version [${defaultVersion}]: `);
    this.config.version = answer.trim() || defaultVersion;
    console.log(`✅ Version: ${this.config.version}\n`);
  }

  private async askAdditionalFeatures(): Promise<void> {
    console.log('✨ Additional Features:');
    console.log('   (You can add these later if needed)\n');

    // Smart defaults based on complexity
    const complexity = this.config.complexity || 'simple';
    const defaultVue = complexity === 'simple' ? false : complexity === 'medium' ? true : true;
    const defaultUtils = complexity === 'simple' ? false : true;
    const defaultTypes = true; // Always recommended
    const defaultSchema = true; // Always recommended
    const defaultTests = true; // Always recommended

    if (complexity === 'simple') {
      console.log('   💡 Simple plugin: Recommended to start minimal, add features as needed');
    } else if (complexity === 'medium') {
      console.log('   💡 Medium plugin: Recommended to include Vue component and organized structure');
    } else {
      console.log('   💡 Complex plugin: Recommended to include all features for better organization');
    }
    console.log('');

    this.config.hasVueComponent = await this.askYesNo('   Include Vue component?', defaultVue);
    this.config.hasUtils = await this.askYesNo('   Include utility functions?', defaultUtils);
    this.config.hasTypes = await this.askYesNo('   Include TypeScript types?', defaultTypes);
    this.config.hasSchema = await this.askYesNo('   Include configuration schema?', defaultSchema);
    this.config.hasTests = await this.askYesNo('   Include test files?', defaultTests);

    console.log('');
  }

  private validateConfig(): boolean {
    const required: (keyof PluginConfig)[] = [
      'name',
      'type',
      'pluginType',
      'description',
      'author',
      'version',
      'complexity',
      'hasVueComponent',
      'hasUtils',
      'hasTypes',
      'hasSchema',
      'hasTests'
    ];

    for (const key of required) {
      if (this.config[key] === undefined || this.config[key] === null) {
        console.error(`   ❌ Missing required configuration: ${key}`);
        return false;
      }
    }

    return true;
  }

  private async confirmAndCreate(): Promise<void> {
    console.log('\n' + '='.repeat(70));
    console.log('📋 Plugin Configuration Summary');
    console.log('='.repeat(70) + '\n');
    console.log(`   Name:         ${this.config.name}`);
    console.log(`   Category:     ${this.config.type}`);
    console.log(`   Type:         ${this.config.pluginType}`);
    console.log(`   Complexity:   ${this.config.complexity}`);
    console.log(`   Description:  ${this.config.description}`);
    console.log(`   Author:       ${this.config.author}`);
    console.log(`   Version:      ${this.config.version}`);
    console.log(`\n   Features:`);
    console.log(`     Vue Component: ${this.config.hasVueComponent ? '✅ Yes' : '❌ No'}`);
    console.log(`     Utils:         ${this.config.hasUtils ? '✅ Yes' : '❌ No'}`);
    console.log(`     Types:         ${this.config.hasTypes ? '✅ Yes' : '❌ No'}`);
    console.log(`     Schema:        ${this.config.hasSchema ? '✅ Yes' : '❌ No'}`);
    console.log(`     Tests:         ${this.config.hasTests ? '✅ Yes' : '❌ No'}`);

    const proceed = await this.askYesNo('\n   Create plugin with these settings?', true);
    
    if (!proceed) {
      console.log('\n❌ Plugin creation cancelled.');
      return;
    }

    console.log('\n🚀 Creating plugin...\n');
    await this.createPlugin();
  }

  private async createPlugin(): Promise<void> {
    // Validate all required properties are set
    if (!this.validateConfig()) {
      throw new Error('Plugin configuration is incomplete. Please ensure all required fields are set.');
    }
    
    const creator = new PluginCreator(this.config as PluginConfig);
    await creator.create();
    
    // Success message and next steps are now printed in PluginCreator.printSuccessMessage()
      console.log('💡 Tip: For complex plugins, organize code into feature modules.');
      console.log('   See the GIS plugin for an example of advanced organization.\n');
    }
    
    console.log('📚 Documentation:');
    console.log('   - Template README: src/plugins/templates/README.md');
    console.log('   - Development Guide: docs/PLUGIN_DEVELOPMENT_MANUAL.md');
    console.log('   - Quick Start: docs/QUICK_START_PLUGIN_DEVELOPMENT.md\n');
    console.log('='.repeat(70) + '\n');
  }
}

/**
 * Enhanced PluginCreator class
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
    const steps = [
      { name: 'Creating directory', fn: () => this.createDirectory() },
      { name: 'Copying template files', fn: () => this.copyTemplateFiles() },
      { name: 'Updating package.json', fn: () => this.updatePackageJson() },
      { name: 'Updating metadata.ts', fn: () => this.updateMetadataFile() },
      { name: 'Updating main plugin file', fn: () => this.updateMainPluginFile() },
      { name: 'Updating plugin-list.ts', fn: () => this.updatePluginList() },
      { name: 'Creating Vue component', fn: () => this.createVueComponent(), condition: () => this.config.hasVueComponent },
      { name: 'Creating utilities', fn: () => this.createUtils(), condition: () => this.config.hasUtils },
      { name: 'Creating types', fn: () => this.createTypes(), condition: () => this.config.hasTypes },
      { name: 'Creating schema', fn: () => this.createSchema(), condition: () => this.config.hasSchema },
      { name: 'Creating tests', fn: () => this.createTests(), condition: () => this.config.hasTests },
      { name: 'Creating README', fn: () => this.createREADME() },
      { name: 'Verifying plugin registration', fn: () => this.registerPlugin() },
      { name: 'Validating plugin', fn: () => this.validatePlugin() },
    ];

    let completedSteps = 0;
    const totalSteps = steps.filter(s => !s.condition || s.condition()).length;

    try {
      console.log(`\n   📦 Creating plugin (${totalSteps} steps)...\n`);

      for (const step of steps) {
        if (step.condition && !step.condition()) {
          continue;
        }

        completedSteps++;
        process.stdout.write(`   [${completedSteps}/${totalSteps}] ${step.name}... `);
        
        try {
          await step.fn();
          console.log('✅');
        } catch (error) {
          console.log('❌');
          throw error;
        }
      }

      console.log(`\n   ✨ Plugin created successfully!\n`);
      this.printSuccessMessage();
      
    } catch (error) {
      console.error(`\n   ❌ Error during plugin creation at step ${completedSteps}/${totalSteps}`);
      console.error(`   Error: ${error instanceof Error ? error.message : String(error)}`);
      
      // Offer cleanup on error
      if (fs.existsSync(this.pluginDir)) {
        console.log(`\n   💡 Tip: The plugin directory was created but may be incomplete.`);
        console.log(`   You can remove it manually: rm -rf ${this.pluginDir}`);
      }
      
      throw error;
    }
  }

  private createDirectory(): void {
    if (fs.existsSync(this.pluginDir)) {
      // Check if directory is not empty
      const files = fs.readdirSync(this.pluginDir);
      if (files.length > 0) {
        throw new Error(`Directory already exists and is not empty: ${this.pluginDir}\n   Please remove it first or choose a different plugin name.`);
      }
      // Remove existing empty directory
      fs.rmSync(this.pluginDir, { recursive: true, force: true });
    }
    fs.mkdirSync(this.pluginDir, { recursive: true });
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
      throw new Error(`Template not found: ${templatePath}\n   Available templates: ${fs.readdirSync(this.templateDir).filter(f => f.includes('template')).join(', ')}`);
    }

    // Validate template structure
    const requiredFiles = ['src/index.ts'];
    if (this.config.type === 'presentation') {
      requiredFiles.push('plugin-list.ts', 'package.json');
    }
    
    for (const file of requiredFiles) {
      const filePath = path.join(templatePath, file);
      if (!fs.existsSync(filePath)) {
        throw new Error(`Required template file missing: ${file} in ${templateName}`);
      }
    }

    this.copyDirectory(templatePath, this.pluginDir);
    
    // Remove files that weren't requested
    if (!this.config.hasVueComponent) {
      const componentsDir = path.join(this.pluginDir, 'src', 'components');
      if (fs.existsSync(componentsDir)) {
        fs.rmSync(componentsDir, { recursive: true, force: true });
      }
    }
    
    if (!this.config.hasUtils) {
      const utilsDir = path.join(this.pluginDir, 'src', 'utils');
      if (fs.existsSync(utilsDir)) {
        fs.rmSync(utilsDir, { recursive: true, force: true });
      }
    }
    
    if (!this.config.hasTypes) {
      const typesDir = path.join(this.pluginDir, 'src', 'types');
      if (fs.existsSync(typesDir)) {
        fs.rmSync(typesDir, { recursive: true, force: true });
      }
    }
    
    if (!this.config.hasSchema) {
      const schemasDir = path.join(this.pluginDir, 'src', 'schemas');
      if (fs.existsSync(schemasDir)) {
        fs.rmSync(schemasDir, { recursive: true, force: true });
      }
    }
    
    if (!this.config.hasTests) {
      const testsDir = path.join(this.pluginDir, 'tests');
      if (fs.existsSync(testsDir)) {
        fs.rmSync(testsDir, { recursive: true, force: true });
      }
    }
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
  }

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
    }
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
    content = content.replace(/MyDataSourcePlugin/g, className);
    content = content.replace(/my-visualization-plugin/g, this.config.name);
    content = content.replace(/my-data-source-plugin/g, this.config.name);
    content = content.replace(/my-plugin/g, this.config.name);
    content = content.replace(/My Visualization Plugin/g, this.toTitleCase(this.config.name));
    content = content.replace(/My Plugin/g, this.toTitleCase(this.config.name));
    content = content.replace(/Plugin description/g, this.config.description);
    content = content.replace(/A template.*plugin/g, this.config.description);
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
      // Add metadata import
      const metadataImport = `import { PLUGIN_METADATA } from './metadata';\n`;
      const importEnd = content.lastIndexOf('import');
      const importLineEnd = content.indexOf('\n', importEnd);
      if (importLineEnd > 0) {
        content = content.slice(0, importLineEnd + 1) + metadataImport + content.slice(importLineEnd + 1);
      }
      
      // Replace metadata object with reference
      content = content.replace(/readonly metadata: PluginMetadata = \{[\s\S]*?\};/g, 'readonly metadata = PLUGIN_METADATA;');
    }
    
    fs.writeFileSync(pluginFilePath, content);
  }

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
      } else {
        // Just update placeholders
        content = content.replace(/MyPresentationPlugin/g, className);
        content = content.replace(/MyPlugin/g, className);
        content = content.replace(/my-visualization-plugin/g, this.config.name);
        content = content.replace(/my-plugin/g, this.config.name);
        content = content.replace(/My Visualization Plugin/g, this.toTitleCase(this.config.name));
        content = content.replace(/My Plugin/g, this.toTitleCase(this.config.name));
        fs.writeFileSync(pluginListPath, content);
      }
    }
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
  }

  /**
   * Verify plugin registration (auto-discovery)
   * 
   * Plugins are now automatically discovered via Vite's import.meta.glob in src/plugins/index.ts.
   * No manual registration is needed - just ensure the plugin has a plugin-list.ts file.
   */
  private registerPlugin(): void {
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
    
    const pluginListPath = path.join(
      process.cwd(),
      'src',
      'plugins',
      pluginTypeDir,
      `${this.config.name}-plugin`,
      'plugin-list.ts'
    );
    
    if (!fs.existsSync(pluginListPath)) {
      console.log(`   ⚠️  plugin-list.ts not found at: ${pluginListPath}`);
      console.log(`   📝 Plugins are auto-discovered - ensure your plugin has a plugin-list.ts file`);
      return;
    }

    // Verify plugin-list.ts has the correct structure
    const content = fs.readFileSync(pluginListPath, 'utf-8');
    const hasPluginList = /export\s+(const|let)\s+pluginList/.test(content);
    const hasPluginClass = /export\s+(const|let)\s+pluginClass/.test(content);
    const hasDefaultExport = /export\s+default/.test(content);

    if (!hasPluginList || !hasPluginClass || !hasDefaultExport) {
      console.log(`   ⚠️  plugin-list.ts may be missing required exports:`);
      if (!hasPluginList) console.log(`      - Missing: export const pluginList`);
      if (!hasPluginClass) console.log(`      - Missing: export const pluginClass`);
      if (!hasDefaultExport) console.log(`      - Missing: export default { pluginList, pluginClass }`);
      console.log(`   📝 Plugin will not be auto-discovered without these exports`);
      return;
      }

    console.log(`   ✅ Plugin will be auto-discovered from plugin-list.ts`);
    console.log(`   📝 No manual registration needed - plugins are automatically discovered!`);
  }

  private createREADME(): void {
    const readmePath = path.join(this.pluginDir, 'README.md');
    const className = this.toPascalCase(this.config.name);
    const pluginPath = path.relative(process.cwd(), this.pluginDir);
    
    const readmeContent = `# ${this.toTitleCase(this.config.name)} Plugin

${this.config.description}

## 📋 Plugin Information

- **ID**: \`${this.config.name}\`
- **Type**: \`${this.config.pluginType}\`
- **Category**: \`${this.config.type}\`
- **Version**: \`${this.config.version}\`
- **Author**: ${this.config.author}
- **Complexity**: ${this.config.complexity}

## 🚀 Quick Start

### 1. Development

\`\`\`bash
# Start development server
yarn dev
\`\`\`

### 2. Add Your Logic

Open \`src/index.ts\` and add your plugin logic in the marked sections:

- **render()**: Add your rendering logic
- **update()**: Add your update logic
- **destroy()**: Add cleanup logic if needed

### 3. Test Your Plugin

Your plugin is already registered and ready to use in dashboards!

## 📁 Plugin Structure

\`\`\`
${pluginPath}/
├── src/
│   ├── index.ts          # Main plugin class${this.config.hasVueComponent ? '\n│   ├── components/      # Vue components' : ''}${this.config.hasUtils ? '\n│   ├── utils/           # Utility functions' : ''}${this.config.hasTypes ? '\n│   ├── types/           # TypeScript types' : ''}${this.config.hasSchema ? '\n│   └── schemas/         # Configuration schemas' : ''}${this.config.hasTests ? '\n├── tests/               # Test files' : ''}
├── plugin-list.ts        # Plugin registration
├── package.json          # Plugin metadata
└── README.md            # This file
\`\`\`

## 🎯 Development Tips

${this.config.complexity === 'simple' 
  ? '- Start simple! Focus on core functionality first\n- You can add Vue components and utils later as needed\n- Use the helper methods: `setupContainer()`, `mergeConfig()`, `extractData()`'
  : this.config.complexity === 'medium'
  ? '- Organize code into components, utils, and types directories\n- Use Vue components for complex UI\n- Leverage base class helpers for common tasks\n- Keep plugin logic focused and modular'
  : '- Organize code into feature modules for complex functionality\n- Use external libraries as needed (Cesium, Three.js, etc.)\n- Leverage base class helpers to reduce boilerplate\n- Consider creating sub-modules for different features'}

## 📚 Resources

- [Plugin Development Manual](../../../docs/PLUGIN_DEVELOPMENT_MANUAL.md)
- [Quick Start Guide](../../../docs/QUICK_START_PLUGIN_DEVELOPMENT.md)
- [Template Documentation](../../templates/README.md)

## 🔧 Helper Methods Available

The plugin extends \`BasePresentationPlugin\` which provides:

- \`setupContainer(container)\` - Automatic container setup
- \`mergeConfig(config)\` - Config merging with data sources and themes
- \`extractData(data)\` - UnifiedDataSet format conversion
- \`shouldPreserveConfig(config)\` - Smart config preservation
- \`markRendered()\` / \`markLoading()\` - Lifecycle tracking
- \`handleError(error)\` - Error handling
- \`super.destroy()\` - Automatic cleanup

## 📝 Example Usage

\`\`\`json
{
  "id": "${this.config.name}",
  "type": "${this.config.pluginType}",
  "pluginId": "${this.config.name}",
  "config": {
    "title": "My ${this.toTitleCase(this.config.name)}",
    "data": []
  }
}
\`\`\`

---

**Happy Plugin Development! 🎉**
`;

    fs.writeFileSync(readmePath, readmeContent);
  }

  private validatePlugin(): void {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Check main plugin file exists
    const pluginFile = path.join(this.pluginDir, 'src', 'index.ts');
    if (!fs.existsSync(pluginFile)) {
      errors.push('Main plugin file (src/index.ts) not found');
    } else {
      // Check if file has content
      const content = fs.readFileSync(pluginFile, 'utf8');
      if (content.trim().length < 50) {
        warnings.push('Main plugin file seems incomplete (very short)');
      }
      // Check for placeholder text
      if (content.includes('MyPresentationPlugin') || content.includes('MyPlugin')) {
        warnings.push('Main plugin file may contain unmodified template placeholders');
      }
    }
    
    // Check plugin-list.ts exists
    const pluginListFile = path.join(this.pluginDir, 'plugin-list.ts');
    if (!fs.existsSync(pluginListFile)) {
      errors.push('Plugin list file (plugin-list.ts) not found');
    } else {
      // Validate plugin-list.ts structure
      const content = fs.readFileSync(pluginListFile, 'utf8');
      if (!content.includes('export const pluginList')) {
        errors.push('plugin-list.ts missing "export const pluginList"');
      }
      if (!content.includes('export const pluginClass')) {
        errors.push('plugin-list.ts missing "export const pluginClass"');
      }
      if (!content.includes('export default')) {
        errors.push('plugin-list.ts missing "export default"');
      }
      // Check plugin ID matches
      if (!content.includes(`id: '${this.config.name}'`)) {
        warnings.push(`Plugin ID in plugin-list.ts may not match plugin name: ${this.config.name}`);
      }
    }
    
    // Check package.json exists
    const packageJsonFile = path.join(this.pluginDir, 'package.json');
    if (!fs.existsSync(packageJsonFile)) {
      errors.push('Package.json not found');
    } else {
      try {
        const pkg = JSON.parse(fs.readFileSync(packageJsonFile, 'utf8'));
        if (!pkg.name || !pkg.version) {
          warnings.push('Package.json missing required fields (name, version)');
        }
      } catch (e) {
        errors.push('Package.json is not valid JSON');
      }
    }
    
    // Check for README
    const readmeFile = path.join(this.pluginDir, 'README.md');
    if (!fs.existsSync(readmeFile)) {
      warnings.push('README.md not found (recommended for documentation)');
    }
    
    if (errors.length > 0) {
      console.log(`\n   ⚠️  Validation errors (plugin may not work correctly):`);
      errors.forEach(error => console.log(`      ❌ ${error}`));
    }
    
    if (warnings.length > 0) {
      console.log(`\n   💡 Validation warnings:`);
      warnings.forEach(warning => console.log(`      ⚠️  ${warning}`));
    }
    
    if (errors.length === 0 && warnings.length === 0) {
      // Silent success - already shown in step list
    } else if (errors.length === 0) {
      // Only warnings, plugin should work
    } else {
      throw new Error(`Plugin validation failed with ${errors.length} error(s)`);
    }
  }

  private toPascalCase(str: string): string {
    return str.replace(/(^|-)([a-z])/g, (_, __, letter) => letter.toUpperCase());
  }

  private toTitleCase(str: string): string {
    return str
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  private escapeForTemplate(str: string): string {
    // Escape backticks and ${} in template literals
    return str.replace(/`/g, '\\`').replace(/\${/g, '\\${');
  }

  private printSuccessMessage(): void {
    const pluginPath = path.relative(process.cwd(), this.pluginDir);
    const className = this.toPascalCase(this.config.name);
    
    console.log('   📍 Plugin Location:');
    console.log(`      ${pluginPath}\n`);
    
    console.log('   🚀 Next Steps:');
    console.log(`      1. Navigate to plugin directory:`);
    console.log(`         cd ${pluginPath}`);
    console.log(`      2. Start development:`);
    console.log(`         yarn dev`);
    console.log(`      3. Edit your plugin:`);
    console.log(`         - Main file: src/index.ts`);
    if (this.config.hasVueComponent) {
      console.log(`         - Vue component: src/components/`);
    }
    console.log(`      4. Your plugin is automatically registered!`);
    console.log(`         No need to modify core files.\n`);
    
    console.log('   📚 Documentation:');
    console.log(`      - Plugin README: ${pluginPath}/README.md`);
    console.log(`      - Development Guide: docs/PLUGIN_DEVELOPMENT.md`);
    console.log(`      - Plugin Templates: src/plugins/templates/README.md\n`);
    
    if (this.config.hasTests) {
      console.log('   🧪 Testing:');
      console.log(`      Run tests: yarn test ${this.config.name}-plugin\n`);
    }
    
    console.log('   💡 Tips:');
    console.log(`      - Use helper methods: setupContainer(), mergeConfig(), extractData()`);
    console.log(`      - Check plugin-list.ts for configuration options`);
    console.log(`      - Your plugin will be auto-discovered on next build`);
    console.log(`      - No manual registration needed - plugins are automatically discovered!\n`);
    
    console.log('   ✅ Ready to develop! Happy coding! 🎉\n');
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

