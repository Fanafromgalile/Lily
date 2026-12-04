import React, { useState } from 'react';
import { X, MapPin, Search, ExternalLink, RefreshCw, Send, Bookmark, Copy, Check } from 'lucide-react';

interface PlacesFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToChat?: (text: string) => void;
  triggerHaptic?: () => void;
}

const PRESET_QUERIES = [
  'Best coffee shops with fast Wi-Fi and power outlets near me',
  'Certified Android phone repair and electronics stores',
  'Quiet libraries or coworking spaces with high-speed internet',
  '24/7 tech hubs and open places to work',
];

const PLACE_FILTERS = [
  { id: 'open_now', label: 'Open Now', modifier: 'currently open now' },
  { id: 'budget', label: 'Budget Friendly', modifier: 'affordable budget friendly' },
  { id: 'top_rated', label: 'Top Rated 4.5+', modifier: 'highly rated 4.5+ stars' },
];

function renderPlacesMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-1.5" />;
    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      return (
        <h4 key={i} className="font-syne font-bold text-xs text-[#ff4d94] mt-2.5 first:mt-0 mb-1">
          {trimmed.replace(/^#{2,3}\s+/, '').replace(/\*\*/g, '')}
        </h4>
      );
    }
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((seg, idx) =>
      seg.startsWith('**') && seg.endsWith('**') ? (
        <strong key={idx} className="text-white font-semibold">
          {seg.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{seg}</React.Fragment>
      )
    );
    return (
      <p key={i} className="my-0.5 leading-relaxed text-[rgba(240,240,250,0.88)] text-xs">
        {parts}
      </p>
    );
  });
}

export const PlacesFinderModal: React.FC<PlacesFinderModalProps> = ({
  isOpen,
  onClose,
  onSendToChat,
  triggerHaptic,
}) => {
  const [query, setQuery] = useState(PRESET_QUERIES[0]);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [favoritePlaces, setFavoritePlaces] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('lily_favorite_places');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [copiedResult, setCopiedResult] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [placesResult, setPlacesResult] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleFilter = (id: string) => {
    triggerHaptic?.();
    setActiveFilters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildComposedQuery = (base: string) => {
    const activeMods = PLACE_FILTERS.filter((f) => activeFilters.includes(f.id)).map((f) => f.modifier);
    return activeMods.length > 0 ? `${base.trim()} (${activeMods.join(', ')})` : base.trim();
  };

  const isCurrentFavorite = favoritePlaces.includes(query.trim());

  const handleToggleFavoriteQuery = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    triggerHaptic?.();
    setFavoritePlaces((prev) => {
      const next = prev.includes(trimmed)
        ? prev.filter((item) => item !== trimmed)
        : [trimmed, ...prev].slice(0, 8);
      localStorage.setItem('lily_favorite_places', JSON.stringify(next));
      return next;
    });
  };

  const handleRemoveFavorite = (item: string) => {
    triggerHaptic?.();
    setFavoritePlaces((prev) => {
      const next = prev.filter((f) => f !== item);
      localStorage.setItem('lily_favorite_places', JSON.stringify(next));
      return next;
    });
  };

  const handleCopyPlaces = () => {
    if (!placesResult) return;
    triggerHaptic?.();
    navigator.clipboard.writeText(placesResult);
    setCopiedResult(true);
    setTimeout(() => setCopiedResult(false), 1800);
  };

  const handleSearch = async (customQuery?: string) => {
    const rawQuery = customQuery || query;
    if (!rawQuery.trim()) return;
    const targetQuery = buildComposedQuery(rawQuery);
    triggerHaptic?.();

    setIsLoading(true);
    setPlacesResult(null);

    let lat: number | undefined;
    let lng: number | undefined;

    try {
      if (navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (p) => resolve(p),
            () => resolve(null),
            { timeout: 3500 }
          );
        });
        if (pos) {
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        }
      }
    } catch {}

    try {
      const res = await fetch('/api/places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: targetQuery, latitude: lat, longitude: lng }),
      });
      const data = await res.json();
      if (data.text) {
        setPlacesResult(data.text);
      } else {
        setPlacesResult('No places found.');
      }
    } catch (err: any) {
      setPlacesResult(`Error: ${err.message || 'Lookup failed'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const mapsHref = `https://www.google.com/maps/search/${encodeURIComponent(buildComposedQuery(query))}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-[#16161a] border border-[rgba(240,240,250,0.12)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-[rgba(240,240,250,0.12)] bg-[#0c0c0e]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#ff4d94]/20 border border-[#ff4d94]/40 flex items-center justify-center text-[#ff4d94]">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-syne font-bold text-base text-[#f0f0f2] flex items-center gap-2">
                PLACES & MAPS
                <span className="font-space text-[10px] tracking-wider text-[#ff4d94] px-2 py-0.5 rounded bg-[#ff4d94]/10 border border-[#ff4d94]/20">
                  WEB GROUNDED
                </span>
              </h3>
              <p className="text-xs text-[rgba(240,240,250,0.6)] font-inter">
                Find Wi-Fi spots, Android centers, tech cafes & navigate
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

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 custom-scrollbar">
          <div>
            <label className="block font-space text-[11px] text-[rgba(240,240,250,0.6)] uppercase tracking-wider mb-1.5">
              Search Locations or Points of Interest
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search coffee with Wi-Fi, repair shops, tech spaces..."
                className="flex-1 bg-[#0c0c0e] border border-[rgba(240,240,250,0.12)] rounded-xl px-3 py-2.5 text-sm text-[#f0f0f2] focus:outline-none focus:border-[#ff4d94] transition"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch();
                }}
              />
              <button
                type="button"
                onClick={handleToggleFavoriteQuery}
                disabled={!query.trim()}
                title={isCurrentFavorite ? 'Remove from Saved Favorites' : 'Bookmark this place search'}
                className={`px-3 py-2.5 rounded-xl border transition shrink-0 cursor-pointer disabled:opacity-40 ${
                  isCurrentFavorite
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-[#0c0c0e] border-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.6)] hover:text-amber-300 hover:border-amber-400/40'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isCurrentFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                onClick={() => handleSearch()}
                disabled={isLoading || !query.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne font-extrabold text-xs uppercase tracking-wider disabled:opacity-50 transition shrink-0 cursor-pointer"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
            </div>

            {/* Upgrade #50: Quick Search Modifier Filters */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <span className="font-space text-[10px] text-[rgba(240,240,250,0.45)] uppercase tracking-wider mr-1">
                Filters:
              </span>
              {PLACE_FILTERS.map((f) => {
                const isActive = activeFilters.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-space transition cursor-pointer border ${
                      isActive
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-bold'
                        : 'bg-white/[0.04] border-white/10 text-[rgba(240,240,250,0.6)] hover:text-white hover:border-white/25'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved Favorites Strip (Upgrade #50) */}
          {favoritePlaces.length > 0 && (
            <div>
              <span className="block font-space text-[10px] text-amber-300/80 uppercase tracking-wider mb-1.5">
                Saved Place Bookmarks
              </span>
              <div className="flex flex-wrap gap-1.5">
                {favoritePlaces.map((fav) => (
                  <div
                    key={fav}
                    className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-md bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(fav);
                        handleSearch(fav);
                      }}
                      className="hover:underline text-left cursor-pointer truncate max-w-[210px]"
                    >
                      {fav}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFavorite(fav)}
                      className="p-0.5 rounded hover:bg-amber-500/20 text-amber-300/70 hover:text-white cursor-pointer"
                      title="Remove bookmark"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="block font-space text-[10px] text-[rgba(240,240,250,0.5)] uppercase tracking-wider mb-2">
              Popular Searches
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_QUERIES.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuery(preset);
                    handleSearch(preset);
                  }}
                  className="px-2.5 py-1 rounded-md bg-[rgba(240,240,250,0.06)] hover:bg-[#ff4d94]/15 hover:border-[#ff4d94]/30 border border-[rgba(240,240,250,0.1)] text-xs text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] transition text-left cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {placesResult && (
            <div className="mt-4 p-4 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.15)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[rgba(240,240,250,0.1)]">
                <span className="font-space text-[11px] text-[#ff4d94] uppercase tracking-wider font-bold">
                  Recommended Locations
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopyPlaces}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-white/80 text-xs font-space transition border border-white/15 cursor-pointer"
                  >
                    {copiedResult ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedResult ? 'Copied' : 'Copy'}</span>
                  </button>
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ff4d94]/15 hover:bg-[#ff4d94]/25 text-[#ff4d94] text-xs font-semibold transition border border-[#ff4d94]/30"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Google Maps</span>
                  </a>
                  {onSendToChat && (
                    <button
                      onClick={() => {
                        triggerHaptic?.();
                        onSendToChat(`Here are places I looked up for "${buildComposedQuery(query)}":\n\n${placesResult}`);
                        onClose();
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-400 hover:bg-cyan-300 text-[#0c0c0e] font-syne text-xs font-bold transition cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send to Chat</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="font-inter max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                {renderPlacesMarkdown(placesResult)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
