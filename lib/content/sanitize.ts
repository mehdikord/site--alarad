import 'server-only';
import sanitizeHtml from 'sanitize-html';

/**
 * Allow-list sanitiser for rich-text HTML coming from the admin editor
 * (blog posts, product descriptions). Everything not listed is dropped:
 * no <script>/<style>/<iframe>, no event handlers, no javascript: URLs,
 * inline styles limited to alignment and colours.
 */
const COLOR = [/^#(0x)?[0-9a-f]{3,8}$/i, /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)$/i, /^var\(--[\w-]+\)$/];
const ALIGN = [/^(left|right|center|justify|start|end)$/];

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p', 'br', 'hr', 'h2', 'h3', 'h4', 'blockquote', 'pre', 'code',
    'strong', 'b', 'em', 'i', 'u', 's', 'mark', 'span', 'sub', 'sup', 'a',
    'ul', 'ol', 'li',
    'table', 'colgroup', 'col', 'thead', 'tbody', 'tr', 'th', 'td',
    'figure', 'figcaption', 'img', 'video', 'source',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel', 'title'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'data-align'],
    video: ['src', 'controls', 'poster', 'width', 'height', 'preload', 'playsinline', 'muted', 'loop'],
    source: ['src', 'type'],
    th: ['colspan', 'rowspan', 'colwidth', 'style'],
    td: ['colspan', 'rowspan', 'colwidth', 'style'],
    col: ['style', 'span'],
    p: ['style', 'dir'],
    h2: ['style', 'dir', 'id'],
    h3: ['style', 'dir', 'id'],
    h4: ['style', 'dir', 'id'],
    li: ['style'],
    span: ['style'],
    mark: ['style', 'data-color'],
    pre: ['class'],
    code: ['class'],
    figure: ['class', 'data-align'],
    ol: ['start', 'type'],
    table: ['style'],
  },
  allowedStyles: {
    '*': { 'text-align': ALIGN, color: COLOR, 'background-color': COLOR },
    col: { width: [/^\d{1,4}px$/], 'min-width': [/^\d{1,4}px$/] },
    table: { 'min-width': [/^\d{1,4}px$/], width: [/^\d{1,4}px$/] },
  },
  allowedClasses: { pre: [/^language-[\w-]+$/], code: [/^language-[\w-]+$/], figure: ['image', 'video'] },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'], video: ['http', 'https'], source: ['http', 'https'] },
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  nonTextTags: ['script', 'style', 'textarea', 'noscript', 'iframe', 'object', 'embed', 'svg', 'math'],
  transformTags: {
    a: (tagName, attribs) => {
      const href = attribs.href ?? '';
      const external = /^https?:\/\//i.test(href);
      return {
        tagName,
        attribs: {
          ...attribs,
          ...(external || attribs.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {}),
        },
      };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy' } }),
    video: (tagName, attribs) => ({ tagName, attribs: { ...attribs, controls: 'controls', preload: 'metadata', playsinline: 'playsinline' } }),
  },
  // drop empty styling wrappers left behind by the editor
  exclusiveFilter: (frame) => frame.tag === 'span' && !frame.text.trim(),
};

export function sanitizeRichText(html: string) {
  return sanitizeHtml(html ?? '', OPTIONS).trim();
}

/** plain text (for excerpts, search, reading time) */
export function htmlToText(html: string) {
  return sanitizeHtml(html ?? '', { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** minutes at ~200 Persian words per minute */
export const readingTime = (html: string) => Math.max(1, Math.round(htmlToText(html).split(' ').filter(Boolean).length / 200));

export const excerptOf = (html: string, max = 220) => {
  const t = htmlToText(html);
  return t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, '')}…` : t;
};

/** empty editor output ("<p></p>") counts as no content */
export const isEmptyHtml = (html: string) => !htmlToText(html) && !/<(img|video|table|hr)\b/i.test(html);
