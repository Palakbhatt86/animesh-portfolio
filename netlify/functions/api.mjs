import { handleApiRequest } from '../../api/handler.js';

export default async function handler(request) {
  const url = new URL(request.url);
  // Normalize Netlify function path (/.netlify/functions/api/...) back to /api/...
  const normalizedPath = url.pathname.replace(/^\/\.netlify\/functions\/api/, '/api');
  const fullUrl = normalizedPath + url.search;

  const headers = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  let rawBody = '';
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    rawBody = await request.text();
  }

  const mockReq = {
    url: fullUrl,
    method: request.method,
    headers,
    rawBody
  };

  return new Promise((resolve) => {
    const resHeaders = { 'Content-Type': 'application/json' };
    const mockRes = {
      statusCode: 200,
      setHeader(k, v) {
        resHeaders[k] = v;
      },
      end(body = '') {
        resolve(
          new Response(body, {
            status: this.statusCode,
            headers: resHeaders
          })
        );
      }
    };

    handleApiRequest(mockReq, mockRes).catch((err) => {
      resolve(
        new Response(JSON.stringify({ error: err?.message || 'Internal server error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });
  });
}
