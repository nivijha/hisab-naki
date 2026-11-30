import { describe, it } from 'node:test';
import assert from 'node:assert';
import { interpretTranscript, parseSpokenNumber } from '../../../services/ai/intentService.js';

describe('Hindi/Hinglish voice parser corpus', () => {
  it('classifies payments, credits, and ambiguities by grammar', async () => {
    const cases: Array<[string, string]> = [
      ['Ravi ne 1000 rupaye diye.', 'RECORD_PAYMENT'],
      ['Ravi se 1000 rupaye mile.', 'RECORD_PAYMENT'],
      ['Ravi ne udhaar chuka diya.', 'RECORD_PAYMENT'],
      ['Rahul paid 1000 rupees.', 'RECORD_PAYMENT'],
      ['Received 500 from Amit.', 'RECORD_PAYMENT'],
      ['राकेश ने 500 रुपये दिए।', 'RECORD_PAYMENT'],
      ['रवि से हजार रुपये मिले।', 'RECORD_PAYMENT'],
      ['Ravi ko 1000 rupaye udhaar diye.', 'ADD_CREDIT'],
      ['Ravi ko 500 ka samaan udhaar diya.', 'ADD_CREDIT'],
      ['Ravi ke naam 2000 ka udhaar likho.', 'ADD_CREDIT'],
      ['Gave Rahul 500 rupees on credit.', 'ADD_CREDIT'],
      ['राकेश को 1000 रुपये उधार दिए।', 'ADD_CREDIT'],
      ['Ravi ko 1000 rupaye diye.', 'CLARIFICATION_REQUIRED'],
      ['Ravi ko 500 diye.', 'CLARIFICATION_REQUIRED'],
      ['Ravi ko 2000 ka samaan diya.', 'CLARIFICATION_REQUIRED'],
      ['Maine Ravi ko 1000 diye.', 'CLARIFICATION_REQUIRED'],
      ['Ravi ko paise diye.', 'CLARIFICATION_REQUIRED'],
    ];
    for (const [transcript, intent] of cases) {
      const parsed = await interpretTranscript(transcript);
      assert.strictEqual(parsed.intent, intent, transcript);
      assert.strictEqual(parsed.missingFields.includes('transactionType'), intent === 'CLARIFICATION_REQUIRED' ? true : false, transcript);
    }
  });

  it('classifies clear expenses and never read-only requests as writes', async () => {
    const expenseCases = [
      'Shop ka rent 5000 diya.',
      'Electricity bill 1200 pay kiya.',
      'Transport mein 500 kharch hue.',
      'Doodh kharidne mein 300 rupaye lage.',
      'Paid 500 for delivery.',
      'दुकान का किराया 5000 दिया।',
    ];
    for (const transcript of expenseCases) {
      const parsed = await interpretTranscript(transcript);
      assert.strictEqual(parsed.intent, 'ADD_EXPENSE', transcript);
    }

    const readCases: Array<[string, string]> = [
      ['Ravi ka kitna baki hai?', 'GET_BALANCE'],
      ['Ravi ka balance batao.', 'GET_BALANCE'],
      ['Aaj kitna collection hua?', 'GET_TODAY_TRANSACTIONS'],
      ['Aaj ki total sale batao.', 'GET_TODAY_TRANSACTIONS'],
      ['Pichhle mahine ka hisaab dikhao.', 'GET_CUSTOMER_TRANSACTIONS'],
      ["Show Ravi's ledger.", 'GET_CUSTOMER_TRANSACTIONS'],
    ];
    for (const [transcript, intent] of readCases) {
      const parsed = await interpretTranscript(transcript);
      assert.strictEqual(parsed.intent, intent, transcript);
    }
  });

  it('parses explicit Hindi and mixed number expressions', () => {
    const cases: Array<[string, string]> = [
      ['ek sau', '100'],
      ['paanch sau', '500'],
      ['ek hazaar', '1000'],
      ['dedh hazaar', '1500'],
      ['dhai hazaar', '2500'],
      ['saade teen hazaar', '3500'],
      ['do hazaar paanch sau', '2500'],
      ['pachchis sau', '2500'],
      ['ek lakh', '100000'],
      ['sawa lakh', '125000'],
      ['1.5 hazaar', '1500'],
      ['2500 rupaye', '2500'],
      ['२५०० रुपये', '2500'],
    ];
    for (const [spoken, expected] of cases)
      assert.strictEqual(parseSpokenNumber(spoken), expected, spoken);
  });

  it('does not treat expense or ambiguity words as customer names', async () => {
    const expense = await interpretTranscript('Paid 500 for delivery.');
    assert.strictEqual(expense.intent, 'ADD_EXPENSE');
    assert.strictEqual(expense.customerName, undefined);

    const credit = await interpretTranscript('Gave Rahul 500 rupees on credit.');
    assert.strictEqual(credit.intent, 'ADD_CREDIT');
    assert.strictEqual(credit.customerName, 'Rahul');
  });

  it('negative and correction transcripts remain non-confirmable', async () => {
    const cases = [
      'Ravi ne paise nahi diye.',
      'Ravi ko udhaar nahi diya.',
      'Payment abhi nahi mili.',
      'Ravi ne 1000 nahi, 1500 diye.',
      'Pehle 500 bola tha, ab 700 kar do.',
      'Is transaction ko cancel karo.',
      'Ravi ka payment record mat karo.',
      'Nahi, Amit ne diye the.',
    ];
    for (const transcript of cases) {
      const parsed = await interpretTranscript(transcript);
      assert.strictEqual(parsed.intent, 'CLARIFICATION_REQUIRED', transcript);
      assert.strictEqual(parsed.confidence, 0, transcript);
    }
  });

  it('preserves extracted fields for incomplete ambiguous input', async () => {
    const parsed = await interpretTranscript('Ravi ko ek hazaar diye.');
    assert.strictEqual(parsed.intent, 'CLARIFICATION_REQUIRED');
    assert.strictEqual(parsed.customerName, 'Ravi');
    assert.strictEqual(parsed.amount, '1000');
    assert.ok(parsed.missingFields.includes('transactionType'));
  });
});
