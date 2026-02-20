import * as vscode from 'vscode';
import { getSourceLines } from './api/client';

export class CobolSourceProvider implements vscode.TextDocumentContentProvider {
    static scheme = 'cobol-abend-source';
    private _onDidChange = new vscode.EventEmitter<vscode.Uri>();
    private jobId: string = '';
    private sourceContent: string = '';

    get onDidChange(): vscode.Event<vscode.Uri> {
        return this._onDidChange.event;
    }

    setJobId(jobId: string) {
        this.jobId = jobId;
    }

    async provideTextDocumentContent(_uri: vscode.Uri): Promise<string> {
        if (!this.jobId) {
            return "No analysis job selected.";
        }

        try {
            // Fetch a larger chunk to cover typical abend scenarios
            // In a real production app, we would implement dynamic loading based on scroll,
            // possibly using a FileSystemProvider instead of TextDocumentContentProvider for large files.
            const data = await getSourceLines(this.jobId, 1, 2000);
            this.sourceContent = data.lines.map((l: any) => l.content).join('\n');
            return this.sourceContent;
        } catch (error) {
            return `Error loading source code: ${error}`;
        }
    }
}
