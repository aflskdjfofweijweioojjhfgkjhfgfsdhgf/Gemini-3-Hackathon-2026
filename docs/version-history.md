# Version History

authenticate.careers tracks every change to your resume using a **Git-inspired version control system**. This means you never lose previous work and can always go back to an earlier version.

## How It Works

Each resume is stored as a **node** in a directed acyclic graph (DAG). When you edit a resume and save it, a new version node is created. The previous version remains intact and accessible.

This is similar to how Git tracks source code — each commit creates a snapshot, and you can navigate the history to see how a document evolved.

## Activity Timeline

The activity timeline (visible in the editor's sidebar) shows a chronological feed of:

- **Version snapshots** — Each saved version with a timestamp.
- **Insights analyses** — When you ran an AI analysis and what scores you received.
- **Metadata changes** — Title, description, and target organization edits.

## Restoring a Version

To restore a previous version:

1. Open the resume editor.
2. Scroll through the activity timeline in the right sidebar.
3. Click on a past version to preview it.
4. Click **Restore** to make that version the current document.

Restoring a version doesn't delete the versions that came after it — it creates a new node in the DAG that points back to the restored version.
