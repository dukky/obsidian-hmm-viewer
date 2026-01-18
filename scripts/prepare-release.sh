#!/usr/bin/env bash
set -euo pipefail

# prepare-release.sh - Helper script to prepare Obsidian plugin release
# Usage: ./scripts/prepare-release.sh <version>
# Example: ./scripts/prepare-release.sh 1.0.1

VERSION="${1:-}"

if [ -z "$VERSION" ]; then
  echo "Error: Version number required"
  echo "Usage: ./scripts/prepare-release.sh <version>"
  echo "Example: ./scripts/prepare-release.sh 1.0.1"
  exit 1
fi

# Validate version format (x.y.z)
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Error: Version must be in format x.y.z (e.g., 1.0.1)"
  exit 1
fi

echo "🚀 Preparing release v$VERSION..."
echo

# Step 1: Update version in manifest.json and package.json
echo "📝 Updating version numbers..."
npm run version --new-version="$VERSION"

# Step 2: Build the plugin
echo "🔨 Building plugin..."
npm run build

# Step 3: Create release directory
RELEASE_DIR="release"
PLUGIN_DIR="$RELEASE_DIR/hmm-viewer"
rm -rf "$RELEASE_DIR"
mkdir -p "$PLUGIN_DIR"

# Step 4: Copy required files
echo "📦 Packaging release files..."
cp main.js "$PLUGIN_DIR/"
cp manifest.json "$PLUGIN_DIR/"
cp styles.css "$PLUGIN_DIR/"

# Step 5: Create zip file
ZIPFILE="$RELEASE_DIR/hmm-viewer-$VERSION.zip"
cd "$RELEASE_DIR"
zip -r "hmm-viewer-$VERSION.zip" hmm-viewer/
cd ..

echo
echo "✅ Release package created successfully!"
echo
echo "📦 Release files:"
echo "   $ZIPFILE"
echo
echo "📋 Next steps:"
echo
echo "1. Commit the version changes:"
echo "   git add manifest.json package.json versions.json"
echo "   git commit -m \"Release v$VERSION\""
echo
echo "2. Create and push git tag:"
echo "   git tag $VERSION"
echo "   git push origin master"
echo "   git push origin $VERSION"
echo
echo "3. Create GitHub release:"
echo "   - Go to https://github.com/<username>/<repo>/releases/new"
echo "   - Tag version: $VERSION"
echo "   - Release title: Release $VERSION"
echo "   - Upload: $ZIPFILE"
echo "   - OR upload individual files: main.js, manifest.json, styles.css"
echo
echo "4. Publish the release!"
echo
