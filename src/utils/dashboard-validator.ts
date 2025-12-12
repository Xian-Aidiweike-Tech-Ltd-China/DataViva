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

  try {
    // Dynamically import AJV only in development
    const { default: Ajv } = await import('ajv');
    const addFormats = (await import('ajv-formats')).default;
    
    // Load schema
    const schemaResponse = await fetch('/dashboard-schema.json');
    if (!schemaResponse.ok) {
      console.warn('[DashboardValidator] Schema file not found, skipping validation');
      return { isValid: true, errors: [] };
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
      const errors: ValidationError[] = validate.errors.map(error => ({
        path: error.instancePath || 'root',
        message: error.message || 'Unknown validation error',
        value: (error as any).data
      }));
      
      return { isValid: false, errors };
    }
    
    return { isValid: true, errors: [] };
  } catch (error) {
    // If validation fails (e.g., AJV not available), log warning but don't block
    console.warn('[DashboardValidator] Validation error:', error);
    return { isValid: true, errors: [] };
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
