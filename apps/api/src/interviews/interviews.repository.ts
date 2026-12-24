import { Injectable } from '@nestjs/common';
import { ChatMessage } from '../ai/answer-provider';
import { DatabaseService } from '../infra/database.service';

export type AnswerSource = 'ai' | 'cache' | 'prepared';

@Injectable()
export class InterviewsRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(): Promise<string> {
    const [row] = await this.db.query<{ id: string }>('INSERT INTO interviews DEFAULT VALUES RETURNING id');
    return row.id;
  }

  async exists(id: string): Promise<boolean> {
    return (await this.db.query('SELECT 1 FROM interviews WHERE id = $1', [id])).length > 0;
  }

  /** The most recent messages, oldest first. */
  messages(interviewId: string, limit: number): Promise<ChatMessage[]> {
    return this.db.query<ChatMessage>(
      `SELECT role, content FROM (
         SELECT id, role, content FROM messages WHERE interview_id = $1 ORDER BY id DESC LIMIT $2
       ) recent ORDER BY id`,
      [interviewId, limit],
    );
  }

  async addMessage(interviewId: string, message: ChatMessage, source: AnswerSource | null = null) {
    await this.db.query('INSERT INTO messages (interview_id, role, content, source) VALUES ($1, $2, $3, $4)', [
      interviewId, message.role, message.content, source,
    ]);
  }

  async deleteOlderThan(days: number) {
    await this.db.query('DELETE FROM interviews WHERE created_at < now() - make_interval(days => $1)', [days]);
  }
}
