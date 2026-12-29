import { useState } from 'react';

export default function ShareButton({ post }) {
  const [copied, setCopied] = useState(false);

  if (!post) return null;

  const rawId = String(post.id ?? '');
  const cleanId = rawId.replace(/^live-/, '');
  const isLivePost = Boolean(
    rawId.startsWith('live-') ||
      post.isLivePost ||
      post.image_url ||
      post.caption
  );

  const shareUrl = isLivePost
    ? `${window.location.origin}/#/news/live-${cleanId}`
    : `${window.location.origin}/#/news/${cleanId}`;

  const title = post.title || 'Shoonysesikhar (शून्य से शिखर)';
  const text = post.caption ? post.caption.slice(0, 140) : title;

  const handleNativeShare = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Link copy karein:', shareUrl);
    }
  };

  const handleWhatsAppShare = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const waText = encodeURIComponent(`${text}\n${shareUrl}`);
    window.open(`https://wa.me/?text=${waText}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={handleNativeShare}
        className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
      >
        {copied ? 'Copied!' : 'Share'}
      </button>

      <button
        type="button"
        onClick={handleWhatsAppShare}
        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
      >
        WhatsApp
      </button>
    </div>
  );
}