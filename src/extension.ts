import * as vscode from 'vscode';
import { getAnnotations, getVariableDetail } from './api/client';
import { JobManager } from './jobManager';
import { CobolSourceProvider } from './cobolSourceProvider';
import { AbendVariablesProvider, VariableItem } from './abendVariablesProvider';
import { uploadFiles } from './api/client';

export function activate(context: vscode.ExtensionContext) {
    console.log('Cobol Abend Analyzer is now active!');

    // Source Provider
    const sourceProvider = new CobolSourceProvider();
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider(CobolSourceProvider.scheme, sourceProvider));

    // Variables Provider
    const variablesProvider = new AbendVariablesProvider();
    context.subscriptions.push(vscode.window.registerTreeDataProvider('cobolAbendVariables', variablesProvider));

    // Decorations
    const abendLineDecoration = vscode.window.createTextEditorDecorationType({
        backgroundColor: new vscode.ThemeColor('editor.findMatchHighlightBackground'),
        isWholeLine: true,
        overviewRulerLane: vscode.OverviewRulerLane.Error,
        overviewRulerColor: new vscode.ThemeColor('editorError.foreground')
    });

    const invalidContentDecoration = vscode.window.createTextEditorDecorationType({
        textDecoration: 'underline wavy red',
        cursor: 'crosshair',
        overviewRulerLane: vscode.OverviewRulerLane.Warning,
        overviewRulerColor: new vscode.ThemeColor('editorWarning.foreground')
    });

    let currentJobId: string | null = null;
    let currentAnnotations: any[] = [];

    // Analyze Command
    let disposable = vscode.commands.registerCommand('cobol-abend.analyze', async () => {
        const sysdumpUris = await vscode.window.showOpenDialog({
            canSelectMany: false,
            openLabel: 'Select Sysdump',
            filters: { 'Sysdumps': ['*'] },
            title: 'Select the Sysdump file'
        });
        if (!sysdumpUris || sysdumpUris.length === 0) return;
        const sysdumpPath = sysdumpUris[0].fsPath;

        const reportUris = await vscode.window.showOpenDialog({
            canSelectMany: false,
            openLabel: 'Select Compilation Report',
            filters: { 'Reports': ['txt', 'list', 'lis', '*'] },
            title: 'Select the Compilation Report file'
        });
        if (!reportUris || reportUris.length === 0) return;
        const reportPath = reportUris[0].fsPath;

        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "Starting Abend Analysis",
            cancellable: true
        }, async (progress, token) => {
            progress.report({ increment: 10, message: "Uploading files..." });

            try {
                const jobId = await uploadFiles(sysdumpPath, reportPath);
                progress.report({ increment: 20, message: "Waiting for analysis..." });

                await JobManager.pollForCompletion(jobId, progress, token);

                progress.report({ increment: 100, message: "Analysis Complete!" });
                vscode.window.showInformationMessage(`Analysis Complete for Job: ${jobId}`);

                // Trigger loading results
                vscode.commands.executeCommand('cobol-abend.loadResults', jobId);

            } catch (error: any) {
                vscode.window.showErrorMessage(`Analysis failed: ${error.message}`);
            }
        });
    });

    // Load Results Command
    let loadResultsDisposable = vscode.commands.registerCommand('cobol-abend.loadResults', async (jobId: string) => {
        console.log(`Loading results for ${jobId}`);
        currentJobId = jobId;

        // 1. Load Source Code
        sourceProvider.setJobId(jobId);
        const uri = vscode.Uri.parse(`${CobolSourceProvider.scheme}:Source-${jobId}.cbl`);
        const doc = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(doc, { preview: false, viewColumn: vscode.ViewColumn.One });

        // 2. Load Variables
        variablesProvider.setJobId(jobId);

        // 3. Load Annotations and Apply Decorations
        try {
            const annotations = await getAnnotations(jobId);
            currentAnnotations = annotations;
            applyDecorations(editor, annotations);
        } catch (e) {
            console.error("Failed to load annotations", e);
        }
    });

    // Reveal Variable Command
    let revealVariableDisposable = vscode.commands.registerCommand('cobol-abend.revealVariable', async (variable: VariableItem) => {
        if (!currentJobId) return;

        // Fetch full detail for the variable to show in message
        let fullValue = variable.value;
        try {
            const detail = await getVariableDetail(currentJobId, variable.id);
            fullValue = detail.value;
        } catch (e) {
            console.warn("Could not fetch full variable detail", e);
        }

        // Find the annotation or location for this variable
        const annotation = currentAnnotations.find(a => a.variableId === variable.id);

        if (annotation && annotation.lineNumber) {
             const editor = vscode.window.activeTextEditor;
             if (editor && editor.document.uri.scheme === CobolSourceProvider.scheme) {
                 const line = annotation.lineNumber - 1; // 0-based
                 const range = new vscode.Range(line, 0, line, 0);

                 editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
                 editor.selection = new vscode.Selection(range.start, range.end);

                 if (variable.isInvalid) {
                     vscode.window.showWarningMessage(`Variable ${variable.name} has invalid content: ${fullValue}`);
                 } else {
                     vscode.window.showInformationMessage(`Variable ${variable.name}: ${fullValue}`);
                 }
             }
        } else {
             // Just show the value if line number not found
             vscode.window.showInformationMessage(`Variable ${variable.name}: ${fullValue}`);
        }
    });

    function applyDecorations(editor: vscode.TextEditor, annotations: any[]) {
        const abendRanges: vscode.Range[] = [];
        const invalidRanges: vscode.Range[] = [];

        annotations.forEach(a => {
            const line = a.lineNumber - 1; // 0-based index
            const range = new vscode.Range(line, 0, line, 100); // Highlight whole line (or approximate)

            if (a.type === 'ERROR' && a.message.includes('Abend')) {
                abendRanges.push(range);
            } else if (a.type === 'WARNING' || a.variableId) {
                // Assuming warnings are invalid content for now
                invalidRanges.push(range);
            }
        });

        editor.setDecorations(abendLineDecoration, abendRanges);
        editor.setDecorations(invalidContentDecoration, invalidRanges);
    }

    context.subscriptions.push(disposable);
    context.subscriptions.push(loadResultsDisposable);
    context.subscriptions.push(revealVariableDisposable);
}

export function deactivate() {}
