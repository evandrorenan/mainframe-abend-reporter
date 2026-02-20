import * as vscode from 'vscode';
import { getVariables, getVariableDetail } from './api/client';

export class AbendVariablesProvider implements vscode.TreeDataProvider<VariableItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<VariableItem | undefined | null | void> = new vscode.EventEmitter<VariableItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<VariableItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private jobId: string = '';

    setJobId(jobId: string) {
        this.jobId = jobId;
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: VariableItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: VariableItem): Promise<VariableItem[]> {
        if (!this.jobId) {
            return [];
        }

        try {
            // If fetching root variables
            const parentId = element ? element.id : undefined;
            const data = await getVariables(this.jobId, parentId);

            return data.variables.map((v: any) => new VariableItem(
                v.id,
                v.name,
                v.type,
                v.value,
                v.isInvalid,
                v.hasChildren ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
            ));
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to load variables: ${error}`);
            return [];
        }
    }
}

export class VariableItem extends vscode.TreeItem {
    constructor(
        public readonly id: string,
        public readonly name: string,
        public readonly type: string,
        public readonly value: string,
        public readonly isInvalid: boolean,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(name, collapsibleState);
        this.tooltip = `${this.name} (${this.type}): ${this.value}`;
        this.description = this.value;

        if (this.isInvalid) {
            this.iconPath = new vscode.ThemeIcon('warning', new vscode.ThemeColor('errorForeground'));
            this.description += " (Invalid Content)";
        } else {
            this.iconPath = new vscode.ThemeIcon('symbol-variable');
        }

        this.command = {
            command: 'cobol-abend.revealVariable',
            title: 'Reveal Variable',
            arguments: [this]
        };
    }
}
