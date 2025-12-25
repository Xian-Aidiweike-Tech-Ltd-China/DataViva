/**
 * Built-in Data Transformations
 * 
 * This module registers common data transformations that can be used
 * in JSON Schema configurations via the transformation registry.
 * 
 * These transformations are automatically registered when the module is imported.
 */

import { TransformationRegistry } from './transformation-registry';
import { ExpressionEngine } from './expression-engine';

/**
 * Register all built-in transformations
 * 
 * This function should be called during application initialization
 * to make built-in transformations available.
 */
export function registerBuiltInTransformations(): void {
  // Temperature conversions
  TransformationRegistry.register(
    'fahrenheit-to-celsius',
    (value: any) => {
      if (typeof value !== 'number') return value;
      return (value - 32) * 5 / 9;
    },
    {
      name: 'Fahrenheit to Celsius',
      description: 'Converts temperature from Fahrenheit to Celsius',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'celsius-to-fahrenheit',
    (value: any) => {
      if (typeof value !== 'number') return value;
      return (value * 9 / 5) + 32;
    },
    {
      name: 'Celsius to Fahrenheit',
      description: 'Converts temperature from Celsius to Fahrenheit',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'kelvin-to-celsius',
    (value: any) => {
      if (typeof value !== 'number') return value;
      return value - 273.15;
    },
    {
      name: 'Kelvin to Celsius',
      description: 'Converts temperature from Kelvin to Celsius',
      version: '0.1.0'
    }
  );

  // Currency formatting
  TransformationRegistry.register(
    'currency-format',
    (value: any, config?: { currency?: string; locale?: string; minimumFractionDigits?: number; maximumFractionDigits?: number }) => {
      if (typeof value !== 'number') return String(value);
      
      const currency = config?.currency || 'USD';
      const locale = config?.locale || 'en-US';
      
      try {
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: currency,
          minimumFractionDigits: config?.minimumFractionDigits,
          maximumFractionDigits: config?.maximumFractionDigits
        }).format(value);
      } catch (error) {
        console.warn('[currency-format] Invalid currency or locale, returning formatted number:', error);
        return new Intl.NumberFormat(locale).format(value);
      }
    },
    {
      name: 'Currency Format',
      description: 'Formats a number as currency',
      version: '0.1.0'
    }
  );

  // Number formatting
  TransformationRegistry.register(
    'number-format',
    (value: any, config?: { locale?: string; minimumFractionDigits?: number; maximumFractionDigits?: number; style?: 'decimal' | 'percent' }) => {
      if (typeof value !== 'number') return String(value);
      
      const locale = config?.locale || 'en-US';
      const style = config?.style || 'decimal';
      
      try {
        return new Intl.NumberFormat(locale, {
          style: style,
          minimumFractionDigits: config?.minimumFractionDigits,
          maximumFractionDigits: config?.maximumFractionDigits
        }).format(value);
      } catch (error) {
        console.warn('[number-format] Invalid locale, returning default format:', error);
        return value.toString();
      }
    },
    {
      name: 'Number Format',
      description: 'Formats a number with locale-specific formatting',
      version: '0.1.0'
    }
  );

  // Date formatting
  TransformationRegistry.register(
    'date-format',
    (value: any, config?: { format?: string; locale?: string; timeZone?: string }) => {
      let date: Date;
      
      if (value instanceof Date) {
        date = value;
      } else if (typeof value === 'string' || typeof value === 'number') {
        date = new Date(value);
      } else {
        return String(value);
      }

      if (isNaN(date.getTime())) {
        return String(value);
      }

      const locale = config?.locale || 'en-US';
      const formatOptions: Intl.DateTimeFormatOptions = {
        timeZone: config?.timeZone
      };

      // Parse format string to Intl options
      if (config?.format) {
        const format = config.format.toLowerCase();
        
        if (format.includes('date') && format.includes('time')) {
          formatOptions.dateStyle = 'short';
          formatOptions.timeStyle = 'short';
        } else if (format.includes('date')) {
          formatOptions.dateStyle = 'short';
        } else if (format.includes('time')) {
          formatOptions.timeStyle = 'short';
        } else if (format.includes('iso')) {
          return date.toISOString();
        } else if (format.includes('timestamp')) {
          return date.getTime().toString();
        }
      } else {
        // Default format
        formatOptions.dateStyle = 'short';
        formatOptions.timeStyle = 'short';
      }

      try {
        return new Intl.DateTimeFormat(locale, formatOptions).format(date);
      } catch (error) {
        console.warn('[date-format] Error formatting date, returning ISO string:', error);
        return date.toISOString();
      }
    },
    {
      name: 'Date Format',
      description: 'Formats a date value',
      version: '0.1.0'
    }
  );

  // Array operations
  TransformationRegistry.register(
    'array-sum',
    (value: any, config?: { field?: string }) => {
      if (!Array.isArray(value)) return value;
      
      const field = config?.field || 'value';
      return value.reduce((sum: number, item: any) => {
        const fieldValue = typeof item === 'object' && item !== null ? item[field] : item;
        return sum + (typeof fieldValue === 'number' ? fieldValue : 0);
      }, 0);
    },
    {
      name: 'Array Sum',
      description: 'Sums numeric values in an array',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'array-average',
    (value: any, config?: { field?: string }) => {
      if (!Array.isArray(value) || value.length === 0) return value;
      
      const field = config?.field || 'value';
      const sum = value.reduce((acc: number, item: any) => {
        const fieldValue = typeof item === 'object' && item !== null ? item[field] : item;
        return acc + (typeof fieldValue === 'number' ? fieldValue : 0);
      }, 0);
      
      return sum / value.length;
    },
    {
      name: 'Array Average',
      description: 'Calculates the average of numeric values in an array',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'array-max',
    (value: any, config?: { field?: string }) => {
      if (!Array.isArray(value) || value.length === 0) return value;
      
      const field = config?.field || 'value';
      return value.reduce((max: number, item: any) => {
        const fieldValue = typeof item === 'object' && item !== null ? item[field] : item;
        return Math.max(max, typeof fieldValue === 'number' ? fieldValue : -Infinity);
      }, -Infinity);
    },
    {
      name: 'Array Max',
      description: 'Finds the maximum value in an array',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'runway-ab-width-to-corners',
    (value: any, config?: {
      from?: string;
      runwayPath?: string;
      A?: string;
      B?: string;
      widthMeters?: string;
      slopeDeg?: string;
      heightA?: string;
      heightB?: string;
    }) => {
      const getByPath = (obj: any, path?: string): any => {
        if (!path) return undefined;
        if (typeof path !== 'string') return undefined;
        const trimmed = path.trim();
        if (!trimmed.startsWith('$.')) return (obj as any)?.[trimmed];
        const parts = trimmed.slice(2).split('.').filter(Boolean);
        let cur: any = obj;
        for (const part of parts) {
          if (cur === null || cur === undefined) return undefined;
          const match = /^(.+?)\[(\d+)\]$/.exec(part);
          if (match) {
            const key = match[1];
            const idx = Number(match[2]);
            cur = (cur as any)[key];
            if (!Array.isArray(cur) || idx < 0 || idx >= cur.length) return undefined;
            cur = cur[idx];
          } else {
            cur = (cur as any)[part];
          }
        }
        return cur;
      };

      const root0 = value && typeof value === 'object' ? value : {};
      const root = config?.from ? (getByPath(root0, config.from) ?? root0) : root0;
      const runwayRoot = config?.runwayPath
        ? (getByPath(root, config.runwayPath) ?? root)
        : ((root as any).runway || (root as any).runwayParams || (root as any).path || root);

      const A = config?.A ? getByPath(runwayRoot, config.A) : (runwayRoot?.A || runwayRoot?.a || runwayRoot?.start || runwayRoot?.from);
      const B = config?.B ? getByPath(runwayRoot, config.B) : (runwayRoot?.B || runwayRoot?.b || runwayRoot?.end || runwayRoot?.to);

      const normalizePos = (p: any) => {
        if (!p || typeof p !== 'object') return undefined;
        const longitude = p.longitude ?? p.lon ?? p.lng;
        const latitude = p.latitude ?? p.lat;
        const height = p.height ?? p.alt ?? p.elevation;
        if (typeof longitude !== 'number' || typeof latitude !== 'number') return undefined;
        return { longitude, latitude, height: typeof height === 'number' ? height : undefined };
      };

      const Aw = normalizePos(A);
      const Bw = normalizePos(B);
      if (!Aw || !Bw) return undefined;

      const widthMetersRaw = config?.widthMeters ? getByPath(runwayRoot, config.widthMeters) : (runwayRoot?.widthMeters ?? runwayRoot?.width ?? runwayRoot?.w);
      const widthMeters = typeof widthMetersRaw === 'number' ? widthMetersRaw : undefined;
      if (typeof widthMeters !== 'number') return undefined;

      const slopeDegRaw = config?.slopeDeg ? getByPath(runwayRoot, config.slopeDeg) : (runwayRoot?.slopeDeg ?? runwayRoot?.glideSlopeDeg ?? runwayRoot?.pitchDeg);
      const slopeDeg = typeof slopeDegRaw === 'number' ? slopeDegRaw : undefined;
      const heightARaw = config?.heightA ? getByPath(runwayRoot, config.heightA) : runwayRoot?.heightA;
      const heightBRaw = config?.heightB ? getByPath(runwayRoot, config.heightB) : runwayRoot?.heightB;
      const heightA = typeof heightARaw === 'number' ? heightARaw : undefined;
      const heightB = typeof heightBRaw === 'number' ? heightBRaw : undefined;

      const R = 6378137;
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      const toDeg = (rad: number) => (rad * 180) / Math.PI;

      const lat1 = toRad(Aw.latitude);
      const lat2 = toRad(Bw.latitude);
      const dLat = toRad(Bw.latitude - Aw.latitude);
      const dLon = toRad(Bw.longitude - Aw.longitude);

      const sinDLat = Math.sin(dLat / 2);
      const sinDLon = Math.sin(dLon / 2);
      const hav = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
      const c = 2 * Math.atan2(Math.sqrt(hav), Math.sqrt(1 - hav));
      const distanceMeters = R * c;

      const y = Math.sin(dLon) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
      const bearing = Math.atan2(y, x);

      const aH = typeof heightA === 'number' ? heightA : (typeof Aw.height === 'number' ? Aw.height : 0);
      let bH: number;
      if (typeof heightB === 'number') {
        bH = heightB;
      } else if (typeof Bw.height === 'number') {
        bH = Bw.height;
      } else if (typeof slopeDeg === 'number') {
        bH = aH + Math.tan((slopeDeg * Math.PI) / 180) * distanceMeters;
      } else {
        bH = aH;
      }

      const halfW = widthMeters / 2;
      const sinB = Math.sin(bearing);
      const cosB = Math.cos(bearing);

      const offsetFromA = (alongMeters: number, sideMeters: number, height: number) => {
        const east = sinB * alongMeters + cosB * sideMeters;
        const north = cosB * alongMeters - sinB * sideMeters;
        const dLatRad = north / R;
        const dLonRad = east / (R * Math.cos(lat1));
        return {
          longitude: Aw.longitude + toDeg(dLonRad),
          latitude: Aw.latitude + toDeg(dLatRad),
          height,
        };
      };

      return [
        offsetFromA(0, halfW, aH),
        offsetFromA(0, -halfW, aH),
        offsetFromA(distanceMeters, -halfW, bH),
        offsetFromA(distanceMeters, halfW, bH),
      ];
    },
    {
      name: 'Runway AB Width To Corners',
      description: 'Computes 4 polygon corners with per-point heights from runway A/B/width/slope inputs',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'array-min',
    (value: any, config?: { field?: string }) => {
      if (!Array.isArray(value) || value.length === 0) return value;
      
      const field = config?.field || 'value';
      return value.reduce((min: number, item: any) => {
        const fieldValue = typeof item === 'object' && item !== null ? item[field] : item;
        return typeof fieldValue === 'number' && fieldValue < min ? fieldValue : min;
      }, Infinity);
    },
    {
      name: 'Array Min',
      description: 'Finds the minimum value in an array',
      version: '0.1.0'
    }
  );

  // Unit conversions
  TransformationRegistry.register(
    'meters-to-feet',
    (value: any) => {
      if (typeof value !== 'number') return value;
      return value * 3.28084;
    },
    {
      name: 'Meters to Feet',
      description: 'Converts length from meters to feet',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'feet-to-meters',
    (value: any) => {
      if (typeof value !== 'number') return value;
      return value / 3.28084;
    },
    {
      name: 'Feet to Meters',
      description: 'Converts length from feet to meters',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'kilograms-to-pounds',
    (value: any) => {
      if (typeof value !== 'number') return value;
      return value * 2.20462;
    },
    {
      name: 'Kilograms to Pounds',
      description: 'Converts weight from kilograms to pounds',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'pounds-to-kilograms',
    (value: any) => {
      if (typeof value !== 'number') return value;
      return value / 2.20462;
    },
    {
      name: 'Pounds to Kilograms',
      description: 'Converts weight from pounds to kilograms',
      version: '0.1.0'
    }
  );

  // Percentage
  TransformationRegistry.register(
    'to-percentage',
    (value: any, config?: { decimals?: number }) => {
      if (typeof value !== 'number') return value;
      const decimals = config?.decimals ?? 2;
      return (value * 100).toFixed(decimals) + '%';
    },
    {
      name: 'To Percentage',
      description: 'Converts a decimal to percentage string',
      version: '0.1.0'
    }
  );

  // Rounding
  TransformationRegistry.register(
    'round',
    (value: any, config?: { decimals?: number }) => {
      if (typeof value !== 'number') return value;
      const decimals = config?.decimals ?? 0;
      return Number(value.toFixed(decimals));
    },
    {
      name: 'Round',
      description: 'Rounds a number to specified decimal places',
      version: '0.1.0'
    }
  );

  // String operations
  TransformationRegistry.register(
    'uppercase',
    (value: any) => {
      if (typeof value !== 'string') return String(value);
      return value.toUpperCase();
    },
    {
      name: 'Uppercase',
      description: 'Converts a string to uppercase',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'lowercase',
    (value: any) => {
      if (typeof value !== 'string') return String(value);
      return value.toLowerCase();
    },
    {
      name: 'Lowercase',
      description: 'Converts a string to lowercase',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'capitalize',
    (value: any) => {
      if (typeof value !== 'string') return String(value);
      return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    },
    {
      name: 'Capitalize',
      description: 'Capitalizes the first letter of a string',
      version: '0.1.0'
    }
  );

  // Type conversions
  TransformationRegistry.register(
    'to-string',
    (value: any) => {
      return String(value);
    },
    {
      name: 'To String',
      description: 'Converts any value to string',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'object-to-kv-rows',
    (value: any, config?: { stringifyObjects?: boolean }) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return value;

      const stringifyObjects = config?.stringifyObjects !== false;
      const safeStringify = (v: any): string => {
        try {
          if (typeof v === 'string') return v;
          return JSON.stringify(v);
        } catch {
          return String(v);
        }
      };

      return Object.entries(value).map(([key, v]) => ({
        key,
        value: (stringifyObjects && v !== null && typeof v === 'object') ? safeStringify(v) : v
      }));
    },
    {
      name: 'Object To Key/Value Rows',
      description: 'Converts a plain object into an array of {key,value} rows for table display',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'kv-rows-stringify-values',
    (value: any, config?: { stringifyObjects?: boolean }) => {
      if (!Array.isArray(value)) return value;

      const stringifyObjects = config?.stringifyObjects !== false;
      const safeStringify = (v: any): string => {
        try {
          if (typeof v === 'string') return v;
          return JSON.stringify(v);
        } catch {
          return String(v);
        }
      };

      return value.map((row: any) => {
        if (!row || typeof row !== 'object') return row;
        const v = (row as any).value;
        if (!stringifyObjects) return row;
        if (v !== null && typeof v === 'object') {
          return { ...(row as any), value: safeStringify(v) };
        }
        return row;
      });
    },
    {
      name: 'KV Rows Stringify Values',
      description: 'Stringifies object/array values inside an array of {key,value} rows for table display',
      version: '0.1.0'
    }
  );

  TransformationRegistry.register(
    'to-number',
    (value: any) => {
      const num = Number(value);
      return isNaN(num) ? 0 : num;
    },
    {
      name: 'To Number',
      description: 'Converts value to number',
      version: '0.1.0'
    }
  );

  // Boolean operations
  TransformationRegistry.register(
    'to-boolean',
    (value: any) => {
      if (typeof value === 'boolean') return value;
      if (typeof value === 'string') {
        const lower = value.toLowerCase();
        return lower === 'true' || lower === '1' || lower === 'yes';
      }
      return Boolean(value);
    },
    {
      name: 'To Boolean',
      description: 'Converts a value to boolean',
      version: '0.1.0'
    }
  );

  // Expression evaluation (JSONata)
  TransformationRegistry.register(
    'expression',
    async (value: any, config?: { language?: string; expression?: string }) => {
      if (!config?.expression) {
        console.warn('[expression] No expression provided');
        return value;
      }

      const language = config.language || 'jsonata';

      const result = await ExpressionEngine.evaluate(
        config.expression,
        value,
        language
      );

      if (!result.success) {
        const formattedError = (() => {
          const err: any = result.error;
          if (typeof err === 'string') return err;
          if (err && typeof err === 'object') {
            if (typeof err.message === 'string') return err.message;
            if (typeof err.stack === 'string') return err.stack;
            try {
              return JSON.stringify(err);
            } catch {
              return String(err);
            }
          }
          return String(err);
        })();
        console.error(`[expression] Evaluation error: ${formattedError}`);
        return value; // Return original value on error
      }

      const evaluatedValue = result.value;

      // JSONata may return a "sequence" object that looks array-like, and in some builds it can
      // even be a real Array with an extra property { sequence: true }. ECharts expects a plain
      // JS array for axis categories/series values.
      if (
        Array.isArray(evaluatedValue) &&
        (evaluatedValue as any).sequence === true
      ) {
        return [...evaluatedValue];
      }

      if (
        evaluatedValue &&
        typeof evaluatedValue === 'object' &&
        !Array.isArray(evaluatedValue) &&
        (evaluatedValue as any).sequence === true &&
        typeof (evaluatedValue as any).length === 'number'
      ) {
        return Array.from(evaluatedValue as any);
      }

      if (
        evaluatedValue &&
        typeof evaluatedValue === 'object' &&
        !Array.isArray(evaluatedValue) &&
        typeof (evaluatedValue as any)[Symbol.iterator] === 'function'
      ) {
        return Array.from(evaluatedValue as any);
      }

      return evaluatedValue;
    },
    {
      name: 'Expression Evaluation',
      description: 'Evaluates safe expressions using JSONata or other expression languages. Install jsonata: yarn add jsonata',
      version: '0.1.0'
    }
  );
}

// Note: Built-in transformations are registered by CorePlatform.initialize()
// during application startup. Do NOT auto-register here to avoid duplicate registration.
// If you need to register them manually, call registerBuiltInTransformations() explicitly.

