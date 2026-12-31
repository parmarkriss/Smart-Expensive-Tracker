import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  Check,
  Copy,
  Maximize2,
  MessageSquareText,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const MAX_INPUT_LENGTH = 1500;

const SUGGESTED_QUESTIONS = [
  'How do I use this application?',
  'Explain all features.',
  'How do I add a transaction?',
  'How do I create a budget?',
  'How does Analytics work?',
  'How do I export my data?',
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm your **Smart Expense Tracker Assistant** 👋\n\nAsk me anything about navigating the app, adding transactions, setting budgets, reading Analytics & Smart Insights, managing Settings, or importing/exporting CSV files. You can ask in **English**, **Hinglish**, or **simple Hindi**.",
};

// Build a sessionStorage key scoped to the signed-in user for the current browser session
function getChatSessionKey(userId) {
  return `set_ai_chat_session_${userId || 'guest'}`;
}

function loadSessionMessages(userId) {
  try {
    const raw = sessionStorage.getItem(getChatSessionKey(userId));
    if (!raw) return [WELCOME_MESSAGE];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [WELCOME_MESSAGE];
  } catch {
    return [WELCOME_MESSAGE];
  }
}

export default function ChatbotWidget() {
  const { currentUser } = useAuth();
  const { pathname } = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState(() => loadSessionMessages(currentUser?.id));
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const loadedUserIdRef = useRef(currentUser?.id);

  // Reload session chat history when switching between User A and User B
  useEffect(() => {
    if (loadedUserIdRef.current !== currentUser?.id) {
      loadedUserIdRef.current = currentUser?.id;
      setMessages(loadSessionMessages(currentUser?.id));
      setErrorMessage('');
      setLastFailedPrompt('');
      setInput('');
    }
  }, [currentUser?.id]);

  // Persist conversation history for the current browser session
  useEffect(() => {
    try {
      sessionStorage.setItem(getChatSessionKey(currentUser?.id), JSON.stringify(messages));
    } catch {
      // Ignore storage quota issues
    }
  }, [messages, currentUser?.id]);

  // Smoothly scroll to the latest message once a conversation has started
  useEffect(() => {
    const started = messages.some((msg) => msg.role === 'user');
    if (isOpen && (started || isLoading) && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Focus input box when opening the chat window
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Close with Escape key when expanded or open
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  async function sendMessage(textToSend, options = { isRetry: false }) {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    if (trimmed.length > MAX_INPUT_LENGTH) {
      setErrorMessage(`Please keep your message under ${MAX_INPUT_LENGTH} characters.`);
      return;
    }

    setErrorMessage('');
    setLastFailedPrompt('');

    const userMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    // Build history excluding the static welcome message for clean OpenAI context
    const baseHistory = options.isRetry
      ? messages
      : [...messages, userMessage];

    if (!options.isRetry) {
      setMessages(baseHistory);
      setInput('');
    }

    const apiMessages = baseHistory
      .filter((msg) => msg.id !== 'welcome')
      .slice(-16)
      .map((msg) => ({ role: msg.role, content: msg.content }));

    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          currentPage: pathname,
        }),
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        const friendlyError =
          data.error ||
          (response.status === 500 || response.status === 502
            ? 'Unable to reach the AI assistant server. Make sure the backend server is running with "npm run server".'
            : `Request failed (status ${response.status}). Please try again.`);
        setErrorMessage(friendlyError);
        setLastFailedPrompt(trimmed);
        return;
      }

      if (!data.reply) {
        setErrorMessage('The assistant returned an empty response. Please try again.');
        setLastFailedPrompt(trimmed);
        return;
      }

      const aiMessage = {
        id: `ai_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch {
      setErrorMessage(
        'Network error: Could not connect to the AI assistant server. Please ensure "npm run server" is running and try again.'
      );
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(input);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  }

  function handleClearChat() {
    setMessages([WELCOME_MESSAGE]);
    setErrorMessage('');
    setLastFailedPrompt('');
    setInput('');
    try {
      sessionStorage.removeItem(getChatSessionKey(currentUser?.id));
    } catch {
      // Ignore storage errors
    }
  }

  async function handleCopy(messageId, content) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(messageId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === messageId ? null : prev));
      }, 1800);
    } catch {
      // Fallback if clipboard API is unavailable
    }
  }

  const hasUserMessages = messages.some((msg) => msg.role === 'user');

  return (
    <>
      {/* Expandable Chat Window */}
      {isOpen && (
        <section
          aria-label="Smart Expense Tracker AI Assistant"
          className={`animate-chat-pop-in fixed right-4 bottom-22 z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-[#5638F5]/15 transition-all duration-200 dark:border-slate-700/80 dark:bg-slate-900 sm:right-5 ${
            isExpanded
              ? 'h-[calc(100vh-7rem)] w-[calc(100vw-2rem)] sm:h-[min(82vh,760px)] sm:w-[min(680px,calc(100vw-2.5rem))]'
              : 'h-[min(74vh,600px)] w-[calc(100vw-2rem)] sm:w-[400px]'
          }`}
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 bg-[#5638F5] px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/18 backdrop-blur-xs">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold leading-tight">
                  SmartExpense Assistant
                </h2>
                <p className="truncate text-[11px] text-purple-100">
                  In-app guide • English, Hinglish & Hindi
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {hasUserMessages && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="rounded-lg p-1.5 text-purple-100 transition hover:bg-white/15 hover:text-white"
                  title="Clear conversation"
                  aria-label="Clear conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="hidden rounded-lg p-1.5 text-purple-100 transition hover:bg-white/15 hover:text-white sm:inline-flex"
                title={isExpanded ? 'Collapse chat' : 'Expand chat'}
                aria-label={isExpanded ? 'Collapse chat' : 'Expand chat'}
              >
                {isExpanded ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 text-purple-100 transition hover:bg-white/15 hover:text-white"
                title="Close assistant"
                aria-label="Close assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages area */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 px-4 py-4 dark:bg-slate-950/60">
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5638F5]/12 text-[#5638F5] dark:bg-[#5638F5]/25 dark:text-purple-300">
                      <Sparkles className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div
                    className={`group max-w-[84%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}
                  >
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs ${
                        isUser
                          ? 'rounded-tr-sm bg-[#5638F5] text-white'
                          : 'rounded-tl-sm border border-slate-200/80 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words">{message.content}</p>
                      ) : (
                        <div className="chatbot-markdown break-words">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>

                    {/* Copy response button for AI replies */}
                    {!isUser && message.id !== 'welcome' && (
                      <button
                        type="button"
                        onClick={() => handleCopy(message.id, message.content)}
                        className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label="Copy response"
                      >
                        {copiedId === message.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Copied
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Suggested starter questions (shown before user sends first message) */}
            {!hasUserMessages && !isLoading && (
              <div className="pt-1 pl-9">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Suggested questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => sendMessage(question)}
                      className="rounded-xl border border-[#5638F5]/20 bg-white px-3 py-1.5 text-left text-xs font-medium text-[#5638F5] transition hover:border-[#5638F5] hover:bg-[#5638F5]/6 dark:border-purple-400/30 dark:bg-slate-900 dark:text-purple-300 dark:hover:border-purple-400 dark:hover:bg-[#5638F5]/15"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing indicator */}
            {isLoading && (
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5638F5]/12 text-[#5638F5] dark:bg-[#5638F5]/25 dark:text-purple-300">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                  <span className="typing-dot h-2 w-2 rounded-full bg-[#5638F5]" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-[#5638F5]" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-[#5638F5]" />
                </div>
              </div>
            )}

            {/* API / Network Error banner (never fake AI replies) */}
            {errorMessage && (
              <div className="ml-9 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="leading-relaxed">{errorMessage}</p>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => sendMessage(lastFailedPrompt, { isRetry: true })}
                    className="inline-flex w-fit items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 font-medium text-white transition hover:bg-rose-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleSubmit}
            className="shrink-0 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 transition focus-within:border-[#5638F5] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#5638F5]/15 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:bg-slate-800">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about any SmartExpense feature..."
                maxLength={MAX_INPUT_LENGTH}
                disabled={isLoading}
                className="max-h-24 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-slate-900 placeholder-slate-400 outline-none disabled:opacity-60 dark:text-white"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#5638F5] text-white transition hover:bg-[#472bd9] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-slate-400">
              <span>Answers Smart Expense Tracker questions only.</span>
              {input.length > 1200 && (
                <span>
                  {input.length}/{MAX_INPUT_LENGTH}
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Floating Bottom-Right Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close AI assistant' : 'Open AI assistant'}
        title="SmartExpense AI Assistant"
        className="fixed right-5 bottom-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#5638F5] text-white shadow-lg shadow-[#5638F5]/35 transition hover:scale-105 hover:bg-[#472bd9] focus:outline-none focus:ring-4 focus:ring-[#5638F5]/30 active:scale-95"
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <MessageSquareText className="h-6 w-6" />
        )}
      </button>
    </>
  );
}
