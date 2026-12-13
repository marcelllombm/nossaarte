// Os demais arquivos estáticos são entregues diretamente pelo Cloudflare Workers.
import { mcp } from './mcp.mjs';

const links = '</llms.txt>; rel="llms-txt", </index.md>; rel="alternate"; type="text/markdown"';

function prefersMarkdown(accept) {
  let markdown = 0, html = 0;
  for (const value of accept.toLowerCase().split(',')) {
    const [type, ...params] = value.trim().split(/\s*;\s*/);
    const quality = Number(params.find(part => part.startsWith('q='))?.slice(2) ?? 1);
    if (type === 'text/markdown') markdown = quality;
    if (type === 'text/html') html = quality;
  }
  return markdown > html;
}

// No disco, os caminhos partem de 404.html. Na web, a URL ausente pode ter várias pastas.
function fromSiteRoot(attribute) {
  return {
    element(element) {
      const path = element.getAttribute(attribute);
      if (path?.startsWith('./')) {
        element.setAttribute(attribute, path.slice(1).replace(/^\/index\.html(?=#|$)/, '/'));
      }
    }
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/mcp') return mcp(request);
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    if (url.pathname === '/index.html') {
      url.pathname = '/';
      return Response.redirect(url.href, 301);
    }

    const home = url.pathname === '/';
    if (home) {
      url.pathname = prefersMarkdown(request.headers.get('Accept') || '') ? '/index.md' : '/index.html';
    }
    const asset = url.pathname === '/404.html' ? null : await env.ASSETS.fetch(new Request(url, request));
    if (!asset || asset.status === 404) {
      const headers = { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' };
      if (request.method === 'HEAD') return new Response(null, { status: 404, headers });
      const page = await env.ASSETS.fetch(new URL('/404.html', url));
      const response = new Response(page.body, { status: 404, headers });
      return new HTMLRewriter()
        .on('[href]', fromSiteRoot('href'))
        .on('[src]', fromSiteRoot('src'))
        .transform(response);
    }
    const response = new Response(asset.body, asset);
    if (home) {
      response.headers.append('Vary', 'Accept');
      response.headers.append('Link', links);
    }
    if (url.pathname.endsWith('.md')) response.headers.set('Content-Type', 'text/markdown; charset=utf-8');
    if (url.pathname === '/.well-known/mcp/server-card.json') {
      response.headers.set('Content-Type', 'application/json; charset=utf-8');
      response.headers.set('Access-Control-Allow-Origin', '*');
    }
    if (url.pathname === '/llms.txt') response.headers.set('Content-Type', 'text/plain; charset=utf-8');
    return response;
  }
};
