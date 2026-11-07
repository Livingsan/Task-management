import { Request, Response } from 'express';

const OLLAMA_BASE_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'mistral';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function callOllama(prompt: string): Promise<string> {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 1024,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`Ollama returned HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json() as { response: string };
    if (!data.response || data.response.trim().length === 0) {
      throw new Error('Ollama returned an empty response');
    }
    return data.response;
  } catch (error: unknown) {
    const cause = error && typeof error === 'object' && 'cause' in error
      ? error.cause
      : undefined;
    const causeCode = cause && typeof cause === 'object' && 'code' in cause
      ? cause.code
      : undefined;
    const message = getErrorMessage(error);
    if (causeCode === 'ECONNREFUSED' || message.includes('ECONNREFUSED')) {
      throw new Error('Cannot connect to Ollama. Start it with: ollama serve');
    }
    throw error;
  }
}

function parseSubtasks(rawText: string): string[] {
  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
  const subtasks: string[] = [];
  
  for (const line of lines) {
    const match = line.match(/^(?:\d+[\.\)]\s*|[-*•☐✓]\s+)(.+)/);
    if (match && match[1]) {
      const cleaned = match[1].replace(/^\*\*|\*\*$/g, '').trim();
      if (cleaned.length > 3 && cleaned.length < 200) {
        subtasks.push(cleaned);
      }
    }
  }
  
  return subtasks.slice(0, 10);
}

function parsePriorityAnalysis(rawText: string): {
  priority: string;
  effort: string;
  reason: string;
  recommendation: string;
} {
  const result = {
    priority: 'MEDIUM',
    effort: '',
    reason: '',
    recommendation: '',
  };

  // Extract PRIORITY line
  const priorityMatch = rawText.match(/PRIORITY[:\s]+\[?(URGENT|HIGH|MEDIUM|LOW)\]?/i);
  if (priorityMatch) {
    result.priority = priorityMatch[1].toUpperCase();
  } else {
    const text = rawText.toUpperCase();
    if (text.includes('URGENT') || text.includes('CRITICAL')) result.priority = 'URGENT';
    else if (text.includes('HIGH')) result.priority = 'HIGH';
    else if (text.includes('LOW')) result.priority = 'LOW';
  }

  // Extract EFFORT line
  const effortMatch = rawText.match(/EFFORT[:\s]+\[?([^\]\n]+)\]?/i);
  if (effortMatch) {
    result.effort = effortMatch[1].trim();
  } else {
    const hoursMatch = rawText.match(/(\d+[-–]\d+\s*hours?|\d+\s*hours?)/i);
    if (hoursMatch) result.effort = hoursMatch[1];
  }

  // Extract REASON line
  const reasonMatch = rawText.match(/REASON[:\s]+\[?([^\]\n]+)\]?/i);
  if (reasonMatch) {
    result.reason = reasonMatch[1].trim();
  }

  // Extract RECOMMENDATION line
  const recMatch = rawText.match(/RECOMMENDATION[:\s]+\[?([^\]\n]+)\]?/i);
  if (recMatch) {
    result.recommendation = recMatch[1].trim();
  }

  // If structured parsing failed, use the full response as reason
  if (!result.reason && !result.recommendation) {
    const sentences = rawText.split(/[.!?\n]/).map(s => s.trim()).filter(s => s.length > 10);
    if (sentences.length > 0) result.reason = sentences[0] + '.';
    if (sentences.length > 1) result.recommendation = sentences[1] + '.';
  }

  return result;
}

export const aiBreakdownHandler = async (req: Request, res: Response) => {
  const { title, description } = req.body as { title: string; description?: string };

  if (!title || title.trim().length === 0) {
    return res.status(400).json({ error: 'Task title is required' });
  }

  const prompt = `You are a senior software engineering project manager. A developer gives you the following task:

Task Title: "${title}"
${description ? `Task Description: "${description}"` : ''}

CRITICAL RULES:
1. Base the subtasks ONLY on the explicit task title and description provided above.
2. Do NOT hallucinate or invent external technologies, credentials, or systems not mentioned in the task.
3. If details are scarce, provide sensible standard development phases for this specific task title.

Break this task down into 5-8 concrete, actionable subtasks that a developer would need to complete this work.
Each subtask should be specific, implementable, and testable.

Respond ONLY with a numbered list of subtasks. No explanations, no headers, just the list.
Example format:
1. Design the schema
2. Create the API endpoint
3. Implement input validation`;

  try {
    const rawResponse = await callOllama(prompt);
    const subtasks = parseSubtasks(rawResponse);

    if (subtasks.length === 0) {
      return res.status(502).json({
        error: 'AI returned a response but no subtasks could be parsed',
        raw_response: rawResponse.substring(0, 500),
        ai_generated: false,
      });
    }

    return res.json({ subtasks, ai_generated: true });
  } catch (error: unknown) {
    const message = getErrorMessage(error);
    console.error('AI breakdown error:', message);
    return res.status(503).json({
      error: `AI service error: ${message}`,
      ai_generated: false,
    });
  }
};

export const aiPriorityHandler = async (req: Request, res: Response) => {
  const { title, description, dueDate, subtaskCount, estimatedHours, spentHours } = req.body as {
    title: string;
    description?: string;
    dueDate?: string;
    subtaskCount?: number;
    estimatedHours?: number;
    spentHours?: number;
  };

  if (!title || title.trim().length === 0) {
    return res.status(400).json({ error: 'Task title is required' });
  }

  const today = new Date();
  const due = dueDate ? new Date(dueDate) : null;
  const daysUntilDue = due && !isNaN(due.getTime()) ? Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : null;

  const prompt = `You are a senior engineering manager doing sprint planning. Analyze this task and provide a priority and effort recommendation based ONLY on the supplied facts.

TASK CONTEXT:
- Title: "${title}"
- Description: ${description ? `"${description}"` : 'None provided (unavailable)'}
- Deadline: ${daysUntilDue !== null ? `${daysUntilDue} days remaining (Due: ${dueDate})` : 'None provided (unavailable)'}
- Number of subtasks: ${subtaskCount !== undefined ? subtaskCount : 'None provided (unavailable)'}
- Current Estimated Hours: ${estimatedHours !== undefined ? `${estimatedHours} hours` : 'Not previously estimated (unavailable)'}
- Logged Hours worked so far: ${spentHours !== undefined ? `${spentHours} hours` : '0 hours'}

CRITICAL ACCURACY RULES:
1. Base your recommendation ONLY on the facts supplied above.
2. NEVER claim or state that the user or team previously estimated or agreed upon any duration or deadline unless it is explicitly provided above.
3. If an attribute (like deadline or estimated hours) is unavailable, state that it is unavailable rather than assuming or inventing past decisions.
4. Keep "Estimated Hours" (future projected effort) strictly distinct from "Logged Hours" (actual past time worked).

Analyze the task complexity, deadline urgency, and scope. Then provide your analysis in this EXACT format (one item per line):
PRIORITY: [URGENT/HIGH/MEDIUM/LOW]
EFFORT: [X-Y hours]
REASON: [One concise sentence explaining why this priority, citing available facts]
RECOMMENDATION: [One concise sentence advice on scheduling]`;

  try {
    const rawResponse = await callOllama(prompt);
    const analysis = parsePriorityAnalysis(rawResponse);

    return res.json({ ...analysis, ai_generated: true });
  } catch (error: unknown) {
    const message = getErrorMessage(error);
    console.error('AI priority error:', message);
    return res.status(503).json({
      error: `AI service error: ${message}`,
      ai_generated: false,
    });
  }
};
