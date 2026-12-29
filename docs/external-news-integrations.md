# External developer-content integrations

Commun's external developer content is a server-side proxy and metadata index, not a scraper or a mirror of full publisher articles.

## Sources

| Source | Integration | Refresh window | Credentials |
| --- | --- | ---: | --- |
| DEV Community | Public Forem API (/api/articles?state=fresh) | 5 minutes | None |
| Hacker News | Official Firebase API | 5 minutes | None |
| GitHub Engineering | Official RSS feed | 15 minutes | None |
| Stack Overflow | Stack Exchange API | 15 minutes | None |
| daily.dev | Public API popular feed | 8 hours | DAILY_DEV_API_TOKEN |

Provider calls run on the server. The browser only calls Commun's /api/v1/news endpoint. The API never returns access tokens.

## Supabase storage

The existing developer_news table and saved_news table are reused. Migration 20261011190000_developer_news.sql already defines canonical URL uniqueness, public read policy, saved-item ownership policy, and indexes. The ingestion worker upserts short metadata by canonical URL. It does not copy full articles or bypass publisher links.

GET /api/v1/news merges durable Supabase records with cached live provider responses. If Supabase is temporarily unavailable or not configured, current external results can still be read. POST /api/v1/news/ingest persists metadata and deduplicates on canonical URL.

## Deployment configuration

Set these variables in Vercel Production and Preview as appropriate:

- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
- SUPABASE_SERVICE_ROLE_KEY (server-only; never prefix with NEXT_PUBLIC_)
- CRON_SECRET (a random value of at least 16 letters/numbers)
- DAILY_DEV_API_TOKEN (optional; server-only)
- UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN or the supported KV_REST_API_* pair for distributed production rate limiting.

To enable daily.dev, create a Public API personal access token in daily.dev account settings and store it as DAILY_DEV_API_TOKEN. The integration calls the community/popular feed, not a developer's private personalized reading history. The free API quota is limited, so the connector has an 8-hour refresh window and can be omitted without affecting other sources.

## Scheduled ingestion

vercel.json defines a POST schedule for /api/v1/news/ingest every 15 minutes. Vercel Schedules uses UTC unless a timezone is specified and sends CRON_SECRET as an Authorization: Bearer token. Check Schedules run history after deployment. Preview deployments should use isolated Supabase projects and separate secrets.

## Social feed

The Commun social feed remains first-party content from Supabase (posts, follows, post_likes, post_saves, comments). Public Latest reads are available without a session; Following is session-bound. Anonymous users can read public posts but cannot like or save them. External publisher items appear in their own tab and do not pretend to be Commun posts.
