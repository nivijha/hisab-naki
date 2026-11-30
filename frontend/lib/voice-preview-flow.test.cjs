const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

function loadTypeScript(relativePath, dependencies = {}) {
  const filename = path.resolve(__dirname, relativePath);
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  const originalRequire = loaded.require.bind(loaded);
  loaded.require = specifier => dependencies[specifier] ?? originalRequire(specifier);
  loaded._compile(output, filename);
  return loaded.exports;
}

const flow = loadTypeScript('./voice-preview-flow.ts', { './preview-contract': {} });

test('createIdleVoiceFlow clears transcript, preview, clarification/payment state, and returns ready state', () => {
  const state = flow.createIdleVoiceFlow('dashboard.tapToSpeakHint');
  assert.deepEqual(state, {
    voicePhase: 'idle',
    voiceFeedback: 'dashboard.tapToSpeakHint',
    voiceErrorDetail: '',
    voiceTranscript: '',
    voicePreview: null,
    previewBusy: false,
    previewActionBusy: null,
    voicePaymentMethod: '',
  });
});

test('cancel/reset allows starting a new capture immediately', () => {
  const idle = flow.createIdleVoiceFlow('dashboard.tapToSpeakHint');
  assert.equal(flow.canStartVoiceCapture(idle, false), true);
});

test('canStartVoiceCapture blocks when recognition active, preview busy, or preview exists', () => {
  const idle = flow.createIdleVoiceFlow('dashboard.tapToSpeakHint');
  assert.equal(flow.canStartVoiceCapture(idle, true), false);
  assert.equal(flow.canStartVoiceCapture({ ...idle, previewBusy: true }, false), false);
  assert.equal(flow.canStartVoiceCapture({ ...idle, voicePreview: { id: 'p1' } }, false), false);
});

test('delayed preview response cannot restore cancelled/stale state', () => {
  assert.equal(flow.shouldApplyPreviewResponse({
    requestSequence: 1,
    activeSequence: 2,
    requestContextKey: 'b1:1',
    activeContextKey: 'b1:1',
    cancelled: false,
  }), false);
  assert.equal(flow.shouldApplyPreviewResponse({
    requestSequence: 2,
    activeSequence: 2,
    requestContextKey: 'b1:1',
    activeContextKey: 'b1:1',
    cancelled: true,
  }), false);
  assert.equal(flow.shouldApplyPreviewResponse({
    requestSequence: 2,
    activeSequence: 2,
    requestContextKey: 'b1:1',
    activeContextKey: 'b1:2',
    cancelled: false,
  }), false);
});

test('delayed preview action cannot restore cancelled/stale state', () => {
  assert.equal(flow.shouldApplyPreviewActionResult({
    actionSequence: 1,
    activeActionSequence: 2,
    requestContextKey: 'b1:1',
    activeContextKey: 'b1:1',
    previewId: 'p1',
    activePreviewId: 'p1',
    cancelled: false,
  }), false);
  assert.equal(flow.shouldApplyPreviewActionResult({
    actionSequence: 2,
    activeActionSequence: 2,
    requestContextKey: 'b1:1',
    activeContextKey: 'b1:1',
    previewId: 'p1',
    activePreviewId: 'p1',
    cancelled: true,
  }), false);
  assert.equal(flow.shouldApplyPreviewActionResult({
    actionSequence: 2,
    activeActionSequence: 2,
    requestContextKey: 'b1:1',
    activeContextKey: 'b1:1',
    previewId: 'p1',
    activePreviewId: 'p2',
    cancelled: false,
  }), false);
  assert.equal(flow.shouldApplyPreviewActionResult({
    actionSequence: 2,
    activeActionSequence: 2,
    requestContextKey: 'b1:1',
    activeContextKey: 'b1:1',
    previewId: 'p1',
    activePreviewId: 'p1',
    cancelled: false,
  }), true);
});
