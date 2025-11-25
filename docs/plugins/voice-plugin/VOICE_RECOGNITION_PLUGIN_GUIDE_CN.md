# 语音识别插件开发指南

## 🎤 语音识别插件应该放在哪里？

对于识别语音并将其转换为仪表板事件的插件，根据您的需求，您有**两个选择**：

## 选项 1：工具插件（推荐）⭐

**位置**：`src/plugins/utility/voice-recognition-plugin/`

**如果满足以下条件，使用此选项：**
- ✅ 插件不需要可见的 UI
- ✅ 它在后台运行
- ✅ 它只处理语音并发出事件
- ✅ 它是为其他插件提供的服务/工具

**类别**：`'utility'`  
**类型**：`'control'` 或创建自定义类型如 `'input'`

### 结构：
```
src/plugins/utility/voice-recognition-plugin/
├── src/
│   ├── index.ts              # 主插件逻辑
│   ├── utils/
│   │   ├── speechRecognition.ts
│   │   └── eventMapper.ts
│   └── types/
│       └── index.ts
├── plugin-list.ts
└── package.json
```

## 选项 2：展示插件（控制类型）

**位置**：`src/plugins/presentation/voice-recognition-plugin/`

**如果满足以下条件，使用此选项：**
- ✅ 您想要可见的 UI（麦克风按钮、状态指示器）
- ✅ 用户需要与其进行视觉交互
- ✅ 它是仪表板 UI 的一部分

**类别**：`'visualization'`  
**类型**：`'control'`

## 🎯 推荐

**对于您的用例（语音 → 仪表板事件），我推荐选项 1（工具插件）**，因为：

1. ✅ 它是后台服务，不是可视化
2. ✅ 不需要在仪表板布局中
3. ✅ 可以全局运行并为所有插件服务
4. ✅ 更清晰的关注点分离

## 📝 创建步骤

1. **创建工具目录**（如果不存在）：
   ```bash
   mkdir -p src/plugins/utility
   ```

2. **创建插件**：
   ```bash
   yarn create-plugin-interactive
   # 选择：type = utility（或手动创建）
   ```

3. **或手动创建**：
   ```bash
   mkdir -p src/plugins/utility/voice-recognition-plugin/src
   ```

4. **遵循标准插件结构**（与其他插件相同）

5. **在** `src/plugins/index.ts` **中注册**

## 🔧 实现提示

### 1. 事件发出
```typescript
// 发出到特定插件
this.broadcastToPlugins('navigate', { page: 'dashboard' }, {
  scope: 'dashboard'
});
```

### 2. 命令映射
```typescript
const eventMapping = {
  '显示图表': 'dashboard:navigate',
  '刷新数据': 'data:refresh',
  '打开模态框': 'modal:open'
};
```

---

**需要帮助？** 查看 `src/plugins/` 中的现有插件作为示例！

