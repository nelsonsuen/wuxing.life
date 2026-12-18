import {
  isValidUnsubscribeEmail,
  normalizeUnsubscribeEmail,
  verifyUnsubscribeSignature,
} from '../src/lib/unsubscribeToken.js';

/**
 * Vercel Serverless Function: GET & POST /api/unsubscribe (v6.3.2)
 *
 * - GET /api/unsubscribe?email=...&sig=...
 *   Verifies HMAC-SHA256 signature and renders a minimal branded confirmation page
 *   with a POST button. NEVER mutates state on GET (protects against email link scanners).
 *
 * - POST /api/unsubscribe
 *   Verifies signature from form body, JSON body, or query string (supports RFC 8058
 *   `List-Unsubscribe-Post: List-Unsubscribe=One-Click`), then blacklists the contact in
 *   Brevo via `PUT /v3/contacts/{email}` `{ emailBlacklisted: true }`.
 *   Handles 404 cleanly without leaking whether an address exists.
 */

interface VercelReq {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown> | string;
}

interface VercelRes {
  status(code: number): VercelRes;
  setHeader(name: string, value: string): void;
  send?(body: string): void;
  end?(body?: string): void;
  json(payload: unknown): void;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderBrandedPage(opts: {
  title: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
}): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>${escapeHtml(opts.title)} | WUXING LIFE</title>
  </head>
  <body style="margin:0;padding:40px 16px;background-color:#F2EDE5;color:#2C2C2C;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <main style="max-width:500px;margin:48px auto;background-color:#F9F7F4;border:1px solid #E4DDD0;border-radius:4px;padding:40px 34px;">
      <p style="margin:0 0 12px 0;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#B76E79;">
        ${escapeHtml(opts.eyebrow)}
      </p>
      <h1 style="margin:0 0 14px 0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.25;font-weight:normal;color:#2C2C2C;">
        ${escapeHtml(opts.heading)}
      </h1>
      ${opts.bodyHtml}
      <p style="margin:28px 0 0 0;padding-top:18px;border-top:1px solid #EAE3D7;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:11px;color:#7C766D;">
        <a href="https://wuxing.life" style="color:#2C2C2C;text-decoration:underline;">Return to wuxing.life</a>
        &nbsp;&middot;&nbsp;
        <a href="mailto:hello@wuxing.life" style="color:#7C766D;text-decoration:underline;">hello@wuxing.life</a>
      </p>
    </main>
  </body>
</html>`;
}

function sendHtml(res: VercelRes, statusCode: number, html: string) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(statusCode);
  if (typeof res.send === 'function') {
    res.send(html);
  } else if (typeof res.end === 'function') {
    res.end(html);
  } else {
    res.json({ ok: statusCode < 400 });
  }
}

function readParam(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0].trim();
  return '';
}

function extractParams(req: VercelReq): {
  email: string;
  sig: string;
  isOneClickPost: boolean;
  wantsJson: boolean;
} {
  let email = '';
  let sig = '';
  let isOneClickPost = false;

  // 1. Parse query string from req.query or req.url
  if (req.query) {
    email = readParam(req.query.email);
    sig = readParam(req.query.sig);
  }
  if ((!email || !sig) && typeof req.url === 'string') {
    try {
      const parsedUrl = new URL(req.url, 'https://wuxing.life');
      if (!email) email = parsedUrl.searchParams.get('email')?.trim() || '';
      if (!sig) sig = parsedUrl.searchParams.get('sig')?.trim() || '';
    } catch {
      // Ignore malformed URL
    }
  }

  // 2. Parse body (form-urlencoded, JSON, or RFC 8058 One-Click)
  if (typeof req.body === 'string' && req.body.trim()) {
    const raw = req.body.trim();
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (!email) email = readParam(parsed.email);
        if (!sig) sig = readParam(parsed.sig);
      } catch {
        // Ignore invalid JSON
      }
    } else {
      const form = new URLSearchParams(raw);
      if (!email) email = form.get('email')?.trim() || '';
      if (!sig) sig = form.get('sig')?.trim() || '';
      if (form.get('List-Unsubscribe') === 'One-Click') {
        isOneClickPost = true;
      }
    }
  } else if (req.body && typeof req.body === 'object') {
    const obj = req.body as Record<string, unknown>;
    if (!email) email = readParam(obj.email);
    if (!sig) sig = readParam(obj.sig);
    if (obj['List-Unsubscribe'] === 'One-Click') {
      isOneClickPost = true;
    }
  }

  const acceptHeader = readParam(req.headers?.accept || req.headers?.Accept).toLowerCase();
  const wantsJson =
    isOneClickPost ||
    (acceptHeader.includes('application/json') && !acceptHeader.includes('text/html'));

  return { email, sig, isOneClickPost, wantsJson };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  const secret = process.env.UNSUBSCRIBE_SECRET?.trim() || '';
  const { email, sig, wantsJson } = extractParams(req);

  // Fail closed cleanly if UNSUBSCRIBE_SECRET is unset
  if (!secret) {
    if (wantsJson) {
      return res.status(503).json({
        ok: false,
        error: 'Automated unsubscribe is temporarily unavailable. Please email hello@wuxing.life.',
      });
    }
    return sendHtml(
      res,
      503,
      renderBrandedPage({
        title: 'Unsubscribe',
        eyebrow: 'WUXING LIFE · EMAIL PREFERENCES',
        heading: 'Unsubscribe via email',
        bodyHtml: `<p style="margin:0;font-size:14px;line-height:1.68;color:#55514B;">Automated unsubscribe is not active right now. Send a quick note to <a href="mailto:hello@wuxing.life?subject=Unsubscribe" style="color:#2C2C2C;text-decoration:underline;">hello@wuxing.life</a> and we will remove your address promptly.</p>`,
      })
    );
  }

  if (!email || !sig || !isValidUnsubscribeEmail(email)) {
    if (wantsJson) {
      return res.status(400).json({ ok: false, error: 'Missing or invalid unsubscribe parameters.' });
    }
    return sendHtml(
      res,
      400,
      renderBrandedPage({
        title: 'Invalid Unsubscribe Link',
        eyebrow: 'WUXING LIFE · EMAIL PREFERENCES',
        heading: 'This unsubscribe link is incomplete.',
        bodyHtml: `<p style="margin:0;font-size:14px;line-height:1.68;color:#55514B;">Please use the full link from your email, or reply with &ldquo;unsubscribe&rdquo; to <a href="mailto:hello@wuxing.life?subject=Unsubscribe" style="color:#2C2C2C;text-decoration:underline;">hello@wuxing.life</a>.</p>`,
      })
    );
  }

  if (!verifyUnsubscribeSignature(email, sig, secret)) {
    if (wantsJson) {
      return res.status(403).json({ ok: false, error: 'Invalid unsubscribe signature.' });
    }
    return sendHtml(
      res,
      403,
      renderBrandedPage({
        title: 'Invalid Unsubscribe Link',
        eyebrow: 'WUXING LIFE · EMAIL PREFERENCES',
        heading: 'We could not verify this unsubscribe link.',
        bodyHtml: `<p style="margin:0;font-size:14px;line-height:1.68;color:#55514B;">The signature on this link is invalid or expired. Reply &ldquo;unsubscribe&rdquo; to any email or contact <a href="mailto:hello@wuxing.life?subject=Unsubscribe" style="color:#2C2C2C;text-decoration:underline;">hello@wuxing.life</a>.</p>`,
      })
    );
  }

  const normalizedEmail = normalizeUnsubscribeEmail(email);

  // GET renders confirmation page ONLY — never mutates state on GET
  if (method === 'GET') {
    return sendHtml(
      res,
      200,
      renderBrandedPage({
        title: 'Confirm Unsubscribe',
        eyebrow: 'WUXING LIFE · EMAIL PREFERENCES',
        heading: 'Unsubscribe from WUXING LIFE emails?',
        bodyHtml: `
          <p style="margin:0 0 22px 0;font-size:14.5px;line-height:1.68;color:#55514B;">
            Confirm below to stop receiving seasonal letters, reading notes, and waitlist updates at <strong style="color:#2C2C2C;">${escapeHtml(normalizedEmail)}</strong>.
          </p>
          <form method="POST" action="/api/unsubscribe">
            <input type="hidden" name="email" value="${escapeHtml(normalizedEmail)}" />
            <input type="hidden" name="sig" value="${escapeHtml(sig)}" />
            <button
              type="submit"
              style="cursor:pointer;background-color:#2C2C2C;color:#F9F7F4;border:none;border-radius:4px;padding:13px 24px;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:11.5px;letter-spacing:0.14em;text-transform:uppercase;"
            >
              Confirm Unsubscribe
            </button>
          </form>
        `,
      })
    );
  }

  // POST: blacklist contact in Brevo (handle 404 gracefully without leaking existence)
  const apiKey = process.env.BREVO_API_KEY?.trim() || '';
  if (apiKey) {
    try {
      const brevoRes = await fetch(
        `https://api.brevo.com/v3/contacts/${encodeURIComponent(normalizedEmail)}`,
        {
          method: 'PUT',
          headers: {
            'api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ emailBlacklisted: true }),
        }
      );

      // 204/200 = updated, 404 = not in Brevo (treat cleanly without leaking existence)
      if (!brevoRes.ok && brevoRes.status !== 404) {
        if (wantsJson) {
          return res.status(502).json({
            ok: false,
            error: 'Unable to update your email preference right now. Please try again shortly.',
          });
        }
        return sendHtml(
          res,
          502,
          renderBrandedPage({
            title: 'Unsubscribe Error',
            eyebrow: 'WUXING LIFE · EMAIL PREFERENCES',
            heading: 'Unable to complete right now.',
            bodyHtml: `<p style="margin:0;font-size:14px;line-height:1.68;color:#55514B;">Please try again in a moment, or email <a href="mailto:hello@wuxing.life?subject=Unsubscribe" style="color:#2C2C2C;text-decoration:underline;">hello@wuxing.life</a> and we will remove your address immediately.</p>`,
          })
        );
      }
    } catch {
      if (wantsJson) {
        return res.status(502).json({
          ok: false,
          error: 'Unable to reach our email service right now. Please try again shortly.',
        });
      }
      return sendHtml(
        res,
        502,
        renderBrandedPage({
          title: 'Unsubscribe Error',
          eyebrow: 'WUXING LIFE · EMAIL PREFERENCES',
          heading: 'Unable to complete right now.',
          bodyHtml: `<p style="margin:0;font-size:14px;line-height:1.68;color:#55514B;">Please try again in a moment, or email <a href="mailto:hello@wuxing.life?subject=Unsubscribe" style="color:#2C2C2C;text-decoration:underline;">hello@wuxing.life</a>.</p>`,
        })
      );
    }
  }

  if (wantsJson) {
    return res.status(200).json({
      ok: true,
      unsubscribed: true,
      message: 'You have been unsubscribed from WUXING LIFE emails.',
    });
  }

  return sendHtml(
    res,
    200,
    renderBrandedPage({
      title: 'Unsubscribed',
      eyebrow: 'WUXING LIFE · EMAIL PREFERENCES',
      heading: 'You have been unsubscribed.',
      bodyHtml: `<p style="margin:0;font-size:14.5px;line-height:1.68;color:#55514B;">We have recorded your preference for <strong style="color:#2C2C2C;">${escapeHtml(normalizedEmail)}</strong>. You will no longer receive emails from WUXING LIFE.</p>`,
    })
  );
}
