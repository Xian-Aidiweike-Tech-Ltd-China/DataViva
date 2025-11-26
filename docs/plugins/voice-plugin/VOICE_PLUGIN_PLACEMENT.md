# Voice Recognition Plugin Placement Guide

## 🎤 Answer: Where to Put Your Voice Recognition Plugin

For a plugin that recognizes voice and transforms it into dashboard events, place it in:

### **Recommended Location:**
```
src/plugins/utility/voice-recognition-plugin/
```

**Category**: `'utility'`  
**Type**: `'input'` (or `'control'` if you add it to PluginType)

## 🎯 Why Utility Plugin?

Your voice recognition plugin:
- ✅ Doesn't render visualizations (not a presentation plugin)
- ✅ Doesn't fetch data (not a data source plugin)
- ✅ Provides a service (recognizes voice)
- ✅ Emits events (transforms voice → dashboard events)
- ✅ Runs in background (utility/service)

**This is exactly what utility plugins are for!**

## 📁 Directory Structure

```
src/plugins/
├── presentation/          # Visualization plugins (charts, tables, etc.)
├── data-source/          # Data fetching plugins (APIs, databases, etc.)
└── utility/              # ← PUT YOUR PLUGIN HERE
    └── voice-recognition-plugin/
        ├── src/
        │   ├── index.ts
        │   ├── utils/
        │   │   ├── speechRecognition.ts
        │   │   └── eventMapper.ts
        │   └── types/
        │       └── index.ts
        ├── plugin-list.ts
        └── package.json
```

## 🚀 Quick Start

### Option 1: Use Interactive Creator (Easiest)

```bash
yarn create-plugin-interactive
```ts

When prompted:
- **Plugin type**: Choose `3. Utility`
- **Plugin subtype**: Choose `1. input`
- **Name**: `voice-recognition`

The tool will:
- ✅ Create the plugin in the correct location
- ✅ Set up the structure
- ✅ Auto-register it

### Option 2: Create Manually

1. **Create directory**:
   ```bash
   mkdir -p src/plugins/utility/voice-recognition-plugin/src
   ```ts

2. **Copy template**:
   ```bash
   cp -r src/plugins/templates/utility-plugin-template/* \
         src/plugins/utility/voice-recognition-plugin/
   ```

3. **Update files** with your plugin logic

4. **Register** in `src/plugins/index.ts`

## 📋 Plugin Configuration

### plugin-list.ts
```typescript
export const pluginList: PluginListConfig = {
  id: 'voice-recognition',
  name: 'Voice Recognition Plugin',
  category: 'utility',  // ← Must be 'utility'
  type: 'input',        // ← or 'control'
  description: 'Recognizes voice and transforms it into dashboard events',
  capabilities: ['listen', 'recognize', 'emit-events'],
  // ... rest of config
};
```

### Base Class
```typescript
import { BasePlugin } from '@/plugins/base/BasePlugin';

export default class VoiceRecognitionPlugin extends BasePlugin {
  // Extends BasePlugin (not BasePresentationPlugin)
  // No render() method needed (unless you want a UI)
}
```

## 🎨 Optional: Add UI

If you want a visible UI (microphone button, status indicator), you can:

1. **Keep it as utility** and add a simple `render()` method
2. **Or make it a presentation plugin** with type `'control'`

For most cases, **utility without UI is recommended** - it runs in the background and emits events.

## 📚 Full Guide

See [VOICE_RECOGNITION_PLUGIN_GUIDE.md](./VOICE_RECOGNITION_PLUGIN_GUIDE.md) for:
- Complete implementation example
- Event emission patterns
- Command mapping strategies
- Error handling

## ✅ Summary

**Location**: `src/plugins/utility/voice-recognition-plugin/`  
**Category**: `'utility'`  
**Type**: `'input'`  
**Base Class**: `BasePlugin`  
**Template**: `utility-plugin-template`

---

**That's it!** Your voice recognition plugin belongs in the utility category.

