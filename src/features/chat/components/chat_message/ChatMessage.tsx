import type { ChatRole } from '../../hooks/useChat.ts';

type Props = {
  role: ChatRole;
  text: string;
};

/** One message in the conversation: the visitor's on the right, the assistant's on the left. */
export default function ChatMessage({ role, text }: Props) {
  const isUser = role === 'user';

  return (
    <li className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <p
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[0.9375rem] leading-snug break-words whitespace-pre-wrap ${
          isUser ? 'rounded-br-md bg-gold-deep text-on-gold' : 'rounded-bl-md bg-gold-soft text-ink'
        }`}
      >
        <span className="sr-only">{isUser ? 'Tú: ' : 'Asistente: '}</span>
        {text}
      </p>
    </li>
  );
}
