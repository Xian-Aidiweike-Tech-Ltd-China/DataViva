import type { PluginType } from './dashboard';

// Clear category definitions
// Note: 'presentation' covers visual, audial, haptic, and other presentation modalities
export type PluginCategory =
  | 'data-source'
  | 'data-preparation'
  | 'presentation'
  | 'utility'
  | 'theme'
  | 'extension';

export interface PluginManifest {
  // Required fields
  id: string;
  name: string;
  version: string;
  type: PluginType;
  category: PluginCategory; // NEW: Clear categorization
  entry: string;
  description: string;
  author: string;

  // Optional fields
  directoryName?: string; // Directory name for installation (defaults to package.json name or inferred from path)
  icon?: string;
  homepage?: string;
  repository?: string;
  license?: string;
  tags?: string[];

  // Dependencies
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;

  // Configuration
  configSchema?: Record<string, any>;
  defaultConfig?: Record<string, any>;

  // Capabilities
  capabilities: string[];
  permissions?: string[];

  // Compatibility
  platformVersion: string;
  minPlatformVersion?: string;
  maxPlatformVersion?: string;
}