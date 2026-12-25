import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('tm_install_dismissed') === '1');

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <div className="bg-forest-700 text-white rounded-2xl p-3.5 mb-4 flex items-center gap-3 shadow-soft animate-fade-in">
      <div className="w-10 h-10 rounded-xl bg-sunset-500/20 text-sunset-300 flex items-center justify-center shrink-0">
        <Download className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold leading-tight">Install TripMate App</p>
        <p className="text-xs text-white/75 truncate">Add to home screen for offline itinerary & emergency contacts</p>
      </div>
      <button
        onClick={handleInstall}
        className="px-3 py-1.5 rounded-xl bg-sunset-500 hover:bg-sunset-600 text-white text-xs font-semibold shrink-0 transition"
      >
        Install
      </button>
      <button
        onClick={() => {
          setDismissed(true);
          sessionStorage.setItem('tm_install_dismissed', '1');
        }}
        className="text-white/60 hover:text-white"
        aria-label="Dismiss"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
