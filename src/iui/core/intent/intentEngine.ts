import { ResponseProtocolId } from '../protocol/types';

export interface IntentClassification {
  protocol: ResponseProtocolId;
  confidence: number;
  reason: string;
  suggestedComponents: string[];
  expectsExplanation: boolean;
  expectsCode: boolean;
  expectsInteractiveUI: boolean;
}

const PURE_GREETING_PATTERN =
  /^(hi|hello|hey|yo|good (morning|afternoon|evening)|thanks|thank you|ok|okay|got it|cool|bye|yes|no|sure)[!.?]*$/i;

const EXPLICIT_CODE_REQUEST_PATTERNS = [
  /\b(write|show|give me|create|generate|implement|provide|output)\b.{0,35}\b(source code|code|function|script|snippet|class|hook|algorithm|sql|query|regex|endpoint|dockerfile|bash|shell command|css|html file|python script|js function|ts interface)\b/i,
  /\b(debug|fix|refactor|optimize|explain this code|syntax of|how to code|in python|in javascript|in typescript|in rust|in go|in java|in c\+\+)\b/i,
  /```[\s\S]*```/,
];

const PURE_UI_TOOL_PATTERNS = [
  /^\s*(make|build|create|give me|show|render|open)\s+(a|an|the|me a|me an)?\s*((interactive|live|countdown|percentage|standard|simple|quick|focus|budget|expense|compound|interest|loan|bmi|tip|unit|habit|daily|weekly)\s+)*(calculator|converter|timer|stopwatch|pomodoro|counter|dashboard|chart|graph|form|poll|quiz|checklist|planner|estimator|tracker|budget|table)\b/i,
];

const FALSE_POSITIVE_SYNTAX_PATTERNS = [
  /^\s*[\[{][\s\S]*[\]}]\s*$/, // Raw JSON pasted by user
  /\b(validate|parse|format|fix|debug|minify)\b.{0,20}\b(json|html|jsx|tsx|xml|yaml|sql)\b/i,
];

export function classifyUserIntent(prompt: string): IntentClassification {
  const trimmed = (prompt || '').trim();
  const lower = trimmed.toLowerCase();

  // Ultra-short greetings or acknowledgments stay pure conversational text
  if (!trimmed || PURE_GREETING_PATTERN.test(trimmed)) {
    return {
      protocol: 'r/md.e:t',
      confidence: 0.96,
      reason: 'Short conversational greeting or acknowledgment',
      suggestedComponents: [],
      expectsExplanation: true,
      expectsCode: false,
      expectsInteractiveUI: false,
    };
  }

  // Raw JSON/markup pasted for parsing or debugging stays text/code (never accidentally executed)
  if (FALSE_POSITIVE_SYNTAX_PATTERNS.some((rx) => rx.test(trimmed))) {
    const isFix = /\b(fix|debug|format|convert|refactor)\b/i.test(lower);
    return {
      protocol: isFix ? 'r/md.e:c' : 'r/md.e:t',
      confidence: 0.92,
      reason: 'User supplied raw syntax for inspection or transformation',
      suggestedComponents: [],
      expectsExplanation: true,
      expectsCode: isFix,
      expectsInteractiveUI: false,
    };
  }

  // Explicit request for source code / programming snippet -> code mode (r/md.e:c)
  const explicitlyWantsCode = EXPLICIT_CODE_REQUEST_PATTERNS.some((rx) => rx.test(trimmed));
  const explicitlyWantsInteractiveUI = /\b(interactive|clickable|slider|live widget|in-chat tool|calculator|timer|stopwatch|pomodoro|counter|chart|graph|visualize|dashboard|checklist|quiz)\b/i.test(
    lower
  );

  if (explicitlyWantsCode && !explicitlyWantsInteractiveUI) {
    return {
      protocol: 'r/md.e:c',
      confidence: 0.93,
      reason: 'User explicitly requested source code or technical implementation',
      suggestedComponents: [],
      expectsExplanation: true,
      expectsCode: true,
      expectsInteractiveUI: false,
    };
  }

  // Suggest rich, interactive components natively rendered in chat
  const suggestedComponents: string[] = [];
  if (/\b(recipe|cook|cooking|bake|baking|cake|pasta|bread|cookie|cookies|soup|salad|pizza|dessert|dish|curry|biryani|omelette|smoothie|ingredients|servings|how to make)\b/i.test(lower)) {
    suggestedComponents.push('Card', 'SegmentedControl', 'Table', 'Badge', 'Button', 'MediaList');
  } else if (/\b(compound|interest|savings|loan|mortgage|invest|amortization|roi|calculator|calculate|percentage|percent|bmi|tip|discount|tax|split)\b/i.test(lower)) {
    suggestedComponents.push('Card', 'Stat', 'SplitBar', 'Slider', 'RadioGroup', 'Chart', 'Table', 'Button');
  } else if (/\b(timer|stopwatch|pomodoro|countdown)\b/i.test(lower)) {
    suggestedComponents.push('Timer', 'Progress', 'ActionBar');
  } else if (/\b(workout|exercise|stretch|yoga|fitness|training|muscle|cardio|gym)\b/i.test(lower)) {
    suggestedComponents.push('Card', 'MediaList', 'Timer', 'StatGroup', 'ActionBar');
  } else if (/\b(counter|tally|habit|streak|score|reps)\b/i.test(lower)) {
    suggestedComponents.push('Counter', 'Stat', 'Progress', 'ActionBar');
  } else if (/\b(simulate|simulation|animation|animate|diagram|flowchart|physics|orbit|wave|pendulum|interactive demo|visualizer)\b/i.test(lower)) {
    suggestedComponents.push('Diagram', 'Slider', 'Stat', 'Chart', 'ActionBar');
  } else if (/\b(compare|vs\.?|versus|difference|pros|cons|best|top|ranking|choose)\b/i.test(lower)) {
    suggestedComponents.push('VersusCards', 'SegmentedControl', 'Table', 'Chart', 'VerdictCard');
  } else if (/\b(quiz|test me|practice|trivia|assessment|mcq|multiple choice)\b/i.test(lower)) {
    suggestedComponents.push('Quiz', 'Stat', 'ActionBar');
  } else if (/\b(flashcard|memorize|vocab|vocabulary|revise|study cards)\b/i.test(lower)) {
    suggestedComponents.push('Flashcard', 'Quiz', 'ActionBar');
  } else if (/\b(trip|itinerary|travel|tour|route|visit|places to see|things to do|day plan|day in|weekend in|city guide|sightseeing|landmarks|attractions|map)\b/i.test(lower)) {
    suggestedComponents.push('Hero', 'Gallery', 'RouteMap', 'MediaList', 'Table', 'StatGroup', 'PromptBuilder');
  } else if (/\b(plan|roadmap|steps|guide|walkthrough|tutorial|how to|diy|build|setup|install)\b/i.test(lower)) {
    suggestedComponents.push('Card', 'MediaList', 'Steps', 'List', 'ActionBar');
  } else if (/\b(checklist|routine|schedule|todo|to-do)\b/i.test(lower)) {
    suggestedComponents.push('List', 'Progress', 'Stat', 'ActionBar');
  } else if (/\b(chart|graph|plot|data|stats|statistics|trend|growth|revenue|budget|expense|breakdown|distribution|market|population|sales)\b/i.test(lower)) {
    suggestedComponents.push('Stat', 'Chart', 'Table', 'SegmentedControl', 'ActionBar');
  } else if (/\b(math|formula|equation|derive|integral|derivative|probability|gaussian|algebra|calculus|geometry)\b/i.test(lower)) {
    suggestedComponents.push('Formula', 'Slider', 'Stat', 'Chart', 'ActionBar');
  } else if (/\b(faq|questions|details|expand|accordion|learn|study|interview)\b/i.test(lower)) {
    suggestedComponents.push('Accordion', 'Flashcard', 'Quiz', 'ActionBar');
  } else if (/\b(explain|what is|who is|tell me about|how does|why|overview|architecture|concept|history|summary|animal|planet|space|country|city|dish|food|car|phone)\b/i.test(lower)) {
    suggestedComponents.push('Hero', 'Gallery', 'Image', 'KeyValue', 'MediaList', 'Chart', 'Accordion');
  } else {
    suggestedComponents.push('Card', 'Gallery', 'Stat', 'MediaList', 'Tabs', 'Accordion');
  }

  // Direct standalone tool request -> pure UI mode (r/md.e:ui)
  if (PURE_UI_TOOL_PATTERNS.some((rx) => rx.test(trimmed)) && !/\band\b|\bexplain\b/i.test(lower)) {
    return {
      protocol: 'r/md.e:ui',
      confidence: 0.94,
      reason: 'User asked directly for an interactive tool inside the conversation',
      suggestedComponents,
      expectsExplanation: false,
      expectsCode: false,
      expectsInteractiveUI: true,
    };
  }

  // Default for ~90% of questions -> Mixed mode (concise explanation + interactive inline UI)
  return {
    protocol: 'r/md.e:m',
    confidence: 0.92,
    reason: 'Default interactive response combining clear insight with native clickable UI controls',
    suggestedComponents,
    expectsExplanation: true,
    expectsCode: explicitlyWantsCode,
    expectsInteractiveUI: true,
  };
}
