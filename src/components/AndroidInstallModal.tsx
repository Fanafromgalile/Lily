import React from 'react';
import { X, Smartphone, Download, Check, Sparkles, Shield, Wifi, Zap, QrCode, ExternalLink, Package } from 'lucide-react';

interface AndroidInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstall: () => Promise<boolean>;
  onOpenQRModal?: () => void;
}

export const AndroidInstallModal: React.FC<AndroidInstallModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  onInstall,
  onOpenQRModal,
}) => {
  if (!isOpen) return null;

  const handleInstallClick = async () => {
    const success = await onInstall();
    if (success) {
      onClose();
    }
  };

  const pwaBuilderUrl = `https://www.pwabuilder.com/?url=${encodeURIComponent(window.location.origin)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-[#16161a] border border-[rgba(240,240,250,0.12)] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[rgba(240,240,250,0.12)] bg-[#0c0c0e]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#ff4d94]/20 border border-[#ff4d94]/40 flex items-center justify-center text-[#ff4d94]">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-syne font-bold text-base text-[#f0f0f2] flex items-center gap-2">
                INSTALL ON ANDROID
                <span className="font-space text-[10px] tracking-wider text-[#ff4d94] px-2 py-0.5 rounded bg-[#ff4d94]/10 border border-[#ff4d94]/20">
                  WEBAPK
                </span>
              </h3>
              <p className="text-xs text-[rgba(240,240,250,0.6)] font-inter">
                Native Android home screen app with zero lag
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[rgba(240,240,250,0.08)] text-[rgba(240,240,250,0.6)] hover:text-[#f0f0f2] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-[rgba(240,240,250,0.85)] text-sm font-inter">
          {/* Main 1-Tap Install Button if browser supports prompt */}
          {isInstallable && !isInstalled && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-[#ff4d94]/15 via-[#833ab4]/15 to-[#0c0c0e] border border-[#ff4d94]/40 text-center space-y-2.5">
              <p className="text-xs text-[#ff4d94] font-space uppercase tracking-wider font-bold">
                1-Tap WebAPK Installation Available!
              </p>
              <button
                onClick={handleInstallClick}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne font-extrabold text-sm uppercase tracking-wider shadow-lg shadow-[#ff4d94]/20 active:scale-98 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Install Lily to Phone Now</span>
              </button>
            </div>
          )}

          {/* QR Code Quick Action Box */}
          <div className="p-3.5 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.12)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#ff4d94]/15 border border-[#ff4d94]/30 flex items-center justify-center text-[#ff4d94] shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#f0f0f2]">Installing from desktop to your phone?</p>
                <p className="text-[11px] text-[rgba(240,240,250,0.5)]">Scan QR code with your Android camera</p>
              </div>
            </div>
            {onOpenQRModal && (
              <button
                onClick={() => {
                  onClose();
                  onOpenQRModal();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne text-xs font-extrabold uppercase shrink-0 active:scale-95 transition cursor-pointer shadow-sm"
              >
                Scan QR
              </button>
            )}
          </div>

          {isInstalled && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <div className="text-xs text-emerald-200">
                <p className="font-bold text-emerald-300">Lily is already installed as an Android App!</p>
                <p className="text-[rgba(240,240,250,0.6)]">Launch it anytime from your Android home screen or app drawer.</p>
              </div>
            </div>
          )}

          {/* WebAPK Explanation */}
          <div className="p-3.5 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.1)] space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-space text-[10px] text-[#ff4d94] uppercase tracking-wider font-bold">
                How Android APK Creation Works:
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[rgba(240,240,250,0.8)]">
              When you tap <strong>"Add to Home Screen"</strong> in Google Chrome or Samsung Internet, Android's built-in <strong>WebAPK Minting Service</strong> automatically compiles an official Android package (APK) directly into your device's system app manager. It appears with the Lily pink icon, runs fullscreen without browser bars, and supports camera & voice permissions.
            </p>
          </div>

          {/* Step-by-Step Instructions */}
          <div className="space-y-2">
            <h4 className="font-space text-[11px] text-[rgba(240,240,250,0.5)] uppercase tracking-wider">
              Manual 2-Step Android Install
            </h4>

            <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.1)]">
              <div className="w-5 h-5 rounded-md bg-[#ff4d94]/20 text-[#ff4d94] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                1
              </div>
              <div>
                <p className="font-semibold text-[#f0f0f2] text-xs">Tap the 3 dots (⋮) in Chrome</p>
                <p className="text-[11px] text-[rgba(240,240,250,0.6)]">
                  On your Android phone, open the menu in Chrome or Samsung Internet.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.1)]">
              <div className="w-5 h-5 rounded-md bg-[#ff4d94]/20 text-[#ff4d94] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                2
              </div>
              <div>
                <p className="font-semibold text-[#f0f0f2] text-xs">Tap "Install app" or "Add to Home screen"</p>
                <p className="text-[11px] text-[rgba(240,240,250,0.6)]">
                  Android will mint and install the APK into your app launcher.
                </p>
              </div>
            </div>
          </div>

          {/* Standalone Raw APK Packaging Option */}
          <div className="p-3 rounded-xl bg-[rgba(240,240,250,0.04)] border border-[rgba(240,240,250,0.1)] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#f0f0f2]">Need a standalone raw .apk file for sideloading?</p>
              <p className="text-[11px] text-[rgba(240,240,250,0.5)]">Package into signed APK via PWA Builder or Bubblewrap</p>
            </div>
            <a
              href={pwaBuilderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(240,240,250,0.08)] hover:bg-[rgba(240,240,250,0.15)] text-[#f0f0f2] text-xs font-medium transition shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>APK Tool</span>
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-[rgba(240,240,250,0.12)] bg-[#0c0c0e] flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne font-extrabold text-xs uppercase tracking-wider transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
