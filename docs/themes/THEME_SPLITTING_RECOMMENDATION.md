# Theme File Splitting Recommendation

## 📊 Current State

- **File Size**: 104KB, 170 lines
- **Structure**:
  - `tokens` (~44 lines): Design tokens (colors, spacing, typography)
  - `commonStyles` (~115 lines): Component styles (panel, header, table, chart, etc.)
  - `backgrounds` (~10 lines): Background patterns

## ✅ Recommendation: **YES, Split the Theme File**

### Benefits

1. **Consistency**: Matches the split-file architecture pattern already used for `dataSources` and `pages`
2. **Maintainability**: Smaller, focused files are easier to work with
3. **Collaboration**: Multiple developers can work on different theme aspects without conflicts
4. **Organization**: Clear separation between design tokens and component styles
5. **Version Control**: Smaller diffs make changes easier to review

### Proposed Structure

```ts
public/demo-dashboard-split/
  ├── theme-tokens.json      (design tokens: colors, spacing, typography)
  ├── theme-common-styles.json (component styles: panel, header, table, chart, etc.)
  └── theme-backgrounds.json   (background patterns)
```

### Implementation Approach

1. **Update TypeScript Interface**: Allow `theme` to be `string | string[]` in `SplitDashboardManifest`
2. **Update Loader Logic**: Handle theme arrays similar to `dataSources`, but with deep merging
3. **Update Manifest**: Change `theme.json` to array of theme files
4. **Split Current Theme**: Create three separate files from existing `theme.json`

### Deep Merge Strategy

Unlike `dataSources` which uses `Object.assign`, theme files need **deep merging** to properly combine:
- `tokens` objects
- `commonStyles` objects  
- `backgrounds` objects

## 🔄 Alternative: Keep Single File

If you prefer to keep a single file:
- ✅ Simpler loading logic
- ✅ All theme data in one place
- ❌ Larger file (104KB)
- ❌ Less flexible for team collaboration

## 📝 Decision

**Recommendation**: Implement theme splitting for better maintainability and consistency with the architecture.

