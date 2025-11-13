# Modal Plugin

A highly customizable modal/dialog visualization plugin supporting fixed and draggable modes. Renders on a separate layer via `#modal-root`.

## Usage

Add a plugin instance with `pluginId: "modal"`:

```json
{
  "id": "my-modal",
  "type": "visualization",
  "pluginId": "modal",
  "config": {
    "modalId": "1",
    "title": "My Modal",
    "open": false,
    "mode": "draggable",
    "size": { "width": "600px", "height": "400px" },
    "position": { "x": "center", "y": "center", "snap": 8 },
    "backdrop": { "show": true, "closeOnClick": true },
    "closeOnEsc": true,
    "openEventName": "open-modal-1",
    "closeEventName": "close-modal-1"
  },
  "children": []
}
```

Trigger from Button Group:

```json
{
  "id": "open",
  "label": "Open",
  "action": "event",
  "eventName": "open-modal-1"
}
```

## Features
- Fixed and draggable modes
- Backdrop with click-to-close
- ESC to close
- Header with title and close button
- Optional footer area
- Z-index control and animation hooks
- Opens/closes via dashboard-scoped broadcasts

## Accessibility
- `role="dialog"`, `aria-modal="true"`
- Supports `aria.label`, `aria.labelledby`, `aria.describedby`
- Focus management: focuses modal on open and restores focus on close


