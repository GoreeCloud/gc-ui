import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
test('flat identity rules are linked, preserve approved identities, and keep glyph contract', () => {
  const authority = JSON.parse(read('registry/design-authority.v1.json')).flatIdentity;
  const policy = JSON.parse(read(authority.registry));
  assert.equal(policy.standard, authority.standard);
  assert.equal(policy.document, authority.document);
  assert.equal(policy.canonicalStyle, 'flat');
  assert.equal(policy.authority.canonicalAssets, authority.canonicalAssets);
  assert.equal(policy.preserveApprovedIdentity, true);
  assert.equal(policy.preserveRejectedArchive, true);
  assert.equal(policy.approvalAndRenderedEvidenceRequired, true);
  assert.equal(policy.consumerAdoptionStatus, 'not-audited');
  assert.deepEqual(policy.functionalGlyphs.sizes, [16,20,24,32]);
  assert.equal(policy.functionalGlyphs.originalStroke, 1.8);
  assert.equal(policy.functionalGlyphs.glyphFreeWindowCommandNodes, true);
  assert.equal(policy.androidAdaptive.essentialSafeArea, 66);
  for (const effect of ['gradient','shadow','blur','bevel','extrusion','glass']) assert.ok(policy.prohibitedBakedEffects.includes(effect));
  assert.match(read(policy.document), /Aperture Weave/);
  for (const p of ['README.md','docs/ICONOGRAPHY.md','docs/OFFICIAL_IDENTITY.md']) assert.match(read(p), /FLAT_IDENTITY_STANDARD\.md/);
});

test('visual quality is evidence-based and not averaged across failed dimensions', () => {
  const policy = JSON.parse(read('registry/flat-identity.v1.json'));
  const review = JSON.parse(read(policy.reviewRegistry));
  assert.equal(review.revision, policy.refinementRevision);
  assert.equal(review.minimumApplicableScore, 2);
  assert.equal(review.averagingAllowed, false);
  assert.equal(review.visualAcceptanceIndependent, true);
  assert.equal(review.approvedIdentityReplacementRequiresApplicableApproval, true);
  assert.equal(new Set(review.dimensions.map(d => d.id)).size, 8);
  assert.ok(review.dimensions.every(d => d.evidence));
  assert.match(read(policy.document), /Non-compensatory visual acceptance/);
  assert.ok(read(policy.sourcePreflight).includes('not-reviewed'));
});

test('application icon recognition is mandatory and purpose cannot be waived',()=>{
 const policy=JSON.parse(read('registry/flat-identity.v1.json'));
 const semantics=JSON.parse(read(policy.applicationIconSemantics));
 const review=JSON.parse(read(policy.reviewRegistry));
 assert.equal(policy.applicationIconRecognitionRequired,true);
 assert.equal(semantics.recognitionRequired,true);
 assert.equal(semantics.purposeMayBeNotApplicable,false);
 assert.equal(semantics.abstractOnlyMarksAllowed,false);
 assert.deepEqual(review.requiredApplicableDimensions,['purpose']);
 for(const id of ['notes','tasks','messenger','ai-chatroom'])assert.ok(semantics.motifs[id]);
 assert.match(read(semantics.document),/non-waivable/);
});
