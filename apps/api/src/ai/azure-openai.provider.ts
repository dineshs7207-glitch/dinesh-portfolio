import { Injectable } from '@nestjs/common';
import { systemPrompt } from '@portfolio/profile';
import { AzureOpenAI } from 'openai';
import { AppConfig } from '../config';
import { AnswerProvider, ChatMessage } from './answer-provider';

@Injectable()
export class AzureOpenAiProvider extends AnswerProvider {
  readonly enabled: boolean;
  private readonly client?: AzureOpenAI;
  private readonly deployment: string;

  constructor(config: AppConfig) {
    super();
    this.enabled = config.aiEnabled;
    this.deployment = config.azure.deployment;
    if (this.enabled) this.client = new AzureOpenAI({ ...config.azure, timeout: 30_000, maxRetries: 1 });
  }

  async *stream(messages: ChatMessage[], signal: AbortSignal) {
    if (!this.client) throw new Error('Azure OpenAI is not configured');
    const chunks = await this.client.chat.completions.create(
      {
        model: this.deployment,
        stream: true,
        max_completion_tokens: 1000,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
      },
      { signal },
    );
    for await (const chunk of chunks) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  }
}
