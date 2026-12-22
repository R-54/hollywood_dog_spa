import { useEffect, useRef, useState } from 'react';
import ChatPanel from './components/chat_panel/ChatPanel.tsx';
import PoodleSprite from './components/poodle_sprite/PoodleSprite.tsx';
import { useChat } from './hooks/useChat.ts';
import { usePoodleAnimation } from './hooks/usePoodleAnimation.ts';

const PANEL_ID = 'chat-panel';
/** When the launcher says hello, if the chat hasn't been opened yet, and for how long. */
const NUDGE_DELAY_MS = 8000;
const NUDGE_DURATION_MS = 6000;

/**
 * Floating chat with the AI assistant: a button fixed to the bottom right of the page, showing
 * the poodle avatar, that opens the chat window. The conversation is kept while the window is
 * closed.
 */
export default function Chat() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [isNudging, setIsNudging] = useState(false);
  const chat = useChat();
  const poodle = usePoodleAnimation(isNudging ? 'wave' : 'calm');
  const launcherRef = useRef<HTMLButtonElement>(null);

  // Say hello once, a few seconds after the page loads, unless the visitor already opened the chat.
  useEffect(() => {
    if (hasOpened) return;
    const start = window.setTimeout(() => setIsNudging(true), NUDGE_DELAY_MS);
    const stop = window.setTimeout(() => setIsNudging(false), NUDGE_DELAY_MS + NUDGE_DURATION_MS);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(stop);
    };
  }, [hasOpened]);

  const open = () => {
    setIsOpen(true);
    setHasOpened(true);
    setIsNudging(false);
  };

  const close = () => {
    setIsOpen(false);
    poodle.play('wave');
    launcherRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <>
      {isOpen && <ChatPanel id={PANEL_ID} chat={chat} onClose={close} />}

      <div className="fixed right-6 bottom-6 z-40 sm:right-12 sm:bottom-12">
        {isNudging && (
          // Repeats the button's label visually, so screen readers skip it.
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className="absolute right-0 bottom-full mb-4 origin-bottom-right animate-bubble-in cursor-pointer rounded-2xl rounded-br-sm border border-line bg-surface px-4 py-2.5 text-[0.9375rem] font-semibold whitespace-nowrap text-ink shadow-card motion-reduce:animate-none"
            onClick={open}
          >
            ¡Hola! ¿Te ayudo?
          </button>
        )}

        <button
          ref={launcherRef}
          type="button"
          className={`group relative grid size-16 cursor-pointer place-items-center overflow-hidden rounded-full border-3 border-surface bg-gold-soft text-gold-deep shadow-card-hover ring-2 ring-gold transition duration-200 hover:-translate-y-0.5 active:scale-95 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
            isNudging ? 'animate-nudge motion-reduce:animate-none' : ''
          }`}
          aria-expanded={isOpen}
          aria-controls={isOpen ? PANEL_ID : undefined}
          aria-label={isOpen ? 'Cerrar chat' : 'Abrir chat con el asistente'}
          onClick={() => (isOpen ? close() : open())}
          onPointerEnter={() => {
            if (!isOpen) poodle.play('lick');
          }}
        >
          {/* The head fills the circle: the frame is drawn larger than the button and clipped. */}
          <PoodleSprite
            frame={poodle.frame}
            className={`absolute top-[4%] left-1/2 w-[128%] -translate-x-1/2 transition duration-300 motion-reduce:transition-none ${
              isOpen ? 'translate-y-1/2 opacity-0' : ''
            }`}
          />
          <svg
            className={`relative size-7 transition duration-300 motion-reduce:transition-none ${
              isOpen ? '' : '-rotate-90 opacity-0'
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>
    </>
  );
}
