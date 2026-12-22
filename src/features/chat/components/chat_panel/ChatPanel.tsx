import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MAX_MESSAGE_LENGTH, type useChat } from '../../hooks/useChat.ts';
import { usePoodleAnimation } from '../../hooks/usePoodleAnimation.ts';
import ChatMessage from '../chat_message/ChatMessage.tsx';
import PoodleSprite from '../poodle_sprite/PoodleSprite.tsx';

type Props = {
  id: string;
  chat: ReturnType<typeof useChat>;
  onClose: () => void;
};

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/**
 * The open chat window: header, conversation and message box, with the poodle avatar peeking
 * over its top edge and reacting to the conversation.
 */
export default function ChatPanel({ id, chat, onClose }: Props) {
  const { messages, isReplying, sendMessage } = chat;
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const poodle = usePoodleAnimation(isReplying ? 'thinking' : draft.trim() ? 'listening' : 'idle', 'greet');

  // React when a reply arrives. The greeting is already on screen when the window opens.
  const lastMessage = messages[messages.length - 1];
  const [seenMessageId, setSeenMessageId] = useState(lastMessage.id);
  if (lastMessage.id !== seenMessageId) {
    setSeenMessageId(lastMessage.id);
    if (lastMessage.role === 'assistant') poodle.play('delighted');
  }

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, isReplying]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sendMessage(draft)) {
      setDraft('');
      poodle.play('heard');
    }
  };

  return (
    <div
      id={id}
      role="dialog"
      aria-labelledby={`${id}-title`}
      className="fixed inset-x-3 bottom-26 z-40 flex h-[min(34rem,calc(100svh-var(--header-height)-12.5rem))] origin-bottom-right animate-fade-in-up flex-col rounded-2xl border border-line bg-surface shadow-card-hover motion-reduce:animate-none sm:inset-x-auto sm:right-12 sm:bottom-32 sm:h-[min(34rem,calc(100svh-var(--header-height)-14rem))] sm:w-96"
    >
      {/* The ledge in the art (87.9% down the frame) sits on the window's top border, so the
          dog peeks over it with its paws resting on the edge. */}
      <div className="pointer-events-none absolute bottom-full left-4 z-10 h-24 translate-y-[12.1%]">
        <PoodleSprite
          frame={poodle.frame}
          className="h-full origin-bottom animate-peek-up motion-reduce:animate-none"
        />
      </div>

      <header className="flex items-center gap-3 rounded-t-2xl border-b border-line px-4 pt-4 pb-3">
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-title`} className="font-display text-lg leading-tight font-semibold text-ink">
            Asistente virtual
          </h2>
          <p className="text-sm text-muted">Respondemos tus dudas al instante</p>
        </div>
        <button
          type="button"
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-gold-soft hover:text-gold-deep"
          aria-label="Cerrar chat"
          onClick={onClose}
        >
          <svg className="size-5" {...ICON_PROPS}>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <ol className="flex flex-col gap-3" aria-live="polite" aria-label="Conversación">
          {messages.map((message) => (
            <ChatMessage key={message.id} role={message.role} text={message.text} />
          ))}
        </ol>
        {isReplying && (
          <div className="mt-3 flex w-fit gap-1 rounded-2xl rounded-bl-md bg-gold-soft px-4 py-3.5">
            <span className="sr-only">El asistente está escribiendo…</span>
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                aria-hidden="true"
                className="size-2 animate-bounce rounded-full bg-gold-deep/70 motion-reduce:animate-none"
                style={{ animationDelay: `${dot * 150}ms` }}
              />
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form className="flex items-center gap-2 border-t border-line p-3" onSubmit={handleSubmit}>
        <label htmlFor={`${id}-input`} className="sr-only">
          Escribe tu mensaje
        </label>
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          autoComplete="off"
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Escribe tu mensaje…"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-cream px-3.5 text-[0.9375rem] text-ink transition-colors placeholder:text-muted/60 hover:border-gold/40 focus:border-gold"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isReplying}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-gold-deep text-on-gold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Enviar mensaje"
        >
          <svg className="size-5" {...ICON_PROPS}>
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
    </div>
  );
}
