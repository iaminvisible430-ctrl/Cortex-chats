import {
  IUIAction,
  IUIActionType,
  IUIComponentNode,
  IUIEnvelope,
  IUIImageProps,
  IUISegment,
  IUIValidationIssue,
} from '../../core/protocol/types';
import { isValidProtocolId } from '../../core/selector/outputSelector';
import {
  clampString,
  IUI_LIMITS,
  isPlainObject,
  sanitizeAspectRatio,
  sanitizeCssDimension,
  sanitizeImageUrl,
  sanitizeStateKey,
} from '../../security/securityBoundary';
import { sanitizeDesignSpec } from '../../design/designSystem';

export const REGISTERED_COMPONENT_NAMES = new Set<string>([
  // Layout
  'Box',
  'Row',
  'Column',
  'Grid',
  'Stack',
  // Text
  'Text',
  'Title',
  'Caption',
  'Label',
  // Actions
  'Button',
  'Pressable',
  'ActionBar',
  // Inputs
  'Input',
  'Textarea',
  'Select',
  'Checkbox',
  'Slider',
  // Selection
  'RadioGroup',
  'SegmentedControl',
  // Containers
  'Card',
  'Divider',
  'Popover',
  'Accordion',
  // Data
  'Table',
  'List',
  'Chart',
  'Stat',
  // Interactive Learning, Editorial & Flow
  'Quiz',
  'Flashcard',
  'Steps',
  'Timeline',
  'Hero',
  'Quote',
  'Comparison',
  'VersusCards',
  'MetricBars',
  'ProfileCard',
  'InteractiveTimeline',
  'JourneyList',
  'VerdictCard',
  'RouteMap',
  'MediaList',
  'PromptBuilder',
  'StatGroup',
  'SplitBar',
  'Diagram',
  // Media
  'Image',
  'ImageGroup',
  'Gallery',
  'Carousel',
  'OrgLogo',
  'ColorSwatches',
  'ColorEngine',
  'JsArt',
  'Explorer3D',
  'KeyValue',
  'Video',
  // Feedback
  'Badge',
  'Progress',
  'Alert',
  // Navigation
  'Tabs',
  'Breadcrumb',
  // Utility
  'Calculator',
  'Timer',
  'Counter',
  // Math
  'Formula',
  'Equation',
]);

const COMPONENT_ALIASES: Record<string, string> = {
  box: 'Box',
  row: 'Row',
  column: 'Column',
  col: 'Column',
  grid: 'Grid',
  stack: 'Stack',
  text: 'Text',
  paragraph: 'Text',
  title: 'Title',
  heading: 'Title',
  caption: 'Caption',
  label: 'Label',
  button: 'Button',
  btn: 'Button',
  pressable: 'Pressable',
  actionbar: 'ActionBar',
  'action-bar': 'ActionBar',
  actions: 'ActionBar',
  chips: 'ActionBar',
  input: 'Input',
  textfield: 'Input',
  textarea: 'Textarea',
  select: 'Select',
  dropdown: 'Select',
  checkbox: 'Checkbox',
  toggle: 'Checkbox',
  slider: 'Slider',
  range: 'Slider',
  radiogroup: 'RadioGroup',
  'radio-group': 'RadioGroup',
  radio_group: 'RadioGroup',
  segmentedcontrol: 'SegmentedControl',
  'segmented-control': 'SegmentedControl',
  segmented_control: 'SegmentedControl',
  card: 'Card',
  panel: 'Card',
  stat: 'Stat',
  metric: 'Stat',
  kpi: 'Stat',
  divider: 'Divider',
  separator: 'Divider',
  popover: 'Popover',
  accordion: 'Accordion',
  faq: 'Accordion',
  collapsible: 'Accordion',
  table: 'Table',
  list: 'List',
  checklist: 'List',
  chart: 'Chart',
  graph: 'Chart',
  quiz: 'Quiz',
  trivia: 'Quiz',
  flashcard: 'Flashcard',
  flashcards: 'Flashcard',
  steps: 'Steps',
  stepper: 'Steps',
  timeline: 'Timeline',
  roadmap: 'Timeline',
  interactivetimeline: 'InteractiveTimeline',
  'interactive-timeline': 'InteractiveTimeline',
  careertimeline: 'InteractiveTimeline',
  'career-timeline': 'InteractiveTimeline',
  eratimeline: 'InteractiveTimeline',
  'era-timeline': 'InteractiveTimeline',
  periodtimeline: 'InteractiveTimeline',
  hero: 'Hero',
  banner: 'Hero',
  header: 'Hero',
  quote: 'Quote',
  blockquote: 'Quote',
  calloutquote: 'Quote',
  comparison: 'Comparison',
  compare: 'Comparison',
  versus: 'VersusCards',
  vs: 'VersusCards',
  versuscards: 'VersusCards',
  'versus-cards': 'VersusCards',
  comparisoncards: 'VersusCards',
  'comparison-cards': 'VersusCards',
  playercards: 'VersusCards',
  'player-cards': 'VersusCards',
  trophycabinet: 'VersusCards',
  'trophy-cabinet': 'VersusCards',
  trophies: 'VersusCards',
  headtohead: 'VersusCards',
  h2h: 'VersusCards',
  metricbars: 'MetricBars',
  'metric-bars': 'MetricBars',
  comparebars: 'MetricBars',
  'compare-bars': 'MetricBars',
  barcomparison: 'MetricBars',
  'bar-comparison': 'MetricBars',
  statbars: 'MetricBars',
  'stat-bars': 'MetricBars',
  progresscomparison: 'MetricBars',
  profilecard: 'ProfileCard',
  'profile-card': 'ProfileCard',
  profilecards: 'ProfileCard',
  mediasplit: 'ProfileCard',
  'media-split': 'ProfileCard',
  playingstyles: 'ProfileCard',
  'playing-styles': 'ProfileCard',
  journeylist: 'JourneyList',
  'journey-list': 'JourneyList',
  careerjourney: 'JourneyList',
  'career-journey': 'JourneyList',
  clubs: 'JourneyList',
  clubhistory: 'JourneyList',
  verdict: 'VerdictCard',
  verdictcard: 'VerdictCard',
  'verdict-card': 'VerdictCard',
  summarycard: 'VerdictCard',
  'summary-card': 'VerdictCard',
  proscons: 'VerdictCard',
  routemap: 'RouteMap',
  'route-map': 'RouteMap',
  map: 'RouteMap',
  maps: 'RouteMap',
  interactivemap: 'RouteMap',
  'interactive-map': 'RouteMap',
  mapview: 'RouteMap',
  medialist: 'MediaList',
  'media-list': 'MediaList',
  itinerary: 'MediaList',
  itinerarylist: 'MediaList',
  'itinerary-list': 'MediaList',
  placelist: 'MediaList',
  'place-list': 'MediaList',
  sideimage: 'MediaList',
  sidemedia: 'MediaList',
  stops: 'MediaList',
  promptbuilder: 'PromptBuilder',
  'prompt-builder': 'PromptBuilder',
  preferenceform: 'PromptBuilder',
  'preference-form': 'PromptBuilder',
  preferences: 'PromptBuilder',
  customprompt: 'PromptBuilder',
  'custom-prompt': 'PromptBuilder',
  tripcustomizer: 'PromptBuilder',
  customize: 'PromptBuilder',
  questionnaire: 'PromptBuilder',
  form: 'PromptBuilder',
  statgroup: 'StatGroup',
  'stat-group': 'StatGroup',
  ataglance: 'StatGroup',
  'at-a-glance': 'StatGroup',
  kpirow: 'StatGroup',
  splitbar: 'SplitBar',
  'split-bar': 'SplitBar',
  breakdownbar: 'SplitBar',
  proportionalbar: 'SplitBar',
  ratiobar: 'SplitBar',
  'ratio-bar': 'SplitBar',
  diagram: 'Diagram',
  mermaid: 'Diagram',
  flowchart: 'Diagram',
  svg: 'Diagram',
  image: 'Image',
  img: 'Image',
  imagegroup: 'ImageGroup',
  'image-group': 'ImageGroup',
  gallery: 'Gallery',
  photos: 'Gallery',
  collage: 'Gallery',
  imagegrid: 'Gallery',
  'image-grid': 'Gallery',
  photogrid: 'Gallery',
  'photo-grid': 'Gallery',
  images: 'Gallery',
  carousel: 'Carousel',
  imagecarousel: 'Carousel',
  'image-carousel': 'Carousel',
  slideshow: 'Carousel',
  photocarousel: 'Carousel',
  'photo-carousel': 'Carousel',
  orglogo: 'OrgLogo',
  'org-logo': 'OrgLogo',
  orglogos: 'OrgLogo',
  brandlogo: 'OrgLogo',
  'brand-logo': 'OrgLogo',
  organizationlogo: 'OrgLogo',
  logo: 'OrgLogo',
  logos: 'OrgLogo',
  logostrip: 'OrgLogo',
  'logo-strip': 'OrgLogo',
  colorswatches: 'ColorSwatches',
  'color-swatches': 'ColorSwatches',
  swatch: 'ColorSwatches',
  swatches: 'ColorSwatches',
  colorgrid: 'ColorSwatches',
  'color-grid': 'ColorSwatches',
  colorcards: 'ColorSwatches',
  'color-cards': 'ColorSwatches',
  colors: 'ColorSwatches',
  palette: 'ColorSwatches',
  colorpalette: 'ColorSwatches',
  'color-palette': 'ColorSwatches',
  colorengine: 'ColorEngine',
  'color-engine': 'ColorEngine',
  gradientbuilder: 'ColorEngine',
  'gradient-builder': 'ColorEngine',
  gradient: 'ColorEngine',
  colorpicker: 'ColorEngine',
  'color-picker': 'ColorEngine',
  jsart: 'JsArt',
  'js-art': 'JsArt',
  canvasart: 'JsArt',
  'canvas-art': 'JsArt',
  generativecanvas: 'JsArt',
  'generative-canvas': 'JsArt',
  animationart: 'JsArt',
  'animation-art': 'JsArt',
  explorer3d: 'Explorer3D',
  'explorer-3d': 'Explorer3D',
  interactiveexplorer: 'Explorer3D',
  'interactive-explorer': 'Explorer3D',
  solarsystem: 'Explorer3D',
  'solar-system': 'Explorer3D',
  solarsystemexplorer: 'Explorer3D',
  'solar-system-explorer': 'Explorer3D',
  planetexplorer: 'Explorer3D',
  'planet-explorer': 'Explorer3D',
  orbit3d: 'Explorer3D',
  'orbit-3d': 'Explorer3D',
  '3dexplorer': 'Explorer3D',
  keyvalue: 'KeyValue',
  'key-value': 'KeyValue',
  facts: 'KeyValue',
  factlist: 'KeyValue',
  'fact-list': 'KeyValue',
  bio: 'KeyValue',
  specs: 'KeyValue',
  specifications: 'KeyValue',
  outline: 'KeyValue',
  profile: 'KeyValue',
  details: 'KeyValue',
  kv: 'KeyValue',
  attributes: 'KeyValue',
  video: 'Video',
  badge: 'Badge',
  tag: 'Badge',
  progress: 'Progress',
  progressbar: 'Progress',
  alert: 'Alert',
  callout: 'Alert',
  tabs: 'Tabs',
  breadcrumb: 'Breadcrumb',
  calculator: 'Calculator',
  calc: 'Calculator',
  timer: 'Timer',
  stopwatch: 'Timer',
  counter: 'Counter',
  formula: 'Formula',
  equation: 'Equation',
};

export function resolveComponentName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (REGISTERED_COMPONENT_NAMES.has(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  if (COMPONENT_ALIASES[lower]) return COMPONENT_ALIASES[lower];
  const compact = lower.replace(/[\s_-]+/g, '');
  return COMPONENT_ALIASES[compact] || null;
}

const VALID_ACTION_TYPES = new Set<IUIActionType>([
  'setState',
  'toggleState',
  'increment',
  'decrement',
  'resetState',
  'appendItem',
  'removeItem',
  'compute',
  'copyText',
  'submitForm',
  'sendPrompt',
]);

function normalizeActionType(raw: unknown): IUIActionType | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (VALID_ACTION_TYPES.has(trimmed as IUIActionType)) return trimmed as IUIActionType;
  const lower = trimmed.toLowerCase();
  const aliasMap: Record<string, IUIActionType> = {
    set: 'setState',
    setstate: 'setState',
    update: 'setState',
    toggle: 'toggleState',
    togglestate: 'toggleState',
    inc: 'increment',
    increment: 'increment',
    add: 'increment',
    dec: 'decrement',
    decrement: 'decrement',
    sub: 'decrement',
    reset: 'resetState',
    resetstate: 'resetState',
    clear: 'resetState',
    append: 'appendItem',
    push: 'appendItem',
    remove: 'removeItem',
    compute: 'compute',
    calc: 'compute',
    copy: 'copyText',
    copytext: 'copyText',
    submit: 'submitForm',
    submitform: 'submitForm',
    ask: 'sendPrompt',
    prompt: 'sendPrompt',
    send: 'sendPrompt',
    sendprompt: 'sendPrompt',
    followup: 'sendPrompt',
  };
  return aliasMap[lower] || null;
}

/**
 * Accepts both structured action objects AND concise string shorthands so
 * interactive buttons reliably respond instead of silently dropping clicks.
 */
export function validateAction(raw: unknown): IUIAction | null {
  // String shorthand support: "toggle:open", "setState:tab=b", "increment:count", "reset", "ask:Explain more"
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (!s) return null;
    if (s.toLowerCase() === 'reset') return { type: 'resetState' };
    const colonIdx = s.indexOf(':');
    if (colonIdx !== -1) {
      const head = s.slice(0, colonIdx).trim();
      const body = s.slice(colonIdx + 1).trim();
      const type = normalizeActionType(head);
      if (!type) return null;
      if (type === 'sendPrompt') {
        return { type, prompt: clampString(body, 400) };
      }
      if (type === 'copyText') {
        return { type, value: clampString(body, 4000) };
      }
      if (type === 'setState' && body.includes('=')) {
        const eq = body.indexOf('=');
        const k = sanitizeStateKey(body.slice(0, eq).trim());
        const vRaw = body.slice(eq + 1).trim();
        if (!k) return null;
        const parsedVal =
          vRaw === 'true'
            ? true
            : vRaw === 'false'
            ? false
            : vRaw !== '' && Number.isFinite(Number(vRaw))
            ? Number(vRaw)
            : vRaw.replace(/^['"]|['"]$/g, '');
        return { type, target: k, value: parsedVal };
      }
      const key = sanitizeStateKey(body);
      return key ? { type, target: key } : { type };
    }
    return null;
  }

  if (!isPlainObject(raw)) return null;
  const type = normalizeActionType(raw.type ?? raw.action);
  if (!type) return null;

  const rawTarget = raw.target ?? raw.key ?? raw.field ?? raw.name;
  const target = typeof rawTarget === 'string' ? sanitizeStateKey(rawTarget) || undefined : undefined;
  const action: IUIAction = { type };
  if (target) action.target = target;
  if (raw.value !== undefined && typeof raw.value !== 'function') {
    const maxLen = type === 'copyText' ? 4000 : 500;
    action.value = typeof raw.value === 'string' ? clampString(raw.value, maxLen) : raw.value;
  }
  if (typeof raw.expression === 'string') {
    action.expression = clampString(raw.expression, 2000);
  }
  if (typeof raw.step === 'number' && Number.isFinite(raw.step)) {
    action.step = raw.step;
  }
  if (typeof raw.message === 'string') {
    action.message = clampString(raw.message, 300);
  }
  if (typeof raw.prompt === 'string') {
    action.prompt = clampString(raw.prompt, 400);
  } else if (type === 'sendPrompt' && typeof raw.value === 'string') {
    action.prompt = clampString(raw.value, 400);
  }
  return action;
}

export function validateImageProps(raw: unknown): IUIImageProps | null {
  if (!isPlainObject(raw)) return null;
  const safeSrc = sanitizeImageUrl(raw.src);
  const query = typeof raw.query === 'string' ? clampString(raw.query, 180).trim() : '';
  if (!safeSrc && !query) return null;

  const fit = raw.fit === 'contain' || raw.fit === 'cover' || raw.fit === 'fill' ? raw.fit : 'cover';
  const alignment =
    raw.alignment === 'left' || raw.alignment === 'center' || raw.alignment === 'right'
      ? raw.alignment
      : 'left';
  const radiusOptions = ['none', 'sm', 'md', 'lg', 'xl', 'full'] as const;
  const radius = radiusOptions.includes(raw.radius) ? raw.radius : 'lg';
  const source =
    raw.source === 'web' || raw.source === 'upload' || raw.source === 'generated'
      ? raw.source
      : safeSrc && safeSrc.startsWith('data:image/')
      ? 'generated'
      : 'web';

  return {
    src: safeSrc || undefined,
    query: query || undefined,
    source,
    alt: clampString(raw.alt || query || 'Inline image', 300),
    width: sanitizeCssDimension(raw.width),
    height: sanitizeCssDimension(raw.height),
    aspectRatio: sanitizeAspectRatio(raw.aspectRatio),
    fit,
    position: typeof raw.position === 'string' ? clampString(raw.position, 40) : 'center',
    crop: isPlainObject(raw.crop)
      ? {
          x: typeof raw.crop.x === 'number' ? Math.max(0, Math.min(100, raw.crop.x)) : 50,
          y: typeof raw.crop.y === 'number' ? Math.max(0, Math.min(100, raw.crop.y)) : 50,
          zoom: typeof raw.crop.zoom === 'number' ? Math.max(1, Math.min(3, raw.crop.zoom)) : 1,
        }
      : undefined,
    radius,
    alignment,
    attribution: typeof raw.attribution === 'string' ? clampString(raw.attribution, 200) : undefined,
    caption: typeof raw.caption === 'string' ? clampString(raw.caption, 300) : undefined,
    adjustable: raw.adjustable !== false,
  };
}

export function sanitizeStateObject(raw: unknown): Record<string, any> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, any> = {};
  const entries = Object.entries(raw).slice(0, 40);
  for (const [k, v] of entries) {
    const safeKey = sanitizeStateKey(k);
    if (!safeKey) continue;
    if (
      typeof v === 'string' ||
      typeof v === 'number' ||
      typeof v === 'boolean' ||
      v === null
    ) {
      out[safeKey] = typeof v === 'string' ? clampString(v, 1000) : v;
    } else if (Array.isArray(v)) {
      out[safeKey] = v.slice(0, IUI_LIMITS.MAX_LIST_ITEMS);
    } else if (isPlainObject(v)) {
      out[safeKey] = v;
    }
  }
  return out;
}

const RESERVED_NODE_KEYS = new Set([
  'type',
  'component',
  'id',
  'version',
  'props',
  'design',
  'children',
  'state',
  'events',
  'accessibility',
  'permissions',
  'visibleWhen',
]);

function extractNodeProps(seg: Record<string, any>): Record<string, any> {
  const base = isPlainObject(seg.props) ? { ...seg.props } : {};
  for (const [k, v] of Object.entries(seg)) {
    if (!RESERVED_NODE_KEYS.has(k) && !(k in base)) {
      base[k] = v;
    }
  }
  return base;
}

export function validateEnvelope(
  rawInput: unknown,
  allowDefaultProtocol = false
): { envelope: IUIEnvelope | null; issues: IUIValidationIssue[] } {
  const issues: IUIValidationIssue[] = [];

  // Accept top-level JSON array of segments/components directly
  let raw: unknown = rawInput;
  if (Array.isArray(rawInput)) {
    if (!allowDefaultProtocol) {
      return { envelope: null, issues: [{ path: '$', reason: 'Envelope must be a JSON object' }] };
    }
    raw = { protocol: 'r/md.e:m', version: '1.0', segments: rawInput };
  }

  if (!isPlainObject(raw)) {
    return { envelope: null, issues: [{ path: '$', reason: 'Envelope must be a JSON object' }] };
  }

  const rawSegmentsSource = Array.isArray(raw.segments)
    ? raw.segments
    : Array.isArray(raw.nodes)
    ? raw.nodes
    : Array.isArray(raw.components)
    ? raw.components
    : Array.isArray(raw.elements)
    ? raw.elements
    : !raw.component && Array.isArray(raw.children)
    ? raw.children
    : null;

  let protocol = raw.protocol;
  if (!isValidProtocolId(protocol)) {
    if (
      allowDefaultProtocol &&
      (raw.component || rawSegmentsSource || (typeof raw.type === 'string' && resolveComponentName(raw.type)))
    ) {
      protocol = 'r/md.e:m';
    } else {
      return {
        envelope: null,
        issues: [{ path: '$.protocol', reason: 'Missing or invalid protocol identifier' }],
      };
    }
  }

  const version = typeof raw.version === 'string' ? raw.version : '1.0';
  const state = sanitizeStateObject(raw.state);
  const envelopeDesign = sanitizeDesignSpec(raw.design || {
    font: raw.font,
    headingFont: raw.headingFont,
    palette: raw.palette || raw.theme,
    style: raw.style,
    radius: raw.radius,
    density: raw.density,
    accent: raw.accent,
    background: raw.background,
    foreground: raw.foreground,
    surface: raw.surface,
    border: raw.border,
  });

  // Shorthand single-component UI envelope (component OR direct type matching a registered component)
  const shorthandComponentName =
    raw.component || (typeof raw.type === 'string' && !rawSegmentsSource ? raw.type : null);
  if (shorthandComponentName && !rawSegmentsSource) {
    const resolved = resolveComponentName(shorthandComponentName);
    if (!resolved) {
      issues.push({
        path: '$.component',
        reason: `Unregistered component "${String(shorthandComponentName)}"`,
      });
      return { envelope: null, issues };
    }
    return {
      envelope: {
        protocol,
        version,
        response_id: typeof raw.response_id === 'string' ? clampString(raw.response_id, 100) : undefined,
        title: typeof raw.title === 'string' ? clampString(raw.title, 120) : undefined,
        design: envelopeDesign,
        state,
        segments: [
          {
            type: 'ui',
            id: typeof raw.id === 'string' ? clampString(raw.id, 80) : undefined,
            component: resolved,
            props: extractNodeProps(raw),
            design: envelopeDesign,
            children: Array.isArray(raw.children) ? (raw.children as Array<IUIComponentNode | string>) : undefined,
            state,
            events: isPlainObject(raw.events) ? raw.events : undefined,
            accessibility: isPlainObject(raw.accessibility) ? raw.accessibility : undefined,
          },
        ],
      },
      issues,
    };
  }

  const segments: IUISegment[] = [];
  if (rawSegmentsSource) {
    rawSegmentsSource.slice(0, 32).forEach((seg, idx) => {
      if (typeof seg === 'string' && seg.trim()) {
        segments.push({ type: 'markdown', content: clampString(seg, 16000) });
        return;
      }
      if (!isPlainObject(seg)) {
        issues.push({ path: `$.segments[${idx}]`, reason: 'Segment must be an object' });
        return;
      }

      if ((seg.type === 'markdown' || seg.type === 'text') && typeof (seg.content ?? seg.text) === 'string') {
        segments.push({ type: 'markdown', content: clampString(String(seg.content ?? seg.text), 16000) });
      } else if (seg.type === 'code' && typeof seg.content === 'string') {
        segments.push({
          type: 'code',
          language: typeof seg.language === 'string' ? clampString(seg.language, 32) : 'text',
          title: typeof seg.title === 'string' ? clampString(seg.title, 100) : undefined,
          content: clampString(seg.content, 16000),
        });
      } else if (seg.type === 'svg' && typeof (seg.svg || seg.content) === 'string') {
        segments.push({
          type: 'ui',
          id: typeof seg.id === 'string' ? clampString(seg.id, 80) : undefined,
          component: 'Diagram',
          design: sanitizeDesignSpec(seg.design) || envelopeDesign,
          props: {
            title: typeof seg.title === 'string' ? clampString(seg.title, 100) : undefined,
            language: 'svg',
            code: clampString(String(seg.svg || seg.content), 30000),
          },
        });
      } else if (seg.type === 'mermaid' && typeof (seg.mermaid || seg.content || seg.code) === 'string') {
        segments.push({
          type: 'ui',
          id: typeof seg.id === 'string' ? clampString(seg.id, 80) : undefined,
          component: 'Diagram',
          design: sanitizeDesignSpec(seg.design) || envelopeDesign,
          props: {
            title: typeof seg.title === 'string' ? clampString(seg.title, 100) : undefined,
            language: 'mermaid',
            code: clampString(String(seg.mermaid || seg.content || seg.code), 16000),
          },
        });
      } else if (seg.type === 'image') {
        const imgSource = isPlainObject(seg.props) ? seg.props : seg;
        const validated = validateImageProps(imgSource);
        if (validated) {
          segments.push({
            type: 'image',
            id: typeof seg.id === 'string' ? clampString(seg.id, 80) : undefined,
            props: validated,
          });
        } else {
          issues.push({ path: `$.segments[${idx}]`, reason: 'Invalid or unsafe image source' });
        }
      } else if (seg.type === 'ui' || (!seg.type && seg.component) || (typeof seg.type === 'string' && resolveComponentName(seg.type))) {
        const resolved = resolveComponentName(seg.component || seg.type);
        if (!resolved) {
          issues.push({
            path: `$.segments[${idx}].component`,
            reason: `Unregistered component "${String(seg.component || seg.type)}"`,
          });
          return;
        }
        segments.push({
          type: 'ui',
          id: typeof seg.id === 'string' ? clampString(seg.id, 80) : undefined,
          component: resolved,
          props: extractNodeProps(seg),
          design: sanitizeDesignSpec(seg.design) || envelopeDesign,
          children: Array.isArray(seg.children) ? (seg.children as Array<IUIComponentNode | string>) : undefined,
          state: sanitizeStateObject(seg.state),
          events: isPlainObject(seg.events) ? seg.events : undefined,
          accessibility: isPlainObject(seg.accessibility) ? seg.accessibility : undefined,
        });
      } else if (typeof seg.content === 'string' && seg.content.trim()) {
        segments.push({ type: 'markdown', content: clampString(seg.content, 16000) });
      } else {
        issues.push({ path: `$.segments[${idx}].type`, reason: 'Unsupported segment type' });
      }
    });
  }

  if (segments.length === 0) {
    issues.push({ path: '$.segments', reason: 'Envelope contains no valid renderable segments' });
    return { envelope: null, issues };
  }

  return {
    envelope: {
      protocol,
      version,
      response_id: typeof raw.response_id === 'string' ? clampString(raw.response_id, 100) : undefined,
      title: typeof raw.title === 'string' ? clampString(raw.title, 120) : undefined,
      design: envelopeDesign,
      state,
      segments,
    },
    issues,
  };
}
