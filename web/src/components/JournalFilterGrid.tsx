import { useState } from 'react';
import { FIVE_ELEMENT_META, type FiveElement } from '@/utils/baziCalculator';

export interface JournalCardItem {
  slug: string;
  title: string;
  summary: string;
  cover: string;
  coverAlt: string;
  category: 'Five Elements' | 'Feng Shui' | 'Eastern Wisdom';
  elements: Array<FiveElement | 'All'>;
  readingTime: string;
  publishedLabel: string;
}

interface Props {
  posts: JournalCardItem[];
}

const CATEGORIES = ['All', 'Five Elements', 'Feng Shui', 'Eastern Wisdom'] as const;

export default function JournalFilterGrid({ posts }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const visible =
    selectedCategory === 'All'
      ? posts
      : posts.filter((post) => post.category === selectedCategory);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DCD6C9] pb-4">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={active}
              className={`cursor-pointer border px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] uppercase transition ${
                active
                  ? 'border-[#24262B] bg-[#24262B] text-[#F6F3EC]'
                  : 'border-[#DCD6C9] bg-[#FAF8F3] text-[#4C4F56] hover:border-[#24262B] hover:text-[#24262B]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((post) => {
          const primaryEl = post.elements.find((el) => el !== 'All') as FiveElement | undefined;
          const elMeta = primaryEl ? FIVE_ELEMENT_META[primaryEl] : null;
          return (
            <article key={post.slug} className="group flex flex-col">
              <a href={`/journal/${post.slug}`} className="flex flex-1 flex-col">
                <div className="overflow-hidden border border-[#DCD6C9] bg-[#EFEAE0]">
                  <img
                    src={post.cover}
                    alt={post.coverAlt}
                    width={640}
                    height={426}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[3/2] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-4 flex items-center gap-2.5 font-mono text-[10px] tracking-[0.14em] text-[#575A60] uppercase">
                  <span className="text-[#9E392B]">{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.readingTime}</span>
                  {elMeta && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: elMeta.colorHex }}
                        />
                        {elMeta.key}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="mt-2 font-serif text-2xl font-medium leading-snug text-[#24262B] group-hover:text-[#9E392B]">
                  {post.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#575A60]">
                  {post.summary}
                </p>
                <p className="mt-3 font-mono text-[10px] tracking-[0.12em] text-[#676A70] uppercase">
                  {post.publishedLabel}
                </p>
              </a>
            </article>
          );
        })}
      </div>
    </div>
  );
}
