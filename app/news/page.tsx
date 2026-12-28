import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, ChevronRight } from 'lucide-react';
import { fetchPublishedArticles } from '@/lib/supabase/articles';
import type { Article } from '@/types/supabase';
import { bucketFor, isArticleTopic, isLegacyTopic, topicFamily, topicsInBucket } from '@/lib/topics';
import { redirect } from 'next/navigation';
import { fetchTagVocabulary } from '@/lib/supabase/articles';
import { canonicalizeTags } from '@/lib/articles/tags';
import { pieceTypeInfo } from '@/lib/articles/piece-type';
import { hashtag, normalizeTags } from '@/lib/articles/tags';
import { responsiveImage } from '@/lib/images';

async function getArticles(): Promise<Article[]> {
  return fetchPublishedArticles(12);
}

// Chip color follows the topic family used across the site (lib/topics.ts):
// on-field coverage orange, analysis blue, culture purple. This used to be a
// separate per-topic map that had no entry for Football or Analysis, so those
// chips fell back to grey.
const FAMILY_CHIP: Record<ReturnType<typeof topicFamily>, string> = {
  court: 'border-neon-orange text-neon-orange',
  code: 'border-neon-blue text-neon-blue',
  culture: 'border-neon-purple text-neon-purple',
  life: 'border-[#2FE6C8] text-[#2FE6C8]',
};

function formatDate(dateString?: string | null): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const metadata = {
  title: 'Stories',
  description: 'Everything I write, newest first: sports, tech, culture, and life at home.',
};

export default async function NewsPage({searchParams}: {searchParams: Promise<{topic?: string; tag?: string}>}) {
  const {topic, tag: rawTag} = await searchParams;
  // Old links (/news?topic=Lakers, from the old footer and search results)
  // go to the bucket that topic now lives in.
  if (topic && !isArticleTopic(topic) && isLegacyTopic(topic)) {
    redirect(`/news?topic=${encodeURIComponent(bucketFor(topic))}`);
  }
  // ?tag=LeBron%20James: every story with that tag (the #hashtags on stories
  // link here). Snapped to the site's spelling, so ?tag=lakers finds Lakers.
  const typedTag = normalizeTags([rawTag ?? ''])[0];
  const tag = typedTag ? canonicalizeTags([typedTag], await fetchTagVocabulary())[0] : undefined;
  const selectedTopic = isArticleTopic(topic) ? topic : undefined;
  // A bucket filter also matches stories still saved under an old topic.
  const articles = await fetchPublishedArticles(24, selectedTopic ? topicsInBucket(selectedTopic) : undefined, tag);

  // Helper for image rendering (matches ContentRowWithHero)
  const canUseNextImage = (url: string) => {
    if (!url) return false;
    // Only allow next/image for remote images if domain is whitelisted, or for local images
    return url.startsWith("/") || url.startsWith("https://images.unsplash.com") || url.startsWith("https://cdn.sanity.io");
  };

  return (
    <section className="relative min-h-screen">
      {/* HERO — title top-left, cinematic but clean */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background/90 to-background pb-48">
        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-10 md:pt-20">
          <h1 className="text-5xl md:text-7xl font-display font-bold text-white leading-tight">
            {tag ? hashtag(tag) : selectedTopic || "Stories"}
          </h1>
          <p className="mt-4 text-lg md:text-2xl text-[var(--text-secondary)] max-w-xl">
            {tag ? `Every story tagged ${tag}, newest first.` : "Everything I write, newest first."}
          </p>
        </div>
      </div>

      {/* CONTENT — clean overlay, no navbar bleed */}
      <div className="relative z-20 pt-56 md:pt-64 px-6 pb-32">
        <div className="max-w-7xl mx-auto">
          {articles.length === 0 ? (
            <div className="text-center py-20 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-surface/70 backdrop-blur">
              <p className="text-[var(--text-secondary)] text-xl">No articles yet. Check back soon!</p>
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {articles.map((article, i) => {
                  const isHero = i === 0;
                  const colorClass = FAMILY_CHIP[topicFamily(article.topic)];

                  return (
                    <Link href={`/news/${article.slug}`} key={article.id}>
                      <article className={`group relative overflow-hidden rounded-2xl bg-surface/95 backdrop-blur-sm border border-[var(--border-subtle)] transition-all hover:border-primary/60 hover:shadow-[var(--glow-orange)] ${isHero ? 'lg:row-span-2 lg:col-span-1' : ''}`}>
                        <div className={`relative ${isHero ? 'aspect-[3/4]' : 'aspect-[4/3]'} overflow-hidden`}>
                          {article.hero_image_url ? (
                            canUseNextImage(article.hero_image_url) ? (
                              <Image
                                src={article.hero_image_url}
                                alt={article.title}
                                fill
                                className={article.cover_has_text ? "object-contain bg-black" : "object-cover group-hover:scale-105 transition-transform duration-500"}
                              />
                            ) : (
                              <img
                                {...responsiveImage(article.hero_image_url, '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw')}
                                alt={article.title}
                                className={`absolute inset-0 w-full h-full ${article.cover_has_text ? "object-contain bg-black" : "object-cover group-hover:scale-105 transition-transform duration-500"}`}
                                loading="lazy"
                              />
                            )
                          ) : (
                            <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                              <BookOpen className="w-16 h-16 text-white/10" />
                            </div>
                          )}
                          {/* Gradient and overlay remain unchanged */}
                          {article.hero_image_url && (
                            <>
                              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition" />
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                                <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                                  <BookOpen className="w-7 h-7 text-white" />
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                        <div className="p-6 space-y-3">
                          <div className="flex flex-wrap items-center gap-2" data-family={topicFamily(article.topic)}>
                            <span className={`inline-flex px-3 py-1 rounded-full border text-xs font-semibold tracking-wide uppercase ${colorClass}`}>
                              {bucketFor(article.topic).toUpperCase()}
                            </span>
                            {pieceTypeInfo(article.article_type) && (
                              <span className="tdd-kind" data-kind={article.article_type ?? undefined}>
                                {pieceTypeInfo(article.article_type)?.label}
                              </span>
                            )}
                          </div>
                          <h2 className={`font-display font-bold text-white text-balance group-hover:text-primary transition line-clamp-3 ${isHero ? 'text-2xl md:text-3xl' : 'text-xl md:text-2xl'}`}>
                            {article.title}
                          </h2>
                          {article.excerpt && <p className="text-[var(--text-secondary)] line-clamp-3 text-sm">{article.excerpt}</p>}
                          <time className="text-sm text-[var(--text-tertiary)] block">
                            {formatDate(article.published_at)} • {article.read_time} min read
                          </time>
                        </div>
                      </article>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-16 text-center">
                <button className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 border border-white/20 rounded-full hover:bg-white/20 transition">
                  Load More <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}