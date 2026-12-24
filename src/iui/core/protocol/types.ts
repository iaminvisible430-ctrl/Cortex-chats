import type { IUIDesignSpec } from '../../design/designSystem';

export type { IUIDesignSpec };

export type ResponseProtocolId = 'r/md.e:t' | 'r/md.e:c' | 'r/md.e:ui' | 'r/md.e:m';

export type IUIImageSource = 'web' | 'upload' | 'generated';

export type IUIImageFit = 'contain' | 'cover' | 'fill';

export type IUIImageAlign = 'left' | 'center' | 'right';

export type IUIImageRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

export type IUIActionType =
  | 'setState'
  | 'toggleState'
  | 'increment'
  | 'decrement'
  | 'resetState'
  | 'appendItem'
  | 'removeItem'
  | 'compute'
  | 'copyText'
  | 'submitForm'
  | 'sendPrompt';

export interface IUIAction {
  type: IUIActionType;
  target?: string;
  value?: any;
  expression?: string;
  step?: number;
  message?: string;
  prompt?: string;
}

export interface IUIComponentNode {
  id?: string;
  component: string;
  version?: string;
  props?: Record<string, any>;
  design?: IUIDesignSpec;
  children?: Array<IUIComponentNode | string>;
  state?: Record<string, any>;
  events?: Record<string, IUIAction | IUIAction[]>;
  accessibility?: {
    label?: string;
    role?: string;
    description?: string;
  };
  permissions?: string[];
  visibleWhen?: string;
}

export interface IUIImageProps {
  src?: string;
  query?: string;
  source?: IUIImageSource;
  alt?: string;
  width?: string | number;
  height?: string | number;
  aspectRatio?: string;
  fit?: IUIImageFit;
  position?: string;
  crop?: { x?: number; y?: number; zoom?: number };
  radius?: IUIImageRadius;
  alignment?: IUIImageAlign;
  attribution?: string;
  caption?: string;
  adjustable?: boolean;
}

export interface IUISegmentMarkdown {
  type: 'markdown';
  content: string;
}

export interface IUISegmentCode {
  type: 'code';
  language?: string;
  title?: string;
  content: string;
}

export interface IUISegmentUI {
  type: 'ui';
  id?: string;
  component: string;
  props?: Record<string, any>;
  design?: IUIDesignSpec;
  children?: Array<IUIComponentNode | string>;
  state?: Record<string, any>;
  events?: Record<string, IUIAction | IUIAction[]>;
  accessibility?: IUIComponentNode['accessibility'];
  permissions?: string[];
}

export interface IUISegmentImage {
  type: 'image';
  id?: string;
  props: IUIImageProps;
}

export type IUISegment =
  | IUISegmentMarkdown
  | IUISegmentCode
  | IUISegmentUI
  | IUISegmentImage;

export interface IUIEnvelope {
  protocol: ResponseProtocolId;
  version: string;
  response_id?: string;
  title?: string;
  design?: IUIDesignSpec;
  state?: Record<string, any>;
  segments?: IUISegment[];
  component?: string;
  props?: Record<string, any>;
  children?: Array<IUIComponentNode | string>;
  events?: Record<string, IUIAction | IUIAction[]>;
  accessibility?: IUIComponentNode['accessibility'];
}

export interface IUIValidationIssue {
  path: string;
  reason: string;
}

export interface CompiledIUINode {
  id: string;
  component: string;
  version: string;
  props: Record<string, any>;
  design?: IUIDesignSpec;
  children: Array<CompiledIUINode | string>;
  initialState: Record<string, any>;
  events: Record<string, IUIAction[]>;
  accessibility?: IUIComponentNode['accessibility'];
  visibleWhen?: string;
  valid: boolean;
  error?: string;
}

export interface ParsedMessageChunk {
  kind: 'markdown' | 'ui-envelope' | 'ui-pending';
  key: string;
  content?: string;
  pendingLabel?: string;
  envelope?: IUIEnvelope;
  compiledSegments?: CompiledSegment[];
  issues?: IUIValidationIssue[];
}

export type CompiledSegment =
  | { kind: 'markdown'; id: string; content: string }
  | { kind: 'code'; id: string; language: string; title?: string; content: string }
  | { kind: 'image'; id: string; props: IUIImageProps }
  | {
      kind: 'ui';
      id: string;
      node: CompiledIUINode;
      initialState: Record<string, any>;
      design?: IUIDesignSpec;
    }
  | { kind: 'error'; id: string; message: string };
