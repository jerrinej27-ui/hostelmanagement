import React, { useState } from 'react';
import { X, Send, Sparkles, Database, CheckCircle2, ShieldCheck, HelpCircle } from 'lucide-react';

interface CopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: string;
}

interface Message {
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  toolsExecuted?: Array<{ tool: string; args: any; resultSummary: string }>;
  citations?: string[];
}

export const CopilotDrawer: React.FC<CopilotDrawerProps> = ({ isOpen, onClose, userRole }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'assistant',
      text: `Hello! I am your AI Hostel Copilot with direct, authorized database access. Ask me anything about live bed vacancies, fee balances, open complaints, Sunday mess meal predictions, or campus curfew policies.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      citations: ['Apex University Smart Database', 'Hostel Handbook 2026'],
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const quickPrompts = [
    'How many vacant AC rooms are available?',
    'Summarize current fee dues and collections',
    'List active urgent maintenance complaints',
    'Predict Sunday mess food waste & cook quantity',
    'What are the official curfew and night exit rules?',
  ];

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputQuery;
    if (!query.trim() || isLoading) return;

    const userMsg: Message = {
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to retrieve copilot answer');

      const assistantMsg: Message = {
        sender: 'assistant',
        text: data.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        toolsExecuted: data.toolsExecuted,
        citations: data.citations,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: `Error retrieving data: ${err.message}. Please retry or check backend connectivity.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              Hostel AI Copilot
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-normal">
                Grounded RAG
              </span>
            </h3>
            <span className="text-[11px] text-slate-400">Active Role: {userRole.toUpperCase()}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} space-y-1.5`}
          >
            <div
              className={`max-w-[90%] p-3.5 rounded-xl text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-emerald-600 text-white rounded-br-none shadow-md'
                  : 'bg-slate-900 text-slate-200 border border-slate-800 rounded-bl-none'
              }`}
            >
              {/* Formatted body */}
              <div className="whitespace-pre-line">{m.text}</div>

              {/* Tools Executed indicator */}
              {m.toolsExecuted && m.toolsExecuted.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-1 text-[11px]">
                  <span className="text-slate-400 flex items-center gap-1 font-semibold">
                    <Database className="w-3 h-3 text-emerald-400" />
                    Verified Tools Executed:
                  </span>
                  {m.toolsExecuted.map((t, tIdx) => (
                    <div key={tIdx} className="bg-slate-950 p-1.5 rounded text-emerald-400 font-mono text-[10px]">
                      {t.tool}(): {t.resultSummary}
                    </div>
                  ))}
                </div>
              )}

              {/* Source citations */}
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2 pt-1 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center gap-1 flex-wrap">
                  <ShieldCheck className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span>Sources: {m.citations.join(' · ')}</span>
                </div>
              )}
            </div>
            <span className="text-[10px] text-slate-500 px-1">{m.timestamp}</span>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-400 max-w-[80%]">
            <div className="w-3.5 h-3.5 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
            <span>Consulting database & verifying records...</span>
          </div>
        )}
      </div>

      {/* Suggested Quick Prompts */}
      <div className="p-3 bg-slate-900/60 border-t border-slate-800/80 overflow-x-auto flex items-center gap-2">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(qp)}
            className="px-2.5 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md whitespace-nowrap transition-colors shrink-0"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          placeholder="Ask about vacancies, fees, mess prediction..."
          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <button
          type="submit"
          disabled={isLoading || !inputQuery.trim()}
          className="p-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
