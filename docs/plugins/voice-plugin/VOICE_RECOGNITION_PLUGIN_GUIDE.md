# Voice Recognition Plugin Development Guide

## 🎤 Where to Put Your Voice Recognition Plugin

For a plugin that recognizes voice and transforms it into dashboard events, you have **two options** depending on your needs:

## Option 1: Utility Plugin (Recommended) ⭐

**Location**: `src/plugins/utility/voice-recognition-plugin/`

**Use this if:**
- ✅ The plugin doesn't need a visible UI
- ✅ It runs in the background
- ✅ It only processes voice and emits events
- ✅ It's a service/utility for other plugins

**Category**: `'utility'`  
**Type**: `'control'` or create a custom type like `'input'`

### Structure:
```
src/plugins/utility/voice-recognition-plugin/
├── src/
│   ├── index.ts              # Main plugin logic
│   ├── utils/
│   │   ├── speechRecognition.ts
│   │   └── eventMapper.ts
│   └── types/
│       └── index.ts
├── plugin-list.ts
└── package.json
```

### Example plugin-list.ts:
```typescript
import VoiceRecognitionPlugin from './src/index';
import type { PluginListConfig } from '@/types/plugin-list';

export const pluginList: PluginListConfig = {
  id: 'voice-recognition',
  name: 'Voice Recognition Plugin',
  category: 'utility',  // ← Utility category
  type: 'control',      // or 'input' if you add it to PluginType
  description: 'Recognizes voice input and transforms it into dashboard events',
  capabilities: ['listen', 'recognize', 'emit-events'],
  importPath: './src/index',
  icon: '🎤',
  tags: ['voice', 'speech', 'input', 'recognition', 'utility'],
  author: 'Your Name',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      language: { type: 'string', default: 'en-US' },
      continuous: { type: 'boolean', default: true },
      interimResults: { type: 'boolean', default: false },
      eventMapping: {
        type: 'object',
        description: 'Map voice commands to dashboard events'
      }
    }
  }
};

export const pluginClass = VoiceRecognitionPlugin;
export default { pluginList, pluginClass };
```ts

### Example Implementation:
```typescript
import { BasePlugin } from '@/plugins/base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';

export default class VoiceRecognitionPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'voice-recognition',
    name: 'Voice Recognition Plugin',
    version: '0.1.0',
    type: 'control',
    description: 'Recognizes voice and emits dashboard events',
    author: 'Your Name',
    capabilities: ['listen', 'recognize', 'emit-events'],
    category: 'utility'
  };

  private recognition: any = null;
  private eventMapping: Record<string, string> = {};

  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    
    // Initialize Web Speech API
    const SpeechRecognition = (window as any).SpeechRecognition || 
                             (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      throw new Error('Speech Recognition API not supported');
    }

    this.recognition = new SpeechRecognition();
    this.recognition.lang = config?.language || 'en-US';
    this.recognition.continuous = config?.continuous ?? true;
    this.recognition.interimResults = config?.interimResults ?? false;
    
    this.eventMapping = config?.eventMapping || {};
    
    this.setupEventHandlers();
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // Utility plugins might not need rendering
    // But if you want a UI (microphone button, status indicator), add it here
    container.innerHTML = `
      <div class="voice-recognition-status">
        <button id="mic-button">🎤</button>
        <span id="status">Ready</span>
      </div>
    `;
    
    const micButton = container.querySelector('#mic-button');
    micButton?.addEventListener('click', () => this.toggleListening());
  }

  async update(data: any, config?: any): Promise<void> {
    if (config) {
      this.setConfig({ ...this.getConfig(), ...config });
      if (this.recognition) {
        this.recognition.lang = config.language || this.recognition.lang;
      }
    }
  }

  private setupEventHandlers(): void {
    if (!this.recognition) return;

    this.recognition.onresult = (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript;
      this.processVoiceCommand(transcript);
    };

    this.recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      this.emit('voice:error', { error: event.error });
    };

    this.recognition.onend = () => {
      if (this.getConfig().continuous) {
        this.recognition?.start();
      }
    };
  }

  private processVoiceCommand(transcript: string): void {
    const command = transcript.toLowerCase().trim();
    
    // Map voice commands to dashboard events
    for (const [voiceCommand, eventName] of Object.entries(this.eventMapping)) {
      if (command.includes(voiceCommand.toLowerCase())) {
        // Emit dashboard event
        this.emit('dashboard:event', {
          event: eventName,
          source: 'voice',
          transcript: command
        });
        
        // Also emit typed event for platform-wide communication
        this.handleInteraction('voice-command', null, {
          command,
          event: eventName
        });
        
        return;
      }
    }
    
    // Emit raw voice command event
    this.emit('voice:command', { transcript: command });
  }

  startListening(): void {
    if (this.recognition && !this.recognition.running) {
      this.recognition.start();
      this.emit('voice:started', {});
    }
  }

  stopListening(): void {
    if (this.recognition && this.recognition.running) {
      this.recognition.stop();
      this.emit('voice:stopped', {});
    }
  }

  toggleListening(): void {
    if (this.recognition?.running) {
      this.stopListening();
    } else {
      this.startListening();
    }
  }

  async destroy(): Promise<void> {
    this.stopListening();
    this.recognition = null;
  }
}
```ts

## Option 2: Presentation Plugin with Control Type

**Location**: `src/plugins/presentation/voice-recognition-plugin/`

**Use this if:**
- ✅ You want a visible UI (microphone button, status indicator)
- ✅ Users need to interact with it visually
- ✅ It's part of the dashboard UI

**Category**: `'visualization'`  
**Type**: `'control'`

### Structure:
```
src/plugins/presentation/voice-recognition-plugin/
├── src/
│   ├── index.ts
│   ├── components/
│   │   └── VoiceRecognition.vue  # UI component
│   └── utils/
│       └── speechRecognition.ts
├── plugin-list.ts
└── package.json
```

### Differences:
- Extends `BasePresentationPlugin` instead of `BasePlugin`
- Has a visible UI component
- Can be placed in dashboard layouts
- Users can see and interact with it

## 🎯 Recommendation

**For your use case (voice → dashboard events), I recommend Option 1 (Utility Plugin)** because:

1. ✅ It's a background service, not a visualization
2. ✅ It doesn't need to be in the dashboard layout
3. ✅ It can run globally and serve all plugins
4. ✅ Cleaner separation of concerns

## 📝 Steps to Create

1. **Create the utility directory** (if it doesn't exist):
   ```bash
   mkdir -p src/plugins/utility
   ```ts

2. **Create your plugin**:
   ```bash
   yarn create-plugin-interactive
   # Choose: type = utility (or create manually)
   ```ts

3. **Or create manually**:
   ```bash
   mkdir -p src/plugins/utility/voice-recognition-plugin/src
   ```ts

4. **Follow the standard plugin structure** (same as other plugins)

5. **Register in** `src/plugins/index.ts`:
   ```typescript
   import voiceRecognitionPluginList from './utility/voice-recognition-plugin/plugin-list';
   
   export const pluginLists = [
     // ... existing plugins
     voiceRecognitionPluginList.pluginList,
   ];
   
   export const pluginClasses = {
     // ... existing plugins
     'voice-recognition': voiceRecognitionPluginList.pluginClass,
   };
   ```

## 🔧 Implementation Tips

### 1. Event Emission
```typescript
// Emit to specific plugin
this.broadcastToPlugins('navigate', { page: 'dashboard' }, {
  scope: 'dashboard'
});

// Emit typed event (platform-wide)
this.handleInteraction('voice-command', null, {
  command: 'show chart',
  action: 'navigate'
});
```

### 2. Command Mapping
```typescript
const eventMapping = {
  'show chart': 'dashboard:navigate',
  'refresh data': 'data:refresh',
  'open modal': 'modal:open',
  'close panel': 'panel:close'
};
```

### 3. Error Handling
```typescript
if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
  throw new Error('Speech Recognition not supported in this browser');
}
```

## 📚 Related Documentation

- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)
- [Plugin Structure Guide](./PLUGIN_STRUCTURE_GUIDE.md)
- [Quick Start Guide](./QUICK_START_PLUGIN_DEVELOPMENT.md)

---

**Need help?** Check existing plugins in `src/plugins/` for examples!

