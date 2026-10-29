import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { AiGatewayService } from '../../../infrastructure/ai/ai-gateway.service';
import { AIAgentType } from '@prisma/client';

interface MemoryEntry {
  key: string;
  content: string;
  agentType?: AIAgentType;
  importance?: number;
}

@Injectable()
export class AiMemoryService {
  private readonly logger = new Logger(AiMemoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiGatewayService,
  ) {}

  async store(userId: string, memory: MemoryEntry): Promise<void> {
    try {
      let embedding: number[] | undefined;
      try {
        const result = await this.ai.embed(memory.content);
        embedding = result.embedding;
      } catch {
        // Embedding is optional
      }

      await this.prisma.aIMemory.upsert({
        where: { userId_key: { userId, key: memory.key } },
        create: {
          userId,
          key: memory.key,
          content: memory.content,
          agentType: memory.agentType,
          importance: memory.importance ?? 5,
        },
        update: {
          content: memory.content,
          importance: memory.importance ?? 5,
          updatedAt: new Date(),
        },
      });
    } catch (error) {
      this.logger.error('Failed to store memory:', error);
    }
  }

  async recall(
    userId: string,
    query: string,
    agentType?: AIAgentType,
    limit = 5,
  ): Promise<Array<{ key: string; content: string }>> {
    try {
      const memories = await this.prisma.aIMemory.findMany({
        where: {
          userId,
          AND: [
            agentType ? { OR: [{ agentType }, { agentType: null }] } : {},
            { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          ],
        },
        orderBy: [{ importance: 'desc' }, { updatedAt: 'desc' }],
        take: limit,
        select: { key: true, content: true },
      });

      return memories;
    } catch {
      return [];
    }
  }

  async forget(userId: string, key: string): Promise<void> {
    await this.prisma.aIMemory.deleteMany({ where: { userId, key } });
  }

  async forgetAll(userId: string): Promise<void> {
    await this.prisma.aIMemory.deleteMany({ where: { userId } });
  }
}
