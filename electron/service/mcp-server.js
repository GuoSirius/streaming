const { LiteMCP } = require('litemcp')
const { z } = require('zod')

const server = new LiteMCP('demo', '1.0.0')

server.addTool({
  name: 'add',
  description: 'Add two numbers',
  parameters: z.object({
    a: z.number(),
    b: z.number()
  }),
  async execute(args) {
    return args.a + args.b
  }
})

server.addResource({
  uri: 'file:///logs/app.log',
  name: 'Application Logs',
  mimeType: 'text/plain',
  async load() {
    return {
      text: 'Example log content'
    }
  }
})

server.addPrompt({
  name: 'git-commit',
  description: 'Generate a Git commit message',
  arguments: [
    {
      name: 'changes',
      required: true,
      description: 'Git diff or description of changes'
    }
  ],
  async load(args) {
    return `Generate a concise but descriptive commit message for these changes:\n\n${args.changes}`
  }
})

server.start()
