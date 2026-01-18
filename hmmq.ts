/**
 * Wrapper for the hmmq CLI tool
 *
 * Provides a TypeScript interface to query .hmm files using the hmmq command-line tool.
 */

import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface HmmEntry {
	timestamp: Date;
	message: string;
}

export interface HmmqOptions {
	hmmPath?: string;
	hmmqPath?: string;
	since?: string;
	until?: string;
	search?: string;
	limit?: number;
}

/**
 * Find hmmq binary in common locations
 */
async function findHmmq(userPath?: string): Promise<string> {
	const { homedir } = require('os');
	const { access } = require('fs').promises;

	// If user provided a custom path, try that first
	if (userPath && userPath.trim()) {
		try {
			// Check if it's an absolute path
			if (userPath.startsWith('/') || userPath.startsWith('~') || userPath.includes(':')) {
				await access(userPath.replace('~', homedir()));
				return userPath.replace('~', homedir());
			}
			// Otherwise treat it as a command name
			return userPath;
		} catch {
			throw new Error(`Custom hmmq path "${userPath}" not found. Please check your settings.`);
		}
	}

	// Common locations for hmmq
	const possiblePaths = [
		'hmmq', // Try PATH first
		`${homedir()}/.cargo/bin/hmmq`, // Cargo default
		'/usr/local/bin/hmmq', // Homebrew
		'/opt/homebrew/bin/hmmq', // Homebrew on Apple Silicon
	];

	for (const path of possiblePaths) {
		try {
			// For the first one, try to execute it
			if (path === 'hmmq') {
				await execAsync('which hmmq');
				return 'hmmq';
			}
			// For absolute paths, check if file exists
			await access(path);
			return path;
		} catch {
			// Continue to next path
			continue;
		}
	}

	throw new Error('hmmq not found. Please ensure hmm is installed and hmmq is in your PATH or ~/.cargo/bin/, or configure the path in plugin settings.');
}

/**
 * Call hmmq and parse the output
 */
export async function queryHmm(options: HmmqOptions = {}): Promise<HmmEntry[]> {
	const args: string[] = [];

	// Add file path if specified
	if (options.hmmPath) {
		args.push('--file', `"${options.hmmPath}"`);
	}

	// Add date filters
	if (options.since) {
		args.push('--since', `"${options.since}"`);
	}
	if (options.until) {
		args.push('--until', `"${options.until}"`);
	}

	// Add search query
	if (options.search) {
		args.push('--search', `"${options.search}"`);
	}

	// Add limit
	if (options.limit) {
		args.push('--limit', options.limit.toString());
	}

	// Find hmmq binary (use user setting if provided)
	const hmmqPath = await findHmmq(options.hmmqPath);

	// Build the command - use --raw to get CSV format
	const command = `"${hmmqPath}" --raw ${args.join(' ')}`;

	try {
		const { stdout, stderr } = await execAsync(command);

		if (stderr && stderr.trim().length > 0) {
			console.warn('hmmq stderr:', stderr);
		}

		// Parse the output
		// hmmq outputs one entry per line in format: TIMESTAMP,"""MESSAGE"""
		return parseHmmqOutput(stdout);
	} catch (error) {
		// Provide helpful error messages
		if (error.message?.includes('command not found') || error.message?.includes('not recognized')) {
			throw new Error('hmmq command not found. Please ensure hmm is installed and in your PATH.');
		}
		throw new Error(`Failed to query hmm: ${error.message}`);
	}
}

/**
 * Parse hmmq output into structured entries
 */
function parseHmmqOutput(output: string): HmmEntry[] {
	const entries: HmmEntry[] = [];
	const lines = output.split('\n');

	let i = 0;
	while (i < lines.length) {
		const line = lines[i].trim();

		// Skip empty lines
		if (!line) {
			i++;
			continue;
		}

		// Find the comma separator
		const commaIndex = line.indexOf(',');
		if (commaIndex === -1) {
			i++;
			continue;
		}

		// Extract timestamp
		const timestampStr = line.substring(0, commaIndex);
		const timestamp = new Date(timestampStr);

		// Extract message (everything after comma)
		let remainder = line.substring(commaIndex + 1);

		// Remove triple quotes
		if (remainder.startsWith('"""')) {
			remainder = remainder.substring(3);
		}

		// Check if the message ends on this line
		let message = '';
		if (remainder.endsWith('"""')) {
			message = remainder.substring(0, remainder.length - 3);
		} else {
			// Multi-line message - continue reading until we find closing quotes
			message = remainder;
			i++;
			while (i < lines.length) {
				const nextLine = lines[i];
				if (nextLine.endsWith('"""')) {
					message += '\n' + nextLine.substring(0, nextLine.length - 3);
					break;
				} else {
					message += '\n' + nextLine;
				}
				i++;
			}
		}

		entries.push({ timestamp, message });
		i++;
	}

	return entries;
}

/**
 * Group entries by day
 */
export function groupByDay(entries: HmmEntry[]): Map<string, HmmEntry[]> {
	const grouped = new Map<string, HmmEntry[]>();

	for (const entry of entries) {
		const dateStr = formatDate(entry.timestamp);
		if (!grouped.has(dateStr)) {
			grouped.set(dateStr, []);
		}
		grouped.get(dateStr)!.push(entry);
	}

	// Sort entries within each day (descending - most recent first)
	for (const [date, dayEntries] of grouped.entries()) {
		dayEntries.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
	}

	// Sort the map by date (descending - most recent first)
	const sorted = new Map([...grouped.entries()].sort((a, b) => b[0].localeCompare(a[0])));

	return sorted;
}

/**
 * Format a date as YYYY-MM-DD
 */
export function formatDate(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

/**
 * Format a time as HH:MM
 */
export function formatTime(date: Date): string {
	const hours = String(date.getHours()).padStart(2, '0');
	const minutes = String(date.getMinutes()).padStart(2, '0');
	return `${hours}:${minutes}`;
}

/**
 * Render a daily note content
 */
export function renderDailyNote(date: string, entries: HmmEntry[]): string {
	let content = '';

	// YAML frontmatter
	content += '---\n';
	content += `date: ${date}\n`;
	content += 'generated: true\n';
	content += '---\n\n';

	// Main heading
	content += `# hmm notes for ${date}\n\n`;

	// Entries
	for (const entry of entries) {
		const time = formatTime(entry.timestamp);
		content += `## ${time}\n\n`;
		content += entry.message;
		content += '\n\n';
	}

	return content;
}

/**
 * Check if hmmq is available
 */
export async function isHmmqAvailable(): Promise<boolean> {
	try {
		await execAsync('hmmq --version');
		return true;
	} catch {
		return false;
	}
}
