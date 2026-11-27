import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SERVICE_IDS,
  serviceCatalogue,
  isServiceId,
  getServiceLabel,
} from '../src/data/serviceCatalogue.ts';

test('canonical service catalogue has the approved stable identifiers and labels', () => {
  assert.deepEqual(SERVICE_IDS, [
    'personal-branding-strategy',
    'profile-management',
    'medical-content-scripting',
    'video-production-design',
    'social-media-management-analytics',
    'complete-digital-management',
  ]);

  assert.deepEqual(
    serviceCatalogue.map((item) => item.label),
    [
      'Personal Branding & Strategy',
      'Profile Management',
      'Medical Content & Scripting',
      'Video Production & Design',
      'Social Media Management & Analytics',
      'Complete Digital Management',
    ],
  );
});

test('complete digital management is marked as the combined package', () => {
  const combined = serviceCatalogue.filter((item) => item.combinedPackage);
  assert.equal(combined.length, 1);
  assert.equal(combined[0].id, 'complete-digital-management');
});

test('service identifier helpers accept only canonical codes', () => {
  assert.equal(isServiceId('profile-management'), true);
  assert.equal(isServiceId('profile-management-old'), false);
  assert.equal(getServiceLabel('medical-content-scripting'), 'Medical Content & Scripting');
});
