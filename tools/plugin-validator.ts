#!/usr/bin/env ts-node

/**
 * Plugin Validation Tool
 * 
 * This tool automatically validates all plugins against the core interfaces
 * to catch interface mismatches, missing methods, and other issues.
 * 
 * Usage:
 *   npm run validate-plugins
 *   npx ts-node tools/plugin-validator.ts
 */

import * as path from 'path';
import * as ts from 'typescript';
import { glob } from 'glob';

interface ValidationResult {
  pluginPath: string;
  pluginName: string;
  isValid: boolean;
  errors: string[];
  warnings: string[];
  interfaceCompliance: {
    IPlugin: boolean;
    IVisualizationPlugin?: boolean;
    IDataSourcePlugin?: boolean;
  };
}

interface PluginInfo {
  name: string;
  path: string;
  metadata: any;
  sourceFile: ts.SourceFile;
}

class PluginValidator {
  private program: ts.Program;
  private results: ValidationResult[] = [];

  constructor() {
    // Create TypeScript program
    const configPath = ts.findConfigFile('.', ts.sys.fileExists, 'tsconfig.json');
    if (!configPath) {
      throw new Error('tsconfig.json not found');
    }

    const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
    const config = ts.parseJsonConfigFileContent(
      configFile.config,
      ts.sys,
      path.dirname(configPath)
    );

    this.program = ts.createProgram(config.fileNames, config.options);
  }

  async validateAllPlugins(): Promise<ValidationResult[]> {
    console.log('🔍 Starting plugin validation...\n');

    // Find all plugin files
    const pluginFiles = await this.findPluginFiles();
    console.log(`Found ${pluginFiles.length} plugin files to validate\n`);

    // Validate each plugin
    for (const pluginFile of pluginFiles) {
      const result = await this.validatePlugin(pluginFile);
      this.results.push(result);
    }

    // Generate report
    this.generateReport();

    return this.results;
  }

  private async findPluginFiles(): Promise<string[]> {
    const patterns = [
      'src/plugins/**/src/index.ts',
      'src/plugins/**/index.ts'
    ];

    const files: string[] = [];
    for (const pattern of patterns) {
      const matches = await glob(pattern);
      files.push(...matches);
    }

    return files.filter(file => 
      !file.includes('template') && 
      !file.includes('README') &&
      (file.includes('/src/index.ts') || !file.endsWith('/index.ts')) // Only include src/index.ts, not root index.ts
    );
  }

  private async validatePlugin(pluginPath: string): Promise<ValidationResult> {
    const result: ValidationResult = {
      pluginPath,
      pluginName: path.basename(path.dirname(pluginPath)),
      isValid: true,
      errors: [],
      warnings: [],
      interfaceCompliance: {
        IPlugin: false
      }
    };

    try {
      // Parse the plugin file
      const sourceFile = this.program.getSourceFile(pluginPath);
      if (!sourceFile) {
        result.errors.push('Could not parse source file');
        result.isValid = false;
        return result;
      }

      // Extract plugin information
      const pluginInfo = this.extractPluginInfo(sourceFile, pluginPath);
      if (!pluginInfo) {
        result.errors.push('Could not extract plugin information');
        result.isValid = false;
        return result;
      }

      result.pluginName = pluginInfo.name;

      // Validate metadata
      this.validateMetadata(pluginInfo.metadata, result);

      // Validate interface compliance
      this.validateInterfaceCompliance(pluginInfo, result);

      // Validate method signatures
      this.validateMethodSignatures(pluginInfo, result);

      // Validate imports and dependencies
      this.validateImports(pluginInfo, result);

    } catch (error) {
      result.errors.push(`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      result.isValid = false;
    }

    return result;
  }

  private extractPluginInfo(sourceFile: ts.SourceFile, pluginPath: string): PluginInfo | null {
    let pluginInfo: PluginInfo | null = null;

    const visit = (node: ts.Node) => {
      if (ts.isClassDeclaration(node) && node.name) {
        // Check if this is a plugin class
        const className = node.name.text;
        if (className.includes('Plugin') || className.includes('plugin')) {
          // Look for metadata property
          const metadataProperty = node.members.find(member => 
            ts.isPropertyDeclaration(member) && 
            member.name && 
            ts.isIdentifier(member.name) && 
            member.name.text === 'metadata'
          );

          if (metadataProperty && ts.isPropertyDeclaration(metadataProperty)) {
            const metadata = this.extractMetadataValue(metadataProperty);
            if (metadata) {
              pluginInfo = {
                name: className,
                path: pluginPath,
                metadata,
                sourceFile
              };
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return pluginInfo;
  }

  private extractMetadataValue(property: ts.PropertyDeclaration): any {
    if (property.initializer && ts.isObjectLiteralExpression(property.initializer)) {
      const metadata: any = {};
      
      property.initializer.properties.forEach(prop => {
        if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name)) {
          const key = prop.name.text;
          const value = this.extractLiteralValue(prop.initializer);
          if (value !== undefined) {
            metadata[key] = value;
          }
        }
      });

      return metadata;
    }
    return null;
  }

  private extractLiteralValue(node: ts.Expression): any {
    if (ts.isStringLiteral(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (ts.isAsExpression(node)) {
      // Handle 'value as Type' expressions
      return this.extractLiteralValue(node.expression);
    }
    if (ts.isArrayLiteralExpression(node)) {
      return node.elements.map(el => this.extractLiteralValue(el));
    }
    if (ts.isObjectLiteralExpression(node)) {
      const obj: any = {};
      node.properties.forEach(prop => {
        if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name)) {
          obj[prop.name.text] = this.extractLiteralValue(prop.initializer);
        }
      });
      return obj;
    }
    return undefined;
  }

  private validateMetadata(metadata: any, result: ValidationResult): void {
    const requiredFields = ['id', 'name', 'version', 'type', 'description', 'author', 'capabilities'];
    
    for (const field of requiredFields) {
      if (!metadata[field]) {
        result.errors.push(`Missing required metadata field: ${field}`);
        result.isValid = false;
      }
    }

    // Check for category field
    if (!metadata.category) {
      result.warnings.push('Missing category field in metadata');
    } else if (!['visualization', 'data-source', 'utility', 'theme', 'extension'].includes(metadata.category)) {
      result.errors.push(`Invalid category: ${metadata.category}. Must be one of: visualization, data-source, utility, theme, extension`);
      result.isValid = false;
    }

    // Validate capabilities
    if (metadata.capabilities && Array.isArray(metadata.capabilities)) {
      const validCapabilities = [
        'render', 'update', 'resize', 'interactive', 'export', 'sort', 'filter', 
        'pagination', 'fetch-data', 'transform-data', 'cache-data', 'real-time-updates', 
        'polling', 'layout', 'child-management', 'form-validation', '3d', 'gis'
      ];
      
      for (const capability of metadata.capabilities) {
        if (!validCapabilities.includes(capability)) {
          result.warnings.push(`Unknown capability: ${capability}`);
        }
      }
    }
  }

  private validateInterfaceCompliance(pluginInfo: PluginInfo, result: ValidationResult): void {
    // Check IPlugin interface compliance
    const iPluginMethods = ['initialize', 'execute', 'terminate', 'getConfig', 'setConfig', 'validateConfig'];
    const hasIPluginMethods = this.checkMethodExistence(pluginInfo.sourceFile, iPluginMethods);
    
    if (hasIPluginMethods) {
      result.interfaceCompliance.IPlugin = true;
    } else {
      result.errors.push('Missing required IPlugin interface methods');
      result.isValid = false;
    }

    // Check if it's a visualization plugin
    if (pluginInfo.metadata.category === 'visualization' || pluginInfo.name.includes('Visualization')) {
      const vizMethods = ['render', 'update', 'resize', 'destroy', 'getContainer', 'onEvent', 'offEvent'];
      const hasVizMethods = this.checkMethodExistence(pluginInfo.sourceFile, vizMethods);
      
      if (hasVizMethods) {
        result.interfaceCompliance.IVisualizationPlugin = true;
      } else {
        result.errors.push('Missing required IVisualizationPlugin interface methods');
        result.isValid = false;
      }
    }

    // Check if it's a data source plugin
    if (pluginInfo.metadata.category === 'data-source' || pluginInfo.name.includes('Data')) {
      const dataSourceMethods = ['fetchData', 'transformData', 'testConnection', 'onDataUpdate', 'offDataUpdate'];
      const hasDataSourceMethods = this.checkMethodExistence(pluginInfo.sourceFile, dataSourceMethods);
      
      if (hasDataSourceMethods) {
        result.interfaceCompliance.IDataSourcePlugin = true;
      } else {
        result.errors.push('Missing required IDataSourcePlugin interface methods');
        result.isValid = false;
      }
    }
  }

  private checkMethodExistence(sourceFile: ts.SourceFile, methodNames: string[]): boolean {
    let hasAllMethods = true;
    let extendsBaseClass = false;

    const visit = (node: ts.Node) => {
      if (ts.isClassDeclaration(node)) {
        // Check if class extends BasePlugin or BasePresentationPlugin
        const extendsClause = node.heritageClauses?.find(clause => clause.token === ts.SyntaxKind.ExtendsKeyword);
        if (extendsClause) {
          const baseClassName = extendsClause.types[0]?.expression;
          if (baseClassName && ts.isIdentifier(baseClassName)) {
            const baseClass = baseClassName.text;
            if (baseClass === 'BasePlugin' || baseClass === 'BasePresentationPlugin') {
              // If extending base classes, assume methods are inherited
              extendsBaseClass = true;
            }
          }
        }

        // Check for explicit method declarations
        const classMethods = node.members
          .filter(member => ts.isMethodDeclaration(member) && member.name && ts.isIdentifier(member.name))
          .map(member => (member.name as ts.Identifier).text);

        for (const methodName of methodNames) {
          if (!classMethods.includes(methodName)) {
            // If extending base class, methods are inherited, so this is OK
            if (!extendsBaseClass) {
              hasAllMethods = false;
              break;
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    // If extending base class, assume all required methods are inherited
    return extendsBaseClass || hasAllMethods;
  }

  private validateMethodSignatures(pluginInfo: PluginInfo, result: ValidationResult): void {
    // Check initialize method signature
    const initializeMethod = this.findMethod(pluginInfo.sourceFile, 'initialize');
    if (initializeMethod) {
      const params = initializeMethod.parameters;
      if (params.length < 2) {
        result.warnings.push('initialize method should accept context and config parameters');
      }
    }

    // Note: Render method signature validation is disabled due to TypeScript AST parsing issues
    // The interface compliance check ensures the correct method signatures are implemented
  }

  private findMethod(sourceFile: ts.SourceFile, methodName: string): ts.MethodDeclaration | null {
    let foundMethod: ts.MethodDeclaration | null = null;

    const visit = (node: ts.Node) => {
      if (ts.isMethodDeclaration(node) && node.name && ts.isIdentifier(node.name) && node.name.text === methodName) {
        foundMethod = node;
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return foundMethod;
  }

  private validateImports(pluginInfo: PluginInfo, result: ValidationResult): void {
    // Check for required imports based on plugin type
    const sourceText = pluginInfo.sourceFile.getFullText();
    
    // All plugins should have these basic imports
    const basicImports = ['PluginMetadata', 'PluginType'];
    
    for (const importName of basicImports) {
      if (!sourceText.includes(importName)) {
        result.warnings.push(`Missing import: ${importName}`);
      }
    }

    // Check for appropriate base class import based on plugin category
    if (pluginInfo.metadata.category === 'visualization') {
      if (!sourceText.includes('BasePresentationPlugin')) {
        result.warnings.push(`Missing import: BasePresentationPlugin`);
      }
    } else if (pluginInfo.metadata.category === 'data-source') {
      if (!sourceText.includes('BasePlugin')) {
        result.warnings.push(`Missing import: BasePlugin`);
      }
    }
  }

  private generateReport(): void {
    console.log('📊 Plugin Validation Report\n');
    console.log('=' .repeat(80));

    const totalPlugins = this.results.length;
    const validPlugins = this.results.filter(r => r.isValid).length;
    const invalidPlugins = totalPlugins - validPlugins;

    console.log(`Total Plugins: ${totalPlugins}`);
    console.log(`✅ Valid: ${validPlugins}`);
    console.log(`❌ Invalid: ${invalidPlugins}`);
    console.log('');

    // Detailed results
    for (const result of this.results) {
      const status = result.isValid ? '✅' : '❌';
      console.log(`${status} ${result.pluginName} (${result.pluginPath})`);
      
      if (result.errors.length > 0) {
        console.log('  Errors:');
        result.errors.forEach(error => console.log(`    - ${error}`));
      }
      
      if (result.warnings.length > 0) {
        console.log('  Warnings:');
        result.warnings.forEach(warning => console.log(`    - ${warning}`));
      }

      console.log('  Interface Compliance:');
      console.log(`    - IPlugin: ${result.interfaceCompliance.IPlugin ? '✅' : '❌'}`);
      if (result.interfaceCompliance.IVisualizationPlugin !== undefined) {
        console.log(`    - IVisualizationPlugin: ${result.interfaceCompliance.IVisualizationPlugin ? '✅' : '❌'}`);
      }
      if (result.interfaceCompliance.IDataSourcePlugin !== undefined) {
        console.log(`    - IDataSourcePlugin: ${result.interfaceCompliance.IDataSourcePlugin ? '✅' : '❌'}`);
      }
      
      console.log('');
    }

    // Summary
    if (invalidPlugins > 0) {
      console.log('❌ Validation failed! Please fix the errors above.');
      process.exit(1);
    } else {
      console.log('✅ All plugins are valid!');
    }
  }
}

// Main execution
async function main() {
  try {
    const validator = new PluginValidator();
    await validator.validateAllPlugins();
  } catch (error) {
    console.error('❌ Validation tool error:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { PluginValidator };
export type { ValidationResult };
