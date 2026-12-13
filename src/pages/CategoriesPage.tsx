import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ASSETS, STANDARD_CATEGORIES } from '../lib/constants';
import { fetchCategories } from '../lib/firestoreApi';
import type { Category } from '../types/index';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories()
      .then((rows) => {
        if (rows.length > 0) {
          setCategories(rows);
        } else {
          setCategories(
            STANDARD_CATEGORIES.map((c) => ({
              id: `cat_${c.slug}`,
              name: c.name,
              slug: c.slug,
              description: c.description,
            })),
          );
        }
      })
      .catch(() => {
        setCategories(
          STANDARD_CATEGORIES.map((c) => ({
            id: `cat_${c.slug}`,
            name: c.name,
            slug: c.slug,
            description: c.description,
          })),
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-2xl bg-[#111117] border border-white/10 overflow-hidden">
        <div className="lg:col-span-7 p-8 sm:p-10 space-y-3">
          <p className="text-xs font-medium text-violet-300">Taxonomy Index</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Browse by Cinema Category
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed">
            Explore organized genres, emotional arcs, dialogue reels, and regional film archives—structured to scale past 2,000+ clips.
          </p>
        </div>
        <div className="lg:col-span-5 h-56 lg:h-full">
          <img
            src={ASSETS.categoryCinematic}
            alt="Cinema camera lens"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 rounded-xl bg-[#111117] border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/clips?category=${cat.slug}`}
              className="group p-6 rounded-xl bg-[#111117] border border-white/10 hover:border-violet-500/40 hover:bg-[#161620] transition-colors flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h2 className="font-display text-lg font-semibold text-white">
                    {cat.name}
                  </h2>
                  <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-violet-300 group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed line-clamp-2">
                  {cat.description || `Explore ${cat.name} scenes and authorized film clips.`}
                </p>
              </div>
              <span className="text-xs font-medium text-violet-300">
                Open {cat.name} archive
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
