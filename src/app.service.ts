import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth(): string {
    return 'Arctic Pay Support Bot is running! 🤖';
  }
}
