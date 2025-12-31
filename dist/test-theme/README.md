# Theme Test Cases

This directory contains dashboards for visually validating **factory-dark** theme styling across different UI elements and presentation plugins.

## Usage

Set `VITE_DASHBOARD_URL` in `.env.local` to one of the manifests below, then start the dev server.

Example:

```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-theme/case-factory-dark-panel/manifest.json
```

Then run (project root):

```bash
yarn dev
```

## Cases

- `/dashboard-test-json/test-theme/case-factory-dark-card/manifest.json`
- `/dashboard-test-json/test-theme/case-factory-dark-panel/manifest.json`
- `/dashboard-test-json/test-theme/case-factory-dark-table/manifest.json`
- `/dashboard-test-json/test-theme/case-factory-dark-echarts/manifest.json`
- `/dashboard-test-json/test-theme/case-factory-dark-button-group/manifest.json`
- `/dashboard-test-json/test-theme/case-factory-dark-navigation/manifest.json`
- `/dashboard-test-json/test-theme/case-factory-dark-view-switcher/manifest.json`
