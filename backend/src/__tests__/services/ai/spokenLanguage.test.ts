// Tests for spoken language detection in intentService
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { interpretTranscript } from '../../../../src/services/ai/intentService.js';

describe('Spoken language detection', () => {
  it('detects English transcript', async () => {
    const result = await interpretTranscript('Ravi gave me 1000 rupees.');
    assert.strictEqual(result.spokenLanguage, 'EN');
  });

  it('detects Hindi Devanagari transcript', async () => {
    const result = await interpretTranscript('रवि ने 1000 रुपये दिए।');
    assert.strictEqual(result.spokenLanguage, 'HI');
  });

  it('detects Roman Hindi transcript', async () => {
    const result = await interpretTranscript('Ravi ne 1000 rupaye diye.');
    assert.strictEqual(result.spokenLanguage, 'ROMAN_HI');
  });

  it('detects Hinglish (mixed cues) transcript', async () => {
    const result = await interpretTranscript('Ravi ko 500 rupaye udhaar diye.');
    assert.strictEqual(result.spokenLanguage, 'HINGLISH');
  });

  it('detects mixed script transcript', async () => {
    const result = await interpretTranscript('Ravi ने 500 rupees दिया.');
    // Contains both Devanagari and English cues, should be MIXED
    assert.strictEqual(result.spokenLanguage, 'MIXED');
  });
});
