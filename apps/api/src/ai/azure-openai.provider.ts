import { Injectable } from '@nestjs/common';
import { chooserPrompt, projects, systemPrompt } from '@portfolio/profile';
import { AzureOpenAI } from 'openai';
import { AppConfig } from '../config';
import { AnswerProvider, Asked, ChatMessage } from './answer-provider';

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

  async choose(messages: ChatMessage[], signal: AbortSignal, { spoken = false, viewing }: Asked) {
    let name = '';
    for await (const text of this.complete(chooserPrompt(spoken, viewing), messages, signal)) name += text;
    return name.trim();
  }

  stream(messages: ChatMessage[], signal: AbortSignal, { viewing }: Asked) {
    const project = projects.find(({ id }) => id === viewing);
    const now = project ? `\n\nRIGHT NOW the visitor has this project open: ${project.company}. "This" or "it" means that one.` : '';
    return this.complete(systemPrompt + now, messages, signal);
  }

  write(instructions: string, messages: ChatMessage[], signal: AbortSignal) {
    return this.complete(instructions, messages, signal);
  }

  private async *complete(system: string, messages: ChatMessage[], signal: AbortSignal) {
    if (!this.client) throw new Error('Azure OpenAI is not configured');
    const chunks = await this.client.chat.completions.create(
      {
        model: this.deployment,
        stream: true,
        max_completion_tokens: 1000,
        messages: [{ role: 'system', content: system }, ...messages],
      },
      { signal },
    );
    for await (const chunk of chunks) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  }
}
