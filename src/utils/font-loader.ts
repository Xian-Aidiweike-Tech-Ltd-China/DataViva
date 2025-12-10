/**
 * Font Loader Utility
 * 
 * Automatically loads custom fonts (Google Fonts or custom font files) based on
 * font names used in dashboard configuration.
 */

export interface FontConfig {
  /** Font family name */
  family: string;
  /** Google Fonts URL (if using Google Fonts) */
  googleFontsUrl?: string;
  /** Custom font file paths (if using @font-face) */
  fontFiles?: {
    woff2?: string;
    woff?: string;
    ttf?: string;
    otf?: string;
  };
  /** Font weights to load (for Google Fonts) */
  weights?: (number | string)[];
  /** Font styles to load (for Google Fonts) */
  styles?: string[];
}

export interface FontLoadResult {
  success: boolean;
  family: string;
  error?: string;
}

/**
 * Font loader class
 */
class FontLoader {
  private loadedFonts = new Set<string>();
  private loadingFonts = new Map<string, Promise<FontLoadResult>>();
  private fontConfigs = new Map<string, FontConfig>();

  /**
   * Register a font configuration
   * 
   * @param config - Font configuration
   */
  registerFont(config: FontConfig): void {
    this.fontConfigs.set(config.family, config);
  }

  /**
   * Register multiple font configurations
   * 
   * @param configs - Array of font configurations
   */
  registerFonts(configs: FontConfig[]): void {
    configs.forEach(config => this.registerFont(config));
  }

  /**
   * Load a Google Font
   * 
   * @param family - Font family name
   * @param googleFontsUrl - Google Fonts URL
   * @returns Promise that resolves when font is loaded
   */
  private async loadGoogleFont(family: string, googleFontsUrl: string): Promise<FontLoadResult> {
    try {
      // Check if already loaded
      if (this.loadedFonts.has(family)) {
        return { success: true, family };
      }

      // Check if already loading
      if (this.loadingFonts.has(family)) {
        return await this.loadingFonts.get(family)!;
      }

      // Create loading promise
      const loadPromise = this.doLoadGoogleFont(family, googleFontsUrl);
      this.loadingFonts.set(family, loadPromise);

      const result = await loadPromise;
      
      if (result.success) {
        this.loadedFonts.add(family);
      }
      
      this.loadingFonts.delete(family);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.warn(`[FontLoader] Failed to load Google Font ${family}:`, errorMessage);
      return { success: false, family, error: errorMessage };
    }
  }

  /**
   * Actually load Google Font by creating link element
   */
  private async doLoadGoogleFont(family: string, googleFontsUrl: string): Promise<FontLoadResult> {
    return new Promise((resolve) => {
      // Check if link already exists
      const existingLink = document.querySelector(`link[data-font-family="${family}"]`);
      if (existingLink) {
        resolve({ success: true, family });
        return;
      }

      // Create link element
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = googleFontsUrl;
      link.setAttribute('data-font-family', family);
      
      link.onload = () => {
        // Wait a bit for font to be available
        setTimeout(() => {
          resolve({ success: true, family });
        }, 100);
      };
      
      link.onerror = () => {
        resolve({ success: false, family, error: 'Failed to load font stylesheet' });
      };

      // Add preconnect for Google Fonts
      if (googleFontsUrl.includes('fonts.googleapis.com')) {
        this.ensurePreconnect();
      }

      document.head.appendChild(link);
    });
  }

  /**
   * Ensure preconnect links exist for Google Fonts
   */
  private ensurePreconnect(): void {
    const preconnectGoogle = document.querySelector('link[rel="preconnect"][href="https://fonts.googleapis.com"]');
    const preconnectGstatic = document.querySelector('link[rel="preconnect"][href="https://fonts.gstatic.com"]');

    if (!preconnectGoogle) {
      const link1 = document.createElement('link');
      link1.rel = 'preconnect';
      link1.href = 'https://fonts.googleapis.com';
      document.head.appendChild(link1);
    }

    if (!preconnectGstatic) {
      const link2 = document.createElement('link');
      link2.rel = 'preconnect';
      link2.href = 'https://fonts.gstatic.com';
      link2.crossOrigin = 'anonymous';
      document.head.appendChild(link2);
    }
  }

  /**
   * Load a custom font using @font-face
   * 
   * @param config - Font configuration with fontFiles
   * @returns Promise that resolves when font is loaded
   */
  private async loadCustomFont(config: FontConfig): Promise<FontLoadResult> {
    try {
      const { family, fontFiles } = config;

      // Check if already loaded
      if (this.loadedFonts.has(family)) {
        return { success: true, family };
      }

      // Check if already loading
      if (this.loadingFonts.has(family)) {
        return await this.loadingFonts.get(family)!;
      }

      // Create loading promise
      const loadPromise = this.doLoadCustomFont(family, fontFiles!);
      this.loadingFonts.set(family, loadPromise);

      const result = await loadPromise;
      
      if (result.success) {
        this.loadedFonts.add(family);
      }
      
      this.loadingFonts.delete(family);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.warn(`[FontLoader] Failed to load custom font ${config.family}:`, errorMessage);
      return { success: false, family: config.family, error: errorMessage };
    }
  }

  /**
   * Actually load custom font by creating @font-face rule
   */
  private async doLoadCustomFont(family: string, fontFiles: NonNullable<FontConfig['fontFiles']>): Promise<FontLoadResult> {
    return new Promise((resolve) => {
      // Check if @font-face already exists
      const existingStyle = document.querySelector(`style[data-font-family="${family}"]`);
      if (existingStyle) {
        resolve({ success: true, family });
        return;
      }

      // Build src string
      const srcParts: string[] = [];
      if (fontFiles.woff2) {
        srcParts.push(`url("${fontFiles.woff2}") format("woff2")`);
      }
      if (fontFiles.woff) {
        srcParts.push(`url("${fontFiles.woff}") format("woff")`);
      }
      if (fontFiles.ttf) {
        srcParts.push(`url("${fontFiles.ttf}") format("truetype")`);
      }
      if (fontFiles.otf) {
        srcParts.push(`url("${fontFiles.otf}") format("opentype")`);
      }

      if (srcParts.length === 0) {
        resolve({ success: false, family, error: 'No font files provided' });
        return;
      }

      // Create @font-face rule
      const style = document.createElement('style');
      style.setAttribute('data-font-family', family);
      style.textContent = `
        @font-face {
          font-family: "${family}";
          src: ${srcParts.join(', ')};
          font-display: swap;
        }
      `;

      document.head.appendChild(style);

      // Wait for font to load
      if (document.fonts && document.fonts.check) {
        // Use Font Loading API if available
        const checkFont = () => {
          if (document.fonts.check(`16px "${family}"`)) {
            resolve({ success: true, family });
          } else {
            setTimeout(checkFont, 50);
          }
        };
        setTimeout(checkFont, 100);
      } else {
        // Fallback: assume loaded after a delay
        setTimeout(() => {
          resolve({ success: true, family });
        }, 500);
      }
    });
  }

  /**
   * Load a font by family name
   * Uses registered config if available, otherwise tries to detect Google Font
   * 
   * @param family - Font family name
   * @returns Promise that resolves when font is loaded
   */
  async loadFont(family: string): Promise<FontLoadResult> {
    // Remove quotes and fallback fonts
    const cleanFamily = family.split(',')[0].trim().replace(/['"]/g, '');

    // Check if already loaded
    if (this.loadedFonts.has(cleanFamily)) {
      return { success: true, family: cleanFamily };
    }

    // Check if config exists
    const config = this.fontConfigs.get(cleanFamily);
    if (config) {
      if (config.googleFontsUrl) {
        return await this.loadGoogleFont(cleanFamily, config.googleFontsUrl);
      } else if (config.fontFiles) {
        return await this.loadCustomFont(config);
      }
    }

    // Try to auto-detect Google Font
    // Common Google Fonts that might be used
    const googleFontsMap: Record<string, string> = {
      'Inter': 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
      'Roboto': 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap',
      'Roboto Mono': 'https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;700&display=swap',
      'Open Sans': 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&display=swap',
      'Lato': 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap',
      'Montserrat': 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&display=swap',
      'Poppins': 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap',
      'Source Sans Pro': 'https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@400;600;700&display=swap',
    };

    const googleFontUrl = googleFontsMap[cleanFamily];
    if (googleFontUrl) {
      return await this.loadGoogleFont(cleanFamily, googleFontUrl);
    }

    // Font not found - might be system font or not configured
    console.warn(`[FontLoader] Font "${cleanFamily}" not configured. Using system fallback.`);
    return { success: false, family: cleanFamily, error: 'Font not configured' };
  }

  /**
   * Extract font families from a style object
   * 
   * @param styles - Style object that may contain fontFamily
   * @returns Array of font family names
   */
  extractFontFamilies(styles: any): string[] {
    const families: string[] = [];

    const extract = (obj: any) => {
      if (!obj || typeof obj !== 'object') return;

      if (obj.fontFamily && typeof obj.fontFamily === 'string') {
        // Extract first font family (before comma)
        const family = obj.fontFamily.split(',')[0].trim().replace(/['"]/g, '');
        if (family && !families.includes(family)) {
          families.push(family);
        }
      }

      // Recursively check nested objects
      Object.values(obj).forEach(value => {
        if (value && typeof value === 'object') {
          extract(value);
        }
      });
    };

    extract(styles);
    return families;
  }

  /**
   * Load all fonts from a dashboard configuration
   * 
   * @param dashboard - Dashboard configuration object
   * @returns Promise that resolves when all fonts are loaded
   */
  async loadFontsFromDashboard(dashboard: any): Promise<FontLoadResult[]> {
    const families: string[] = [];

    // Extract fonts from various places
    if (dashboard.header) {
      families.push(...this.extractFontFamilies(dashboard.header.titleStyle));
      families.push(...this.extractFontFamilies(dashboard.header.descriptionStyle));
    }

    if (dashboard.theme?.commonStyles) {
      Object.values(dashboard.theme.commonStyles).forEach((styles: any) => {
        families.push(...this.extractFontFamilies(styles));
      });
    }

    if (dashboard.pages) {
      dashboard.pages.forEach((page: any) => {
        if (page.styles) {
          families.push(...this.extractFontFamilies(page.styles));
        }
      });
    }

    // Remove duplicates and system fonts
    const uniqueFamilies = [...new Set(families)].filter(family => {
      const lower = family.toLowerCase();
      return !lower.includes('system') && 
             !lower.includes('sans-serif') && 
             !lower.includes('serif') && 
             !lower.includes('monospace');
    });

    // Load all fonts
    const results = await Promise.all(
      uniqueFamilies.map(family => this.loadFont(family))
    );

    return results;
  }

  /**
   * Clear loaded fonts cache (useful for testing)
   */
  clearCache(): void {
    this.loadedFonts.clear();
    this.loadingFonts.clear();
  }
}

// Export singleton instance
export const fontLoader = new FontLoader();
