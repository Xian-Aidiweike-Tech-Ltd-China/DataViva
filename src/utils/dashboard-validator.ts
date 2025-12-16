/**
 * Dashboard JSON Schema Validator
 * 
 * Validates dashboard configurations against the JSON schema.
 * Only runs in development mode to avoid adding AJV to production bundle.
 */

// DashboardConfig type is used in function signatures but not directly imported

export interface ValidationError {
  path: string;
  message: string;
  value?: any;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

/**
 * Validate that plugin IDs are unique within each page
 * 
 * @param dashboard - Dashboard configuration to validate
 * @returns Array of validation errors for duplicate plugin IDs
 */
function validatePluginIdUniqueness(dashboard: any): ValidationError[] {
  const errors: ValidationError[] = [];
  
  if (!dashboard || !dashboard.pages || !Array.isArray(dashboard.pages)) {
    return errors;
  }
  
  // Check each page
  dashboard.pages.forEach((page: any, pageIndex: number) => {
    if (!page || !page.plugins || !Array.isArray(page.plugins)) {
      return;
    }
    
    const pluginIds = new Map<string, number>(); // Map of plugin ID to first occurrence index
    
    page.plugins.forEach((plugin: any, pluginIndex: number) => {
      if (!plugin || !plugin.id) {
        return;
      }
      
      const pluginId = plugin.id;
      
      if (pluginIds.has(pluginId)) {
        const firstIndex = pluginIds.get(pluginId)!;
        errors.push({
          path: `pages[${pageIndex}].plugins[${pluginIndex}].id`,
          message: `Duplicate plugin ID "${pluginId}" found. First occurrence at plugins[${firstIndex}]. Each plugin must have a unique ID within the same page.`,
          value: pluginId
        });
      } else {
        pluginIds.set(pluginId, pluginIndex);
      }
    });
  });
  
  return errors;
}

/**
 * Validate dashboard configuration against JSON schema
 * 
 * @param dashboard - Dashboard configuration to validate
 * @returns Validation result with errors if any
 */
export async function validateDashboard(dashboard: any): Promise<ValidationResult> {
  // Only validate in development mode
  if (import.meta.env.PROD) {
    // Skip validation in production to avoid bundle size impact
    return { isValid: true, errors: [] };
  }

  const errors: ValidationError[] = [];
  
  // First, validate plugin ID uniqueness (custom validation)
  const uniquenessErrors = validatePluginIdUniqueness(dashboard);
  errors.push(...uniquenessErrors);

  try {
    // Dynamically import AJV only in development
    const { default: Ajv } = await import('ajv');
    const addFormats = (await import('ajv-formats')).default;
    
    // Load schema
    const schemaResponse = await fetch('/dashboard-schema.json');
    if (!schemaResponse.ok) {
      console.warn('[DashboardValidator] Schema file not found, skipping schema validation');
      // Still return uniqueness errors if any
      return { 
        isValid: errors.length === 0, 
        errors 
      };
    }
    
    const schema = await schemaResponse.json();
    
    // Initialize AJV
    const ajv = new Ajv({ 
      allErrors: true,
      verbose: true,
      strict: false // Allow additional properties for plugin configs
    });
    addFormats(ajv);
    
    // Compile and validate
    const validate = ajv.compile(schema);
    const isValid = validate(dashboard);
    
    if (!isValid && validate.errors) {
      const schemaErrors: ValidationError[] = validate.errors.map(error => ({
        path: error.instancePath || 'root',
        message: error.message || 'Unknown validation error',
        value: (error as any).data
      }));
      
      errors.push(...schemaErrors);
    }
    
    return { 
      isValid: errors.length === 0, 
      errors 
    };
  } catch (error) {
    // If validation fails (e.g., AJV not available), log warning but don't block
    console.warn('[DashboardValidator] Validation error:', error);
    // Still return uniqueness errors if any
    return { 
      isValid: errors.length === 0, 
      errors 
    };
  }
}

/**
 * Format validation errors for display
 */
export function formatValidationErrors(errors: ValidationError[]): string {
  if (errors.length === 0) {
    return '';
  }
  
  const errorMessages = errors.map((error, index) => {
    const path = error.path === 'root' ? 'root' : error.path;
    return `${index + 1}. ${path}: ${error.message}`;
  });
  
  return `Dashboard validation failed:\n${errorMessages.join('\n')}`;
}
