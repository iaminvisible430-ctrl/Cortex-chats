import { classifyUserIntent, IntentClassification } from '../intent/intentEngine';
import { ResponseProtocolId } from '../protocol/types';

export interface ProtocolMetadata {
  protocol: ResponseProtocolId;
  version: '1.0';
  response_id: string;
}

export function selectResponseOutput(
  prompt: string,
  responseId?: string
): { metadata: ProtocolMetadata; intent: IntentClassification } {
  const intent = classifyUserIntent(prompt);
  const metadata: ProtocolMetadata = {
    protocol: intent.protocol,
    version: '1.0',
    response_id: responseId || `resp_${Date.now()}`,
  };
  return { metadata, intent };
}

export function isValidProtocolId(value: unknown): value is ResponseProtocolId {
  return (
    value === 'r/md.e:t' ||
    value === 'r/md.e:c' ||
    value === 'r/md.e:ui' ||
    value === 'r/md.e:m'
  );
}
