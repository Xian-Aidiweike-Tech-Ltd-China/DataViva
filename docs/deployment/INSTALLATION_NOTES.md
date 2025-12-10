# Installation Notes

## Expression Language Support

To use expression language features (JSONata), install the required dependency:

```bash
yarn add jsonata
```

Or with npm:

```bash
npm install jsonata
```

The expression language feature is optional. If JSONata is not installed, expression transformations will return the original value and log a warning.

## Verification

After installation, verify JSONata is available:

```bash
yarn list jsonata
```

The expression engine will automatically detect if JSONata is available and enable expression evaluation.

