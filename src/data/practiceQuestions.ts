const breakdowns = 'https://www.hellointerview.com/learn/system-design/problem-breakdowns';

export const practiceQuestions = [
  ['bitly', 'URL shortener', 'Create short links, redirect visitors, and support optional link expiration.'],
  ['distributed-rate-limiter', 'Distributed rate limiter', 'Enforce per-client request limits across multiple API servers.'],
  ['distributed-cache', 'Distributed cache', 'Build a low-latency key-value cache that scales across nodes.'],
  ['fb-news-feed', 'Social news feed', 'Let users publish posts, follow accounts, and retrieve a home feed.'],
  ['whatsapp', 'Chat system', 'Support direct and group messages, including delivery to offline users.'],
  ['ticketmaster', 'Ticket booking', 'Let users browse events and reserve seats during bursts of demand.'],
  ['dropbox', 'File sync', 'Upload, download, and synchronize files across devices.'],
  ['youtube', 'Video streaming', 'Let creators upload videos and viewers play them at different quality levels.'],
  ['uber', 'Ride sharing', 'Track available drivers and match riders with nearby drivers.'],
  ['web-crawler', 'Web crawler', 'Discover and fetch pages at scale while respecting host limits.'],
].map(([id, title, prompt]) => ({ id, title, prompt, reference: `${breakdowns}/${id}` }));

export type PracticeQuestion = (typeof practiceQuestions)[number];
