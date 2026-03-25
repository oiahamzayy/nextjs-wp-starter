import { getPosts, getCategories, getSiteSettings } from '@/lib/wordpress';
import PostCard from '@/components/PostCard';
import CategoryFilter from '@/components/CategoryFilter';

/**
 * Blog index page — statically generated with 60s ISR.
 */
export const revalidate = 60;

export async function generateMetadata() {
  const settings = await getSiteSettings();
  return {
    title:       settings.name,
    description: settings.description,
    openGraph: {
      title:       settings.name,
      description: settings.description,
      images:      settings.logo_url ? [ settings.logo_url ] : [],
    },
  };
}

export default async function BlogIndexPage( { searchParams } ) {
  const page         = parseInt( searchParams?.page ?? '1', 10 );
  const categorySlug = searchParams?.category ?? undefined;

  const [ { posts, total, totalPages }, categories ] = await Promise.all( [
    getPosts( { page, perPage: 12, categorySlug } ),
    getCategories(),
  ] );

  return (
    <main className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold mb-8">Blog</h1>

      <CategoryFilter categories={categories} activeSlug={categorySlug} />

      {posts.length === 0 ? (
        <p className="text-gray-500 text-center py-20">No posts found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
          {posts.map( ( post ) => (
            <PostCard key={post.id} post={post} />
          ) )}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} categorySlug={categorySlug} />
      )}
    </main>
  );
}

function Pagination( { currentPage, totalPages, categorySlug } ) {
  const buildUrl = ( p ) => {
    const params = new URLSearchParams();
    if ( p > 1 ) params.set( 'page', String( p ) );
    if ( categorySlug ) params.set( 'category', categorySlug );
    const qs = params.toString();
    return qs ? `/?${qs}` : '/';
  };

  return (
    <nav aria-label="Pagination" className="flex justify-center gap-2 mt-12">
      {currentPage > 1 && (
        <a href={buildUrl( currentPage - 1 )} className="btn-pagination">← Previous</a>
      )}
      <span className="px-4 py-2 text-sm text-gray-500">
        Page {currentPage} of {totalPages}
      </span>
      {currentPage < totalPages && (
        <a href={buildUrl( currentPage + 1 )} className="btn-pagination">Next →</a>
      )}
    </nav>
  );
}
