import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Talkreach Media healthcare digital marketing';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const logo = await readFile(
    path.join(process.cwd(), 'public', 'images', 'talkreach-logo.png'),
  );
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '72px',
          background: '#0B2942',
          color: '#FFFFFF',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: '-90px',
            top: '-120px',
            width: '420px',
            height: '420px',
            borderRadius: '210px',
            background: '#006D77',
            opacity: 0.55,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '-120px',
            bottom: '-180px',
            width: '460px',
            height: '460px',
            borderRadius: '230px',
            background: '#798C35',
            opacity: 0.16,
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '620px',
            height: '207px',
            marginBottom: '58px',
            backgroundImage: `url(${logoSrc})`,
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: 'contain',
          }}
        />
        <div
          style={{
            display: 'flex',
            fontSize: '42px',
            fontWeight: 700,
            letterSpacing: '-1px',
            color: '#FFFFFF',
          }}
        >
          Digital Growth. Built on Trust.
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: '18px',
            fontSize: '26px',
            color: '#E8EDDA',
          }}
        >
          Healthcare digital marketing in Lucknow
        </div>
      </div>
    ),
    size,
  );
}
