'use client';

import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot, Sparkles, Send, User, Wand2, Search, FileText, Globe, Target,
  RefreshCw, Trash2, MessageSquare, ChevronRight, CheckCircle2,
  Loader2, ShieldCheck, Zap, CornerDownLeft, Plus,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { aiApi } from '@/lib/api';
import { toast } from 'sonner';

const AGENT_PERSONAS = [
  {
    type: 'CAREER_COACH',
    name: 'Executive Career Coach',
    role: 'Compensation, Positioning & Strategy',
    description: 'Specialized in positioning your 15+ years experience for top-tier roles (AI Solutions Consultant, VP of Product, Enterprise Automation Architect).',
    icon: Sparkles,
    color: 'text-indigo-500',
    bg: 'bg-indigo-500/10 border-indigo-500/20',
    starterPrompts: [
      'How should I position my 15+ years B2B & automation experience for an AI Solutions Consultant role?',
      'Simulate a mock executive interview question for a VP of Product position.',
      'Give me a strategy to negotiate base salary vs equity for a senior consulting offer.',
    ],
  },
  {
    type: 'JOB_SOURCING_AGENT',
    name: 'Job Matching & Sourcing Agent',
    role: 'Verified Corporate Headhunter',
    description: 'Analyzes live postings across Stripe, Figma, GitLab, and verified ATS boards matching your 5-factor fit criteria.',
    icon: Search,
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10 border-emerald-500/20',
    starterPrompts: [
      'What are the highest-paying Remote AI & Automation leadership roles right now?',
      'Analyze the top skills required for Enterprise Solutions Engineers in 2026.',
      'How do I tailor my application for Stripe or Figma product roles?',
    ],
  },
  {
    type: 'RESUME_AGENT',
    name: 'Resume & ATS Bullet Polisher',
    role: 'STAR Method Optimizer',
    description: 'Turns generic work history into high-impact, quantified STAR bullet points with executive impact.',
    icon: Wand2,
    color: 'text-amber-500',
    bg: 'bg-amber-500/10 border-amber-500/20',
    starterPrompts: [
      'Rewrite this experience bullet to be more metric-driven and executive-level.',
      'What keywords am I missing for an AI Implementation Consultant resume?',
      'Draft a 3-sentence executive summary highlighting 15+ years in B2B product growth.',
    ],
  },
  {
    type: 'PROPOSAL_WRITER',
    name: 'Consulting Proposal Agent',
    role: 'High-Ticket Proposal Writer',
    description: 'Drafts phased consulting proposals, technical architecture specifications, and commercial fee structures.',
    icon: Globe,
    color: 'text-purple-500',
    bg: 'bg-purple-500/10 border-purple-500/20',
    starterPrompts: [
      'Draft a $10k consulting proposal brief for automating customer operations with n8n and AI agents.',
      'Outline the 3-phase milestone deliverables for an enterprise CRM migration project.',
      'Write a compelling closing statement for an advisory contract proposal.',
    ],
  },
  {
    type: 'WEBSITE_AUDIT_AGENT',
    name: 'Lead Tech Stack Auditor',
    role: 'Digital Opportunity Discovery',
    description: 'Audits business websites to identify bottlenecks in booking, CRM, and automation that represent consulting sales opportunities.',
    icon: Target,
    color: 'text-sky-500',
    bg: 'bg-sky-500/10 border-sky-500/20',
    starterPrompts: [
      'What digital automation gaps typically exist in mid-sized travel & tourism agencies?',
      'How can an AI booking assistant increase direct reservations for high-end tour operators?',
      'Draft a 100-word cold outreach audit pitch based on missing WhatsApp automation.',
    ],
  },
];

export default function AiAgentsPage() {
  const qc = useQueryClient();
  const [selectedAgentType, setSelectedAgentType] = useState('CAREER_COACH');
  const [inputMessage, setInputMessage] = useState('');
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([
    {
      role: 'assistant',
      content:
        'Hello! I am your calibrated Executive Career Coach. I have your 15+ years background in B2B product building, travel tech, and digital automation loaded into context. How can I help you advance your career or consulting pipeline today?',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedPersona =
    AGENT_PERSONAS.find((p) => p.type === selectedAgentType) || AGENT_PERSONAS[0];

  // Sessions Query
  const { data: sessions = [] } = useQuery({
    queryKey: ['ai-sessions'],
    queryFn: () => aiApi.sessions(),
  });

  const chatMut = useMutation({
    mutationFn: (text: string) =>
      aiApi.chat({
        agentType: selectedAgentType,
        message: text,
        sessionId,
      }),
    onSuccess: (data: any) => {
      if (data.sessionId) setSessionId(data.sessionId);
      if (data.message) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.message }]);
      }
      qc.invalidateQueries({ queryKey: ['ai-sessions'] });
    },
    onError: (e: any) => {
      toast.error(e.response?.data?.message || 'Failed to get AI response');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered an issue connecting to the AI provider. Please check your AI Provider configuration under Profile → Settings.',
        },
      ]);
    },
  });

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || chatMut.isPending) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInputMessage('');
    chatMut.mutate(text);
  };

  const handleNewChat = () => {
    setSessionId(undefined);
    setMessages([
      {
        role: 'assistant',
        content: `Switched to ${selectedPersona.name}. How can I assist you?`,
      },
    ]);
  };

  const handleSelectSession = (s: any) => {
    setSessionId(s.id);
    setSelectedAgentType(s.agentType || 'CAREER_COACH');
    if (Array.isArray(s.messages) && s.messages.length > 0) {
      setMessages(s.messages);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Autonomous AI Agents & Career Studio
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              Live Streaming & Memory Calibrated
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Converse directly with specialized AI agents calibrated to your 15+ years experience and target role matrix.
          </p>
        </div>

        <Button
          variant="outline"
          className="text-xs font-semibold rounded-xl h-9 border-border/80 gap-1.5"
          onClick={handleNewChat}
        >
          <Plus className="h-4 w-4 text-primary" />
          <span>New Chat Session</span>
        </Button>
      </div>

      {/* Main Workspace: Left Persona Bar + Right Chat Studio */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Agent Personas Column */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="border-border/70 shadow-card">
            <CardHeader className="p-4 pb-3 border-b border-border/50">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Select Agent Persona
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 space-y-2">
              {AGENT_PERSONAS.map((persona) => {
                const isSelected = selectedAgentType === persona.type;
                const Icon = persona.icon;

                return (
                  <button
                    key={persona.type}
                    onClick={() => {
                      setSelectedAgentType(persona.type);
                      setSessionId(undefined);
                      setMessages([
                        {
                          role: 'assistant',
                          content: `Switched to ${persona.name}. ${persona.description}`,
                        },
                      ]);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'border-primary bg-primary/5 shadow-xs'
                        : 'border-border/60 hover:border-border hover:bg-muted/30'
                    }`}
                  >
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border ${persona.bg}`}>
                      <Icon className={`h-4 w-4 ${persona.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-foreground truncate">{persona.name}</h4>
                        {isSelected && <Badge className="text-[9px] py-0 bg-primary text-primary-foreground">Active</Badge>}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{persona.role}</p>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Past Sessions Card */}
          {sessions.length > 0 && (
            <Card className="border-border/70 shadow-card">
              <CardHeader className="p-4 pb-2 border-b border-border/50">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-primary" /> Past Conversations
                </CardTitle>
              </CardHeader>
              <CardContent className="p-2 space-y-1">
                {sessions.slice(0, 5).map((s: any) => {
                  const firstMsg = Array.isArray(s.messages) ? s.messages[0]?.content : 'Conversation';
                  const isCurrent = s.id === sessionId;

                  return (
                    <button
                      key={s.id}
                      onClick={() => handleSelectSession(s)}
                      className={`w-full text-left p-2.5 rounded-lg text-xs transition-colors flex items-center justify-between truncate ${
                        isCurrent ? 'bg-muted font-bold text-foreground' : 'text-muted-foreground hover:bg-muted/40'
                      }`}
                    >
                      <span className="truncate max-w-[200px]">{firstMsg}</span>
                      <span className="text-[10px] text-muted-foreground/60 shrink-0">
                        {new Date(s.updatedAt).toLocaleDateString()}
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Live Chat Studio Column */}
        <div className="lg:col-span-8 flex flex-col">
          <Card className="border-border/70 shadow-card flex-1 flex flex-col h-[680px] bg-card overflow-hidden">
            {/* Chat Room Header */}
            <CardHeader className="p-4 px-6 border-b border-border/60 bg-muted/20 flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`h-9 w-9 rounded-xl flex items-center justify-center border ${selectedPersona.bg}`}>
                  <selectedPersona.icon className={`h-5 w-5 ${selectedPersona.color}`} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    {selectedPersona.name}
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  </h3>
                  <p className="text-xs text-muted-foreground">{selectedPersona.role}</p>
                </div>
              </div>

              <Badge variant="outline" className="text-[10px] border-border/80 text-muted-foreground">
                15+ Yrs Background Injected
              </Badge>
            </CardHeader>

            {/* Chat Messages Log */}
            <ScrollArea className="flex-1 p-6">
              <div className="space-y-4">
                {messages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20 text-xs font-bold">
                          AI
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'bg-primary text-primary-foreground font-medium rounded-tr-xs'
                            : 'bg-muted/40 border border-border/70 text-foreground rounded-tl-xs'
                        }`}
                      >
                        {msg.content}
                      </div>

                      {isUser && (
                        <div className="h-8 w-8 rounded-xl bg-muted text-foreground flex items-center justify-center shrink-0 border border-border/70 text-xs font-bold">
                          You
                        </div>
                      )}
                    </motion.div>
                  );
                })}

                {chatMut.isPending && (
                  <div className="flex gap-3 justify-start">
                    <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20 text-xs font-bold">
                      AI
                    </div>
                    <div className="bg-muted/40 border border-border/70 p-4 rounded-2xl rounded-tl-xs flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                      <span>{selectedPersona.name} is thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Starter Prompt Chips */}
            {messages.length <= 2 && (
              <div className="px-6 py-2 border-t border-border/40 bg-muted/10 space-y-1.5">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Suggested Prompts:
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedPersona.starterPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(prompt)}
                      className="text-[11px] text-left bg-muted/40 hover:bg-muted text-foreground p-2 px-3 rounded-lg border border-border/60 transition-colors"
                    >
                      "{prompt}"
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Bar */}
            <div className="p-4 border-t border-border/60 bg-card">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <Textarea
                  placeholder={`Ask ${selectedPersona.name} anything... (Shift+Enter for new line)`}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  className="min-h-[44px] max-h-[120px] text-xs resize-none rounded-xl border-border/80 bg-muted/30 py-3"
                  rows={1}
                />
                <Button
                  type="submit"
                  size="icon"
                  className="h-11 w-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 shadow-sm"
                  disabled={chatMut.isPending || !inputMessage.trim()}
                >
                  {chatMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
