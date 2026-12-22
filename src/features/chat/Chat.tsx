import { useEffect, useRef, useState } from 'react';
import ChatPanel from './components/chat_panel/ChatPanel.tsx';
import { useChat } from './hooks/useChat.ts';

const PANEL_ID = 'chat-panel';

/**
 * Floating chat with the AI assistant: a button fixed to the bottom right of the page that
 * opens the chat window. The conversation is kept while the window is closed.
 */
export default function Chat() {
  const [isOpen, setIsOpen] = useState(false);
  const chat = useChat();
  const launcherRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setIsOpen(false);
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
      <button
        ref={launcherRef}
        type="button"
        className="fixed right-6 bottom-6 z-40 grid size-16 cursor-pointer place-items-center rounded-full bg-gold-deep text-on-gold border-3 border-surface shadow-card-hover ring-2 ring-gold transition duration-200 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 sm:right-12 sm:bottom-12"
        aria-expanded={isOpen}
        aria-controls={isOpen ? PANEL_ID : undefined}
        aria-label={isOpen ? 'Cerrar chat' : 'Abrir chat con el asistente'}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
      >
        <svg
          className="size-7"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {isOpen ? (
            <path d="M6 9l6 6 6-6" />
          ) : (
            <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.55L3 20.5l1.45-5.6A8.5 8.5 0 1 1 21 11.5ZM8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />
          )}
        </svg>
      </button>
    </>
  );
}
