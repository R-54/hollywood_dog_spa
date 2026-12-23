import ButtonLink from '@/components/button_link/ButtonLink.tsx';
import type { ChatAction, ChatRole } from '@/features/chat/hooks/useChat.ts';

type Props = {
  role: ChatRole;
  text: string;
  action?: ChatAction;
};

/**
 * One message in the conversation: the visitor's on the right, the assistant's on the left. An
 * assistant message can carry a link button, such as the one that sends a booking on WhatsApp.
 */
export default function ChatMessage({ role, text, action }: Props) {
  const isUser = role === 'user';

  return (
    <li className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}>
      {text && (
        <p
          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[0.9375rem] leading-snug break-words whitespace-pre-wrap ${
            isUser ? 'rounded-br-md bg-gold-deep text-on-gold' : 'rounded-bl-md bg-gold-soft text-ink'
          }`}
        >
          <span className="sr-only">{isUser ? 'Tú: ' : 'Asistente: '}</span>
          {text}
        </p>
      )}
      {action && (
        <ButtonLink href={action.href} target="_blank" rel="noopener noreferrer" onClick={action.onClick} size="sm">
          {action.label}
        </ButtonLink>
      )}
    </li>
  );
}
