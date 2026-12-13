import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { STANDARD_CATEGORIES } from '../lib/constants';
import type { Clip } from '../types/index';

interface SearchBarProps {
  initialValue?: string;
  onSearchSubmit?: (value: string) => void;
  placeholder?: string;
  navigateToLibraryOnSubmit?: boolean;
}

export function SearchBar({
  initialValue = '',
  onSearchSubmit,
  placeholder = 'Search clips by title, category, tag, or rights holder...',
  navigateToLibraryOnSubmit = false,
}: SearchBarProps) {
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<Array<{ id: string; label: string; sub: string; to: string }>>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const trimmed = value.trim().toLowerCase();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const catMatches = STANDARD_CATEGORIES.filter((c) =>
          c.name.toLowerCase().includes(trimmed),
        )
          .slice(0, 3)
          .map((c) => ({
            id: `cat_${c.slug}`,
            label: c.name,
            sub: 'Category',
            to: `/clips?category=${c.slug}`,
          }));

        const snap = await getDocs(
          query(
            collection(db, 'clips'),
            where('status', '==', 'published'),
            orderBy('views', 'desc'),
            limit(30),
          ),
        );

        const clipMatches: Array<{ id: string; label: string; sub: string; to: string }> = [];
        snap.forEach((docSnap) => {
          const clip = docSnap.data() as Clip;
          const hay = [clip.title, clip.categoryName, ...(clip.tags || [])]
            .join(' ')
            .toLowerCase();
          if (hay.includes(trimmed) && clipMatches.length < 5) {
            clipMatches.push({
              id: clip.id,
              label: clip.title,
              sub: `${clip.categoryName} · ${clip.resolution}`,
              to: `/clips/${clip.id}`,
            });
          }
        });

        setSuggestions([...clipMatches, ...catMatches]);
        setOpen(true);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 260);

    return () => window.clearTimeout(timer);
  }, [value]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(value.trim());
    }
    if (navigateToLibraryOnSubmit) {
      const q = value.trim();
      navigate(q ? `/clips?q=${encodeURIComponent(q)}` : '/clips');
    }
  }

  function handleReset() {
    setValue('');
    setSuggestions([]);
    setOpen(false);
    onSearchSubmit?.('');
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search movie clips"
          className="w-full h-11 pl-10 pr-24 rounded-xl bg-[#12121a] border border-white/15 focus:border-violet-500 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition-colors"
        />
        {value && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Clear search"
            className="absolute right-20 w-7 h-7 rounded-md flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-1.5 px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
        >
          Search
        </button>
      </form>

      {open && (suggestions.length > 0 || searching) && (
        <div className="absolute left-0 right-0 mt-2 z-30 rounded-xl bg-[#13131b] border border-white/15 shadow-2xl overflow-hidden">
          {searching ? (
            <div className="px-4 py-3 text-xs text-zinc-400">Searching catalog...</div>
          ) : (
            <ul className="divide-y divide-white/5">
              {suggestions.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate(item.to);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/5 flex items-center justify-between gap-4 transition-colors"
                  >
                    <span className="text-sm text-zinc-100 truncate">{item.label}</span>
                    <span className="text-xs text-zinc-400 shrink-0">{item.sub}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
