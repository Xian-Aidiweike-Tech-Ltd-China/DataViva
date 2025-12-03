# MVP Plan: 16-Hour JSON Schema Simplification

## ⏱️ Time Allocation (16 hours total)

### Hour 1-2: Schema Simplification (Core Changes)
**Priority: CRITICAL**

#### Task 1.1: Remove Redundant `name` Fields (30 min)
- Remove `name` field from FieldSchema (field key is the name)
- Update schema validator to handle both old and new format
- **Files to modify**:
  - `src/core/schemas/DataSourceSchema.ts`
  - `src/core/data/DataSourceSchemaValidator.ts`

#### Task 1.2: Simplify Array Item Definitions (30 min)
- Replace verbose `items` object with `itemType` shortcut
- Support both formats for backward compatibility
- **Files to modify**:
  - `src/core/schemas/DataSourceSchema.ts`

#### Task 1.3: Add Smart Defaults (1 hour)
- Implement default values for common fields:
  - `type: "http"` for data sources
  - `refreshInterval: 10000`
  - `cache.enabled: false`
- **Files to modify**:
  - `src/core/platform/CorePlatform.ts`
  - `src/plugins/data-source/http-api-plugin/src/index.ts`

### Hour 3-5: Template System (High Impact)
**Priority: HIGH**

#### Task 2.1: Create Template Definitions (1 hour)
- Create 5 essential templates:
  1. `time-series.json` - Simple time series chart
  2. `multi-series.json` - Multi-series chart
  3. `status-metrics.json` - Status/metric data
  4. `table-data.json` - Table/list data
  5. `coordinates.json` - GIS coordinate data
- **Files to create**:
  - `docs/json-schema/templates/time-series.json`
  - `docs/json-schema/templates/multi-series.json`
  - `docs/json-schema/templates/status-metrics.json`
  - `docs/json-schema/templates/table-data.json`
  - `docs/json-schema/templates/coordinates.json`

#### Task 2.2: Template Expander Tool (2 hours)
- CLI tool to expand templates to full schemas
- **Files to create**:
  - `tools/schema-template.ts`
- **Usage**:
  ```bash
  yarn schema-template time-series --xField time --yField value --output schema.json
  ```

### Hour 6-8: Schema Inference Tool (High Impact)
**Priority: HIGH**

#### Task 3.1: Basic Type Inference (2 hours)
- Analyze JSON data and infer types
- Detect arrays, objects, primitives
- **Files to create**:
  - `tools/schema-infer.ts`
- **Usage**:
  ```bash
  yarn schema-infer sample-data.json --output schema.json
  ```

#### Task 3.2: Data Mapping Suggestions (1 hour)
- Suggest data mappings based on field names
- Detect common patterns (xField, yField, etc.)
- **Files to modify**:
  - `tools/schema-infer.ts`

### Hour 9-11: Enhanced Validation & Error Messages
**Priority: MEDIUM**

#### Task 4.1: User-Friendly Error Formatter (1.5 hours)
- Transform technical errors into readable messages
- Add suggestions and examples
- **Files to create**:
  - `tools/schema-error-formatter.ts`

#### Task 4.2: Enhanced Validator (1.5 hours)
- Integrate error formatter into validator
- Add `--fix` flag for auto-fixing common issues
- **Files to modify**:
  - `tools/dashboard-validator.ts`

### Hour 12-14: Quick Start Documentation
**Priority: HIGH**

#### Task 5.1: Quick Start Guide (1 hour)
- Create minimal working examples
- 5-minute getting started tutorial
- **Files to create**:
  - `docs/json-schema/QUICK_START.md`
  - `docs/json-schema/QUICK_START_CN.md`

#### Task 5.2: Cheat Sheet (1 hour)
- One-page reference for common patterns
- Visual examples
- **Files to create**:
  - `docs/json-schema/CHEAT_SHEET.md`
  - `docs/json-schema/CHEAT_SHEET_CN.md`

#### Task 5.3: Template Documentation (1 hour)
- Document all templates with examples
- **Files to create**:
  - `docs/json-schema/TEMPLATES.md`
  - `docs/json-schema/TEMPLATES_CN.md`

### Hour 15-16: Testing & Polish
**Priority: CRITICAL**

#### Task 6.1: Test All Tools (1 hour)
- Test template generator
- Test schema inference
- Test validation improvements
- Verify backward compatibility

#### Task 6.2: Update Main Documentation (1 hour)
- Add links to new tools in main docs
- Update architecture docs with simplified examples
- Create migration guide

## 📋 Detailed Implementation Checklist

### Phase 1: Core Simplification (2 hours)
- [ ] Remove redundant `name` fields from schema
- [ ] Add backward compatibility for old format
- [ ] Simplify array item definitions
- [ ] Implement smart defaults
- [ ] Test with existing dashboards

### Phase 2: Templates (3 hours)
- [ ] Create 5 template JSON files
- [ ] Build template expander CLI tool
- [ ] Add template validation
- [ ] Test template expansion
- [ ] Document template usage

### Phase 3: Inference Tool (3 hours)
- [ ] Build type inference algorithm
- [ ] Add data mapping suggestions
- [ ] Test with various data samples
- [ ] Add error handling
- [ ] Document usage

### Phase 4: Validation Improvements (3 hours)
- [ ] Create error formatter
- [ ] Enhance validator with friendly messages
- [ ] Add auto-fix functionality
- [ ] Test error messages
- [ ] Document improvements

### Phase 5: Documentation (3 hours)
- [ ] Write quick start guide (EN/CN)
- [ ] Create cheat sheet (EN/CN)
- [ ] Document templates (EN/CN)
- [ ] Add examples
- [ ] Review and polish

### Phase 6: Testing & Integration (2 hours)
- [ ] Test all new tools
- [ ] Verify backward compatibility
- [ ] Update main documentation
- [ ] Create summary document
- [ ] Final review

## 🎯 MVP Success Criteria

### Must Have (MVP)
1. ✅ **5 working templates** for common patterns
2. ✅ **Template generator CLI** tool
3. ✅ **Schema inference** from sample data
4. ✅ **Improved error messages** with suggestions
5. ✅ **Quick start guide** (EN/CN)
6. ✅ **Cheat sheet** (EN/CN)

### Nice to Have (If Time Permits)
- [ ] Visual schema builder (defer to post-MVP)
- [ ] Web-based wizard (defer to post-MVP)
- [ ] VS Code extension (defer to post-MVP)
- [ ] Mode conversion tool (defer to post-MVP)

## 🚀 Quick Start Implementation Order

### Hour 1-2: Foundation
1. Start with schema simplification (highest impact)
2. Ensure backward compatibility
3. Test with existing dashboards

### Hour 3-5: Templates
1. Create template files (quick win)
2. Build simple expander tool
3. Test with real examples

### Hour 6-8: Inference
1. Build basic type inference
2. Add mapping suggestions
3. Test with various samples

### Hour 9-11: Validation
1. Improve error messages
2. Add auto-fix
3. Test error scenarios

### Hour 12-14: Docs
1. Quick start guide
2. Cheat sheet
3. Template docs

### Hour 15-16: Polish
1. Test everything
2. Update main docs
3. Final review

## 📝 Implementation Notes

### Template Format
```json
{
  "template": "time-series",
  "description": "Time series chart data",
  "parameters": {
    "xField": { "type": "string", "default": "time" },
    "yField": { "type": "string", "default": "value" }
  },
  "schema": {
    "type": "object",
    "fields": {
      "{{xField}}": {
        "type": "array",
        "itemType": "string",
        "description": "X-axis labels"
      },
      "{{yField}}": {
        "type": "array",
        "itemType": "number",
        "description": "Y-axis values"
      }
    }
  },
  "dataMapping": {
    "xField": "{{xField}}",
    "yField": "{{yField}}"
  }
}
```

### Schema Inference Algorithm
1. Analyze JSON structure
2. Detect root type (object/array)
3. For each field:
   - Detect type (string/number/boolean/array/object)
   - For arrays: detect item type
   - For objects: recurse
4. Suggest data mappings based on field names:
   - Fields with "time", "date", "x" → xField
   - Fields with "value", "count", "y" → yField
   - Fields with "name", "label" → nameField

### Error Message Format
```
❌ Schema Error: [Clear description]
   Location: [path]
   Issue: [What's wrong]
   Fix: [How to fix]
   Example: [Code example]
```

## 🔧 Tools to Create

### 1. `tools/schema-template.ts`
```typescript
// Generate schema from template
yarn schema-template <template-name> [options] --output <file>
```

### 2. `tools/schema-infer.ts`
```typescript
// Infer schema from data
yarn schema-infer <data-file> --output <schema-file>
```

### 3. Enhanced `tools/dashboard-validator.ts`
```typescript
// Validate with friendly errors
yarn validate-dashboard <file> --fix
```

## 📚 Documentation Files to Create

1. `docs/json-schema/QUICK_START.md` - 5-minute guide
2. `docs/json-schema/QUICK_START_CN.md` - Chinese version
3. `docs/json-schema/CHEAT_SHEET.md` - One-page reference
4. `docs/json-schema/CHEAT_SHEET_CN.md` - Chinese version
5. `docs/json-schema/TEMPLATES.md` - Template documentation
6. `docs/json-schema/TEMPLATES_CN.md` - Chinese version

## ✅ MVP Deliverables

1. **5 Template Files** in `docs/json-schema/templates/`
2. **3 CLI Tools** in `tools/`
3. **6 Documentation Files** in `docs/json-schema/`
4. **Schema Simplification** in core files
5. **Backward Compatibility** maintained

## 🎯 Post-MVP (Future Work)

- Visual schema builder
- Web-based wizard
- VS Code extension
- Mode conversion tool
- Schema testing framework
- Advanced templates

---

**Time Budget Summary**:
- Core Simplification: 2 hours
- Templates: 3 hours
- Inference: 3 hours
- Validation: 3 hours
- Documentation: 3 hours
- Testing: 2 hours
- **Total: 16 hours**

