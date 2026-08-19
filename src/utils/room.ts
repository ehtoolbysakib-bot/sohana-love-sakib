import QRCode from 'qrcode';

// Generate a clean, readable, unique room ID (e.g. "meet-7k4p" or "room-982a")
export function generateRoomId(): string {
  const prefixes = ['meet', 'room', 'call', 'talk', 'live'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const randomChars = Math.random().toString(36).substring(2, 7);
  return `${prefix}-${randomChars}`;
}

// Extract room ID from URL parameters or path
export function getRoomIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;

  // 1. Check Query Params (?room=xyz or ?id=xyz)
  const urlParams = new URLSearchParams(window.location.search);
  const queryRoom = urlParams.get('room') || urlParams.get('id') || urlParams.get('r');
  if (queryRoom) return queryRoom.trim();

  // 2. Check Hash (#xyz or #room=xyz)
  if (window.location.hash) {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash.startsWith('room=')) {
      return hash.split('=')[1]?.trim() || null;
    }
    if (hash.length > 2 && !hash.includes('/')) {
      return hash.trim();
    }
  }

  // 3. Check Pathname (/room/xyz or /r/xyz)
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  if (pathParts.length >= 2 && (pathParts[0] === 'room' || pathParts[0] === 'r')) {
    return pathParts[1].trim();
  }
  if (pathParts.length === 1 && pathParts[0].length > 3 && !['index.html', 'api'].includes(pathParts[0])) {
    return pathParts[0].trim();
  }

  return null;
}

// Build canonical full shareable URL for a room
export function buildRoomUrl(roomId: string): string {
  if (typeof window === 'undefined') return '';
  const origin = window.location.origin;
  return `${origin}/?room=${encodeURIComponent(roomId)}`;
}

// Share via Native Mobile Web Share API or fallback to clipboard
export async function shareRoom(
  roomId: string,
  title = 'ভিডিও কলে জয়েন করুন (Join Video Call)'
): Promise<{ success: boolean; method: 'native' | 'clipboard' | 'failed' }> {
  const url = buildRoomUrl(roomId);
  const shareText = `📹 এসো ভিডিও কলে কথা বলি! লিংকে ক্লিক করো আর সরাসরি কানেক্ট হয়ে যাবে (কোনো লগইন লাগবে না): ${url}`;

  if (navigator.share) {
    try {
      await navigator.share({
        title,
        text: shareText,
        url,
      });
      return { success: true, method: 'native' };
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        return { success: false, method: 'native' };
      }
      // If native share fails, fallback to clipboard
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return { success: true, method: 'clipboard' };
  } catch {
    return { success: false, method: 'failed' };
  }
}

// Generate QR Code data URL
export async function generateQrCodeDataUrl(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  } catch (err) {
    console.error('Failed to generate QR code', err);
    return '';
  }
}

// Format call duration MM:SS
export function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
