import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules enforces global default-deny catch-all first', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules covers every collection declared in firebase-blueprint.json', () => {
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/plots/{plotId}']);
  assert.ok(blueprint.firestore['/users/{userId}/advisories/{advisoryId}']);
  assert.ok(blueprint.firestore['/users/{userId}/conversations/{entryId}']);

  assert.match(rulesContent, /match \/users\/\{userId\}/);
  assert.match(rulesContent, /match \/plots\/\{plotId\}/);
  assert.match(rulesContent, /match \/advisories\/\{advisoryId\}/);
  assert.match(rulesContent, /match \/conversations\/\{entryId\}/);
});

test('Dirty Dozen guards: verified email, strict owner PII isolation, and no blanket list', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /allow list: if false;/);
  assert.doesNotMatch(rulesContent, /allow read:\s*if isSignedIn\(\);/);
  assert.doesNotMatch(rulesContent, /allow list:\s*if isSignedIn\(\);/);
});

test('Dirty Dozen guards: Master Gate parent check, ID hardening, strict timestamps, terminal lock', () => {
  assert.match(rulesContent, /userProfileExists\(userId\)/);
  assert.match(rulesContent, /isValidId\(plotId\)/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesContent, /existing\(\)\.status != 'archived'/);
  assert.match(rulesContent, /data\.actionSteps\.size\(\) <= 8/);
});
