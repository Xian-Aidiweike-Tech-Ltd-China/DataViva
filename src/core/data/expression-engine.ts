/**
 * Expression Engine
 * 
 * Provides safe expression evaluation using JSONata or other expression languages.
 * This allows users to write formula-like expressions without allowing arbitrary
 * JavaScript execution.
 * 
 * Supported languages:
 * - JSONata: JSON query and transformation language
 * 
 * @example
 * ```typescript
 * // Evaluate a JSONata expression
 * const result = ExpressionEngine.evaluate(
 *   '$sum(items.price * items.quantity)',
 *   { items: [{ price: 10, quantity: 2 }, { price: 5, quantity: 3 }] }
 * );
 * // result = 35
 * ```
 */

/**
 * Result of expression evaluation
 */
export interface ExpressionResult {
  success: boolean;
  value?: any;
  error?: string;
}

/**
 * Expression evaluation engine
 */
export class ExpressionEngine {
  private static jsonataModule: any = null;
  private static jsonataInitialized = false;

  private static resolveJsonataModule(mod: any): any {
    if (!mod) return null;
    // ESM build: { default: fn }
    if (typeof mod === 'object' && typeof mod.default === 'function') {
      return mod.default;
    }
    // CJS build: fn
    if (typeof mod === 'function') {
      return mod;
    }
    return null;
  }

  /**
   * Initialize JSONata module (lazy loading)
   */
  private static async initializeJsonata(): Promise<void> {
    if (this.jsonataInitialized) {
      return;
    }

    try {
      // Dynamic import to avoid bundling issues if not used
      const mod = await import('jsonata');
      this.jsonataModule = this.resolveJsonataModule(mod);
      this.jsonataInitialized = this.jsonataModule !== null;
    } catch (error) {
      console.warn('[ExpressionEngine] JSONata not available. Install with: yarn add jsonata');
      this.jsonataModule = null;
      this.jsonataInitialized = false;
    }
  }

  /**
   * Check if a language is supported
   * 
   * @param language - Expression language name
   * @returns true if language is supported
   */
  static async isLanguageSupported(language: string): Promise<boolean> {
    if (language === 'jsonata') {
      await this.initializeJsonata();
      return this.jsonataModule !== null;
    }
    return false;
  }

  /**
   * Validate an expression without executing it
   * 
   * @param expression - Expression string to validate
   * @param language - Expression language (default: 'jsonata')
   * @returns Validation result with error message if invalid
   */
  static async validate(
    expression: string,
    language: string = 'jsonata'
  ): Promise<{ valid: boolean; error?: string }> {
    if (!expression || typeof expression !== 'string') {
      return {
        valid: false,
        error: 'Expression must be a non-empty string'
      };
    }

    if (language === 'jsonata') {
      await this.initializeJsonata();
      
      if (!this.jsonataModule) {
        return {
          valid: false,
          error: 'JSONata is not available. Please install: yarn add jsonata'
        };
      }

      try {
        // Compile the expression to validate syntax
        this.jsonataModule(expression);
        return { valid: true };
      } catch (error) {
        return {
          valid: false,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    }

    return {
      valid: false,
      error: `Unsupported expression language: ${language}`
    };
  }

  /**
   * Evaluate a JSONata expression
   * 
   * @param expression - JSONata expression string
   * @param data - Data context for the expression
   * @returns Expression result with success status and value or error
   */
  static async evaluateJsonata(
    expression: string,
    data: any
  ): Promise<ExpressionResult> {
    await this.initializeJsonata();

    if (!this.jsonataModule) {
      return {
        success: false,
        error: 'JSONata is not available. Please install: yarn add jsonata'
      };
    }

    try {
      // Compile the expression
      const compiled = this.jsonataModule(expression);
      
      // Evaluate with data context
      // JSONata uses $ as the root context, but we also provide the data directly
      const result = await Promise.resolve(compiled.evaluate(data));
      
      return {
        success: true,
        value: result
      };
    } catch (error) {
      const errorText = (() => {
        if (error instanceof Error) return error.message;
        if (error && typeof error === 'object') {
          const anyErr: any = error;
          if (typeof anyErr.message === 'string') return anyErr.message;
          if (typeof anyErr.stack === 'string') return anyErr.stack;
          try {
            return JSON.stringify(anyErr);
          } catch {
            return String(anyErr);
          }
        }
        return String(error);
      })();
      return {
        success: false,
        error: errorText
      };
    }
  }

  /**
   * Evaluate an expression using the specified language
   * 
   * @param expression - Expression string
   * @param data - Data context
   * @param language - Expression language (default: 'jsonata')
   * @returns Expression result
   */
  static async evaluate(
    expression: string,
    data: any,
    language: string = 'jsonata'
  ): Promise<ExpressionResult> {
    if (language === 'jsonata') {
      return this.evaluateJsonata(expression, data);
    }

    return {
      success: false,
      error: `Unsupported expression language: ${language}`
    };
  }

  /**
   * Evaluate an expression synchronously (for cases where async is not needed)
   * 
   * Note: This will initialize JSONata synchronously if not already initialized.
   * For first-time use, prefer the async evaluate() method.
   * 
   * @param expression - Expression string
   * @param data - Data context
   * @param language - Expression language (default: 'jsonata')
   * @returns Expression result
   */
  static evaluateSync(
    expression: string,
    data: any,
    language: string = 'jsonata'
  ): ExpressionResult {
    if (language === 'jsonata') {
      // Try to use JSONata if available
      if (this.jsonataModule) {
        try {
          const compiled = this.jsonataModule(expression);
          const result = compiled.evaluate(data);
          if (result && typeof (result as any).then === 'function') {
            return {
              success: false,
              error: 'Expression returned a Promise in sync mode. Use ExpressionEngine.evaluate() instead.'
            };
          }
          return {
            success: true,
            value: result
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : String(error)
          };
        }
      } else {
        // If not initialized, try to require it (for Node.js environments)
        try {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const required = require('jsonata');
          const jsonata = this.resolveJsonataModule(required);
          if (!jsonata) {
            return {
              success: false,
              error: 'JSONata is not available. Please install: yarn add jsonata'
            };
          }
          const compiled = jsonata(expression);
          const result = compiled.evaluate(data);
          if (result && typeof (result as any).then === 'function') {
            return {
              success: false,
              error: 'Expression returned a Promise in sync mode. Use ExpressionEngine.evaluate() instead.'
            };
          }
          return {
            success: true,
            value: result
          };
        } catch (error) {
          return {
            success: false,
            error: 'JSONata is not available. Please install: yarn add jsonata'
          };
        }
      }
    }

    return {
      success: false,
      error: `Unsupported expression language: ${language}`
    };
  }

  /**
   * Get available expression languages
   * 
   * @returns Array of supported language names
   */
  static getAvailableLanguages(): string[] {
    return ['jsonata'];
  }
}

