# Cobol Abend Analyzer VS Code Extension

This extension provides a powerful tool for analyzing COBOL abend dumps directly within VS Code. It allows you to upload a sysdump and a compilation report, processes them, and displays the source code along with variable values at the time of the crash.

## Features

- **Upload & Analyze:** Select your sysdump and compilation report files to start an analysis.
- **Source Code View:** View the COBOL source code reconstructed from the report.
- **Variable Inspector:** Browse variables in a dedicated Side Bar view.
  - Supports hierarchical display (Group Items).
  - Highlights variables with invalid content (e.g., non-numeric data in a numeric field).
- **Decorations:** Automatically highlights the line where the abend occurred and any variables with data integrity issues.

## Usage

1.  **Start Analysis:**
    - Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
    - Run `Cobol Abend: Analyze`.
    - Select the **Sysdump** file when prompted.
    - Select the **Compilation Report** file when prompted.

2.  **View Results:**
    - The extension will upload the files and poll for completion.
    - Once finished, it will open a read-only editor with the source code.
    - Open the "Abend Analyzer" view in the Activity Bar (or Side Bar) to see the variables.

3.  **Inspect Variables:**
    - Expand group items to see children.
    - Click on a variable to reveal its definition or usage in the source code (if mapping is available).

## Development Setup

1.  **Prerequisites:**
    - Node.js (v16+)
    - VS Code

2.  **Build:**
    ```bash
    npm install
    npm run compile
    ```

3.  **Run Mock Server (for testing without a real backend):**
    ```bash
    node mock-server.js
    ```

4.  **Run Extension:**
    - Open this folder in VS Code.
    - Press `F5` to launch the Extension Host.

## API Contract

The extension communicates with a backend service via the API defined in `openapi.yaml`.

- `POST /analyze`: Upload files (multipart/form-data).
- `GET /jobs/{jobId}/status`: Check job status.
- `GET /jobs/{jobId}/source`: Get source code lines.
- `GET /jobs/{jobId}/variables`: Get variable values.
