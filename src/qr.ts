import * as QRCode from 'qrcode';
import type { QRCodeToStringOptions } from 'qrcode';

export interface QROptions {
  url: string;
  format?: 'svg' | 'png';
  dark?: string;
  light?: string;
  size?: number;
}

export async function generateQR(options: QROptions): Promise<string> {
  const qrOpts: QRCodeToStringOptions = {
    type: 'svg',
    color: {
      dark: options.dark || '#000000',
      light: options.light || '#FFFFFF',
    },
    width: options.size || 300,
    margin: 2,
  };
  return await QRCode.toString(options.url, qrOpts);
}
