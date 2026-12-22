/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the chat server, such as https://api.example.com. Leave unset when it's served from the site's own origin. */
  readonly VITE_CHAT_API_URL?: string;
}
