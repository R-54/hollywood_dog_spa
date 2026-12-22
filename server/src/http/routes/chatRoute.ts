import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { CHAT_ENDPOINT, MAX_MESSAGE_LENGTH, MAX_SESSION_TOKEN_LENGTH } from '../../../../shared/chatProtocol.ts';
import type { ChatService } from '../../chat/chatService.ts';
import { openEventStream } from '../sse.ts';

const ChatRequestSchema = z.strictObject({
  sessionToken: z.string().min(1).max(MAX_SESSION_TOKEN_LENGTH).optional(),
  message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
});

type Options = {
  chatService: ChatService;
  rateLimitPerMinute: number;
};

/** `POST /api/chat`: answers one visitor message as a server-sent event stream (see shared/chatProtocol.ts). */
export const chatRoute: FastifyPluginAsync<Options> = async (app, { chatService, rateLimitPerMinute }) => {
  app.post(
    CHAT_ENDPOINT,
    { config: { rateLimit: { max: rateLimitPerMinute, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const body = ChatRequestSchema.safeParse(request.body);
      if (!body.success) {
        return reply.code(400).send({ error: 'invalid_request', details: z.flattenError(body.error).fieldErrors });
      }

      const stream = openEventStream(reply);
      try {
        await chatService.runTurn(body.data, stream.send, stream.signal, request.log);
      } finally {
        stream.end();
      }
    },
  );
};
