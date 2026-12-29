import type { TransactionPreview } from './preview-contract';

export type VoicePhase = 'idle' | 'starting' | 'listening' | 'processing' | 'preview' | 'error';

export type VoiceFlowState = {
  voicePhase: VoicePhase;
  voiceFeedback: string;
  voiceErrorDetail: string;
  voiceTranscript: string;
  voicePreview: TransactionPreview | null;
  previewBusy: boolean;
  previewActionBusy: 'resolve' | 'create' | 'clarify' | 'confirm' | null;
  voicePaymentMethod: '' | 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'OTHER';
};

export function createIdleVoiceFlow(feedback: string): VoiceFlowState {
  return {
    voicePhase: 'idle',
    voiceFeedback: feedback,
    voiceErrorDetail: '',
    voiceTranscript: '',
    voicePreview: null,
    previewBusy: false,
    previewActionBusy: null,
    voicePaymentMethod: '',
  };
}

export function shouldApplyPreviewResponse(args: {
  requestSequence: number;
  activeSequence: number;
  requestContextKey: string;
  activeContextKey: string;
  cancelled: boolean;
}): boolean {
  return !args.cancelled
    && args.requestSequence === args.activeSequence
    && args.requestContextKey === args.activeContextKey;
}

export function shouldApplyPreviewActionResult(args: {
  actionSequence: number;
  activeActionSequence: number;
  requestContextKey: string;
  activeContextKey: string;
  previewId: string;
  activePreviewId: string | null;
  cancelled: boolean;
}): boolean {
  return !args.cancelled
    && args.actionSequence === args.activeActionSequence
    && args.requestContextKey === args.activeContextKey
    && args.previewId === args.activePreviewId;
}

export function canStartVoiceCapture(state: Pick<VoiceFlowState, 'previewBusy' | 'voicePreview'>, recognitionActive: boolean): boolean {
  return !recognitionActive && !state.previewBusy && !state.voicePreview;
}
