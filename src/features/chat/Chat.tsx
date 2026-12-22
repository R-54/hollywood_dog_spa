'use client';

import { useEffect, useRef, useState } from 'react';
import ChatPanel from './components/chat_panel/ChatPanel.tsx';
import PoodleSprite from './components/poodle_sprite/PoodleSprite.tsx';
import { useChat } from './hooks/useChat.ts';
import { useLauncherNudge } from './hooks/useLauncherNudge.ts';
import { usePoodleAnimation } from './hooks/usePoodleAnimation.ts';

const PANEL_ID = 'chat-panel';

/**
 * Floating chat with the AI assistant: a button fixed to the bottom right of the page, showing
 * the poodle avatar, that opens the chat window. A speech bubble from the dog says hello once,
 * shortly after the page loads. The conversation is kept while the window is closed.
 */
export default function Chat() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const chat = useChat();
  const isNudging = useLauncherNudge(!hasOpened);
  const poodle = usePoodleAnimation(isNudging ? 'wave' : 'calm');
  const launcherRef = useRef<HTMLButtonElement>(null);

  const open = () => {
    setIsOpen(true);
    setHasOpened(true);
  };

  const close = () => {
    setIsOpen(false);
    poodle.play('wave');
  };

  // Back to the launcher once the chat closes. Done after rendering, because on phones the
  // launcher is hidden while the chat is open and can't take focus until it shows again.
  useEffect(() => {
    if (!isOpen && hasOpened) launcherRef.current?.focus();
  }, [isOpen, hasOpened]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <>
      {isOpen && <ChatPanel id={PANEL_ID} chat={chat} onClose={close} />}

      {/* On phones the open window covers this corner and has its own close button, so the
          launcher steps aside until the chat closes, then rises back in. */}
      <div
        className={`fixed right-6 bottom-6 z-40 animate-fade-in-up motion-reduce:animate-none sm:right-12 sm:bottom-12 ${
          isOpen ? 'max-sm:hidden' : ''
        }`}
      >
        {isNudging && (
          // Repeats the button's label visually, so screen readers skip it.
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className="absolute right-0 bottom-full mb-3.5 origin-[calc(100%-2rem)_100%] animate-bubble-in cursor-pointer rounded-2xl border border-line bg-surface px-4 py-2.5 text-[0.9375rem] font-semibold whitespace-nowrap text-ink shadow-card motion-reduce:animate-none"
            onClick={open}
          >
            ¡Hola! ¿Te ayudo?
            {/* Tail pointing down at the dog: a square turned 45°, centered over the button
                (2rem from the right, half its width), with the bubble's border on its two lower sides. */}
            <span className="absolute right-[calc(2rem-0.4375rem)] -bottom-[0.4375rem] size-3.5 rotate-45 border-r border-b border-line bg-surface" />
          </button>
        )}

        <button
          ref={launcherRef}
          type="button"
          className={`relative grid size-16 cursor-pointer place-items-center rounded-full border-3 border-surface bg-gold-soft text-gold-deep shadow-card-hover ring-2 ring-gold transition duration-200 hover:-translate-y-0.5 active:scale-95 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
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
          {/* The head fills the circle, crown included: the frame is drawn larger than the button
              and clipped. */}
          <span className="absolute inset-0 overflow-hidden rounded-full">
            <PoodleSprite
              frame={poodle.frame}
              className={`absolute top-[3%] left-1/2 w-[112%] -translate-x-1/2 transition duration-300 motion-reduce:transition-none ${
                isOpen ? 'translate-y-1/2 opacity-0' : ''
              }`}
            />
          </span>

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
