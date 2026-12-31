const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stat } = require('node:fs/promises');
const { resolve } = require('node:path');
const { PlaybackService } = require('../dist/modules/playback/playback.service');
const { PlaybackController } = require('../dist/modules/playback/playback.controller');

test('legacy playback reports the actual file length, not stale database metadata', async () => {
  const storageKey = 'demo/aurora-de-cristal.preview.musicxml';
  const root = resolve(__dirname, '../assets');
  const file = await stat(resolve(root, storageKey));
  const asset = {
    id: 'fixture', storageProvider: 'legacy', storageKey,
    sizeBytes: file.size + 100, checksum: 'stale-checksum', isPreview: true,
    requiredPermission: 'content:preview', access: 'free', mimeType: 'application/xml',
    originalName: 'preview.musicxml',
    edition: { status: 'published', accessTier: 'free', work: { id: 'work', ownerId: 'owner', status: 'published', accessTier: 'free' } },
    scoreVersion: { status: 'published' },
  };
  const prisma = { asset: { findUnique: async () => asset } };
  const service = new PlaybackService(prisma, {}, {}, { getOrThrow: () => root }, {});
  const result = await service.getAuthorizedAsset('fixture', { headers: {} });
  assert.equal(result.actualSize, file.size);
  assert.match(result.entityTag, /^W\//);
  assert.notEqual(result.entityTag, '"stale-checksum"');
  result.stream.destroy();

  let headers;
  const controller = new PlaybackController({ getAuthorizedAsset: async () => result });
  await controller.getAsset('fixture', {}, { set: value => { headers = value; } });
  assert.equal(headers['Content-Length'], String(file.size));
  assert.equal(headers.ETag, result.entityTag);
});
