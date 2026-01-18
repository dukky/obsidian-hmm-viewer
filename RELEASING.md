# Release Process

This document describes how to create a new release of the HMM Viewer plugin.

## Prerequisites

- Node.js and npm installed
- Plugin builds successfully (`npm run build`)
- All changes committed to git
- Repository pushed to GitHub

## Step-by-Step Release Guide

### 1. Prepare the Release

Run the release helper script with the new version number:

```bash
cd plugin
./scripts/prepare-release.sh 1.0.1
```

This script will:
- Update `manifest.json` with the new version
- Update `package.json` with the new version
- Update `versions.json` with version compatibility info
- Build the plugin (`main.js`)
- Create `release/hmm-viewer-<version>.zip` with all required files

### 2. Commit Version Changes

```bash
git add manifest.json package.json versions.json
git commit -m "Release v1.0.1"
git push origin master
```

### 3. Create and Push Git Tag

**Important**: The tag must exactly match the version in `manifest.json` (no "v" prefix).

```bash
git tag 1.0.1
git push origin 1.0.1
```

### 4. Create GitHub Release

1. Go to https://github.com/<username>/<repo>/releases/new
2. Tag version: Select the tag you just pushed (`1.0.1`)
3. Release title: `Release 1.0.1`
4. Description: Add release notes (see checklist template in `.github/RELEASE_CHECKLIST.md`)
5. Upload release assets:
   - **Option A**: Upload `release/hmm-viewer-1.0.1.zip`
   - **Option B**: Upload individual files: `main.js`, `manifest.json`, `styles.css`
6. Click "Publish release"

### 5. Verify the Release

1. Go to the releases page and verify files are attached
2. Download the release as a user would
3. Test installation in a clean Obsidian vault:
   - Extract the zip file
   - Copy `hmm-viewer/` folder to `<vault>/.obsidian/plugins/`
   - Reload Obsidian
   - Enable plugin in settings
   - Test basic functionality

## Release Checklist

Use this checklist for each release:

- [ ] All changes committed and pushed
- [ ] Version bumped in manifest.json and package.json
- [ ] Plugin builds without errors
- [ ] Git tag created and matches manifest.json version exactly
- [ ] GitHub release created with proper assets
- [ ] Release notes describe changes
- [ ] Tested installation from release assets in clean vault
- [ ] Plugin loads and basic features work

## Version Numbering

Use [Semantic Versioning](https://semver.org/):

- **Major** (x.0.0): Breaking changes, major new features
- **Minor** (0.x.0): New features, backwards compatible
- **Patch** (0.0.x): Bug fixes, small improvements

## Troubleshooting

### Version mismatch error

If git tag doesn't match `manifest.json`:
- Delete the tag: `git tag -d 1.0.1 && git push origin :refs/tags/1.0.1`
- Fix `manifest.json` version
- Re-run `./scripts/prepare-release.sh <correct-version>`
- Create tag again

### Build fails

- Run `npm install` to ensure dependencies are up to date
- Check for TypeScript errors: `npm run build`
- Review changes for syntax errors

### Plugin doesn't load after release

- Verify `main.js`, `manifest.json`, and `styles.css` are all included
- Check browser console in Obsidian (Ctrl+Shift+I / Cmd+Opt+I)
- Ensure `isDesktopOnly: true` is set in manifest.json (this plugin uses Node.js APIs)

## Future: Community Plugin Submission

Once the plugin is stable and has a few releases:

1. Submit to [obsidianmd/obsidian-releases](https://github.com/obsidianmd/obsidian-releases)
2. Add entry to `community-plugins.json`
3. Follow [submission guidelines](https://docs.obsidian.md/Plugins/Releasing/Submission+requirements+for+plugins)

This will make the plugin available in Obsidian's Community Plugins browser with automatic updates.
