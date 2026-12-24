import {
  CompiledIUINode,
  CompiledSegment,
  IUIAction,
  IUIComponentNode,
  IUIEnvelope,
  IUIValidationIssue,
} from '../core/protocol/types';
import {
  resolveComponentName,
  sanitizeStateObject,
  validateAction,
  validateEnvelope,
  validateImageProps,
} from './validation/schemaValidator';
import {
  clampString,
  IUI_LIMITS,
  isPlainObject,
  sanitizeStateKey,
} from '../security/securityBoundary';
import { sanitizeDesignSpec } from '../design/designSystem';

interface CompileContext {
  nodeCount: number;
  issues: IUIValidationIssue[];
  prefixId: string;
  seededState: Record<string, any>;
}

function compileEvents(rawEvents: unknown, rawProps?: Record<string, any>): Record<string, IUIAction[]> {
  const result: Record<string, IUIAction[]> = {};

  const pushHandler = (eventName: string, handler: unknown) => {
    const cleanName = eventName.trim().toLowerCase();
    if (!['onclick', 'onchange', 'onsubmit', 'onpress', 'onselect', 'oninput'].includes(cleanName)) {
      return;
    }
    const list = Array.isArray(handler) ? handler : [handler];
    const valid = list.map(validateAction).filter((a): a is IUIAction => a !== null).slice(0, 8);
    if (valid.length > 0) {
      result[cleanName] = [...(result[cleanName] || []), ...valid].slice(0, 8);
    }
  };

  if (isPlainObject(rawEvents)) {
    for (const [eventName, handler] of Object.entries(rawEvents).slice(0, 10)) {
      pushHandler(eventName, handler);
    }
  }

  // Also check common inline prop placements (props.onClick, props.action, props.prompt)
  if (rawProps) {
    if (rawProps.onClick) pushHandler('onclick', rawProps.onClick);
    if (rawProps.onclick) pushHandler('onclick', rawProps.onclick);
    if (rawProps.onPress) pushHandler('onclick', rawProps.onPress);
    if (rawProps.action) pushHandler('onclick', rawProps.action);
    if (typeof rawProps.prompt === 'string' && !result.onclick) {
      pushHandler('onclick', { type: 'sendPrompt', prompt: rawProps.prompt });
    }
  }

  return result;
}

function seedControlDefault(componentName: string, props: Record<string, any>, seeded: Record<string, any>) {
  const rawBind = typeof props.bind === 'string' ? props.bind : typeof props.name === 'string' ? props.name : '';
  const key = rawBind ? sanitizeStateKey(rawBind) : null;
  if (!key || Object.prototype.hasOwnProperty.call(seeded, key)) return;

  if (props.defaultValue !== undefined) {
    seeded[key] = props.defaultValue;
    return;
  }
  if (componentName === 'Slider') {
    const min = Number(props.min ?? 0);
    const max = Number(props.max ?? 100);
    seeded[key] = Number.isFinite(min) && Number.isFinite(max) ? Math.round((min + max) / 2) : min;
  } else if (componentName === 'Checkbox') {
    seeded[key] = Boolean(props.checked);
  } else if (componentName === 'Select' || componentName === 'SegmentedControl' || componentName === 'RadioGroup') {
    const first = Array.isArray(props.options) ? props.options[0] : undefined;
    if (first !== undefined) {
      seeded[key] = typeof first === 'object' && first ? String(first.value ?? first.label ?? '') : String(first);
    }
  } else if (componentName === 'Input') {
    seeded[key] = props.type === 'number' ? Number(props.value ?? 0) : String(props.value ?? '');
  }
}

function compileNode(
  raw: IUIComponentNode | string,
  path: string,
  depth: number,
  ctx: CompileContext
): CompiledIUINode | string | null {
  if (typeof raw === 'string') {
    return clampString(raw, IUI_LIMITS.MAX_STRING_LENGTH);
  }
  if (!isPlainObject(raw)) return null;

  if (depth > IUI_LIMITS.MAX_TREE_DEPTH) {
    ctx.issues.push({ path, reason: `Maximum nesting depth (${IUI_LIMITS.MAX_TREE_DEPTH}) exceeded` });
    return null;
  }

  if (ctx.nodeCount >= IUI_LIMITS.MAX_NODES) {
    ctx.issues.push({ path, reason: `Maximum component count (${IUI_LIMITS.MAX_NODES}) exceeded` });
    return null;
  }

  ctx.nodeCount++;
  const componentName = resolveComponentName(raw.component);
  const stableId =
    typeof raw.id === 'string' && raw.id.trim()
      ? `${ctx.prefixId}:${raw.id.replace(/[^a-zA-Z0-9_-]/g, '')}`
      : `${ctx.prefixId}:n${ctx.nodeCount}`;

  if (!componentName) {
    ctx.issues.push({ path, reason: `Unknown component "${String(raw.component)}"` });
    return {
      id: stableId,
      component: 'Unknown',
      version: '1.0',
      props: {},
      children: [],
      initialState: {},
      events: {},
      valid: false,
      error: `Component "${String(raw.component)}" is not registered.`,
    };
  }

  const rawProps = isPlainObject(raw.props) ? { ...raw.props } : {};
  seedControlDefault(componentName, rawProps, ctx.seededState);

  if (componentName === 'Image') {
    const validatedImg = validateImageProps(rawProps);
    if (!validatedImg) {
      ctx.issues.push({ path, reason: 'Image component requires a safe image URL' });
      return {
        id: stableId,
        component: 'Image',
        version: '1.0',
        props: {},
        children: [],
        initialState: {},
        events: {},
        valid: false,
        error: 'Image source was blocked or invalid.',
      };
    }
    Object.assign(rawProps, validatedImg);
  }

  // Also compile nested children inside Tabs objects if provided
  if (componentName === 'Tabs' && Array.isArray(rawProps.tabs)) {
    rawProps.tabs = rawProps.tabs.slice(0, 12).map((tab: any, tIdx: number) => {
      if (!isPlainObject(tab)) return tab;
      const compiledTabChildren = Array.isArray(tab.children)
        ? tab.children
            .slice(0, 20)
            .map((ch: any, cIdx: number) =>
              compileNode(ch, `${path}.tabs[${tIdx}].children[${cIdx}]`, depth + 1, ctx)
            )
            .filter((x: any) => x !== null)
        : undefined;
      return { ...tab, compiledChildren: compiledTabChildren };
    });
  }

  const compiledChildren: Array<CompiledIUINode | string> = [];
  if (Array.isArray(raw.children)) {
    raw.children.slice(0, IUI_LIMITS.MAX_CHILDREN).forEach((child, idx) => {
      const c = compileNode(child, `${path}.children[${idx}]`, depth + 1, ctx);
      if (c !== null) compiledChildren.push(c);
    });
  }

  const nodeDesign = sanitizeDesignSpec({
    ...(isPlainObject(raw.design) ? raw.design : {}),
    ...(rawProps.font ? { font: rawProps.font } : {}),
    ...(rawProps.headingFont ? { headingFont: rawProps.headingFont } : {}),
    ...(rawProps.palette ? { palette: rawProps.palette } : {}),
    ...(rawProps.theme ? { palette: rawProps.theme } : {}),
    ...(rawProps.accent ? { accent: rawProps.accent } : {}),
    ...(rawProps.style ? { style: rawProps.style } : {}),
    ...(rawProps.radius ? { radius: rawProps.radius } : {}),
    ...(rawProps.density ? { density: rawProps.density } : {}),
    ...(rawProps.align ? { align: rawProps.align } : {}),
    ...(rawProps.background ? { background: rawProps.background } : {}),
    ...(rawProps.foreground ? { foreground: rawProps.foreground } : {}),
    ...(rawProps.surface ? { surface: rawProps.surface } : {}),
  });

  return {
    id: stableId,
    component: componentName,
    version: typeof raw.version === 'string' ? raw.version : '1.0',
    props: rawProps,
    design: nodeDesign,
    children: compiledChildren,
    initialState: sanitizeStateObject(raw.state),
    events: compileEvents(raw.events, rawProps),
    accessibility: isPlainObject(raw.accessibility)
      ? {
          label: typeof raw.accessibility.label === 'string' ? clampString(raw.accessibility.label, 200) : undefined,
          role: typeof raw.accessibility.role === 'string' ? clampString(raw.accessibility.role, 40) : undefined,
          description:
            typeof raw.accessibility.description === 'string'
              ? clampString(raw.accessibility.description, 300)
              : undefined,
        }
      : undefined,
    visibleWhen: typeof raw.visibleWhen === 'string' ? clampString(raw.visibleWhen, 240) : undefined,
    valid: true,
  };
}

export function compileEnvelope(
  rawJson: unknown,
  prefixId: string,
  allowDefaultProtocol = false
): {
  envelope: IUIEnvelope | null;
  segments: CompiledSegment[];
  issues: IUIValidationIssue[];
} {
  const { envelope, issues } = validateEnvelope(rawJson, allowDefaultProtocol);
  if (!envelope || !envelope.segments) {
    return { envelope: null, segments: [], issues };
  }

  const segments: CompiledSegment[] = [];
  const ctx: CompileContext = { nodeCount: 0, issues: [...issues], prefixId, seededState: {} };

  envelope.segments.forEach((seg, idx) => {
    const segId = `${prefixId}:s${idx}`;
    if (seg.type === 'markdown') {
      segments.push({ kind: 'markdown', id: segId, content: seg.content });
    } else if (seg.type === 'code') {
      segments.push({
        kind: 'code',
        id: segId,
        language: seg.language || 'text',
        title: seg.title,
        content: seg.content,
      });
    } else if (seg.type === 'image') {
      segments.push({ kind: 'image', id: segId, props: seg.props });
    } else if (seg.type === 'ui') {
      const seededForSeg: Record<string, any> = {};
      const segCtx: CompileContext = {
        nodeCount: ctx.nodeCount,
        issues: ctx.issues,
        prefixId,
        seededState: seededForSeg,
      };
      const segDesign = sanitizeDesignSpec(seg.design) || envelope.design;
      const compiled = compileNode(
        {
          id: seg.id || `seg${idx}`,
          component: seg.component,
          props: seg.props,
          design: segDesign,
          children: seg.children,
          state: seg.state,
          events: seg.events,
          accessibility: seg.accessibility,
        },
        `$.segments[${idx}]`,
        0,
        segCtx
      );
      ctx.nodeCount = segCtx.nodeCount;
      const mergedInitialState = {
        ...seededForSeg,
        ...sanitizeStateObject(envelope.state),
        ...sanitizeStateObject(seg.state),
      };
      if (compiled && typeof compiled !== 'string') {
        segments.push({
          kind: 'ui',
          id: compiled.id,
          node: compiled,
          initialState: mergedInitialState,
          design: segDesign || compiled.design,
        });
      }
    }
  });

  return { envelope, segments, issues: ctx.issues };
}
