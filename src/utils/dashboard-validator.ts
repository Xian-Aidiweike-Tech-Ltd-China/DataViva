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
  keyword?: string;        // Schema validation keyword (e.g., 'required', 'type', 'format')
  params?: any;            // Validation parameters
  data?: any;              // The data that was validated
  schemaPath?: string;     // Path to the schema that failed validation
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

/**
 * Validate that page element array field name is strictly 'children'
 * (components/plugins are not allowed)
 */
function validatePageChildrenField(dashboard: any): ValidationError[] {
  const errors: ValidationError[] = [];
  
  if (!dashboard || !dashboard.pages || !Array.isArray(dashboard.pages)) {
    return errors;
  }
  
  dashboard.pages.forEach((page: any, pageIndex: number) => {
    if (!page || typeof page !== 'object') return;

    if ('components' in page) {
      errors.push({
        path: `pages[${pageIndex}].components`,
        message: "Invalid field 'components'. Page element array field name must be 'children'.",
        value: (page as any).components
      });
    }

    if ('plugins' in page) {
      errors.push({
        path: `pages[${pageIndex}].plugins`,
        message: "Invalid field 'plugins'. Page element array field name must be 'children'.",
        value: (page as any).plugins
      });
    }
  });
  
  return errors;
}

/**
 * Validate children item structure:
 * - children[*].type must be 'plugin' | 'component'
 * - when type='plugin', pluginType is required
 * - when type='component', componentId is required
 */
function validateChildrenItemTypes(dashboard: any): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!dashboard || !dashboard.pages || !Array.isArray(dashboard.pages)) {
    return errors;
  }

  dashboard.pages.forEach((page: any, pageIndex: number) => {
    const children: any[] = Array.isArray(page?.children) ? page.children : [];
    children.forEach((item: any, childIndex: number) => {
      if (!item || typeof item !== 'object') return;
      const type = item.type;

      if (type !== 'plugin' && type !== 'component') {
        errors.push({
          path: `pages[${pageIndex}].children[${childIndex}].type`,
          message: "Invalid or missing field 'type'. children item 'type' must be 'plugin' or 'component'.",
          value: type
        });
        return;
      }

      if (type === 'plugin') {
        if (typeof item.pluginType !== 'string' || item.pluginType.length === 0) {
          errors.push({
            path: `pages[${pageIndex}].children[${childIndex}].pluginType`,
            message: "Missing required field 'pluginType' for plugin node. When type='plugin', pluginType is required.",
            value: item.pluginType
          });
        }
      }

      if (type === 'component') {
        if (typeof item.componentId !== 'string' || item.componentId.length === 0) {
          errors.push({
            path: `pages[${pageIndex}].children[${childIndex}].componentId`,
            message: "Missing required field 'componentId' for component node. When type='component', componentId is required.",
            value: item.componentId
          });
        }
      }
    });
  });

  return errors;
}

/**
 * Validate that page does not use misspelled children fields like `children1`.
 * This is useful when schema validation is unavailable (e.g., schema fetch fails).
 */
function validateMisspelledChildrenFields(dashboard: any): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!dashboard || !dashboard.pages || !Array.isArray(dashboard.pages)) {
    return errors;
  }

  dashboard.pages.forEach((page: any, pageIndex: number) => {
    if (!page || typeof page !== 'object') return;

    for (const key of Object.keys(page)) {
      if (key !== 'children' && key.startsWith('children')) {
        errors.push({
          path: `pages[${pageIndex}].${key}`,
          message: `Invalid field '${key}'. Page element array field name must be 'children'.`,
          value: (page as any)[key]
        });
      }
    }
  });

  return errors;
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
    if (!page || !page.children || !Array.isArray(page.children)) {
      return;
    }
    
    const pluginIds = new Map<string, number>(); // Map of plugin ID to first occurrence index
    
    page.children.forEach((plugin: any, pluginIndex: number) => {
      if (!plugin || !plugin.id) {
        return;
      }
      
      const pluginId = plugin.id;
      
      if (pluginIds.has(pluginId)) {
        const firstIndex = pluginIds.get(pluginId)!;
        errors.push({
          path: `pages[${pageIndex}].children[${pluginIndex}].id`,
          message: `Duplicate plugin ID "${pluginId}" found. First occurrence at children[${firstIndex}]. Each plugin must have a unique ID within the same page.`,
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

  const normalizeInstancePath = (instancePath?: string): string => {
    if (!instancePath || instancePath === '/') return 'root';
    const parts = instancePath
      .split('/')
      .filter(Boolean)
      .map(p => p.replace(/~1/g, '/').replace(/~0/g, '~'));

    if (parts.length === 0) return 'root';

    let out = '';
    for (const part of parts) {
      if (/^\d+$/.test(part)) {
        out += `[${part}]`;
      } else {
        out += out ? `.${part}` : part;
      }
    }
    return out;
  };
  
  // First, validate page element array naming (custom validation)
  const childrenFieldErrors = validatePageChildrenField(dashboard);
  errors.push(...childrenFieldErrors);

  // Also catch misspelled children fields like children1
  const misspelledChildrenErrors = validateMisspelledChildrenFields(dashboard);
  errors.push(...misspelledChildrenErrors);

  // Then, validate children item typing rules (custom validation)
  const childrenItemTypeErrors = validateChildrenItemTypes(dashboard);
  errors.push(...childrenItemTypeErrors);

  // Then, validate plugin ID uniqueness (custom validation)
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
        path: normalizeInstancePath(error.instancePath),
        message: error.message || 'Unknown validation error',
        value: (error as any).data,
        keyword: error.keyword,
        params: (error as any).params,
        data: (error as any).data,
        schemaPath: error.schemaPath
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
 * 格式化验证错误信息，提供详细的中文错误提示
 */
export function formatValidationErrors(errors: ValidationError[]): string {
  if (errors.length === 0) {
    return '';
  }

  // 按错误路径分组
  const errorGroups = errors.reduce((groups, error) => {
    const path = error.path.replace(/^\./, ''); // 移除开头的点
    const parts = path.split('.'); 
    const groupKey = parts.length > 1 ? parts[0] : 'root';
    
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    
    groups[groupKey].push({
      ...error,
      path: parts.slice(1).join('.') || parts[0] // 移除分组键名
    });
    
    return groups;
  }, {} as Record<string, Array<ValidationError & { path: string }>>);

  let output = '⚠️ 配置验证发现以下问题：\n\n';
  let errorCount = 1;

  // 处理每个分组的错误
  Object.entries(errorGroups).forEach(([section, sectionErrors]) => {
    // 翻译部分名称
    const sectionName = 
      section === 'root' ? '根配置' : 
      section === 'navigation' ? '导航配置' :
      section === 'metadata' ? '元数据' :
      section === 'pages' ? '页面配置' :
      section === 'tabStyle' ? '标签页样式' :
      section.charAt(0).toUpperCase() + section.slice(1);
    
    output += `## ${sectionName}\n`;

    sectionErrors.forEach(error => {
      const errorPath = error.path ? `\`${error.path}\`: ` : '';
      let errorMessage = error.message;
      
      // 根据错误类型提供更友好的消息
      if (error.keyword === 'required') {
        const missingProp = error.params?.missingProperty;
        errorMessage = `缺少必填属性 \`${missingProp}\``;
        
        // 常见必填字段的额外提示
        if (missingProp === 'createdAt') {
          errorMessage += '\n  - 请添加一个有效的 ISO 日期时间，例如: "2024-04-10T10:00:00.000Z"';
        } else if (missingProp === 'type' && section === 'navigation') {
          errorMessage += '\n  - 请指定导航类型，例如: "tabs", "sidebar", "breadcrumb"';
        } else if (missingProp === 'position' && section === 'navigation') {
          errorMessage += '\n  - 请指定导航位置，例如: "top", "left", "right", "bottom"';
        }
      } 
      // 处理额外属性错误
      else if (error.keyword === 'additionalProperties') {
        const extraProp = error.params?.additionalProperty;
        errorMessage = `不允许的属性 \`${extraProp}\``;
        
        // 常见额外属性的建议
        if (section === 'metadata' && extraProp === 'description') {
          errorMessage += '\n  - 请将描述信息放在 metadata.description 中';
        } else if (section === 'navigation' && extraProp === 'backgroundImage') {
          errorMessage += '\n  - 请将背景图片放在 navigation.background 对象中';
        } else if (section === 'tabStyle' && extraProp === 'background') {
          errorMessage += '\n  - 请使用 backgroundColor 而不是 background 来设置背景色';
        }
      } 
      // 处理类型错误
      else if (error.keyword === 'type') {
        const expectedType = error.params?.type || 'unknown';
        const actualType = typeof error.data;
        
        errorMessage = `类型错误: 期望 ${getTypeName(expectedType)}，但实际是 ${getTypeName(actualType)}`;
        
        if (expectedType === 'string') {
          errorMessage += '\n  - 请确保值用引号括起来，例如: "值"';
        } else if (expectedType === 'number') {
          errorMessage += '\n  - 请确保值是数字，不要加引号';
        } else if (expectedType === 'object') {
          errorMessage += '\n  - 请确保值是一个对象，例如: { ... }';
        } else if (expectedType === 'array') {
          errorMessage += '\n  - 请确保值是一个数组，例如: [...]';
        }
      } 
      // 处理格式错误
      else if (error.keyword === 'format') {
        const format = error.params?.format;
        
        if (format === 'date-time') {
          errorMessage = '日期时间格式不正确';
          errorMessage += '\n  - 请使用 ISO 8601 格式，例如: "2024-04-10T10:00:00.000Z"';
        } else if (format === 'uri') {
          errorMessage = 'URI 格式不正确';
          errorMessage += '\n  - 请确保是有效的 URL 或路径，例如: "https://example.com" 或 "/path/to/resource"';
        } else if (format === 'regex') {
          errorMessage = '正则表达式格式不正确';
          errorMessage += '\n  - 请确保是有效的正则表达式，例如: "^[a-zA-Z0-9]+$"';
        }
      }
      // 处理模式匹配错误
      else if (error.keyword === 'pattern') {
        const pattern = error.params?.pattern;
        
        if (pattern === '^\\d+(\\.\\d+)?(px|rem|em)$') {
          errorMessage = '尺寸格式不正确';
          errorMessage += '\n  - 请使用数字加单位，例如: "12px", "1.5rem", "2em"';
          errorMessage += '\n  - 支持的单位: px, rem, em';
        } 
        else if (pattern === '^[a-zA-Z][a-zA-Z0-9-_]*$') {
          errorMessage = '标识符格式不正确';
          errorMessage += '\n  - 只能包含字母、数字、连字符(-)和下划线(_)';
          errorMessage += '\n  - 必须以字母开头';
          errorMessage += '\n  - 例如: "myPlugin", "data-source-1", "user_profile"';
        }
      }
      
      // 添加当前值（如果可用）
      if (error.value !== undefined) {
        let valueStr = typeof error.value === 'object' 
          ? JSON.stringify(error.value) 
          : String(error.value);
        
        // 截断过长的值
        const maxLength = 100;
        if (valueStr.length > maxLength) {
          valueStr = valueStr.substring(0, maxLength) + '...';
        }
        
        errorMessage += `\n  - 当前值: ${valueStr}`;
      }
      
      output += `${errorCount}. ${errorPath}${errorMessage}\n\n`;
      errorCount++;
    });
  });

  // 添加常见问题解决方案
  output += '## 常见问题解决方案\n';
  output += '- **缺少必填字段**: 请确保所有必填字段都已提供\n';
  output += '- **类型不匹配**: 检查值类型是否正确（字符串需要引号，数字不需要）\n';
  output += '- **额外属性**: 删除未在模式中定义的属性\n';
  output += '- **格式问题**: 确保日期、颜色、尺寸等格式正确\n';
  output += '- **重复ID**: 确保所有插件ID在页面内是唯一的\n\n';

  output += '请根据上述提示修改配置文件，然后重试。';

  return output;
}

/**
 * 获取类型的中文名称
 */
function getTypeName(type: string): string {
  const typeMap: Record<string, string> = {
    'string': '字符串',
    'number': '数字',
    'boolean': '布尔值',
    'object': '对象',
    'array': '数组',
    'null': '空值',
    'integer': '整数',
    'any': '任意类型'
  };
  
  return typeMap[type] || type;
}
