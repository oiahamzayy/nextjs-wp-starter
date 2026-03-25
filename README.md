# Next.js WordPress Starter

[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![WordPress](https://img.shields.io/badge/WordPress-REST_API-21759B?style=flat-square&logo=wordpress)](https://developer.wordpress.org/rest-api/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

Production-ready Next.js 14 App Router starter for headless WordPress. Typed WP API client, ISR, dynamic SEO metadata, and full category/pagination support. Designed to pair with [headless-wp-theme](https://github.com/oiahamzayy/headless-wp-theme).

---

## Features

- **App Router** — Next.js 14 with Server Components throughout
- **ISR** — Incremental Static Regeneration on all pages (configurable `revalidate`)
- **Static Paths** — `generateStaticParams` pre-builds all post pages at deploy time
- **WP API Client** — typed, cache-aware `src/lib/wordpress.js` with normalizers
- **SEO** — `generateMetadata` pulls Yoast SEO fields via headless theme REST field
- **Category Filtering** — URL-based category filter with pagination
- **Reading Time** — exposed from headless theme REST field
- **Image Optimization** — Next.js `<Image>` with WP upload domain whitelisted
- **Security Headers** — `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/oiahamzayy/nextjs-wp-starter.git
cd nextjs-wp-starter
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_WORDPRESS_API_URL=https://your-wp-site.com
NEXT_PUBLIC_WORDPRESS_DOMAIN=your-wp-site.com
```

### 3. WordPress requirements

- Install and activate [headless-wp-theme](https://github.com/oiahamzayy/headless-wp-theme) on your WordPress site
- This exposes the `/headless/v1/settings` and `/headless/v1/menus` endpoints + extended post fields

### 4. Run development server

```bash
npm run dev
```

---

## API Client

`src/lib/wordpress.js` exports clean async functions:

```js
import { getPosts, getPostBySlug, getCategories, getSiteSettings, getMenu } from '@/lib/wordpress';

// Paginated posts with category filter
const { posts, total, totalPages } = await getPosts({ page: 1, perPage: 10, categorySlug: 'news' });

// Single post by slug
const post = await getPostBySlug('my-post-slug');

// All slugs for static generation
const slugs = await getAllPostSlugs();

// Nav menu as nested tree
const menu = await getMenu('primary');
```

---

## Project Structure

```
nextjs-wp-starter/
├── src/
│   ├── app/
│   │   ├── page.jsx              # Blog index (ISR, category filter, pagination)
│   │   ├── [slug]/
│   │   │   └── page.jsx          # Single post (SSG + ISR)
│   │   ├── layout.jsx            # Root layout with nav + footer
│   │   └── not-found.jsx         # 404 page
│   ├── components/
│   │   ├── PostCard.jsx
│   │   ├── CategoryFilter.jsx
│   │   └── Navigation.jsx
│   └── lib/
│       └── wordpress.js          # WP REST API client
├── .env.example
├── next.config.js
└── package.json
```

---

## Deployment

Deploy to Vercel in one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/oiahamzayy/nextjs-wp-starter)

Set `NEXT_PUBLIC_WORDPRESS_API_URL` in your Vercel project environment variables.

---

## License

MIT — see [LICENSE](LICENSE).
