import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

interface NoteBlockInput {
  id?: string;
  type?: string;
  content?: string;
  checked?: boolean;
  locked?: boolean;
}

function buildDeterministicProposal(params: {
  prompt: string;
  contextSummary?: string;
  activeNote?: { title?: string; blocks?: NoteBlockInput[] } | null;
  permissions?: {
    canProposeNoteEdits?: boolean;
    canProposeTaskChanges?: boolean;
    respectLockedZones?: boolean;
  };
}) {
  const { prompt, contextSummary, activeNote, permissions } = params;
  const lower = prompt.toLowerCase();
  const respectLocked = permissions?.respectLockedZones !== false;

  // 1. Task creation intent
  if (/\b(task|todo|remind|follow[- ]?up|action item)\b/.test(lower)) {
    const cleanedTitle = prompt
      .replace(/^(create|add|make|propose)\s+(a\s+)?(new\s+)?(task|todo|action item)\s*(to|:)?\s*/i, '')
      .trim();
    const priority = /\b(urgent|high|critical|asap)\b/.test(lower)
      ? 'high'
      : /\b(low|later|minor)\b/.test(lower)
        ? 'low'
        : 'medium';

    return {
      targetType: 'task',
      proposalTitle: 'Create Structured Task',
      explanation: `Extracted a ${priority}-priority task from your request. Review and approve before adding it to your task list.`,
      proposedTaskTitle: cleanedTitle || prompt.trim(),
      proposedTaskPriority: priority,
    };
  }

  // 2. Note formatting / transformation intent
  if (activeNote && Array.isArray(activeNote.blocks)) {
    const blocks = activeNote.blocks;

    if (/\b(checklist|checkbox|tasks?|actionable)\b/.test(lower)) {
      const proposedBlocks = blocks.map((b) => {
        if (respectLocked && b.locked) return b;
        if (b.type === 'paragraph' && b.content?.trim()) {
          return { ...b, type: 'checklist', checked: false };
        }
        return b;
      });
      return {
        targetType: 'note',
        proposalTitle: `Convert Unlocked Paragraphs to Checklist in "${activeNote.title ?? 'Note'}"`,
        explanation:
          'Converts unlocked paragraph blocks into checklist items while keeping all Locked Zones untouched.',
        proposedBlocks,
      };
    }

    if (/\b(summary|review|append|add section|callout|directive)\b/.test(lower)) {
      const cleanNoteText = prompt
        .replace(/^(add|append|insert)\s+(a\s+)?(callout|section|note|summary)\s*(to|:)?\s*/i, '')
        .trim();
      const proposedBlocks = [
        ...blocks,
        {
          id: `blk-prop-${Date.now()}`,
          type: /\b(callout|directive)\b/.test(lower) ? 'callout' : 'paragraph',
          content: cleanNoteText || 'Structured review entry added by workspace rules.',
          locked: false,
        },
      ];
      return {
        targetType: 'note',
        proposalTitle: `Append Structured Block to "${activeNote.title ?? 'Note'}"`,
        explanation:
          'Appends a new unlocked block at the end of the document without altering existing or locked blocks.',
        proposedBlocks,
      };
    }
  }

  // 3. Read-only structured advice fallback
  const blockCount = activeNote?.blocks?.length ?? 0;
  const lockedCount = activeNote?.blocks?.filter((b) => b.locked).length ?? 0;
  return {
    targetType: 'advice',
    explanation: `Reviewed "${activeNote?.title ?? 'current workspace'}" (${blockCount} blocks, ${lockedCount} locked). ${contextSummary ? `${contextSummary} ` : ''}Tip: Mention "checklist", "callout", or "task" to generate an explicit Diff proposal for approval.`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kanso-server' });
  });

  app.post('/api/assistant/propose', (req, res) => {
    const { prompt, contextSummary, activeNote, permissions } = req.body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim() || prompt.trim().length > 4000) {
      res.status(400).json({ error: 'Provide a valid instruction between 1 and 4000 characters.' });
      return;
    }

    const proposal = buildDeterministicProposal({
      prompt: prompt.trim(),
      contextSummary: typeof contextSummary === 'string' ? contextSummary : undefined,
      activeNote: activeNote && typeof activeNote === 'object' ? activeNote : null,
      permissions: permissions && typeof permissions === 'object' ? permissions : undefined,
    });

    res.json({ proposal });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kanso workspace server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
