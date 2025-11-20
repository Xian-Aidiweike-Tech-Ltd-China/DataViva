# DataViva (凯诺)

A comprehensive real-time monitoring dashboard for factory production metrics, built with Vue 3, TypeScript, and a plugin-based architecture.

## 🚀 Quick Start

```bash
# Install dependencies
yarn install

# Start development server
yarn dev:all
```

Open **http://localhost:3000** in your browser.

## 🖥️ Fullscreen Mode

### Automatic Fullscreen (for monitoring displays)
Add `?fullscreen=true` to the URL:
```
http://localhost:3000/?fullscreen=true
```

This automatically enters fullscreen mode after 1 second, perfect for:
- Large monitors in production facilities
- Digital signage displays
- Wall-mounted dashboards
- Continuous monitoring stations

### Manual Fullscreen
- Click the **🗖 Enter Fullscreen** button in the top-right corner
- Controls automatically hide in fullscreen mode
- Press **ESC** or click **🗗 Exit Fullscreen** to exit

## 📊 Dashboard Features

### 3 Main Pages
1. **Production Overview** - Daily metrics and KPIs
2. **Analytics** - Detailed production analysis
3. **Real-time Monitoring** - Equipment status tracking

### Visualization Types
- 📊 **Line Charts** - Production trends and targets
- 📋 **Bar Charts** - Category comparisons
- 🥧 **Pie Charts** - Quality metrics distribution
- 📱 **KPI Panels** - Key performance indicators
- 📋 **Data Tables** - Production line status

### Real-time Data
- Live production output tracking
- Equipment temperature monitoring
- Efficiency rate calculations
- Quality control metrics
- Downtime tracking

## 🛠️ Technical Architecture

### Plugin System
- Modular architecture for easy extension
- Built-in plugins: ECharts, Table, Panel
- Plugin registry for lifecycle management
- Event-driven communication

### Responsive Design
- Grid-based layout system
- Mobile-friendly responsive breakpoints
- Cross-browser compatibility
- Optimized for large displays

### Performance Features
- Lazy plugin loading
- Efficient chart rendering
- Memory management
- Real-time updates

## 🎨 Customization

### Dashboard Configuration
Edit `/public/demo-dashboard-optimized.json` to customize:
- Page layouts and navigation
- Plugin configurations
- Chart types and data sources
- Styling and themes

### Adding New Plugins
1. Create plugin in `/src/plugins/visualization/`
2. Register in `CorePlatform.ts`
3. Add to dashboard JSON configuration

## 🌐 Browser Compatibility

- ✅ Chrome/Edge (recommended)
- ✅ Firefox
- ✅ Safari
- ✅ Fullscreen API support

## 📱 Usage Scenarios

- **Production Floor Monitoring** - Large screens showing real-time metrics
- **Executive Dashboards** - Management overview screens
- **Quality Control Stations** - Detailed analytics views
- **Maintenance Monitoring** - Equipment status tracking

## 🛠️ Development

### Available Scripts
```bash
yarn dev          # Frontend only
yarn server       # Backend only
yarn dev:all      # Full-stack development
yarn test         # Run test suite
yarn build        # Production build
```

### Project Structure
```
src/
├── components/           # Vue components
│   ├── DashboardViewer.vue
│   ├── PluginRenderer.vue
│   └── layout/
├── core/                 # Core platform
│   ├── platform/
│   └── plugin-system/
├── plugins/              # Plugin implementations
│   └── visualization/
└── stores/               # Pinia state management
```

## 📈 Performance

- **Plugin Loading**: ~100ms initial load
- **Chart Rendering**: <50ms for complex visualizations
- **Memory Usage**: Optimized for 24/7 operation
- **Network**: Minimal API calls for real-time updates

---

**DataViva (凯诺)** - Built with ❤️ for modern manufacturing monitoring.
