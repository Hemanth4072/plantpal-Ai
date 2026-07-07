import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { SendHorizonal, Bot, User, Wifi, WifiOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchChatStatus, streamChat } from '../services/api';

export default function ChatAssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am your local Plant Pal guide powered by Ollama (llama3). Ask about watering, pests, nutrients, or upload workflows.',
    },
  ]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState(null);
  const bottom = useRef(null);

  useEffect(() => {
    fetchChatStatus()
      .then(setOllamaStatus)
      .catch(() => setOllamaStatus({ ollama_available: false, detail: 'Could not check status' }));
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pending, streaming]);

  const submit = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || pending) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: text }, { role: 'assistant', content: '' }]);
    setPending(true);
    setStreaming(true);

    try {
      await streamChat(text, {
        onToken: (piece) => {
          setMessages((m) => {
            const next = [...m];
            const last = next.length - 1;
            if (next[last]?.role !== 'assistant') return m;
            next[last] = { role: 'assistant', content: next[last].content + piece };
            return next;
          });
        },
        onDone: () => {
          setStreaming(false);
        },
        onError: () => {
          toast.error('Chat stream failed');
        },
      });
    } catch {
      setMessages((m) => {
        const next = [...m];
        const last = next.length - 1;
        if (next[last]?.role === 'assistant') {
          next[last] = {
            role: 'assistant',
            content:
              'I could not reach Ollama. Ensure it is running with `ollama run llama3` and that port 11434 is open.',
          };
        }
        return next;
      });
    } finally {
      setPending(false);
      setStreaming(false);
    }
  };

  const ollamaOnline = ollamaStatus?.ollama_available;

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col glass rounded-3xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-700/80">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold">AI plant care assistant</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Real-time streaming — all prompts stay on your machine via Ollama.
            </p>
          </div>
          {ollamaStatus && (
            <span
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full shrink-0 ${
                ollamaOnline
                  ? 'bg-leaf-500/15 text-leaf-700 dark:text-leaf-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {ollamaOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {ollamaOnline ? `Ollama · ${ollamaStatus.model || 'llama3'}` : 'Offline fallback'}
            </span>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-leaf-500/20 text-leaf-700 dark:text-leaf-300'
              }`}
            >
              {msg.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
            </div>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-slate-100/90 dark:bg-slate-800/90'
              }`}
            >
              {msg.content || (streaming && i === messages.length - 1 ? '…' : '')}
            </div>
          </motion.div>
        ))}
        {pending && !streaming && (
          <div className="flex gap-3 text-sm text-slate-500 items-center">
            <div className="h-9 w-9 rounded-xl bg-leaf-500/15 animate-pulse" />
            Connecting to Ollama…
          </div>
        )}
        <div ref={bottom} />
      </div>
      <form onSubmit={submit} className="p-4 border-t border-slate-200/80 dark:border-slate-700/80 flex gap-2">
        <input
          className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-3 text-sm"
          placeholder="Ask about nutrients, watering, diseases…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          disabled={pending}
          className="h-12 w-12 rounded-2xl bg-gradient-to-br from-leaf-500 to-emerald-600 text-white flex items-center justify-center disabled:opacity-50"
          aria-label="Send"
        >
          <SendHorizonal className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
