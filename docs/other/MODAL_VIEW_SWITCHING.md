# View Switching Guide

Yes, it's possible to switch between views inside container plugins (Modal and Panel)! You can use **Button Group Plugin** together with **event-based visibility control** in container plugins.

## Supported Containers

This pattern works with:
- **Modal Plugin** (`pluginId: "modal"`) - Modal dialogs with view switching
- **Panel Plugin** (`pluginId: "panel"`) - Panel containers with view switching

## Recommended Plugins

1. **Button Group Plugin** (`pluginId: "button-group"`) - Acts as tabs/buttons to switch views
2. **Container Plugins** - Support event-based visibility control:
   - **Modal Plugin** (`pluginId: "modal"`) - Modal dialogs with visibility control
   - **Panel Plugin** (`pluginId: "panel"`) - Panel containers with visibility control

## How It Works

- Button Group emits events when buttons are clicked
- Container plugin children listen to these events via `showEvent` and `hideEvent` properties
- Child plugins show/hide based on the events they listen to
- Container plugins automatically detect button-group children and handle content switching

## Example Configuration

```json
{
  "id": "view-switching-modal",
  "type": "visualization",
  "pluginId": "modal",
  "config": {
    "title": "Multi-View Modal",
    "modalId": "views-modal",
    "open": false,
    "mode": "draggable",
    "size": { "width": "800px", "height": "600px" },
    "openEventName": "open-views-modal",
    "closeEventName": "close-views-modal",
    "children": [
      {
        "id": "modal-tabs",
        "pluginId": "button-group",
        "config": {
          "buttons": [
            {
              "id": "tab-table",
              "label": "Table View",
              "action": "event",
              "eventName": "show-table-view",
              "buttonStyle": {
                "type": "default"
              }
            },
            {
              "id": "tab-chart",
              "label": "Chart View",
              "action": "event",
              "eventName": "show-chart-view",
              "buttonStyle": {
                "type": "default"
              }
            },
            {
              "id": "tab-form",
              "label": "Form View",
              "action": "event",
              "eventName": "show-form-view",
              "buttonStyle": {
                "type": "default"
              }
            }
          ],
          "layout": {
            "type": "horizontal",
            "gap": "8px"
          },
          "alignment": {
            "horizontal": "left",
            "vertical": "middle"
          }
        },
        "visible": true
      },
      {
        "id": "table-view",
        "pluginId": "table",
        "visible": true,
        "showEvent": "show-table-view",
        "hideEvent": "show-chart-view",
        "config": {
          "columns": [
            { "key": "name", "title": "Name", "sortable": true },
            { "key": "value", "title": "Value", "sortable": true },
            { "key": "status", "title": "Status", "sortable": false }
          ],
          "pagination": {
            "enabled": true,
            "pageSize": 10
          }
        }
      },
      {
        "id": "chart-view",
        "pluginId": "echarts",
        "visible": false,
        "showEvent": "show-chart-view",
        "hideEvent": "show-table-view",
        "config": {
          "chartType": "bar",
          "title": "Chart View"
        }
      },
      {
        "id": "form-view",
        "pluginId": "card",
        "visible": false,
        "showEvent": "show-form-view",
        "hideEvent": "show-table-view",
        "config": {
          "title": "Form View",
          "content": "Form content here..."
        }
      }
    ]
  }
}
```ts

## Key Properties for View Switching

### Button Group Configuration
- Each button should emit a unique event (`eventName`) when clicked
- Use `action: "event"` to broadcast dashboard-scoped events

### Child Plugin Visibility Control
- `visible: boolean` - Initial visibility state (default: `true`)
- `showEvent: string` - Event name that shows this child
- `hideEvent: string` - Event name that hides this child

## Advanced Pattern: Multiple View Hiding

If you want to ensure only one view shows at a time, make each view hide the others:

```json
{
  "id": "view-1",
  "pluginId": "table",
  "visible": true,
  "showEvent": "show-view-1",
  "hideEvent": "show-view-2",
  "config": { ... }
},
{
  "id": "view-2",
  "pluginId": "echarts",
  "visible": false,
  "showEvent": "show-view-2",
  "hideEvent": "show-view-1",
  "config": { ... }
}
```ts

Or use a more sophisticated pattern where each view hides all others:

```json
{
  "id": "view-1",
  "pluginId": "table",
  "visible": true,
  "showEvent": "show-view-1",
  "hideEvent": "hide-all-views",
  "config": { ... }
},
{
  "id": "view-2",
  "pluginId": "echarts",
  "visible": false,
  "showEvent": "show-view-2",
  "hideEvent": "hide-all-views",
  "config": { ... }
}
```ts

And update button group to emit `hide-all-views` before showing the selected view.

## Using Panel Plugin for View Switching

Panel Plugin also supports the same view switching pattern. You can use it standalone or nest it inside a Modal:

### Standalone Panel with View Switching

```json
{
  "id": "view-switching-panel",
  "pluginId": "panel",
  "config": {
    "title": "Multi-View Panel",
    "children": [
      {
        "id": "panel-tabs",
        "pluginId": "button-group",
        "config": {
          "buttons": [
            {
              "id": "tab-table",
              "label": "Table View",
              "action": "event",
              "eventName": "show-table-view"
            },
            {
              "id": "tab-chart",
              "label": "Chart View",
              "action": "event",
              "eventName": "show-chart-view"
            }
          ]
        }
      },
      {
        "id": "table-view",
        "pluginId": "table",
        "visible": true,
        "showEvent": "show-table-view",
        "hideEvent": "show-chart-view",
        "config": { ... }
      },
      {
        "id": "chart-view",
        "pluginId": "echarts",
        "visible": false,
        "showEvent": "show-chart-view",
        "hideEvent": "show-table-view",
        "config": { ... }
      }
    ]
  }
}
```ts

### Nesting Panel Inside Modal

You can also nest a **Panel Plugin** inside the modal to manage multiple views:

```json
{
  "id": "modal-with-panel",
  "pluginId": "modal",
  "config": {
    "children": [
      {
        "id": "tabs",
        "pluginId": "button-group",
        "config": { ... }
      },
      {
        "id": "content-panel",
        "pluginId": "panel",
        "config": {
          "title": "",
          "showHeader": false,
          "children": [
            {
              "id": "table-view",
              "pluginId": "table",
              "visible": true,
              "showEvent": "show-table",
              "config": { ... }
            },
            {
              "id": "chart-view",
              "pluginId": "echarts",
              "visible": false,
              "showEvent": "show-chart",
              "config": { ... }
            }
          ]
        }
      }
    ]
  }
}
```

## Best Practices

1. **Always set initial visibility** - Use `visible: true/false` to control which view shows first
2. **Use descriptive event names** - Make event names clear (e.g., `show-table-view`, `hide-table-view`)
3. **Ensure mutual exclusivity** - Make sure each view's `hideEvent` matches another view's `showEvent`
4. **Keep Button Group visible** - Don't hide the button group, it should always be accessible
5. **Test event flow** - Verify that clicking buttons properly shows/hides the correct views

## Example Use Cases

- **Tabbed interface** - Multiple related views in one modal
- **Detail/Edit modes** - Switch between viewing and editing data
- **Filter views** - Different filtering/sorting options for the same data
- **Step-by-step forms** - Multi-step forms with navigation buttons
- **Data views** - Switch between table, chart, and map views of the same dataset

