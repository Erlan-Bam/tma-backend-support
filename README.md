# Telegram Support Bot

A NestJS-based Telegram support bot that forwards user messages to support staff and enables two-way communication.

## Features

- 💬 Forward user messages to support admin
- 🔄 Two-way communication between users and support
- 📎 Support for media (photos, documents, videos, voice messages)
- 📊 Support statistics tracking
- 🔐 Secure message routing

## Setup

### 1. Create a Telegram Bot

1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` command
3. Follow the instructions to create your bot
4. Copy the bot token provided by BotFather

### 2. Get Your Support User ID

1. Start a chat with [@userinfobot](https://t.me/userinfobot)
2. Send any message to get your Telegram user ID
3. Copy your user ID

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
SUPPORT_ID=your_telegram_support_user_id
PORT=3000
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Run the Application

Development mode:

```bash
npm run start:dev
```

Production mode:

```bash
npm run build
npm run start:prod
```

## How It Works

### For Users:

1. Start the bot with `/start` command
2. Send any message (text, photos, documents, etc.)
3. Messages are forwarded to the support admin
4. Receive responses from support team

### For Support Admin:

1. Start the bot with `/start` command
2. Receive forwarded messages from users
3. Reply to user messages by replying to the forwarded message
4. Use `/stats` to see conversation statistics
5. Use `/help` for available commands

## Commands

### User Commands:

- `/start` - Start conversation with support
- `/help` - Show help message

### Support Admin Commands:

- `/start` - Initialize bot
- `/help` - Show help message
- `/stats` - Show conversation statistics

## Architecture

- **NestJS Framework**: Robust backend framework
- **Grammy**: Modern Telegram bot framework
- **Session Management**: Track conversations and user states
- **Message Routing**: Intelligent message forwarding between users and support

## Development

The bot is structured as a NestJS module with the following components:

- `TelegramModule`: Main module that provides the Telegram service
- `TelegramService`: Core bot logic and message handling
- Session management for tracking conversations
- Conversation mapping for maintaining user-support dialogues

## Error Handling

The bot includes comprehensive error handling:

- Failed message delivery notifications
- Bot blocking detection
- Connection error recovery
- Detailed logging for debugging

## Security

- Environment variables for sensitive data
- User ID validation
- Support admin verification
- Message source verification

## Run tests

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
