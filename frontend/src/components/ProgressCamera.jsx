import { useEffect, useRef, useState } from 'react';
import { X, RefreshCw, Timer, Camera } from 'lucide-react';

// Full-screen camera inside the site, for the daily progress photo. The picture goes straight
// to the app's own storage: nothing is written to the phone's gallery.
const DELAYS = [0, 3, 10];
const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export default function ProgressCamera({ onCapture, onClose, onUsePhoneCamera }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timers = useRef([]);
  const [facing, setFacing] = useState('user');
  const [delay, setDelay] = useState(0);
  const [countdown, setCountdown] = useState(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(!supported);

  useEffect(() => {
    if (!supported) return undefined;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setReady(true);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function shoot() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const scale = Math.min(1, 1440 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    // Save the selfie camera the way the preview shows it (mirror), like a mirror photo.
    if (facing === 'user') { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => { if (blob) onCapture(blob); }, 'image/jpeg', 0.8);
  }

  function trigger() {
    if (countdown != null) return;
    if (!delay) { shoot(); return; }
    setCountdown(delay);
    for (let i = 1; i <= delay; i++) {
      timers.current.push(setTimeout(() => {
        if (i === delay) { setCountdown(null); shoot(); } else { setCountdown(delay - i); }
      }, i * 1000));
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="absolute top-0 inset-x-0 z-10 flex items-center justify-between p-4">
        <button onClick={onClose} className="w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center" aria-label="Close camera">
          <X size={20} />
        </button>
        {!failed && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDelay((d) => DELAYS[(DELAYS.indexOf(d) + 1) % DELAYS.length])}
              className="h-10 px-3 rounded-full bg-black/50 text-white flex items-center gap-1.5 text-xs font-bold"
              aria-label="Timer"
            >
              <Timer size={16} /> {delay ? `${delay}s` : 'Off'}
            </button>
            <button
              onClick={() => { setReady(false); setFacing((f) => (f === 'user' ? 'environment' : 'user')); }}
              className="w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center"
              aria-label="Switch camera"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        )}
      </div>

      {failed ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center">
          <Camera size={36} className="text-gray-500" />
          <p className="text-white text-sm font-medium">The camera can&apos;t open inside the site on this phone.</p>
          <p className="text-gray-400 text-xs">Allow camera access for jismeh.fit in your browser settings, or use the phone camera below (the photo still isn&apos;t kept in your gallery).</p>
          <button onClick={onUsePhoneCamera} className="mt-2 px-5 py-3 rounded-xl bg-amber-500 text-white text-sm font-bold">Use phone camera</button>
        </div>
      ) : (
        <div className="relative flex-1 overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover"
            style={{ transform: facing === 'user' ? 'scaleX(-1)' : 'none' }}
          />
          {countdown != null && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-white text-8xl font-bold drop-shadow-lg">{countdown}</span>
            </div>
          )}
        </div>
      )}

      {!failed && (
        <div className="absolute bottom-0 inset-x-0 flex justify-center pb-10">
          <button
            onClick={trigger}
            disabled={!ready}
            className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-40"
            aria-label="Take photo"
          >
            <span className="w-16 h-16 rounded-full bg-white" />
          </button>
        </div>
      )}
    </div>
  );
}
