import * as vscode from 'vscode';
import { getJobStatus } from './api/client';

export class JobManager {
    static async pollForCompletion(jobId: string, progress: vscode.Progress<{ message?: string; increment?: number }>, token: vscode.CancellationToken): Promise<void> {
        return new Promise((resolve, reject) => {
            const interval = setInterval(async () => {
                if (token.isCancellationRequested) {
                    clearInterval(interval);
                    reject(new Error('Cancelled'));
                    return;
                }

                try {
                    const status = await getJobStatus(jobId);

                    if (status.status === 'COMPLETED') {
                        clearInterval(interval);
                        resolve();
                    } else if (status.status === 'FAILED') {
                        clearInterval(interval);
                        reject(new Error(status.message || 'Job failed'));
                    } else {
                        progress.report({ message: `Status: ${status.status}...` });
                    }
                } catch (error) {
                    // Log error but keep retrying? Or fail?
                    console.error("Polling error", error);
                }
            }, 2000);
        });
    }
}
