import { ModelOption } from '../types';

export const MODELS: ModelOption[] = [
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Fast Lite',
    description: 'Ultra-fast, reliable default model for complete interactive UI, live charts, animations, and everyday chat.',
    iconName: 'Zap',
  },
  {
    id: 'gemini-helium',
    name: 'Standard',
    description: 'Balanced next-gen intelligence built for crisp UI design, interactive animations, and versatile questions.',
    iconName: 'Sparkles',
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'UI Architect',
    description: 'Deeper reasoning and precision for rich interactive interfaces, live JS simulations, and complex layouts.',
    iconName: 'Cpu',
  },
  {
    id: 'gemini-4-hydrogen-thinking',
    name: 'Deep Reasoning',
    description: 'Extended step-by-step thinking for math, architecture, research, and demanding UI tasks.',
    iconName: 'Brain',
  },
];
