# HMM Viewer - Obsidian Plugin

An Obsidian plugin to view and export `.hmm` files (timestamped notes from the [hmm CLI tool](https://github.com/samwho/hmm)) directly within Obsidian using `hmmq`.

## Features

- **View HMM Notes**: Opens a dedicated panel in Obsidian to view all your `.hmm` entries grouped by day
- **Export to Daily Notes**: Converts HMM entries into Obsidian daily notes (one file per day)
- **Leverages hmmq**: Uses the `hmmq` query tool for fast, reliable parsing
- **Desktop-focused**: Optimized for desktop Obsidian where `.hmm` files are accessible

## Prerequisites

- [hmm](https://github.com/samwho/hmm) installed and in your PATH
  - The plugin uses `hmmq` (bundled with `hmm`) to query your notes
- Desktop version of Obsidian (mobile doesn't have access to `~/.hmm`)

## Installation

### From GitHub Releases (Recommended)

1. Download the latest release from the [Releases page](../../releases)
2. Extract the zip file
3. Copy the `hmm-viewer` folder to `<vault>/.obsidian/plugins/`
4. Reload Obsidian (Ctrl+R / Cmd+R)
5. Enable "HMM Viewer" in Settings → Community Plugins

**No Node.js or build tools required!**

### From Source (For Developers)

1. Clone this repository into your vault's plugins folder:
   ```bash
   cd <vault>/.obsidian/plugins/
   git clone <repository-url> hmm-viewer
   cd hmm-viewer
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the plugin:
   ```bash
   npm run build
   ```

4. Reload Obsidian and enable the plugin in Settings → Community Plugins

#### Development Mode

Use `npm run dev` instead of `npm run build` to enable watch mode - the plugin will automatically rebuild when you modify the source files.

## Usage

### Configuration

1. Open Settings → HMM Viewer
2. (Optional) Set a custom HMM file path - defaults to `~/.hmm`
3. (Optional) Set an output subdirectory for daily notes (e.g., `Daily Notes`)

### Viewing HMM Notes

- Click the calendar-clock icon in the ribbon, or
- Run the command "Open HMM Viewer" from the command palette

This opens a panel showing all your HMM entries grouped by day, with timestamps for each entry.

### Exporting to Daily Notes

Run the command "Export HMM to Daily Notes" from the command palette. This will:

- Parse all entries from your `.hmm` file
- Group them by calendar date
- Create one markdown file per day with the format `YYYY-MM-DD.md`
- Skip existing files to avoid overwriting

Each daily note includes:
- YAML frontmatter with the date
- A heading for the day
- Time-stamped entries (HH:MM format)

**Example output:**

```markdown
---
date: 2024-01-10
generated: true
---

# hmm notes for 2024-01-10

## 09:15

First thought of the day

## 14:32

Another note
```

## HMM File Format

The `.hmm` file format is simple:

```
<ISO8601_TIMESTAMP>,"""<MESSAGE>"""
```

Example:
```
2024-01-10T09:15:00Z,"""First thought of the day"""
2024-01-10T14:32:00Z,"""Another note with
multiple lines"""
```

Messages can span multiple lines and are enclosed in triple quotes.

## Development

```bash
# Install dependencies
npm install

# Build for development (with watch mode)
npm run dev

# Build for production
npm run build
```

## License

MIT

## Credits

- [hmm](https://github.com/samwho/hmm) - The original timestamped note-taking tool
