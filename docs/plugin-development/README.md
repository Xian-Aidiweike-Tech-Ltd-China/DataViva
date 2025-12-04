# Plugin Development Documentation

Welcome to the Plugin Development documentation! This is your starting point for creating plugins for the DataViva platform.

## 🚀 Quick Start

**New to plugin development?** Start here:

1. **[5 Minute Quick Start](./5_MINUTE_QUICK_START.md)** - Create your first plugin in 5 minutes
2. **[Quick Start Guide](./QUICK_START_PLUGIN_DEVELOPMENT.md)** - Detailed quick start with examples
3. **[Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md)** - Complete development guide

## 📚 Documentation Structure

### Getting Started

| Document | Description | Complexity |
|----------|-------------|------------|
| [5 Minute Quick Start](./5_MINUTE_QUICK_START.md) | Fastest way to create your first plugin | Beginner |
| [Quick Start Guide](./QUICK_START_PLUGIN_DEVELOPMENT.md) | Detailed quick start with examples | Beginner |
| [Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md) | Complete step-by-step guide | Beginner-Intermediate |

### Core Concepts

| Document | Description | Complexity |
|----------|-------------|------------|
| [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md) | Comprehensive plugin development guide | Intermediate |
| [Plugin Metadata](./PLUGIN_METADATA.md) | Understanding plugin metadata system | Intermediate |
| [Vue 3 Plugin Development](./VUE3_PLUGIN_DEVELOPMENT.md) | Using Vue 3 in plugins | Intermediate |
| [Vue 3 SFC Development](./VUE3_SFC_PLUGIN_DEVELOPMENT.md) | Single File Components guide | Intermediate |

### Architecture & Best Practices

| Document | Description | Complexity |
|----------|-------------|------------|
| [Architecture Decisions](./ARCHITECTURE_DECISIONS.md) | **NEW** - When to use what structure | All Levels |
| [Performance Optimization](./PERFORMANCE_OPTIMIZATION.md) | **NEW** - Performance best practices | Intermediate-Advanced |
| [Plugin Development Build & Install](./PLUGIN_DEVELOPMENT_BUILD_INSTALL.md) | Building and installing plugins | Intermediate |

### Examples

| Example | Description | Complexity Level |
|---------|-------------|------------------|
| [Simple Counter](../../src/plugins/examples/simple-counter-plugin/) | Basic HTML rendering, interactions | Level 1 (Simple) |
| [Chart Vue Plugin](../../src/plugins/examples/chart-vue-plugin/) | **NEW** - Vue SFC with data visualization | Level 2 (Medium) |
| [GIS Plugin](../../src/plugins/presentation/gis-plugin/) | Complex plugin with multiple features | Level 3 (Complex) |

## 🎯 Learning Path

### Path 1: Quick Learner (1-2 hours)

1. Read [5 Minute Quick Start](./5_MINUTE_QUICK_START.md)
2. Create your first plugin using the template
3. Review [Simple Counter Example](../../src/plugins/examples/simple-counter-plugin/)
4. Build your own simple plugin

### Path 2: Comprehensive Learning (4-6 hours)

1. Read [Quick Start Guide](./QUICK_START_PLUGIN_DEVELOPMENT.md)
2. Study [Plugin Development Manual](./PLUGIN_DEVELOPMENT_MANUAL.md)
3. Review examples:
   - [Simple Counter](../../src/plugins/examples/simple-counter-plugin/) (Level 1)
   - [Chart Vue Plugin](../../src/plugins/examples/chart-vue-plugin/) (Level 2)
4. Read [Architecture Decisions](./ARCHITECTURE_DECISIONS.md)
5. Build a medium-complexity plugin

### Path 3: Advanced Developer (8+ hours)

1. Complete Path 2
2. Study [GIS Plugin](../../src/plugins/presentation/gis-plugin/) (Level 3)
3. Read [Performance Optimization](./PERFORMANCE_OPTIMIZATION.md)
4. Read [Vue 3 SFC Development](./VUE3_SFC_PLUGIN_DEVELOPMENT.md)
5. Build a complex plugin with multiple features

## 📖 Key Documents

### Essential Reading

1. **[5 Minute Quick Start](./5_MINUTE_QUICK_START.md)** - Start here!
2. **[Architecture Decisions](./ARCHITECTURE_DECISIONS.md)** - Make the right structural choices
3. **[Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)** - Complete reference

### Reference Documents

- [Plugin Metadata](./PLUGIN_METADATA.md) - Metadata system details
- [Vue 3 Plugin Development](./VUE3_PLUGIN_DEVELOPMENT.md) - Vue integration
- [Performance Optimization](./PERFORMANCE_OPTIMIZATION.md) - Optimization strategies
- [Plugin Development Build & Install](./PLUGIN_DEVELOPMENT_BUILD_INSTALL.md) - Build process

## 🎓 Complexity Levels

### Level 1: Simple Plugins (< 200 lines)

**Characteristics:**
- Basic HTML rendering
- Simple interactions
- Minimal state management
- No external libraries

**Example:** [Simple Counter Plugin](../../src/plugins/examples/simple-counter-plugin/)

**Structure:**
```
my-plugin/
├── src/
│   ├── index.ts
│   └── metadata.ts
└── plugin-list.ts
```

### Level 2: Medium Plugins (200-500 lines)

**Characteristics:**
- Vue components
- Data visualization
- Reactive state management
- Utility functions

**Example:** [Chart Vue Plugin](../../src/plugins/examples/chart-vue-plugin/)

**Structure:**
```
my-plugin/
├── src/
│   ├── index.ts
│   ├── components/
│   ├── utils/
│   ├── types/
│   └── schemas/
└── plugin-list.ts
```

### Level 3: Complex Plugins (500+ lines)

**Characteristics:**
- Multiple feature modules
- Complex state management
- External library integration
- Performance optimizations

**Example:** [GIS Plugin](../../src/plugins/presentation/gis-plugin/)

**Structure:**
```
my-plugin/
├── src/
│   ├── index.ts
│   ├── features/
│   ├── utils/
│   ├── composables/
│   ├── components/
│   └── ...
└── plugin-list.ts
```

## 🔍 Common Questions

### How do I start?

→ Read [5 Minute Quick Start](./5_MINUTE_QUICK_START.md)

### What structure should I use?

→ Read [Architecture Decisions](./ARCHITECTURE_DECISIONS.md)

### How do I optimize performance?

→ Read [Performance Optimization](./PERFORMANCE_OPTIMIZATION.md)

### How do I use Vue components?

→ Read [Vue 3 SFC Development](./VUE3_SFC_PLUGIN_DEVELOPMENT.md)

### Where are the examples?

→ Check [Examples Section](#examples) above

## 🛠️ Tools & Resources

### Templates

- [Presentation Plugin Template](../../src/plugins/templates/presentation-plugin-template/)
- [Data Source Plugin Template](../../src/plugins/templates/data-source-plugin-template/)

### Examples

- [Simple Counter](../../src/plugins/examples/simple-counter-plugin/) - Level 1
- [Chart Vue Plugin](../../src/plugins/examples/chart-vue-plugin/) - Level 2
- [GIS Plugin](../../src/plugins/presentation/gis-plugin/) - Level 3

### Related Documentation

- [Plugin Management Guide](../plugin-management/PLUGIN_MANAGEMENT_GUIDE.md)
- [Core Mechanisms](../core-mechanisms/BASE_PRESENTATION_PLUGIN.md)
- [Platform Architecture](../architecture/PLATFORM_ARCHITECTURE.md)

## 📝 Document Updates

### Recent Additions

- ✅ [5 Minute Quick Start](./5_MINUTE_QUICK_START.md) - Fastest way to get started
- ✅ [Architecture Decisions](./ARCHITECTURE_DECISIONS.md) - Structural decision guide
- ✅ [Performance Optimization](./PERFORMANCE_OPTIMIZATION.md) - Performance best practices
- ✅ [Chart Vue Plugin Example](../../src/plugins/examples/chart-vue-plugin/) - Medium complexity example

## 🎯 Next Steps

1. **Choose your learning path** from above
2. **Read the quick start** guide
3. **Create your first plugin** using the template
4. **Study examples** at your complexity level
5. **Build your plugin** following best practices

---

**Happy Plugin Development!** 🎉

For questions or issues, check the [troubleshooting section](./PLUGIN_DEVELOPMENT.md#troubleshooting) or review existing plugins for examples.

