# Windows Symlink Support

## Overview

The platform automatically creates symbolic links (symlinks) for the JSON schema folder when `DASHBOARD_DATA_PATH` is configured. On Windows, this requires special handling due to permission restrictions.

## How It Works

### Linux/macOS
- Uses standard directory symlinks (`'dir'` type)
- Works without any special permissions
- Full symbolic link functionality

### Windows
- Automatically uses **junction points** (`'junction'` type) instead of symlinks
- Junction points work **without administrator privileges**
- Compatible with most use cases

## Windows Requirements

### Option 1: Junction Points (Recommended - No Admin Required)
The platform automatically uses junction points on Windows, which work without admin privileges. This is the default behavior.

**Limitations of junctions:**
- Only work on the same drive/volume
- Cannot cross filesystem boundaries
- Work well for most development scenarios

### Option 2: Developer Mode (For True Symlinks)
If you need true symbolic links (e.g., cross-drive support), enable Windows Developer Mode:

1. Open **Settings** (Windows + I)
2. Navigate to **Update & Security** > **For developers**
3. Enable **Developer mode**
4. Restart your terminal/IDE

After enabling Developer Mode, the platform will attempt to create true symlinks, which have full functionality.

### Option 3: Run as Administrator
If Developer Mode is not available, you can run your development server as Administrator:
- Right-click terminal/IDE → "Run as administrator"
- Not recommended for security reasons

## Error Handling

If symlink creation fails on Windows, you'll see a helpful error message with instructions:

```
⚠️  [auto-symlink] Failed to create symlink on Windows: EPERM: operation not permitted
   💡 To fix this on Windows, you have two options:
   1. Enable Developer Mode: Settings > Update & Security > For developers > Developer mode
   2. Run as Administrator (if Developer Mode is not available)
   3. Use an absolute path or copy files instead of symlink
   Note: Junction points (used automatically) work without admin, but may have limitations.
```

## Fallback Behavior

If symlink creation fails:
- The platform will continue to work
- JSON files will be served from the original location
- You can manually copy files if needed
- The error is non-fatal and won't break the build

## Testing

To test symlink creation on Windows:

```bash
node scripts/test-symlink.js
```

This will verify:
- DASHBOARD_DATA_PATH configuration
- Target path existence
- Symlink/junction creation
- Current symlink status

## Troubleshooting

### Issue: "EPERM: operation not permitted"
**Solution:** Enable Developer Mode or use junction points (automatic)

### Issue: Junction doesn't work across drives
**Solution:** Enable Developer Mode for true symlinks, or keep data on the same drive

### Issue: Symlink created but files not accessible
**Solution:** Check that the target path exists and is readable

## Technical Details

The platform uses Node.js `fs.symlinkSync()` with platform-specific types:
- **Linux/macOS:** `'dir'` - Standard directory symlink
- **Windows:** `'junction'` - Directory junction (no admin required)

Junction points are a Windows-specific feature that provides symlink-like behavior for directories without requiring special permissions.
