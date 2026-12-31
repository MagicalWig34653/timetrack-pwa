// Serves a production build (default: build/) like the Swift backend's PWAStaticMiddleware, optionally with the in-repo
// mock API (MOCK=1). Used by the production-build and service-worker E2E specs. Node >= 22 runs the .ts mock natively.
//   node scripts/serve-build.mjs [dir] [port]      env: MOCK=1, HOST=127.0.0.1
// Test control (only with TEST_HOOKS=1): POST /__test/bump makes /service-worker.js differ byte-wise, i.e. a "new version".
// POST /__test/flaky {"every": n} answers every n-th /_app/immutable/ request with 404 (mixed replicas; 0 = off).
// POST /__test/clock {"now": "<ISO instant>"} moves the mock's clock to that instant (it keeps ticking); {"now": null}
// restores real time, and /__test/reset does too unless it gets such a "now": then the mock, seed data included, is rebuilt as of that instant. Pair it with Playwright's page.clock for the browser side.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'build');
const port = Number(process.argv[3] ?? process.env.PORT ?? 5299);
const withMock = process.env.MOCK === '1';
const hooks = process.env.TEST_HOOKS === '1';
const types = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json',
	'.webmanifest': 'application/manifest+json',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.ico': 'image/x-icon',
	'.txt': 'text/plain; charset=utf-8',
	'.woff2': 'font/woff2'
};
const passthrough = ['/api', '/health', '/ready', '/.well-known', '/oauth/authorize', '/mcp'];
let bump = 0;
let flakyEvery = 0;
let flakyCount = 0;

let handleNodeRequest;
let api;
let prefixes = [];
let resetMock = () => {};
let clockOffsetMs = 0;
const offsetTo = (now) => (typeof now === 'string' ? Date.parse(now) - Date.now() : 0);
if (withMock) {
	const { createMockApi } = await import('../mock/api.ts');
	({ handleNodeRequest } = await import('../mock/node-handler.ts'));
	({ MOCK_PREFIXES: prefixes } = await import('../mock/node-handler.ts'));
	const { resolveBuildInfo } = await import('./build-info.ts');
	const mockOptions = {
		now: () => Date.now() + clockOffsetMs,
		seedAttachments: true,
		pwaBuild: resolveBuildInfo(),
		modulesDisabled: (process.env.MOCK_MODULES_DISABLED ?? '').split(',').map((value) => value.trim()).filter(Boolean),
		oidc: process.env.MOCK_OIDC === '0' ? false : { name: process.env.MOCK_OIDC_NAME || 'Mock-IdP' }
	};
	const freshMock = () => createMockApi(mockOptions);
	api = freshMock();
	resetMock = (now) => { clockOffsetMs = offsetTo(now); api = freshMock(); };
}

http
	.createServer(async (req, res) => {
		const url = new URL(req.url ?? '/', 'http://localhost');
		if (hooks && url.pathname === '/__test/bump' && req.method === 'POST') {
			bump += 1;
			res.statusCode = 204;
			return res.end();
		}
		if (hooks && url.pathname === '/__test/flaky' && req.method === 'POST') {
			let raw = '';
			for await (const chunk of req) raw += chunk;
			const { every } = JSON.parse(raw || '{}');
			flakyEvery = Number.isInteger(every) && every > 1 ? every : 0;
			flakyCount = 0;
			res.statusCode = 204;
			return res.end();
		}
		if (hooks && withMock && url.pathname === '/__test/reset' && req.method === 'POST') {
			let raw = '';
			for await (const chunk of req) raw += chunk;
			flakyEvery = 0;
			resetMock(JSON.parse(raw || '{}').now);
			res.statusCode = 204;
			return res.end();
		}
		if (hooks && withMock && url.pathname === '/__test/clock' && req.method === 'POST') {
			let raw = '';
			for await (const chunk of req) raw += chunk;
			const { now } = JSON.parse(raw || '{}');
			clockOffsetMs = offsetTo(now);
			res.statusCode = 204;
			return res.end();
		}
		const prefix = prefixes.find((p) => url.pathname === p || url.pathname.startsWith(p + '/'));
		if (api && prefix) {
			req.url = req.url.slice(prefix.length) || '/';
			return handleNodeRequest(api, prefix, req, res).catch((e) => {
				res.statusCode = 500;
				res.end(String(e));
			});
		}
		if (req.method !== 'GET' || passthrough.some((p) => url.pathname === p || url.pathname.startsWith(p + '/'))) {
			res.statusCode = 404;
			return res.end();
		}
		// Mixed versions behind a load balancer: one replica does not have this build's hashed files and answers 404.
		if (flakyEvery && url.pathname.startsWith('/_app/immutable/') && ++flakyCount % flakyEvery === 0) {
			res.statusCode = 404;
			res.setHeader('Cache-Control', 'no-store');
			res.setHeader('Content-Type', 'text/plain; charset=utf-8');
			return res.end('Not found\n');
		}
		let file = path.join(root, decodeURIComponent(url.pathname));
		if (!file.startsWith(root + path.sep) && file !== root) {
			res.statusCode = 404;
			return res.end();
		}
		if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
			// Like the backend: a missing asset is a real 404, only extension-less routes fall back to the SPA shell.
			if (url.pathname.startsWith('/_app/') || /\.(js|mjs|css|map|json|webmanifest|txt|xml|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|otf)$/i.test(url.pathname)) {
				res.statusCode = 404;
				res.setHeader('Cache-Control', 'no-store');
				res.setHeader('Content-Type', 'text/plain; charset=utf-8');
				return res.end('Not found\n');
			}
			file = path.join(root, 'index.html');
		}
		const name = path.basename(file);
		const hashed = url.pathname.startsWith('/_app/immutable/') || /[.-][A-Za-z0-9_-]{8,}\./.test(name);
		res.setHeader('Content-Type', types[path.extname(file)] ?? 'application/octet-stream');
		res.setHeader('Cache-Control', name === 'index.html' ? 'no-cache' : hashed ? 'public, max-age=31536000, immutable' : 'no-cache');
		res.setHeader('X-Content-Type-Options', 'nosniff');
		let body = fs.readFileSync(file);
		if (name === 'service-worker.js' && bump > 0) body = Buffer.concat([body, Buffer.from(`\n// test bump ${bump}\n`)]);
		res.end(body);
	})
	.listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`serving ${root} on http://localhost:${port}${withMock ? ' (mock API)' : ''}`));
