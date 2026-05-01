import axios from 'axios';
import * as FormData from 'form-data';
import * as fs from 'fs';
import * as vscode from 'vscode';

function getApiBaseUrl(): string {
    const config = vscode.workspace.getConfiguration('cobolAbendAnalyzer');
    return config.get<string>('apiUrl', 'http://localhost:8080/api/v1');
}

export interface JobStatus {
    status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    message: string;
}

export async function uploadFiles(sysdumpPath: string, reportPath: string): Promise<string> {
    const formData = new FormData();
    formData.append('sysdump', fs.createReadStream(sysdumpPath));
    formData.append('report', fs.createReadStream(reportPath));

    try {
        const response = await axios.post(`${getApiBaseUrl()}/analyze`, formData, {
            headers: {
                ...formData.getHeaders()
            }
        });
        return response.data.jobId;
    } catch (error: any) {
        console.error('Upload failed:', error);
        if (error.response) {
            throw new Error(`Server error: ${error.response.status} ${error.response.statusText}`);
        }
        throw new Error('Failed to upload files for analysis.');
    }
}

export async function getJobStatus(jobId: string): Promise<JobStatus> {
    try {
        const response = await axios.get(`${getApiBaseUrl()}/jobs/${jobId}/status`);
        return response.data;
    } catch (error: any) {
        console.error('Get status failed:', error);
        throw new Error('Failed to check job status.');
    }
}

export async function getSourceLines(jobId: string, page: number = 1, limit: number = 100): Promise<{ lines: any[], totalLines: number }> {
    try {
        const response = await axios.get(`${getApiBaseUrl()}/jobs/${jobId}/source`, {
            params: { page, limit }
        });
        return response.data;
    } catch (_error) {
        throw new Error('Failed to fetch source lines.');
    }
}

export async function getVariables(jobId: string, parentId?: string, page: number = 1, limit: number = 50): Promise<{ variables: any[], totalVariables: number }> {
    try {
        const response = await axios.get(`${getApiBaseUrl()}/jobs/${jobId}/variables`, {
            params: { parentId, page, limit, full: false }
        });
        return response.data;
    } catch (_error) {
        throw new Error('Failed to fetch variables.');
    }
}

export async function getVariableDetail(jobId: string, varId: string): Promise<any> {
    try {
        const response = await axios.get(`${getApiBaseUrl()}/jobs/${jobId}/variables/${varId}`, {
            params: { truncate: false }
        });
        return response.data;
    } catch (_error) {
        throw new Error('Failed to fetch variable details.');
    }
}

export async function getAnnotations(jobId: string): Promise<any[]> {
    try {
        const response = await axios.get(`${getApiBaseUrl()}/jobs/${jobId}/annotations`);
        return response.data;
    } catch (_error) {
        throw new Error('Failed to fetch annotations.');
    }
}
