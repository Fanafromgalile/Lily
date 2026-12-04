import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { X, Copy, Check, Download, QrCode as QrIcon } from 'lucide-react';

interface QRCodeInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerHaptic?: (pattern?: number | number[]) => void;
}

export const QRCodeInstallModal: React.FC<QRCodeInstallModalProps> = ({
  isOpen,
  onClose,
  triggerHaptic,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    if (!isOpen) return;

    QRCode.toDataURL(appUrl, {
      width: 480,
      margin: 2,
      color: {
        dark: '#0c0c0e',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Failed to generate QR code:', err));
  }, [isOpen, appUrl]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    if (triggerHaptic) triggerHaptic(15);
    navigator.clipboard.writeText(appUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    if (triggerHaptic) triggerHaptic(15);
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = 'lily-android-install-qr.png';
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-[#16161a] border border-[rgba(240,240,250,0.12)] rounded-2xl shadow-2xl overflow-hidden flex flex-col items-center p-6 text-center relative select-none">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-[rgba(240,240,250,0.06)] hover:bg-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.6)] hover:text-[#f0f0f2] transition cursor-pointer"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon & Title */}
        <div className="w-11 h-11 rounded-xl bg-[#ff4d94]/15 border border-[#ff4d94]/30 flex items-center justify-center text-[#ff4d94] mb-3 mt-1">
          <QrIcon className="w-6 h-6" />
        </div>

        <h3 className="font-syne font-extrabold text-lg text-[#f0f0f2] tracking-tight">
          SCAN TO INSTALL ON PHONE
        </h3>
        <p className="text-xs text-[rgba(240,240,250,0.6)] mt-1.5 max-w-[260px] font-inter leading-relaxed">
          Open your Android camera to scan and install Lily directly onto your phone home screen.
        </p>

        {/* QR Code Card */}
        <div className="mt-5 p-4 bg-white rounded-xl shadow-2xl border border-white/20">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Lily Installation QR Code"
              className="w-48 h-48 sm:w-56 sm:h-56 object-contain rounded-md"
            />
          ) : (
            <div className="w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center text-slate-400 text-xs font-space">
              GENERATING QR...
            </div>
          )}
          <div className="mt-2 font-space text-[10px] font-bold text-slate-800 tracking-wider uppercase">
            Lily Android Companion
          </div>
        </div>

        {/* URL Pill & Action Buttons */}
        <div className="w-full mt-5 space-y-2.5">
          <div className="flex items-center justify-between p-2 rounded-lg bg-[#0c0c0e] border border-[rgba(240,240,250,0.12)] text-xs">
            <span className="font-jetbrains text-[11px] text-[rgba(240,240,250,0.7)] truncate max-w-[190px] text-left">
              {appUrl}
            </span>
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-[rgba(240,240,250,0.08)] hover:bg-[rgba(240,240,250,0.15)] text-[#ff4d94] font-space text-[11px] font-semibold active:scale-95 transition cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadQR}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[rgba(240,240,250,0.06)] hover:bg-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.8)] font-space text-xs active:scale-95 transition cursor-pointer border border-[rgba(240,240,250,0.1)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-3 rounded-lg bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne font-extrabold text-xs uppercase tracking-wider active:scale-95 transition cursor-pointer shadow-md shadow-[#ff4d94]/20"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
