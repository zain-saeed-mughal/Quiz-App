import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Download, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from './ui/Button';

/**
 * Copy works on HTTP (non-secure) production hosts by selecting a visible
 * (or temporary) input and using document.execCommand('copy').
 */
const copyViaInput = (inputEl, text) => {
  if (!inputEl) return false;
  const prevReadOnly = inputEl.readOnly;
  inputEl.readOnly = false;
  inputEl.value = text;
  inputEl.focus();
  inputEl.select();
  inputEl.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  inputEl.setSelectionRange(0, 0);
  inputEl.blur();
  inputEl.readOnly = prevReadOnly;
  return ok;
};

const copyViaTempInput = (text) => {
  const input = document.createElement('input');
  input.type = 'text';
  input.value = text;
  input.setAttribute('readonly', '');
  input.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;opacity:0;';
  document.body.appendChild(input);
  const ok = copyViaInput(input, text);
  document.body.removeChild(input);
  return ok;
};

/**
 * Prefer the current site origin (localhost:3000 or live :8082) so join links
 * always match where the admin is running — not a stale CLIENT_URL.
 */
const resolveJoinUrl = (joinUrl, joinPath) => {
  if (typeof window === 'undefined') return joinUrl || '';
  const origin = window.location.origin;
  if (joinPath && joinPath.startsWith('/')) return `${origin}${joinPath}`;
  if (!joinUrl) return '';
  try {
    const parsed = new URL(joinUrl, origin);
    return `${origin}${parsed.pathname}${parsed.search || ''}`;
  } catch {
    return joinUrl;
  }
};

const JoinLinkTools = ({ joinUrl, joinPath, size = 140, showUrl = true }) => {
  const qrRef = useRef(null);
  const urlInputRef = useRef(null);
  const resolvedUrl = resolveJoinUrl(joinUrl, joinPath);

  if (!resolvedUrl) return null;

  const copyLink = async () => {
    // 1) HTTPS / localhost
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(resolvedUrl);
        toast.success('Join link copied');
        return;
      } catch {
        // fall through to HTTP-safe methods
      }
    }

    // 2) Visible URL field (most reliable on http://IP)
    if (copyViaInput(urlInputRef.current, resolvedUrl)) {
      toast.success('Join link copied');
      return;
    }

    // 3) Temporary input
    if (copyViaTempInput(resolvedUrl)) {
      toast.success('Join link copied');
      return;
    }

    // 4) Last resort: select visible field so user can Ctrl+C / long-press copy
    if (urlInputRef.current) {
      urlInputRef.current.focus();
      urlInputRef.current.select();
      toast('Link selected — press Ctrl+C (or long-press → Copy)', { icon: '📋' });
      return;
    }

    toast.error('Could not copy link — select the URL and copy manually');
  };

  const downloadQr = () => {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) {
      toast.error('QR code not ready');
      return;
    }
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `online-quiz-qr-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('QR code downloaded');
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Online Quiz',
          text: 'Join this live Online Quiz',
          url: resolvedUrl,
        });
        return;
      } catch (err) {
        // User cancelled share sheet — don't treat as failure
        if (err?.name === 'AbortError') return;
      }
    }
    await copyLink();
  };

  return (
    <div className="grid gap-4 rounded-2xl border border-slate-700/60 bg-slate-950/50 p-3 sm:gap-5 sm:rounded-3xl sm:p-5 lg:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        {showUrl ? (
          <>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Quiz join URL</p>
            <input
              ref={urlInputRef}
              type="text"
              readOnly
              value={resolvedUrl}
              onFocus={(e) => e.target.select()}
              onClick={(e) => e.target.select()}
              aria-label="Quiz join URL"
              className="mt-3 w-full cursor-text break-all rounded-2xl border border-slate-700 bg-navy-900 px-3 py-3 text-xs text-cyan-200 outline-none ring-cyan-500/40 focus:ring-2 sm:px-4 sm:text-sm"
            />
            <p className="mt-1.5 text-[10px] text-slate-500 sm:text-xs">
              Tap the URL to select, then Copy Link — or long-press → Copy on mobile.
            </p>
          </>
        ) : (
          <input ref={urlInputRef} type="text" readOnly value={resolvedUrl} className="sr-only" aria-hidden tabIndex={-1} />
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
          <Button variant="secondary" size="sm" className="w-full sm:w-auto" onClick={copyLink}>
            <Copy className="h-4 w-4" /> Copy Link
          </Button>
          <Button variant="secondary" size="sm" className="w-full sm:w-auto" onClick={downloadQr}>
            <Download className="h-4 w-4" /> Download QR
          </Button>
          <Button variant="secondary" size="sm" className="w-full sm:w-auto" onClick={shareLink}>
            <Share2 className="h-4 w-4" /> Share
          </Button>
        </div>
      </div>
      <div ref={qrRef} className="mx-auto flex w-full max-w-[160px] flex-col items-center justify-center rounded-2xl bg-white p-3 sm:p-4 lg:mx-0">
        <QRCodeSVG value={resolvedUrl} size={Math.min(size, 140)} className="h-auto w-full max-w-[140px]" />
        <p className="mt-2 text-xs text-slate-600">Scan to join</p>
      </div>
    </div>
  );
};

export default JoinLinkTools;
