// server.ts
import express from 'express';
import OpenAI from 'openai';

const app = express();
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// MCP 服务器信息
app.post('/mcp/initialize', (req, res) => {
  res.json({
    protocolVersion: '2024-11-05',
    serverInfo: {
      name: 'chatgpt-mcp-server',
      version: '1.0.0',
    },
    capabilities: {
      tools: {},
    },
  });
});

// 列出可用工具
app.post('/mcp/tools/list', (req, res) => {
  res.json({
    tools: [
      {
        name: 'chat',
        description: 'Send a message to ChatGPT and get a response',
        inputSchema: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'The message to send to ChatGPT',
            },
            model: {
              type: 'string',
              description: 'The model to use (default: gpt-4)',
              default: 'gpt-4',
            },
          },
          required: ['message'],
        },
      },
    ],
  });
});

// 调用工具
app.post('/mcp/tools/call', async (req, res) => {
  const { name, arguments: args } = req.body;

  if (name === 'chat') {
    try {
      const completion = await openai.chat.completions.create({
        model: args.model || 'gpt-4',
        messages: [
          {
            role: 'user',
            content: args.message,
          },
        ],
      });

      res.json({
        content: [
          {
            type: 'text',
            text: completion.choices[0].message.content,
          },
        ],
      });
    } catch (error: any) {
      res.status(500).json({
        error: {
          code: 'INTERNAL_ERROR',
          message: error.message,
        },
      });
    }
  } else {
    res.status(404).json({
      error: {
        code: 'TOOL_NOT_FOUND',
        message: `Tool ${name} not found`,
      },
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`MCP server running on port ${PORT}`);
});