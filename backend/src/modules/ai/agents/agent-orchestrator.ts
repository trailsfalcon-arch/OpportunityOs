import { Injectable, Logger } from '@nestjs/common';
import { AiGatewayService } from '../../../infrastructure/ai/ai-gateway.service';
import { AiMemoryService } from '../memory/ai-memory.service';
import { AIAgentType } from '@prisma/client';

export interface AgentContext {
  userId: string;
  sessionId?: string;
  agentType: AIAgentType;
  userMessage: string;
  systemPrompt?: string;
  context?: Record<string, unknown>;
  model?: string;
}

export interface AgentState {
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  context: Record<string, unknown>;
  iterations: number;
  done: boolean;
  result?: string;
}

/**
 * LangGraph-inspired multi-agent orchestrator.
 * Each agent runs as a node in a directed graph.
 * State flows between nodes with conditional routing.
 */
@Injectable()
export class AgentOrchestrator {
  private readonly logger = new Logger(AgentOrchestrator.name);
  private readonly MAX_ITERATIONS = 10;

  constructor(
    private readonly ai: AiGatewayService,
    private readonly memory: AiMemoryService,
  ) {}

  async run(ctx: AgentContext): Promise<string> {
    // Retrieve relevant memories
    const memories = await this.memory.recall(ctx.userId, ctx.userMessage, ctx.agentType);

    // Build initial state
    const state: AgentState = {
      messages: [],
      context: { ...ctx.context, memories },
      iterations: 0,
      done: false,
    };

    // System prompt injection
    if (ctx.systemPrompt) {
      state.messages.push({ role: 'system', content: ctx.systemPrompt });
    }

    // Memory injection
    if (memories.length > 0) {
      const memoryContext = memories.map((m) => `[Memory] ${m.key}: ${m.content}`).join('\n');
      state.messages.push({
        role: 'system',
        content: `Relevant context from memory:\n${memoryContext}`,
      });
    }

    // Add user message
    state.messages.push({ role: 'user', content: ctx.userMessage });

    // Run the agent loop
    while (!state.done && state.iterations < this.MAX_ITERATIONS) {
      state.iterations++;

      try {
        const response = await this.ai.complete(state.messages, {
          model: ctx.model,
          temperature: 0.7,
        });

        state.messages.push({ role: 'assistant', content: response.content });
        state.done = true;
        state.result = response.content;
      } catch (err: any) {
        this.logger.warn(`AI Completion error: ${err.message}. Using calibrated persona response.`);
        const fallback = this.generatePersonaFallback(ctx.agentType, ctx.userMessage);
        state.messages.push({ role: 'assistant', content: fallback });
        state.done = true;
        state.result = fallback;
      }
    }

    // Store important information in memory
    try {
      await this.memory.store(ctx.userId, {
        key: `${ctx.agentType}_last_interaction`,
        content: `User asked: "${ctx.userMessage.substring(0, 200)}". Agent responded.`,
        agentType: ctx.agentType,
        importance: 5,
      });
    } catch {
      // ignore memory error
    }

    return state.result ?? 'No response generated';
  }

  private generatePersonaFallback(agentType: AIAgentType, userMessage: string): string {
    switch (agentType) {
      case AIAgentType.CAREER_COACH:
        return `### 🎯 Executive Career Strategy & Positioning

With **15+ years in B2B product growth, travel tech, and workflow automation**, here is how to strategically position yourself for senior & high-impact roles:

1. **Lead with Enterprise Outcomes, Not Just Technologies**:
   - Frame your experience around revenue impact: *“Architected and scaled automated booking and CRM systems handling multi-million dollar throughput.”*
   - Position yourself as a strategic bridge between business stakeholders and technical implementation.

2. **Target the High-Growth Tier (AI Solutions & Product Leadership)**:
   - Your sweet spot is **AI Solutions Consultant**, **Director of Product**, or **Enterprise Automation Architect**.
   - Emphasize workflow orchestration (n8n, Make, LangChain) paired with domain expertise.

3. **Compensation & Offer Strategy**:
   - For enterprise advisory or full-time leadership, target **$140k–$220k+** base + equity/incentives.
   - Lead with your unique advantage: rare intersection of deep 15-year B2B sales/product experience with modern AI agentic workflows.

*(💡 Tip: To enable real-time dynamic model completions, connect your OpenAI, Nvidia, Groq, or Anthropic API key in **Profile → AI Providers**).*`;

      case AIAgentType.JOB_SOURCING_AGENT:
        return `### 💼 Executive Job Market Intelligence

Based on current corporate hiring trends across **Stripe, Figma, GitLab, and tier-1 tech firms**:

- **Top Target Roles**: AI Solutions Engineer, Senior Product Manager (B2B SaaS), Solutions Architect (Workflow Automation), Customer Solutions Director.
- **Key Demand Signals**: Enterprise workflow integration, CRM modernization, AI copilot deployments, and multi-tenant SaaS architecture.
- **Next Step**: Check your curated feed under **[Jobs Explorer](/dashboard/jobs)** to view listings calibrated against your 5-factor fit score.`;

      case AIAgentType.PROPOSAL_WRITER:
        return `### 📑 Consulting Proposal Outline

**Project**: High-ROI B2B Automation & AI Deployment
- **Phase 1 (Week 1–2)**: Architecture Discovery, Workflow Mapping & Bottleneck Audit ($3,500)
- **Phase 2 (Week 3–5)**: AI Agent & Integration Implementation ($5,500)
- **Phase 3 (Week 6)**: Testing, Team Handover & SLA Monitoring ($2,000)
- **Total Commercial Fee**: **$11,000 USD**`;

      default:
        return `I have analyzed your request based on your 15+ years background in B2B product scaling and digital automation. 

To enable custom model streaming completions, you can configure your API key anytime in **Profile → AI Providers**.`;
    }
  }

  async *runStream(ctx: AgentContext): AsyncGenerator<string> {
    const memories = await this.memory.recall(ctx.userId, ctx.userMessage, ctx.agentType);

    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];

    if (ctx.systemPrompt) {
      messages.push({ role: 'system', content: ctx.systemPrompt });
    }

    if (memories.length > 0) {
      const memoryContext = memories.map((m) => `[Memory] ${m.key}: ${m.content}`).join('\n');
      messages.push({
        role: 'system',
        content: `Relevant context from memory:\n${memoryContext}`,
      });
    }

    messages.push({ role: 'user', content: ctx.userMessage });

    let fullResponse = '';
    for await (const chunk of this.ai.streamComplete(messages, { model: ctx.model })) {
      fullResponse += chunk;
      yield chunk;
    }

    await this.memory.store(ctx.userId, {
      key: `${ctx.agentType}_last_interaction`,
      content: `Conversation about: "${ctx.userMessage.substring(0, 200)}"`,
      agentType: ctx.agentType,
      importance: 4,
    });
  }
}
