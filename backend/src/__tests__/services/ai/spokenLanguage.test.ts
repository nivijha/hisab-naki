// Tests for spoken language detection in intentService
import { interpretTranscript } from '../../../../src/services/ai/intentService';

describe('Spoken language detection', () => {
  test('detects English transcript', async () => {
    const result = await interpretTranscript('Ravi gave me 1000 rupees.');
    expect(result.spokenLanguage).toBe('EN');
  });

  test('detects Hindi Devanagari transcript', async () => {
    const result = await interpretTranscript('रवि ने 1000 रुपये दिए।');
    expect(result.spokenLanguage).toBe('HI');
  });

  test('detects Roman Hindi transcript', async () => {
    const result = await interpretTranscript('Ravi ne 1000 rupaye diye.');
    expect(result.spokenLanguage).toBe('ROMAN_HI');
  });

  test('detects Hinglish (mixed cues) transcript', async () => {
    const result = await interpretTranscript('Ravi ko 500 rupaye udhaar diye.');
    expect(result.spokenLanguage).toBe('HINGLISH');
  });

  test('detects mixed script transcript', async () => {
    const result = await interpretTranscript('Ravi ने 500 rupees दिया.');
    // Contains both Devanagari and English cues, should be MIXED
    expect(result.spokenLanguage).toBe('MIXED');
  });
});
