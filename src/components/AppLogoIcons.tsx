export function AppLogoMark({ appId }: { appId: string }) {
  switch (appId) {
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="#FFFFFF" aria-hidden="true">
          <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12C16.5 4.08 15.49 4 14.32 4c-2.44 0-4.12 1.49-4.12 4.23v2.37H7.44v3.2h2.76V22h3.3z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="#FFFFFF" strokeWidth="2" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="1" fill="#FFFFFF" stroke="none" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
          <path
            d="M14.2 3c.3 2.1 1.6 3.7 3.8 4v2.8c-1.4-.1-2.7-.5-3.8-1.2v6.1a5.3 5.3 0 1 1-4.6-5.2v2.9a2.5 2.5 0 1 0 1.8 2.4V3h2.8z"
            fill="#25F4EE"
            transform="translate(-0.7, -0.4)"
          />
          <path
            d="M14.2 3c.3 2.1 1.6 3.7 3.8 4v2.8c-1.4-.1-2.7-.5-3.8-1.2v6.1a5.3 5.3 0 1 1-4.6-5.2v2.9a2.5 2.5 0 1 0 1.8 2.4V3h2.8z"
            fill="#FE2C55"
            transform="translate(0.7, 0.4)"
          />
          <path
            d="M14.2 3c.3 2.1 1.6 3.7 3.8 4v2.8c-1.4-.1-2.7-.5-3.8-1.2v6.1a5.3 5.3 0 1 1-4.6-5.2v2.9a2.5 2.5 0 1 0 1.8 2.4V3h2.8z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
          <path d="M9.75 15.6V8.4L16 12l-6.25 3.6z" fill="#FFFFFF" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="#FFFFFF" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0-7.74 13.6L3 21l4.53-1.19A9 9 0 1 0 12 3zm4.32 12.66c-.18.5-1.06.96-1.46 1-.39.04-.75.18-2.55-.53-2.16-.85-3.53-3.06-3.64-3.2-.1-.14-.87-1.16-.87-2.21s.55-1.57.75-1.78c.2-.21.43-.26.57-.26h.41c.13 0 .31-.05.48.37.18.43.62 1.5.67 1.61.06.11.09.24.02.38-.07.14-.11.23-.22.35l-.33.39c-.11.11-.22.24-.09.46.13.21.57.95 1.23 1.54.85.75 1.56.98 1.78 1.09.22.11.35.09.48-.05.13-.15.55-.64.7-.86.15-.22.29-.18.49-.11.2.07 1.27.6 1.49.71.22.11.36.16.41.25.06.1.06.56-.12 1.06z" />
        </svg>
      );
    case 'snapchat':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="#FFFFFF" stroke="#000000" strokeWidth="1.4" aria-hidden="true">
          <path d="M12 3.2c-2.6 0-4.6 1.9-4.6 4.7 0 .9.1 1.9.1 2.2-.4.2-1.1.1-1.4-.1-.3-.1-.6.1-.6.4 0 .5.6.9 1.4 1.2-.2.8-1.4 2.5-3.2 3-.3.1-.4.4-.2.6.4.4 1.4.8 2.4.9.1.4.2.9.4 1 .3.2 1.1.1 1.7.3.8.3 1.5 1.2 4 1.2s3.2-.9 4-1.2c.6-.2 1.4-.1 1.7-.3.2-.1.3-.6.4-1 1-.1 2-.5 2.4-.9.2-.2.1-.5-.2-.6-1.8-.5-3-2.2-3.2-3 .8-.3 1.4-.7 1.4-1.2 0-.3-.3-.5-.6-.4-.3.2-1 .3-1.4.1 0-.3.1-1.3.1-2.2 0-2.8-2-4.7-4.6-4.7z" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="#0B0B0B" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
          <path d="M6.2 9.4c3.9-1.2 8.4-.9 11.8.8" />
          <path d="M7.2 13.1c3.1-.9 6.7-.7 9.5.7" />
          <path d="M8.4 16.6c2.3-.7 5-.5 7 .5" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="#FFFFFF" aria-hidden="true">
          <path d="M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z" />
        </svg>
      );
    case 'netflix':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
          <path d="M6.5 3h3.2v18H6.5z" fill="#B20710" />
          <path d="M14.3 3h3.2v18h-3.2z" fill="#B20710" />
          <path d="M6.5 3h3.2l7.8 18h-3.2L6.5 3z" fill="#E50914" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="#FFFFFF" aria-hidden="true">
          <path d="M12.2 3C7.4 3 4.8 6.3 4.8 9.8c0 1.6.9 3.6 2.3 4.2.2.1.4 0 .4-.2l.4-1.6c0-.2 0-.3-.1-.4-.5-.6-.9-1.7-.9-2.7 0-2.6 2-5.1 5.3-5.1 2.9 0 4.9 1.9 4.9 4.7 0 3.1-1.6 5.3-3.7 5.3-1.2 0-2-.9-1.8-2.1.3-1.4 1-2.9 1-3.9 0-.9-.5-1.6-1.5-1.6-1.2 0-2.1 1.2-2.1 2.8 0 1 .4 1.7.4 1.7L8 16.4c-.3 1.4-.1 3.4 0 3.6 0 .1.2.1.2 0 .1-.1 1.4-1.9 1.9-3.5l.6-2.3c.4.7 1.4 1.3 2.5 1.3 3.3 0 5.7-3 5.7-6.9C19 5.5 16.1 3 12.2 3z" />
        </svg>
      );
    case 'gmail':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
          <path d="M4 6.5V18h3v-7.2L12 14.5l5-3.7V18h3V6.5c0-1.2-1.4-1.9-2.4-1.2L12 9.5 6.4 5.3C5.4 4.6 4 5.3 4 6.5z" fill="#EA4335" />
          <path d="M4 6.5V18h3v-7.2L4 8.5V6.5z" fill="#4285F4" />
          <path d="M20 6.5V18h-3v-7.2l3-2.3V6.5z" fill="#34A853" />
          <path d="M17 10.8V6.5l3-1.2v3.2l-3 2.3z" fill="#FBBC05" />
        </svg>
      );
    default:
      return null;
  }
}
