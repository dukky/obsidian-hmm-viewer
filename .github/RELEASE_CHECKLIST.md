# Release Checklist Template

Copy and paste this template into your GitHub release description.

---

## Release Checklist

- [ ] Version bumped in `manifest.json`
- [ ] Version bumped in `package.json`
- [ ] Version added to `versions.json`
- [ ] Ran `npm run build` successfully
- [ ] All tests pass (if applicable)
- [ ] Git tag matches `manifest.json` version exactly (no "v" prefix)
- [ ] Uploaded `main.js`, `manifest.json`, `styles.css` as release assets
- [ ] Tested installation in a clean Obsidian vault
- [ ] Plugin loads without errors
- [ ] Basic functionality verified

## Changes in This Release

### Features
-

### Bug Fixes
-

### Improvements
-

### Breaking Changes
-

## Installation

Download the release assets and extract to your Obsidian vault's plugins folder:
```
<vault>/.obsidian/plugins/hmm-viewer/
```

Then reload Obsidian and enable "HMM Viewer" in Settings → Community Plugins.

## Requirements

- Obsidian v0.15.0 or higher
- Desktop only (uses Node.js APIs)
- `hmmq` binary installed (from [hmm](https://github.com/samwho/hmm))
