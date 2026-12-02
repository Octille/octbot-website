import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

// The link preview for Discord, X and the like, rendered once at build time
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'OctBot: economy game and music for your Discord';

export default function OpengraphImage() {
  const logo = `data:image/png;base64,${readFileSync(join(process.cwd(), 'src/assets/octbot-logo.png')).toString('base64')}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 50% 0%, rgba(96,102,174,.6), #0F1024 60%)',
          color: '#fff',
          fontFamily: 'sans-serif',
        }}
      >
        <img src={logo} width={300} height={185} style={{ filter: 'brightness(1.25)' }} />
        <div style={{ marginTop: 36, fontSize: 54, fontWeight: 700 }}>Economy game and music for your Discord</div>
        <div style={{ marginTop: 16, fontSize: 30, color: '#B9BCEB' }}>Jobs, heists, a casino and raids · Music in your voice channel · octbot.xyz</div>
      </div>
    ),
    size,
  );
}
