import {
	App,
	ItemView,
	Notice,
	Plugin,
	PluginSettingTab,
	Setting,
	TFile,
	WorkspaceLeaf,
} from 'obsidian';
import {
	queryHmm,
	groupByDay,
	formatTime,
	renderDailyNote,
	HmmEntry,
	isHmmqAvailable,
} from './hmmq';

interface HmmViewerSettings {
	hmmFilePath: string;
	outputSubdir: string;
	hmmqPath: string;
}

const DEFAULT_SETTINGS: HmmViewerSettings = {
	hmmFilePath: '',
	outputSubdir: '',
	hmmqPath: '',
};

const VIEW_TYPE_HMM = 'hmm-viewer';

export default class HmmViewerPlugin extends Plugin {
	settings: HmmViewerSettings;

	async onload() {
		await this.loadSettings();

		// Register the HMM viewer view
		this.registerView(
			VIEW_TYPE_HMM,
			(leaf) => new HmmView(leaf, this)
		);

		// Add ribbon icon
		this.addRibbonIcon('calendar-clock', 'Open HMM Viewer', () => {
			this.activateView();
		});

		// Add command to open viewer
		this.addCommand({
			id: 'open-hmm-viewer',
			name: 'Open HMM Viewer',
			callback: () => {
				this.activateView();
			},
		});

		// Add command to export to daily notes
		this.addCommand({
			id: 'export-hmm-to-daily-notes',
			name: 'Export HMM to Daily Notes',
			callback: async () => {
				await this.exportToDailyNotes();
			},
		});

		// Add settings tab
		this.addSettingTab(new HmmViewerSettingTab(this.app, this));
	}

	async activateView() {
		const { workspace } = this.app;

		let leaf: WorkspaceLeaf | null = null;
		const leaves = workspace.getLeavesOfType(VIEW_TYPE_HMM);

		if (leaves.length > 0) {
			// A leaf with our view already exists, use that
			leaf = leaves[0];
		} else {
			// Create a new leaf in the right sidebar
			leaf = workspace.getRightLeaf(false);
			if (leaf) {
				await leaf.setViewState({ type: VIEW_TYPE_HMM, active: true });
			}
		}

		// Reveal the leaf
		if (leaf) {
			workspace.revealLeaf(leaf);
		}
	}

	async exportToDailyNotes() {
		try {
			// Query entries using hmmq
			const entries = await queryHmm({
				hmmPath: this.settings.hmmFilePath || undefined,
				hmmqPath: this.settings.hmmqPath || undefined,
			});

			if (entries.length === 0) {
				new Notice('No entries found in HMM file');
				return;
			}

			// Group by day
			const grouped = groupByDay(entries);
			let created = 0;

			// Create daily notes
			for (const [date, dayEntries] of grouped.entries()) {
				const filename = `${date}.md`;
				const filepath = this.settings.outputSubdir
					? `${this.settings.outputSubdir}/${filename}`
					: filename;

				const noteContent = renderDailyNote(date, dayEntries);

				// Check if file exists
				const existingFile = this.app.vault.getAbstractFileByPath(filepath);
				if (existingFile instanceof TFile) {
					// File exists - ask user or skip
					new Notice(`Skipping ${filename} - already exists`);
					continue;
				}

				// Create the file
				await this.app.vault.create(filepath, noteContent);
				created++;
			}

			new Notice(`Created ${created} daily note(s) from HMM entries`);
		} catch (error) {
			console.error('Error exporting HMM to daily notes:', error);
			new Notice(`Error: ${error.message}`);
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

class HmmView extends ItemView {
	plugin: HmmViewerPlugin;

	constructor(leaf: WorkspaceLeaf, plugin: HmmViewerPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_HMM;
	}

	getDisplayText(): string {
		return 'HMM Viewer';
	}

	getIcon(): string {
		return 'calendar-clock';
	}

	async onOpen() {
		const container = this.containerEl.children[1];
		container.empty();
		container.addClass('hmm-viewer-container');

		await this.refresh();
	}

	async refresh() {
		const container = this.containerEl.children[1];
		container.empty();

		// Header
		const header = container.createEl('div', { cls: 'hmm-viewer-header' });
		header.createEl('h2', { text: 'HMM Notes' });

		const refreshBtn = header.createEl('button', { text: 'Refresh' });
		refreshBtn.addEventListener('click', async () => {
			await this.refresh();
		});

		// Query and display entries
		try {
			// Query entries using hmmq
			const entries = await queryHmm({
				hmmPath: this.plugin.settings.hmmFilePath || undefined,
				hmmqPath: this.plugin.settings.hmmqPath || undefined,
			});

			if (entries.length === 0) {
				container.createEl('p', {
					text: 'No entries found in HMM file',
					cls: 'hmm-viewer-empty',
				});
				return;
			}

			// Group by day
			const grouped = groupByDay(entries);

			// Render entries
			const entriesContainer = container.createEl('div', {
				cls: 'hmm-viewer-entries',
			});

			for (const [date, dayEntries] of grouped.entries()) {
				// Day header
				const dayEl = entriesContainer.createEl('div', { cls: 'hmm-viewer-day' });
				dayEl.createEl('h3', { text: date });

				// Entries for this day
				for (const entry of dayEntries) {
					const entryEl = dayEl.createEl('div', { cls: 'hmm-viewer-entry' });

					const timeEl = entryEl.createEl('div', { cls: 'hmm-viewer-time' });
					timeEl.createEl('span', { text: formatTime(entry.timestamp) });

					const messageEl = entryEl.createEl('div', {
						cls: 'hmm-viewer-message',
					});
					messageEl.createEl('p', { text: entry.message });
				}
			}
		} catch (error) {
			console.error('Error querying HMM:', error);
			container.createEl('p', {
				text: `Error: ${error.message}`,
				cls: 'hmm-viewer-error',
			});
		}
	}

	async onClose() {
		// Cleanup if needed
	}
}

class HmmViewerSettingTab extends PluginSettingTab {
	plugin: HmmViewerPlugin;

	constructor(app: App, plugin: HmmViewerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('hmmq path')
			.setDesc('Optional override for hmmq binary path. Leave empty to auto-detect from PATH or ~/.cargo/bin/')
			.addText((text) =>
				text
					.setPlaceholder('hmmq (auto-detect)')
					.setValue(this.plugin.settings.hmmqPath)
					.onChange(async (value) => {
						this.plugin.settings.hmmqPath = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName('HMM file path')
			.setDesc('Path to your .hmm file (optional - defaults to ~/.hmm). Only needed if using a custom location.')
			.addText((text) =>
				text
					.setPlaceholder('~/.hmm (default)')
					.setValue(this.plugin.settings.hmmFilePath)
					.onChange(async (value) => {
						this.plugin.settings.hmmFilePath = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName('Output subdirectory')
			.setDesc('Subdirectory for daily notes (optional, e.g., "Daily Notes")')
			.addText((text) =>
				text
					.setPlaceholder('Daily Notes')
					.setValue(this.plugin.settings.outputSubdir)
					.onChange(async (value) => {
						this.plugin.settings.outputSubdir = value;
						await this.plugin.saveSettings();
					})
			);
	}
}
