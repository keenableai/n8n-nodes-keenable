import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { keenableFetch } = require('../dist/nodes/Keenable/KeenableClient.js');

function fakeCtx() {
	const sent = [];
	return {
		sent,
		getNode: () => ({ name: 'Keenable' }),
		helpers: {
			httpRequest: async (opts) => {
				sent.push(...opts.body.urls);
				return { results: [{ url: opts.body.urls[0] }] };
			},
		},
	};
}

test('a public host is sent, even when its name starts like a private IPv6 prefix', async () => {
	for (const url of [
		'https://fdic.gov/',
		'https://fcbarcelona.com/',
		'https://fe80.example.com/',
		'https://[2606:4700:4700::1111]/',
	]) {
		const ctx = fakeCtx();
		await keenableFetch(ctx, {}, url);
		assert.deepEqual(ctx.sent, [url]);
	}
});

test('a private IPv6 address is refused and not sent', async () => {
	for (const url of [
		'http://[::1]/',
		'http://[::]/',
		'http://[fe80::1]/',
		'http://[fc00::1]/',
		'http://[fd00::1]/',
	]) {
		const ctx = fakeCtx();
		await assert.rejects(() => keenableFetch(ctx, {}, url), /private\/internal host/);
		assert.deepEqual(ctx.sent, []);
	}
});
