import { notFound } from 'next/navigation';
import { getAllPostSlugs, getPostBySlug } from '@/lib/wordpress';

/**
 * Single post page — statically generated at build time, ISR on demand.
 */
export const revalidate = 60;

/**
 * Pre-generate paths for all published posts.
 */
export async function generateStaticParams() {
  const slugs = await getAllPostSlugs();
  return slugs.map( ( slug ) => ( { slug } ) );
}

/**
 * Dynamic metadata from the WP SEO field.
 */
export async function generateMetadata( { params } ) {
  const post = await getPostBySlug( params.slug );

  if ( ! post ) {
    return { title: 'Post Not Found' };
  }

  const seo = post.seo ?? {};

  return {
    title:       seo.title       || post.title,
    description: seo.description || '',
    alternates: {
      canonical: seo.canonical || undefined,
    },
    openGraph: {
      title:  seo.title || post.title,
      images: seo.og_image ? [ seo.og_image ] : post.featuredImageUrl ? [ post.featuredImageUrl ] : [],
    },
    robots: seo.robots || 'index,follow',
  };
}

export default async function SinglePostPage( { params } ) {
  const post = await getPostBySlug( params.slug );

  if ( ! post ) {
    notFound();
  }

  return (
    <article className="container mx-auto px-4 py-12 max-w-3xl">

      {/* Header */}
      <header className="mb-8">
        <div className="flex gap-2 mb-3">
          {post.categories.map( ( cat ) => (
            <a
              key={cat.id}
              href={`/?category=${cat.slug}`}
              className="text-xs font-medium uppercase tracking-wide text-blue-600 hover:underline"
            >
              {cat.name}
            </a>
          ) )}
        </div>

        <h1
          className="text-4xl font-bold leading-tight mb-4"
          dangerouslySetInnerHTML={{ __html: post.title }}
        />

        <div className="flex items-center gap-4 text-sm text-gray-500">
          {post.author && (
            <div className="flex items-center gap-2">
              {post.author.avatarUrl && (
                <img
                  src={post.author.avatarUrl}
                  alt={post.author.name}
                  className="w-8 h-8 rounded-full"
                  width={32}
                  height={32}
                />
              )}
              <span>{post.author.name}</span>
            </div>
          )}
          <time dateTime={post.date}>
            {new Date( post.date ).toLocaleDateString( 'en-US', {
              year: 'numeric', month: 'long', day: 'numeric',
            } )}
          </time>
          {post.readingTimeMinutes && (
            <span>{post.readingTimeMinutes} min read</span>
          )}
        </div>
      </header>

      {/* Featured Image */}
      {post.featuredImageUrl && (
        <img
          src={post.featuredImageUrl}
          alt={post.title}
          className="w-full rounded-xl mb-10 aspect-video object-cover"
          priority="true"
        />
      )}

      {/* Content */}
      <div
        className="prose prose-lg max-w-none"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />

    </article>
  );
}
