/**
 * WordPress REST API client for Next.js.
 *
 * Typed, cache-aware, and ISR-compatible.
 * All functions return plain objects safe to pass as Next.js page props.
 */

const WP_API_URL = process.env.NEXT_PUBLIC_WORDPRESS_API_URL?.replace( /\/$/, '' );

if ( ! WP_API_URL ) {
  throw new Error( 'NEXT_PUBLIC_WORDPRESS_API_URL is not set in environment variables.' );
}

// ─── Core fetcher ────────────────────────────────────────────────────────────

/**
 * Fetch from the WP REST API with Next.js caching options.
 *
 * @param {string} path    - API path (e.g. '/wp/v2/posts')
 * @param {object} options - fetch options (next.revalidate, headers, etc.)
 * @returns {Promise<any>}
 */
async function wpFetch( path, options = {} ) {
  const url = `${WP_API_URL}/wp-json${path}`;

  const response = await fetch( url, {
    headers: {
      'Content-Type': 'application/json',
      ...( options.headers ?? {} ),
    },
    next: {
      revalidate: options.revalidate ?? 60, // ISR: revalidate every 60s by default
    },
    ...options,
  } );

  if ( ! response.ok ) {
    throw new Error( `WP API error: ${response.status} ${response.statusText} — ${url}` );
  }

  return response.json();
}

// ─── Posts ───────────────────────────────────────────────────────────────────

/**
 * Fetch a paginated list of posts.
 *
 * @param {{ page?: number, perPage?: number, categorySlug?: string, search?: string }} params
 * @returns {Promise<{ posts: object[], total: number, totalPages: number }>}
 */
export async function getPosts( { page = 1, perPage = 10, categorySlug, search } = {} ) {
  const params = new URLSearchParams( {
    _embed:   'author,wp:term,wp:featuredmedia',
    per_page: String( perPage ),
    page:     String( page ),
    _fields:  'id,slug,title,excerpt,date,featured_image_url,seo,_links,_embedded',
  } );

  if ( categorySlug ) {
    const category = await getCategoryBySlug( categorySlug );
    if ( category ) params.set( 'categories', String( category.id ) );
  }

  if ( search ) {
    params.set( 'search', search );
  }

  const response = await fetch( `${WP_API_URL}/wp-json/wp/v2/posts?${params}`, {
    next: { revalidate: 60 },
  } );

  if ( ! response.ok ) {
    throw new Error( `Failed to fetch posts: ${response.status}` );
  }

  const posts      = await response.json();
  const total      = parseInt( response.headers.get( 'X-WP-Total' ) ?? '0', 10 );
  const totalPages = parseInt( response.headers.get( 'X-WP-TotalPages' ) ?? '1', 10 );

  return { posts: posts.map( normalizePost ), total, totalPages };
}

/**
 * Fetch all post slugs — used for Next.js generateStaticParams.
 *
 * @returns {Promise<string[]>}
 */
export async function getAllPostSlugs() {
  const data = await wpFetch( '/wp/v2/posts?per_page=100&_fields=slug', { revalidate: 3600 } );
  return data.map( ( p ) => p.slug );
}

/**
 * Fetch a single post by slug.
 *
 * @param {string} slug - Post slug.
 * @returns {Promise<object|null>}
 */
export async function getPostBySlug( slug ) {
  const data = await wpFetch(
    `/wp/v2/posts?slug=${encodeURIComponent( slug )}&_embed=author,wp:term,wp:featuredmedia`,
    { revalidate: 60 }
  );

  if ( ! data.length ) return null;

  return normalizePost( data[ 0 ] );
}

// ─── Pages ───────────────────────────────────────────────────────────────────

/**
 * Fetch a page by its slug.
 *
 * @param {string} slug
 * @returns {Promise<object|null>}
 */
export async function getPageBySlug( slug ) {
  const data = await wpFetch(
    `/wp/v2/pages?slug=${encodeURIComponent( slug )}&_embed`,
    { revalidate: 300 }
  );

  if ( ! data.length ) return null;

  return normalizePage( data[ 0 ] );
}

// ─── Categories ──────────────────────────────────────────────────────────────

/**
 * Fetch all categories.
 *
 * @returns {Promise<object[]>}
 */
export async function getCategories() {
  return wpFetch( '/wp/v2/categories?per_page=100&hide_empty=true', { revalidate: 3600 } );
}

/**
 * Fetch a single category by slug.
 *
 * @param {string} slug
 * @returns {Promise<object|null>}
 */
export async function getCategoryBySlug( slug ) {
  const data = await wpFetch( `/wp/v2/categories?slug=${encodeURIComponent( slug )}`, { revalidate: 3600 } );
  return data[ 0 ] ?? null;
}

// ─── Site settings (headless-wp-theme endpoint) ───────────────────────────────

/**
 * Fetch site-wide settings from the headless theme API.
 *
 * @returns {Promise<object>}
 */
export async function getSiteSettings() {
  return wpFetch( '/headless/v1/settings', { revalidate: 3600 } );
}

/**
 * Fetch navigation menu items.
 *
 * @param {string} location - Menu location slug (e.g. 'primary').
 * @returns {Promise<object[]>}
 */
export async function getMenu( location = 'primary' ) {
  try {
    return await wpFetch( `/headless/v1/menus/${location}`, { revalidate: 3600 } );
  } catch {
    return [];
  }
}

// ─── Normalizers ─────────────────────────────────────────────────────────────

/**
 * Normalize a WP REST post object into a clean shape.
 *
 * @param {object} post - Raw WP REST post.
 * @returns {object}
 */
function normalizePost( post ) {
  const author   = post._embedded?.author?.[ 0 ] ?? null;
  const terms    = post._embedded?.[ 'wp:term' ] ?? [];
  const categories = terms[ 0 ] ?? [];

  return {
    id:               post.id,
    slug:             post.slug,
    title:            post.title?.rendered ?? '',
    excerpt:          post.excerpt?.rendered ?? '',
    content:          post.content?.rendered ?? '',
    date:             post.date,
    modifiedDate:     post.modified,
    featuredImageUrl: post.featured_image_url ?? null,
    seo:              post.seo ?? null,
    readingTimeMinutes: post.reading_time_minutes ?? null,
    categories:       categories.map( ( c ) => ( { id: c.id, name: c.name, slug: c.slug } ) ),
    author: author
      ? { id: author.id, name: author.name, avatarUrl: author.avatar_urls?.[ 96 ] ?? null }
      : null,
  };
}

/**
 * Normalize a WP REST page object.
 *
 * @param {object} page - Raw WP REST page.
 * @returns {object}
 */
function normalizePage( page ) {
  return {
    id:               page.id,
    slug:             page.slug,
    title:            page.title?.rendered ?? '',
    content:          page.content?.rendered ?? '',
    featuredImageUrl: page.featured_image_url ?? null,
    seo:              page.seo ?? null,
  };
}
