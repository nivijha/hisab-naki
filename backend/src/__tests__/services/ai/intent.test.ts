import { describe, it } from 'node:test';
import assert from 'node:assert';
import { interpretTranscript, parseSpokenNumber } from '../../../services/ai/intentService.js';

describe('AI intent service - interpretTranscript', () => {
  it('returns GET_BALANCE with confidence 0 for empty transcript', async () => {
    const result = await interpretTranscript('');
    assert.strictEqual(result.intent, 'GET_BALANCE');
    assert.strictEqual(result.confidence, 0);
    assert.ok(result.missingFields.includes('transcript'));
    assert.ok(result.missingFields.includes('customerName'));
  });

  it('returns ADD_CREDIT for Hindi credit phrase', async () => {
    const result = await interpretTranscript('Raju ko 450 rupaye ka samaan udhaar diya.');
    assert.strictEqual(result.intent, 'ADD_CREDIT');
    assert.strictEqual(result.customerName, 'Raju');
    assert.strictEqual(result.amount, '450');
    assert.strictEqual(result.confidence, 0.9);
  });

  it('does not infer payment direction from a customer-targeted generic give phrase', async () => {
    const result = await interpretTranscript('हेलो राहुल को मैं 450 दिए');
    assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED');
    assert.strictEqual(result.customerName, 'राहुल');
    assert.strictEqual(result.amount, '450');
    assert.strictEqual(result.confidence, 0);
    assert.ok(result.missingFields.includes('transactionType'));
  });

  it('recognizes Hindi add-customer command', async () => {
    const result = await interpretTranscript('नया ग्राहक राहुल जोड़ो');
    assert.strictEqual(result.intent, 'ADD_CUSTOMER');
    assert.strictEqual(result.customerName, 'राहुल');
    assert.strictEqual(result.confidence, 0.9);
    assert.deepStrictEqual(result.missingFields, []);
  });

  it('recognizes Hindi "नाम का नया ग्राहक बनाओ" command', async () => {
    const result = await interpretTranscript('राहुल नाम का नया ग्राहक बनाओ');
    assert.strictEqual(result.intent, 'ADD_CUSTOMER');
    assert.strictEqual(result.customerName, 'राहुल');
  });

  it('recognizes English add-customer command', async () => {
    const result = await interpretTranscript('Add a new customer Rahul');
    assert.strictEqual(result.intent, 'ADD_CUSTOMER');
    assert.strictEqual(result.customerName, 'Rahul');
  });

  it('returns ADD_CREDIT for English credit phrase', async () => {
    const result = await interpretTranscript('Raju owes 200 rupees.');
    assert.strictEqual(result.intent, 'ADD_CREDIT');
    assert.strictEqual(result.customerName, 'Raju');
    assert.strictEqual(result.amount, '200');
  });

  it('classifies payment phrase as RECORD_PAYMENT (not ADD_CREDIT)', async () => {
    const result = await interpretTranscript('Raju ne 200 rupaye de diye.');
    assert.strictEqual(result.intent, 'RECORD_PAYMENT');
    assert.strictEqual(result.customerName, 'Raju');
    assert.strictEqual(result.amount, '200');
    assert.strictEqual(result.confidence, 0.9);
  });

  it('returns GET_BALANCE for balance inquiry in Hinglish', async () => {
    const result = await interpretTranscript('Raju ka kitna udhaar hai?');
    assert.strictEqual(result.intent, 'GET_BALANCE');
    assert.strictEqual(result.customerName, 'Raju');
  });

  it('returns GET_TOTAL_OUTSTANDING for total outstanding query', async () => {
    const result = await interpretTranscript('Total outstanding kitna hai?');
    assert.strictEqual(result.intent, 'GET_TOTAL_OUTSTANDING');
  });

  it('returns GET_TODAY_TRANSACTIONS for today transactions query', async () => {
    const result = await interpretTranscript('Aaj ke transactions dikhao.');
    assert.strictEqual(result.intent, 'GET_TODAY_TRANSACTIONS');
  });

  it('returns GET_CUSTOMER_TRANSACTIONS for customer transactions query', async () => {
    const result = await interpretTranscript('Raju ke transactions dikhao.');
    assert.strictEqual(result.intent, 'GET_CUSTOMER_TRANSACTIONS');
    assert.strictEqual(result.customerName, 'Raju');
  });

  it('extracts amount from rupees-prefixed Hindi text', async () => {
    const result = await interpretTranscript('Raju ko 500 rupaye dene hain.');
    assert.strictEqual(result.amount, '500');
    assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED');
  });

  it('sets missingFields when customerName is missing', async () => {
    const result = await interpretTranscript('500 rupaye udhaar diya.');
    assert.ok(result.missingFields.includes('customerName'));
  });

  it('sets missingFields when amount is missing for write intent', async () => {
    const result = await interpretTranscript('Raju ko udhaar diya.');
    assert.ok(result.missingFields.includes('amount'));
  });

  it('returns confidence 0.9 when amount and customerName present', async () => {
    const result = await interpretTranscript('Raju ko 450 rupaye ka samaan udhaar diya.');
    assert.strictEqual(result.confidence, 0.9);
  });

  it('returns confidence 0 for unknown/ambiguous input', async () => {
    const result = await interpretTranscript('some random text without details');
    assert.strictEqual(result.confidence, 0);
    assert.ok(result.missingFields.includes('customerName'));
  });

  it('returns GET_BALANCE (safe fallback) for unknown input without inventing a financial write', async () => {
    const result = await interpretTranscript('blah blah blah unknown');
    // Safe fallback is a read-only intent, not ADD_CREDIT
    assert.strictEqual(result.intent, 'GET_BALANCE');
    assert.strictEqual(result.confidence, 0);
    assert.ok(result.missingFields.includes('intent'));
  });

  it('defaults to safe fallback for ambiguous input with no clear intent', async () => {
    const result = await interpretTranscript('maybe something');
    assert.strictEqual(result.intent, 'GET_BALANCE');
    assert.strictEqual(result.confidence, 0);
    assert.ok(result.missingFields.includes('intent'));
  });

  it('does not classify amount-only sentence as balance lookup', async () => {
    const result = await interpretTranscript('450');
    assert.strictEqual(result.confidence, 0);
    assert.ok(result.missingFields.includes('intent'));
    assert.ok(result.missingFields.includes('customerName'));
  });

  it('description defaults to Ledger update when cleaning removes all meaningful text', async () => {
    const result = await interpretTranscript('Raju ko 450 rupaye.');
    assert.strictEqual(result.description, 'Ledger update');
  });

  it('credit vs payment overlap: "de diya" maps to RECORD_PAYMENT not ADD_CREDIT', async () => {
    const result = await interpretTranscript('Raju ne 300 de diya.');
    assert.strictEqual(result.intent, 'RECORD_PAYMENT');
    assert.strictEqual(result.amount, '300');
  });

  it('credit vs payment overlap: "diye" alone stays ambiguous', async () => {
    const result = await interpretTranscript('Raju ko 500 diye');
    assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED');
    assert.strictEqual(result.amount, '500');
  });

  it('balance query with "udhaar" is not classified as credit', async () => {
    const result = await interpretTranscript('Raju ka kitna baki hai?');
    assert.strictEqual(result.intent, 'GET_BALANCE');
    assert.strictEqual(result.confidence, 0.9);
  });

  it('ADD_CREDIT for "lene hain" (need to take from customer)', async () => {
    const result = await interpretTranscript('Raju se 500 lene hain.');
    assert.strictEqual(result.intent, 'ADD_CREDIT');
    assert.strictEqual(result.customerName, 'Raju');
    assert.strictEqual(result.amount, '500');
  });

  // Customer-name extraction: name at end of sentence
  it('extracts customer name when name appears at end ("Add 500 credit for Raju")', async () => {
    const result = await interpretTranscript('Add 500 credit for Raju.');
    assert.strictEqual(result.intent, 'ADD_CREDIT');
    assert.strictEqual(result.customerName, 'Raju');
    assert.strictEqual(result.amount, '500');
  });

  // Customer-name extraction: multi-word name
  it('keeps multi-word ko payment ambiguous', async () => {
    const result = await interpretTranscript('Raju Sharma ko 500 diye.');
    assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED');
    assert.strictEqual(result.customerName, 'Raju Sharma');
    assert.strictEqual(result.amount, '500');
  });

  // Amount extraction: numeric with comma
  it('extracts numeric amount with comma separator', async () => {
    const result = await interpretTranscript('Raju ko 1,500 rupaye diye.');
    assert.strictEqual(result.amount, '1500');
  });

  // Amount extraction: currency-prefixed (₹)
  it('extracts rupee-symbol-prefixed amount', async () => {
    const result = await interpretTranscript('Raju ko ₹500 diye.');
    assert.strictEqual(result.amount, '500');
  });

  // Amount extraction: currency-prefixed (Rs.)
  it('extracts Rs.-prefixed amount', async () => {
    const result = await interpretTranscript('Raju ko Rs. 500 diye.');
    assert.strictEqual(result.amount, '500');
  });

  // Amount extraction: currency-suffixed
  it('extracts rupees-suffixed amount', async () => {
    const result = await interpretTranscript('Raju ko 500 rupees diye.');
    assert.strictEqual(result.amount, '500');
  });

  // Amount extraction: Hindi spoken number "panch sau" (500)
  it('extracts Hindi spoken number "panch sau"', async () => {
    const result = await interpretTranscript('Raju ko panch sau rupaye diye.');
    assert.strictEqual(result.amount, '500');
  });

  // Amount extraction: Hinglish spoken number "do hazar" (2000)
  it('extracts Hinglish spoken number "do hazar"', async () => {
    const result = await interpretTranscript('Raju ko do hazar rupaye diye.');
    assert.strictEqual(result.amount, '2000');
  });

  // Description cleanup: no leftover numbers/punctuation
  it('description does not contain leftover numbers or punctuation', async () => {
    const result = await interpretTranscript('Raju ko 450 rupaye.');
    assert.strictEqual(result.description, 'Ledger update');
  });

  // Description cleanup: leftover text after removing name/amount/currency
  // "samaan" (goods/items) is a transaction-related word that gets removed,
  // leaving nothing meaningful → default description
  it('description defaults to Ledger update when all text is transaction-related', async () => {
    const result = await interpretTranscript('Raju ko 450 rupaye ka samaan udhaar diya.');
    assert.strictEqual(result.description, 'Ledger update');
  });

  // Confidence: unknown/fallback intent is 0
  it('unknown input has confidence 0', async () => {
    const result = await interpretTranscript('blah blah blah unknown');
    assert.strictEqual(result.confidence, 0);
  });

  // Confidence: read intent without amount is not penalized
  it('read intent (GET_TOTAL_OUTSTANDING) has high confidence without amount', async () => {
    const result = await interpretTranscript('Total outstanding kitna hai?');
    assert.strictEqual(result.intent, 'GET_TOTAL_OUTSTANDING');
    assert.strictEqual(result.confidence, 0.9);
    assert.ok(!result.missingFields.includes('amount'));
  });

  it('ambiguous write without a customer keeps amount but requires clarification', async () => {
    const result = await interpretTranscript('500 rupaye diye.');
    assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED');
    assert.ok(!result.customerName);
    assert.strictEqual(result.amount, '500');
    assert.strictEqual(result.confidence, 0);
    assert.ok(result.missingFields.includes('customerName'));
    assert.ok(result.missingFields.includes('transactionType'));
  });

  // Confidence: all values are between 0 and 1
  it('confidence is always between 0 and 1', async () => {
    const inputs = [
      '',
      'Raju ko 450 rupaye ka samaan udhaar diya.',
      'Raju ne 200 rupaye de diye.',
      'Raju ka kitna udhaar hai?',
      'Total outstanding kitna hai?',
      'Aaj ke transactions dikhao.',
      'Raju ke transactions dikhao.',
      'some random text without details',
      '500 rupaye diye.',
      'Raju ko udhaar diya.',
    ];
    for (const input of inputs) {
      const result = await interpretTranscript(input);
      assert.ok(result.confidence >= 0 && result.confidence <= 1,
        `Confidence ${result.confidence} out of range for input: ${input}`);
    }
  });

  it('classifies direction-aware payment phrases and keeps generic give phrases ambiguous', async () => {
    const cases: Array<[string, string]> = [
      ['Ravi ne 1000 rupaye diye', 'RECORD_PAYMENT'],
      ['Ravi ko 1000 rupaye diye', 'CLARIFICATION_REQUIRED'],
      ['Ravi ko 1000 rupaye udhaar diye', 'ADD_CREDIT'],
      ['Ravi se 1000 rupaye mile', 'RECORD_PAYMENT'],
      ['Ravi ne 1000 rupaye wapas kiye', 'RECORD_PAYMENT'],
      ['Ravi ne 500 rupaye jama kiye', 'RECORD_PAYMENT'],
      ['Ravi paid 1000 rupees', 'RECORD_PAYMENT'],
      ['Received 1000 rupees from Ravi', 'RECORD_PAYMENT'],
      ['Ravi ko 500 diye', 'CLARIFICATION_REQUIRED'],
      ['Ravi ko 2000 ka samaan diya', 'CLARIFICATION_REQUIRED'],
      ['Ravi ke liye 1000 kharch kiye', 'CLARIFICATION_REQUIRED'],
      ['रवि ने 2000 का आटा लिया', 'CLARIFICATION_REQUIRED'],
      ['Ravi ko 500 ka samaan udhaar diya', 'ADD_CREDIT'],
      ['Ravi ke naam 2000 ka udhaar likho', 'ADD_CREDIT'],
      ['Gave Ravi 1000 rupees on credit', 'ADD_CREDIT'],
      ['Ravi ko 1500 ka maal udhaar diya', 'ADD_CREDIT'],
      ['Shop ka rent 5000 diya', 'ADD_EXPENSE'],
      ['Electricity bill 1200 pay kiya', 'ADD_EXPENSE'],
      ['Spent 500 on transport', 'ADD_EXPENSE'],
    ];

    for (const [transcript, expected] of cases) {
      const result = await interpretTranscript(transcript);
      assert.strictEqual(result.intent, expected, transcript);
    }
  });

  it('keeps read-only questions separate from financial writes', async () => {
    const cases = [
      'Ravi ka kitna baki hai?',
      'Ravi ka balance batao',
      'Ravi ne ab tak kitna diya?',
      'How much does Ravi owe?',
      "Show Ravi's ledger",
    ];
    for (const transcript of cases) {
      const result = await interpretTranscript(transcript);
      assert.ok(
        ['GET_BALANCE', 'GET_CUSTOMER_TRANSACTIONS'].includes(result.intent),
        `${transcript} should be read-only`
      );
    }
    const ambiguous = await interpretTranscript('Ravi ko 1000 rupaye diye');
    assert.strictEqual(ambiguous.intent, 'CLARIFICATION_REQUIRED');
    assert.notStrictEqual(ambiguous.intent, 'GET_BALANCE');
  });

  it('preserves customer, exact amount and original transcript for clarification cases', async () => {
    const result = await interpretTranscript('रवि ने 2000 का आटा लिया');
    assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED');
    assert.strictEqual(result.customerName, 'रवि');
    assert.strictEqual(result.amount, '2000');
    assert.strictEqual(result.originalTranscript, 'रवि ने 2000 का आटा लिया');
    assert.ok(result.description);
    assert.ok(result.missingFields.includes('transactionType'));
  });

  it('keeps supplier payment cues ambiguous instead of classifying them as expenses', async () => {
    const result = await interpretTranscript('Ravi ko 500 rupaye diye, payment to supplier');
    assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED');
    assert.strictEqual(result.customerName, 'Ravi');
    assert.strictEqual(result.amount, '500');
    assert.ok(result.description?.toLowerCase().includes('supplier'));
    assert.strictEqual(result.spokenLanguage, 'HINGLISH');
    assert.ok(result.missingFields.includes('transactionType'));
  });

  it('interprets transactions without external AI credentials', async () => {
    const previousGeminiKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const result = await interpretTranscript('Raju ko 450 rupaye ka samaan udhaar diya.');
      assert.strictEqual(result.intent, 'ADD_CREDIT');
      assert.strictEqual(result.customerName, 'Raju');
      assert.strictEqual(result.amount, '450');
    } finally {
      if (previousGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = previousGeminiKey;
    }
  });

  it('extracts names and amounts independently of the resolved transaction type', async () => {
    const cases: Array<[string, string, string]> = [
      ['Ravi ne 1000 rupaye diye', 'Ravi', '1000'],
      ['Ravi se 1000 rupaye mile', 'Ravi', '1000'],
      ['Received 1000 rupees from Ravi', 'Ravi', '1000'],
      ['Gave Ravi 1000 rupees on credit', 'Ravi', '1000'],
      ['रवि ने 2000 का आटा लिया', 'रवि', '2000'],
      ['Raju Sharma ko 500 diye', 'Raju Sharma', '500'],
    ];
    for (const [transcript, name, amount] of cases) {
      const result = await interpretTranscript(transcript);
      assert.strictEqual(result.customerName, name, transcript);
      assert.strictEqual(result.amount, amount, transcript);
    }

    const missingAmount = await interpretTranscript('Ravi ko paise diye');
    assert.strictEqual(missingAmount.customerName, 'Ravi');
    assert.strictEqual(missingAmount.amount, undefined);
    assert.ok(missingAmount.missingFields.includes('amount'));
  });

  it('extracts numeric, decimal and spoken amounts without floating point arithmetic', async () => {
    assert.strictEqual(parseSpokenNumber('0'), '0');
    assert.strictEqual(parseSpokenNumber('0.25'), '0.25');
    assert.strictEqual(parseSpokenNumber('1,500'), '1500');
    assert.strictEqual(parseSpokenNumber('panch sau'), '500');
    assert.strictEqual(parseSpokenNumber('one thousand'), '1000');
    assert.strictEqual(parseSpokenNumber('एक हजार'), '1000');

    const decimal = await interpretTranscript('Ravi ko 0.10 rupaye diye');
    assert.strictEqual(decimal.amount, '0.10');
    const zero = await interpretTranscript('Ravi ko 0 rupaye diye');
    assert.strictEqual(zero.intent, 'CLARIFICATION_REQUIRED');
    assert.strictEqual(zero.amount, '0');
  });

  it('does not guess on negated or contradictory transaction phrases', async () => {
    for (const transcript of [
      'Ravi ne 1000 rupaye nahi diye',
      'Ravi ne 1000 rupaye diye udhaar',
    ]) {
      const result = await interpretTranscript(transcript);
      assert.strictEqual(result.intent, 'CLARIFICATION_REQUIRED', transcript);
      assert.strictEqual(result.confidence, 0);
      assert.ok(result.missingFields.includes('transactionType'));
    }
  });
});
