import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot, Context, session, SessionFlavor } from 'grammy';

interface SessionData {
  userId?: number;
  userName?: string;
  isSupport?: boolean;
  replyToUser?: number;
}

type MyContext = Context & SessionFlavor<SessionData>;

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private bot: Bot<MyContext>;
  private readonly supportChatId: number;
  private activeConversations = new Map<number, number[]>();

  constructor(private configService: ConfigService) {
    const token = this.configService.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
    const supportId = this.configService.getOrThrow<string>('SUPPORT_ID');

    this.supportChatId = parseInt(supportId, 10);
    this.bot = new Bot<MyContext>(token);

    this.bot.catch((err) => {
      const e = err.error as Error;
      this.logger.error('grammY error', e);
    });

    this.bot.use(
      session({
        initial: (): SessionData => ({}),
      }),
    );

    this.setup();
  }

  private setup() {
    this.bot.command('start', async (ctx) => {
      const userId = ctx.from?.id;
      const firstName = ctx.from?.first_name || 'User';
      const username = ctx.from?.username ? `@${ctx.from.username}` : '';

      ctx.session.userId = userId;
      ctx.session.userName = firstName;
      ctx.session.isSupport = userId === this.supportChatId;

      if (ctx.session.isSupport) {
        const welcomeMessage = `
🛡️ Welcome Support Admin!

You can reply to user messages by replying to their forwarded messages.
All messages from users will be forwarded to you.
        `.trim();

        await ctx.reply(welcomeMessage);

        this.logger.log('Support admin started bot');
      } else {
        const welcomeMessage = `
👋 Hello ${firstName}!

Welcome to Arctic Pay Support. Send any message and our support team will assist you shortly.

Type /help for more information.
        `.trim();

        await ctx.reply(welcomeMessage);

        this.logger.log(
          `User started bot: ${firstName} (ID: ${userId})${username ? ` ${username}` : ''}`,
        );
      }
    });

    this.bot.command('help', async (ctx) => {
      if (ctx.session.isSupport) {
        const helpMessage = `
🔧 Arctic Pay Support Admin Commands:

/start - Initialize bot
/help - Show this help message
/stats - Show conversation statistics

To reply to a user, simply reply to their forwarded message.
        `.trim();

        await ctx.reply(helpMessage);
      } else {
        const helpMessage = `
🆘 Arctic Pay Support Help:

/start - Start conversation
/help - Show this help message

Simply send your message and our support team will respond to you.

⏰ Response Time:
We typically respond within 2-4 hours

🔒 Security Note:
Arctic Pay staff will never ask for your passwords or private keys in DMs.
        `.trim();

        await ctx.reply(helpMessage);
      }
    });

    this.bot.command('stats', async (ctx) => {
      if (ctx.from?.id === this.supportChatId) {
        const activeConversations = this.activeConversations.size;
        const totalMessages = Array.from(
          this.activeConversations.values(),
        ).reduce((sum, msgs) => sum + msgs.length, 0);

        const statsMessage = `
📊 Arctic Pay Support Statistics:

Active conversations: ${activeConversations}
Total messages tracked: ${totalMessages}
        `.trim();

        await ctx.reply(statsMessage);
      } else {
        await ctx.reply('❌ This command is only available for support staff.');
      }
    });

    this.bot.on('message:text', async (ctx) => {
      const userId = ctx.from?.id;
      const firstName = ctx.from?.first_name || ctx.from?.username || 'User';
      const messageText = ctx.message.text;

      if (!userId) return;

      if (userId === this.supportChatId) {
        await this.handleSupportReply(ctx, messageText);
      } else {
        await this.handleUserMessage(ctx, userId, firstName, messageText);
      }
    });

    this.bot.on(
      [
        'message:photo',
        'message:document',
        'message:video',
        'message:voice',
        'message:audio',
      ],
      async (ctx) => {
        const userId = ctx.from?.id;
        const firstName = ctx.from?.first_name || ctx.from?.username || 'User';

        if (!userId) return;

        if (userId === this.supportChatId) {
          await this.handleSupportMediaReply(ctx);
        } else {
          await this.handleUserMedia(ctx, userId, firstName);
        }
      },
    );
  }

  private async handleUserMessage(
    ctx: MyContext,
    userId: number,
    firstName: string,
    messageText: string,
  ) {
    try {
      const forwardedMessage = await ctx.api.sendMessage(
        this.supportChatId,
        `💬 New message from ${firstName} (ID: ${userId}):\n\n${messageText}\n\nReply to this message to respond to the user.`,
      );

      this.trackConversation(userId, forwardedMessage.message_id);

      await ctx.reply(
        '✅ Your message has been sent to Arctic Pay support team. We will respond shortly.',
      );

      this.logger.log(`Message forwarded to support from user ${userId}`);
    } catch (error) {
      this.logger.error('Failed to forward message to support', error as Error);
      await ctx.reply(
        '❌ Failed to send message to support. Please try again later.',
      );
    }
  }

  private async handleUserMedia(
    ctx: MyContext,
    userId: number,
    firstName: string,
  ) {
    try {
      const forwardedMessage = await ctx.api.copyMessage(
        this.supportChatId,
        ctx.chat.id,
        ctx.message.message_id,
      );

      await ctx.api.sendMessage(
        this.supportChatId,
        `📎 Media from user: ${firstName} (ID: ${userId})\nReply to this message to respond.`,
        { reply_to_message_id: forwardedMessage.message_id },
      );

      await ctx.reply(
        '✅ Your media has been sent to Arctic Pay support team. We will respond shortly.',
      );

      this.trackConversation(userId, forwardedMessage.message_id);

      this.logger.log(`Media forwarded to support from user ${userId}`);
    } catch (error) {
      this.logger.error('Failed to forward media to support', error as Error);
      await ctx.reply(
        '❌ Failed to send message to support. Please try again later.',
      );
    }
  }

  private async handleSupportReply(ctx: MyContext, messageText: string) {
    const replyToMessage = ctx.message.reply_to_message;

    if (!replyToMessage) {
      const helpMessage = `
ℹ️ To reply to a user, please reply to their forwarded message.

Or use /help for more commands.
      `.trim();

      await ctx.reply(helpMessage);
      return;
    }

    const originalUserId = this.extractUserIdFromMessage(replyToMessage);

    if (!originalUserId) {
      await ctx.reply(
        '❌ Could not identify the user to reply to. Please reply to a forwarded user message.',
      );
      return;
    }

    try {
      await ctx.api.sendMessage(
        originalUserId,
        `🛡️ Arctic Pay Support Team:\n\n${messageText}`,
      );

      await ctx.reply('✅ Reply sent to user successfully!');

      this.logger.log(`Support reply sent to user ${originalUserId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send reply to user ${originalUserId}`,
        error as Error,
      );
      await ctx.reply(
        '❌ Failed to send reply to user. They may have blocked the bot.',
      );
    }
  }

  private async handleSupportMediaReply(ctx: MyContext) {
    const replyToMessage = ctx.message.reply_to_message;

    if (!replyToMessage) {
      await ctx.reply(
        'ℹ️ To reply to a user with media, please reply to their forwarded message.',
      );
      return;
    }

    const originalUserId = this.extractUserIdFromMessage(replyToMessage);

    if (!originalUserId) {
      await ctx.reply(
        '❌ Could not identify the user to reply to. Please reply to a forwarded user message.',
      );
      return;
    }

    try {
      await ctx.api.copyMessage(
        originalUserId,
        ctx.chat.id,
        ctx.message.message_id,
      );

      await ctx.reply('✅ Media sent to user successfully!');

      this.logger.log(`Support media sent to user ${originalUserId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send media to user ${originalUserId}`,
        error as Error,
      );
      await ctx.reply('❌ Failed to send media to user.');
    }
  }

  private extractUserIdFromMessage(message: any): number | null {
    if (message.text) {
      const match = message.text.match(/ID:\s*(\d+)/);
      if (match && match[1]) {
        return parseInt(match[1], 10);
      }
    }

    if (message.forward_from) {
      return message.forward_from.id;
    }

    return null;
  }

  private trackConversation(userId: number, messageId: number) {
    if (!this.activeConversations.has(userId)) {
      this.activeConversations.set(userId, []);
    }
    this.activeConversations.get(userId)?.push(messageId);
  }

  async onModuleInit() {
    try {
      this.bot.start({
        drop_pending_updates: true,
        allowed_updates: ['message', 'callback_query'],
        onStart: () => {
          this.logger.log('Telegram support bot launched');
        },
      });
    } catch (error) {
      this.logger.error('Failed to launch Telegram bot', error as Error);
      throw error;
    }
  }

  async getBotInfo() {
    try {
      return await this.bot.api.getMe();
    } catch (error) {
      this.logger.error('Failed to get bot info', error as Error);
      throw error;
    }
  }

  async sendMessage(
    chatId: number | string,
    message: string,
    options?: {
      parse_mode?: 'Markdown' | 'HTML';
      disable_web_page_preview?: boolean;
    },
  ) {
    try {
      await this.bot.api.sendMessage(chatId, message, options);
      this.logger.log(`Message sent to chat ${chatId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send message to chat ${chatId}`,
        error as Error,
      );
      throw error;
    }
  }

  async sendMessageToUser(chatId: number, message: string): Promise<boolean> {
    try {
      await this.bot.api.sendMessage(chatId, message);
      this.logger.log(`Message sent to user ${chatId}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to send message to user ${chatId}`,
        error as Error,
      );
      return false;
    }
  }

  async onModuleDestroy() {
    this.bot.stop();
    this.logger.log('Telegram support bot stopped');
  }
}
