import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Download, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from './ui/Button';

const JoinLinkTools = ({ joinUrl, size = 140, showUrl = true }) => {
  const qrRef = useRef(null);

  if (!joinUrl) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      toast.success('Join link copied');
    } catch {
      toast.error('Could not copy link');
    }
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
        await navigator.share({ title: 'Online Quiz', text: 'Join this live Online Quiz', url: joinUrl });
        return;
      } catch {
        // fall through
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
            <p className="mt-3 break-all rounded-2xl border border-slate-700 bg-navy-900 px-3 py-3 text-xs text-cyan-200 sm:px-4 sm:text-sm">{joinUrl}</p>
          </>
        ) : null}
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
        <QRCodeSVG value={joinUrl} size={Math.min(size, 140)} className="h-auto w-full max-w-[140px]" />
        <p className="mt-2 text-xs text-slate-600">Scan to join</p>
      </div>
    </div>
  );
};

export default JoinLinkTools;
