import 'dotenv/config';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { SYSTEM_PROMPT } from './knowledgeBase.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

// Known application routes for light contextual awareness
const VALID_PAGES = new Set([
  '/dashboard',
  '/transactions',
  '/budgets',
  '/analytics',
  '/insights',
  '/settings',
]);

// Parse JSON payloads with a safe size cap
app.use(express.json({ limit: '50kb' }));

// Simple in-memory rate limiter: max 20 chat requests per minute per IP
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const requestLogByIp = new Map();

// Periodically remove expired entries so memory stays clean
setInterval(() => {
  const now = Date.now();
  for (const [ip, timestamps] of requestLogByIp.entries()) {
    const recent = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    if (recent.length === 0) {
      requestLogByIp.delete(ip);
    } else {
      requestLogByIp.set(ip, recent);
    }
  }
}, RATE_LIMIT_WINDOW_MS).unref();

function checkRateLimit(ip) {
  const now = Date.now();
  const timestamps = requestLogByIp.get(ip) || [];
  const recent = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldestInWindow = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldestInWindow)) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  requestLogByIp.set(ip, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

// Validate and sanitize incoming conversation history.
// Only "user" and "assistant" roles are accepted so clients cannot inject system instructions.
function validateMessages(rawMessages) {
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return { error: 'Conversation messages are required.' };
  }

  const recentMessages = rawMessages.slice(-16);
  const sanitized = [];

  for (const message of recentMessages) {
    if (!message || typeof message !== 'object') {
      return { error: 'Each message must be a valid object.' };
    }

    const { role, content } = message;
    if (role !== 'user' && role !== 'assistant') {
      return { error: 'Invalid message role. Only user and assistant roles are allowed.' };
    }

    if (typeof content !== 'string') {
      return { error: 'Each message content must be text.' };
    }

    const trimmed = content.trim();
    if (trimmed.length === 0) {
      return { error: 'Messages cannot be empty.' };
    }

    if (trimmed.length > 1500) {
      return { error: 'Message is too long. Please keep questions under 1,500 characters.' };
    }

    sanitized.push({ role, content: trimmed });
  }

  if (sanitized[sanitized.length - 1].role !== 'user') {
    return { error: 'The latest message must be from the user.' };
  }

  return { messages: sanitized };
}

// Convert frontend { role: 'user' | 'assistant', content } history into Gemini contents format.
// Ensures history starts with a "user" turn and merges any consecutive same-role messages.
function toGeminiContents(messages) {
  const contents = [];

  for (const msg of messages) {
    const geminiRole = msg.role === 'assistant' ? 'model' : 'user';

    if (contents.length === 0 && geminiRole !== 'user') {
      continue;
    }

    const last = contents[contents.length - 1];
    if (last && last.role === geminiRole) {
      last.parts[0].text += `\n\n${msg.content}`;
    } else {
      contents.push({
        role: geminiRole,
        parts: [{ text: msg.content }],
      });
    }
  }

  return contents;
}

// Lazily create the official Google GenAI client using the server-side GEMINI_API_KEY
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

// Health check endpoint (never exposes API keys)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    provider: 'gemini',
    configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: GEMINI_MODEL,
  });
});

// Main chat endpoint backed by Google Gemini API
app.post('/api/chat', async (req, res) => {
  const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
  const rateStatus = checkRateLimit(clientIp);

  if (!rateStatus.allowed) {
    res.set('Retry-After', String(rateStatus.retryAfterSeconds));
    return res.status(429).json({
      error: `Too many requests. Please wait ${rateStatus.retryAfterSeconds} seconds and try again.`,
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'Google Gemini API is not configured yet. Please add your GEMINI_API_KEY to the server .env file and restart the server.',
    });
  }

  const validation = validateMessages(req.body?.messages);
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  // Optional current page context so questions like "What can I do on this page?" feel smarter
  const currentPage =
    typeof req.body?.currentPage === 'string' && VALID_PAGES.has(req.body.currentPage)
      ? req.body.currentPage
      : null;

  const systemInstruction = currentPage
    ? `${SYSTEM_PROMPT}\n\n### CURRENT CONTEXT\nThe user is currently viewing the "${currentPage}" page inside the app.`
    : SYSTEM_PROMPT;

  const contents = toGeminiContents(validation.messages);

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        systemInstruction,
        temperature: 0.3,
        maxOutputTokens: 700,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      return res.status(502).json({
        error: 'Received an empty response from Gemini. Please try again.',
      });
    }

    return res.json({
      reply,
      model: GEMINI_MODEL,
    });
  } catch (error) {
    const status = error?.status || error?.response?.status;
    const message = String(error?.message || '');
    console.error('Gemini API error:', status || error?.code || message);

    if (
      status === 401 ||
      status === 403 ||
      message.includes('API_KEY_INVALID') ||
      message.toLowerCase().includes('api key not valid')
    ) {
      return res.status(502).json({
        error:
          'The server Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in .env.',
      });
    }

    if (
      status === 429 ||
      message.includes('RESOURCE_EXHAUSTED') ||
      message.toLowerCase().includes('quota')
    ) {
      return res.status(429).json({
        error:
          'Gemini API free-tier rate limit or quota reached. Please wait a moment and try again.',
      });
    }

    if (
      status === 404 ||
      message.includes('NOT_FOUND')
    ) {
      return res.status(502).json({
        error: `Configured Gemini model "${GEMINI_MODEL}" was not found or is not available for this API key.`,
      });
    }

    if (
      error?.code === 'ENOTFOUND' ||
      error?.code === 'ECONNREFUSED' ||
      error?.code === 'ETIMEDOUT'
    ) {
      return res.status(503).json({
        error: 'Unable to reach Google Gemini right now due to a network issue. Please try again.',
      });
    }

    return res.status(500).json({
      error: 'Something went wrong while generating a response. Please try again.',
    });
  }
});

// Handle malformed JSON payloads cleanly
app.use((err, _req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  return next(err);
});

app.listen(PORT, () => {
  console.log(
    `Smart Expense Tracker AI Server (Gemini) running on http://localhost:${PORT} [model: ${GEMINI_MODEL}]`
  );
  if (!process.env.GEMINI_API_KEY?.trim()) {
    console.warn(
      'Warning: GEMINI_API_KEY is not set in .env. /api/chat will return 503 until configured.'
    );
  }
});
