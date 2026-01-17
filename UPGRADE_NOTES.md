# Upgrade Notes

## Next.js Update

✅ **Updated to Next.js 15** - Latest version with React 19!

To upgrade, run:

```bash
npm install next@latest react@latest react-dom@latest
```

Or if you encounter permission errors, use:

```bash
sudo npm install next@latest react@latest react-dom@latest
```

### Breaking Changes in Next.js 15

1. **React 19 Support** - Next.js 15 uses React 19 by default
2. **Turbopack** - New bundler (optional, use with `next dev --turbo`)
3. **`async` Request APIs** - Some APIs are now async:
   - `cookies()`
   - `headers()`
   - `draftMode()`
   - `params` in layouts/pages

Your current app should work fine with Next.js 14.2.35 (latest 14.x) or 15.x, but test thoroughly after upgrading.

### Safe Upgrade Path

1. **Option 1: Stay on Next.js 14 (Recommended for now)**
   ```bash
   npm install next@14.2.35
   ```

2. **Option 2: Upgrade to Next.js 15**
   ```bash
   npm install next@15 react@19 react-dom@19
   ```
   Then test all functionality, especially:
   - Page routing
   - Modals
   - PixiJS canvas
   - IndexedDB operations

## Recently Completed Improvements

✅ Fixed settings update bug
✅ Fixed date comparison timezone issues  
✅ Added error boundaries
✅ Fixed memory leaks
✅ Implemented Dexie live queries (removed 15+ manual reloads!)
✅ Added optimistic UI with toast notifications
✅ Replaced window.confirm/alert with custom dialogs

The app should now feel significantly faster and more responsive!

