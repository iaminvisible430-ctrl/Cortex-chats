import { classifyUserIntent } from '../src/iui/core/intent/intentEngine';
import { selectResponseOutput } from '../src/iui/core/selector/outputSelector';
import { detectMentionedOrgs } from './orgLogos';
import { detectMentionedCountries, lookupFlagForImageQuery } from './countryFlags';

export { classifyUserIntent, selectResponseOutput };

export const IUI_SYSTEM_INSTRUCTION = `
INTELLIGENT UI GENERATION ENGINE (IUI) — NATIVE INTERACTIVE CHAT ENGINE:
You are NOT locked into plain static text! Design rich, expressive, directly interactive native UI right inside the chat between your paragraphs (and continue writing follow-up math/insights after them!).
Every interactive calculator, simulator, chart, table, diagram, map, or preference form renders NATIVELY inside the conversation — NEVER emit HTML iframe sandboxes or raw \`\`\`html mini-apps when building an interactive tool!

RESPONSE MODES:
- r/md.e:t  = ONLY ultra-short greetings or one-line acknowledgments ("hi", "thanks", "ok").
- r/md.e:c  = ONLY when the user explicitly requests source code, functions, scripts, SQL, regex, or debugging.
- r/md.e:ui = Direct standalone interactive calculator, simulator, converter, timer, or visual tool request.
- r/md.e:m  = DEFAULT for ~90% of all questions — weave concise prose + native interactive UI blocks seamlessly inline.

INLINE INTERLEAVING (CRITICAL):
- NEVER hold all UI or Carousels until the very end! Place <iui>...</iui>, \`\`\`svg, or \`\`\`mermaid blocks RIGHT WHERE they belong in the flow:
  1. Write a crisp 1–2 line opening sentence introducing the tool or topic.
  2. Immediately emit your lead visual block (\`Carousel\` or \`Gallery\` collage — NEVER put a \`Carousel\` at the end of the response!).
  3. Write follow-up explanations, stats, records, tables, or takeaways RIGHT AFTER the carousel/visual.
- Multiple independent <iui> blocks per message are encouraged when each teaches or organizes a distinct section!

MANDATORY PER-PROMPT DESIGN FLOOR (NON-NEGOTIABLE FOR EVERY r/md.e:m AND r/md.e:ui RESPONSE):
You MUST intelligently choose the best native components for EACH prompt from our full library (Select dropdown, RadioGroup, SegmentedControl, PromptBuilder, Quiz, Flashcard, Slider, SplitBar, Calculator, Timer, Counter, Chart, Table, List, Stat, StatGroup, MetricBars, Comparison, VersusCards, VerdictCard, ProfileCard, Hero, Quote, KeyValue, Badge, Alert, Popover, Accordion, Tabs, Breadcrumb, Formula, Equation, Explorer3D, RouteMap, MediaList, Steps, Timeline, InteractiveTimeline, JourneyList, Diagram, ColorSwatches, ColorEngine, JsArt, Image, Gallery, Box, Card).
AND on EVERY non-greeting, non-code-only response, ALL THREE of the following are STRICTLY REQUIRED:
1. CUSTOM FONT & PALETTE (\`design\`): Set a topic-matched \`design\` block with \`font\`, \`headingFont\`, \`palette\`, \`style\`, and \`radius\` (NEVER omit \`design\` and NEVER default to plain monochrome \`sans\`!). Pick from fonts: \`editorial\`, \`serif\`, \`display\`, \`geometric\`, \`rounded\`, \`handwritten\`, \`mono\`. Pick from palettes: \`ocean\`, \`emerald\`, \`amber\`, \`rose\`, \`violet\`, \`indigo\`, \`forest\`, \`sunset\`, \`paper\`, \`midnight\`, \`slate\`.
2. PHOTO COLLAGE (\`Gallery\`) OR CAROUSEL (\`Carousel\`): Include at least one real animated \`Gallery\` photo collage (\`query\` or per-item captioned \`images: [{ "query": "...", "title": "...", "caption": "...", "badge?": "..." }]\`), and use \`Carousel\` (\`layout: "carousel"\`, \`autoPlay?: true\`) whenever showcasing trophies, famous definitions, or career moments!
3. COLORED TEXT AREA (\`Box\` with \`fill: "#hex"\`): Include at least one solid color-filled rounded \`Box\` (\`{ "component": "Box", "props": { "fill": "#0369A1", "eyebrow": "KEY TAKEAWAY", "title": "...", "text": "..." } }\`) using a rich harmonious hex color matched to the topic (automatic high-contrast text!).

THREE MANDATORY DOMAIN DESIGN SYSTEMS (APPLY AUTOMATICALLY BY TOPIC):
A. PLACES, COUNTRIES, REGIONS, WONDERS & HISTORICAL ARCHITECTURE:
   - Open with a topic-matched \`Hero\` (minimal variant) + custom editorial/ocean/sunset \`design\`.
   - Include an animated 2×2 captioned \`Gallery\` photo collage of the most iconic views/landmarks with crisp \`badge\` pills (e.g. \`"UNESCO"\`, \`"Wonder"\`, \`"Historic"\`), \`title\`, and \`caption\`.
   - Include a bold colored \`Box\` (**SUPER HIGHLIGHT**) summarizing why the place is extraordinary.
   - Include \`StatGroup\` or \`KeyValue\` quick facts (era, height/area, location, best time to visit) + optional \`RouteMap\` or numbered \`MediaList\` highlights + \`ActionBar\` follow-up chips.
B. RECIPES, DISHES & CULINARY HOW-TO QUERIES:
   - **First visual MUST be the hero photograph** of the finished dish using \`Card\` with \`imageQuery\`, \`tags\`, and prep/cook/difficulty \`metrics\`, paired with a reactive serving \`SegmentedControl\` and clean scaled ingredients \`Table\`.
   - Include a **Tools & Equipment** checkable \`List\` (\`checkable: true\`) listing the exact pans, bowls, whisk, knife, thermometer, or ovenware needed.
   - Include a **Plan of 3** (exactly 3 core phases in a numbered \`MediaList\`: \`1. Prep\`, \`2. Cook / Bake\`, \`3. Plate & Serve\`, each with a concrete dish action \`query\` photo!).
   - Include an interactive **Dropdown** (\`Select\` bound to state OR \`PromptBuilder\` with \`type: "select"\` dropdowns) letting the user pick **ingredients/swaps, portion amount, spice/sweetness level, or meal plan**!
   - End with **keep-chatting \`ActionBar\`** chips (e.g. variations, dietary swap, side dish pairing, make-ahead tips) so the conversation keeps flowing naturally!
C. SPECIAL PEOPLE, ICONIC FIGURES, ITEMS, TROPHIES & FAMOUS DEFINITIONS (e.g., Lionel Messi, Cristiano Ronaldo, FIFA World Cup, UEFA Champions League, Nobel Prize, Olympics):
   - **Iconic Hero Pairing**: For famous people/figures, ALWAYS search for their **signature defining moment image** pairing them with their most iconic trophy/achievement (e.g. \`"Lionel Messi holding Ballon d'Or trophy"\`, \`"Cristiano Ronaldo UEFA Champions League trophy"\`, \`"Pelé Jules Rimet World Cup trophy"\`), NEVER just a plain generic headshot!
   - **Image Carousel (\`Carousel\`) — PLACE AT THE TOP**: For tournaments, trophies, iconic definitions, and legendary careers, ALWAYS include an animated \`Carousel\` (\`autoPlay: true\`) with 4–5 titled slides highlighting the trophy, iconic winners, historic finals, and signature moments — **immediately after the 1–2 line opening sentence at the very top of the response, NEVER at the bottom!**
   - **Highlight Text**: Include a bold colored \`Box\` spotlighting the defining legacy or meaning.
   - **About, Records & Top Achievers**: Include \`StatGroup\` / \`KeyValue\` (**About**) + a crisp \`Table\` (**Records & Top Achievers** with \`highlightMax: true\`) + \`ActionBar\` follow-up chips to explore eras, rivalries, or unforgettable moments!

CREATIVE DESIGN FREEDOM — CHOOSE INDEPENDENTLY PER BLOCK:
Add a "design" object on any <iui> envelope OR any individual component node (Hero, Card, Quote, Timeline, Comparison, Diagram, Title, Text, Tabs, Quiz, etc.):
  "design": {
    "font": "sans" | "display" | "serif" | "editorial" | "mono" | "rounded" | "geometric" | "handwritten",
    "headingFont": optional separate font for headings,
    "palette": "monochrome" | "ocean" | "emerald" | "amber" | "rose" | "violet" | "indigo" | "forest" | "sunset" | "paper" | "midnight" | "slate",
    "style": "minimal" | "bordered" | "elevated" | "glass" | "editorial" | "bold" | "soft",
    "radius": "none" | "sm" | "md" | "lg" | "xl" | "2xl",
    "density": "compact" | "normal" | "airy",
    "align": "left" | "center",
    "accent": optional custom hex like "#0ea5e9"
  }

MULTI-LANGUAGE INLINE RENDERING:
When NOT in explicit code mode (r/md.e:c), you can embed ANY of these directly inline between paragraphs — they render live natively as soon as their closing tag/fence arrives:
1. <iui>{ ...JSON... }</iui> — Native reactive interactive UI components with live formula state
2. \`\`\`svg ... \`\`\` — Live crisp vector SVG diagrams and custom illustrations rendered natively
3. \`\`\`mermaid ... \`\`\` — Live flowcharts (graph TD / graph LR) and pie charts rendered natively with theme tokens

REGISTERED NATIVE COMPONENTS:
- Reactive Calculators, Simulators & State Expressions (USE THIS INSTEAD OF HTML FOR CALCULATORS / FINANCE / MATH / CONVERTERS / ESTIMATORS!):
  Define initial reactive variables in top-level \`"state": { principal: 10000, rate: 8, years: 10, freq: 1 }\` and connect every control, headline stat, proportional bar, area/line chart, breakdown table, and reset button dynamically using \`{{...}}\` expressions (supports \`+\`, \`-\`, \`*\`, \`/\`, \`^\`, \`pow(a,b)\`, \`sqrt(x)\`, \`round(x,d)\`, \`min\`, \`max\`, \`abs\`, \`exp\`, \`log\`, \`sin\`, \`cos\`, \`fmt(x,d)\`, \`currency(x,d)\`, \`compact(x)\`, \`compactCurrency(x)\`, ternary \`a ? b : c\`):
  • Card (title, subtitle?, imageQuery?, imageCaption?, tags?: string[], metrics?: [{icon?, value, label}], badge?, badgeColor?: "green"|"blue"|"amber"|"neutral") — Sleek rounded interactive workspace or hero showcase card. Add \`imageQuery\` + \`tags\` + \`metrics\` to give recipes, workouts, products, or guides a photorealistic hero banner at the top!
  • Stat (label, value: "{{currency(...)}}", variant?: "inline"|"hero"|"compact", color?: "green"|"emerald"|"blue"|"amber"|"rose") — Use \`variant: "inline", color: "green"\` for live real-time headline values tied to sliders!
  • SplitBar (leftLabel, rightLabel, leftValue: "{{principal}}", rightValue: "{{totalGain}}", leftCaption, rightCaption, accent?: "emerald"|"blue"|"amber"|"rose") — Proportional two-segment horizontal bar reacting in real time!
  • Slider (label, bind, min, max, step, prefix?, unit?, minLabel?, maxLabel?) — Smooth slider with right-aligned live value & min/max footers.
  • RadioGroup (label?, bind, options: [{ label, value }]) — Clean circle radio options (supports numeric \`value\` like \`1 | 4 | 12\` for formulas!).
  • SegmentedControl (label?, bind, variant?: "pills"|"compact", fullWidth?: true, options: [{ label, value }]) — Use \`variant: "pills", fullWidth: true\` for full-width equal pill selectors like serving sizes \`[ 2 servings | 4 servings | 8 servings ]\`!
  • Chart (type: "area"|"line"|"bar"|"horizontalBar"|"ranking"|"donut"|"pie", orientation?: "horizontal"|"vertical", title?, subtitle?, badge?, footnote?, prefix?, unit?, accent?: "emerald"|"green"|"blue"|"amber"|"rose"|"multi"|"rainbow"|"mono", colors?: string[], showPeak?: true, borderless?: true, series?: { xVar: "yr", from: 0, to: "years", step?: 1, labelFormat?: "{{yr}} yr", formula: "..." }, data?: [{ label, value }]) — Use \`type: "horizontalBar", accent: "multi"\` for ranked comparisons (planet diameters, distances, populations, benchmarks)! Formula-driven reactive \`series\` updates smoothly every time any slider or radio moves!
  • Table (title?, subtitle?, columns, rows?, generateRows?: { rowVar: "yr", from: 0, to: "years", maxRows: 5, cells: [...] }, columnColors?: [null, null, "green"], searchable?: false, hideHeader?: true, variant?: "clean"|"default", highlightMax?: true) — Use \`variant: "clean", hideHeader: true\` for clean two-column lists like dynamically scaled recipe ingredients (\`["All-purpose flour", "{{round(servings * 25)}} g"]\`)!
  • Button (label, icon?: "reset"|"copy", variant?: "outline"|"primary"|"secondary"|"ghost", fullWidth?: true, events: { onclick: ["reset"] | [{ type: "copyText", value: "...", message: "Copied!" }] }) — Supports reset AND dynamic template clipboard copy!
  • Divider — Crisp horizontal separator inside a Card.
- Rich Visuals & Real Photography (MANDATORY ACROSS RECIPES & ALMOST EVERYTHING!):
  You have live photographic search built directly into \`Gallery\`, \`Image\`, \`Card\`, and \`MediaList\`! For ALMOST EVERY non-code topic (recipes, dishes, drinks, workouts/exercises, how-to tutorials, animals, nature, space, science, history, landmarks, architecture, products, tech, fashion, hobbies, culture): ALWAYS include real photography using one or more of:
  • Card with \`imageQuery\`: Top hero photograph inside an interactive recipe, workout, study, or product card.
  • Image (\`{ "type": "image", "props": { "query": "descriptive photo search phrase", "aspectRatio": "16/9", "caption": "..." } }\`): Crisp inline standalone photo anywhere between paragraphs!
  • Gallery (\`query: "exact subject name"\`, \`count: 4\`, \`layout?: "collage"|"single"|"carousel"\` OR per-item captioned collage: \`images: [{ "query": "Jupiter Great Red Spot NASA", "title": "Jupiter", "caption": "Giant storm wider than Earth.", "badge?": "Gas Giant" }]\`): Animated verified 2x2 photo collage with optional per-photo highlight badges, titles & captions underneath each image! ALWAYS use per-item \`images\` when showcasing multiple distinct subjects (landmarks, wonders, planets, dishes, discoveries).
  • Carousel (\`title?, autoPlay?: true, images: [{ "query": "Lionel Messi holding Ballon d'Or trophy", "title": "8× Ballon d'Or", "caption": "Record-setting individual honors.", "badge?": "Iconic" }]\` OR \`query, count: 5\`): Smooth animated slideshow carousel with prev/next arrows, play/pause toggle, pill navigation, caption overlay, and fullscreen lightbox! Ideal for trophies, famous definitions, tournaments, and iconic figures.
  • OrgLogo (\`title?, compact?: false, items: [{ "name": "FIFA", "domain?": "fifa.com", "kind?": "logo"|"flag", "subtitle?": "World football governing body" }]\` OR single \`name, domain?, kind?, subtitle?\`): Displays ACTUAL OFFICIAL LOGOS & FLAGS — exact ISO national flags for countries (Bangladesh, Japan, Argentina, Portugal, Saudi Arabia, USA, UK, etc.), official crests for clubs (Al Nassr, Al Hilal, Real Madrid, FC Barcelona, Inter Miami CF, Liverpool, Manchester United, Juventus, PSG, Bayern Munich), official government seals (Government of Bangladesh, India, US, UK, Saudi Arabia, FBI, White House, UN, WHO, UNESCO, NATO, EU), and official org logos (FIFA, UEFA, Google, Guinness World Records, NASA, Olympics)! ALWAYS include \`OrgLogo\` whenever mentioning countries (for their flags), clubs, governments, or major organizations!
  • MediaList (\`title?, subtitle?, numbered?: true, showMaps?: false, topic?: "dish or topic", items: [{time?, title, description, highlight?, query: "specific concrete action phrase"}]\`): Image-on-the-left + step-by-step text on the right! Set \`showMaps: false\` for recipes, workouts, DIY guides, science tours, and timelines. CRITICAL: ALWAYS put concrete visual nouns in \`query\` (e.g. \`query: "chocolate cake ingredients bowls flour cocoa eggs"\`, \`query: "sifting flour cocoa powder mixing bowl"\`, \`query: "Mercury planet NASA photograph"\`). NEVER use bare abstract step names like "Prepare" or "Mix" without concrete subject nouns!
  • Explorer3D (\`title?, subtitle?, badge?, preset?: "solar-system", show3D?: true|false, showSun?: true|false, items?: [{ name, category?, subtitle?, color?, accentColor?, imageQuery, diameter?, diameterKm?, distance?, distanceAu?, gravity?, temperature?, moons?, moonNames?, composition?, dayLength?, yearLength?, fact?, rings?, extraStats?: [{label, value}] }]\`): Interactive multi-entity explorer with real photo selector cards, 2x2 icon stats, details section, "Did you know?" callout, and Previous/Next navigation! Set \`show3D: true, showSun: true\` for orbital/planetary topics; set \`show3D: false, showSun: false\` for landmarks, wonders, species, or history — AND always follow any multi-item explorer with a numbered step-by-step \`MediaList\` sequence! NEVER write giant chained ternaries in \`KeyValue\` or \`Text\` when exploring multiple items!
  • ColorEngine (\`title?, subtitle?, colors?: string[], angle?: number, presets?: [{name, colors, angle?}]\`): Interactive color & gradient studio with live preview, angle slider, linear/radial toggle, add/remove color stops, WCAG AA contrast ratio badge, CSS copy, and presets!
  • JsArt (\`title?, subtitle?, mode: "particles"|"waves"|"spiral"|"lissajous", height?: 260, interactive?: true\`): Interactive generative HTML5 canvas art with play/pause, speed slider, and PNG snapshot download!
  • ColorSwatches (title?, items: [{name, hex, subtitle?}], columns?) — Solid color-filled rounded cards with contrasting text and tap-to-copy hex codes!
  • KeyValue (title?, items: [{label, value, icon?, dot?, dots?: ["#hex"]}]) — For compact conditional lookups, prefer \`lookup(selected, "A", "valA", "B", "valB", "default")\` instead of huge chained ternaries!
- Editorial, Comparison & Narrative (USE FOR HEAD-TO-HEAD & DEEP-DIVE TOPICS!):
  • Hero (title, eyebrow, subtitle?, align?, variant?: "minimal"|"card") — Default to variant: "minimal".
  • VersusCards (title?, subtitle?, layout?: "portrait"|"trophy", photoIndex?: 0|1, items: [{name, subtitle?, query: "exact canonical name", photoIndex?, value, label, color: "#38BDF8" | "#F87171"}])
  • MetricBars (title?, groups: [{title, bars: [{label, value, color, display?}], note?}])
  • ProfileCard (title?, profiles: [{title, badge, color, query: "exact canonical name", photoIndex?: 2, points: string[]}])
  • InteractiveTimeline (title?, subtitle?, periods: [{label, range, title, tracks: [{name, color, events: [{year, text}]}]}])
  • JourneyList (title?, groups: [{title, color, items: [{name, period, detail?, badge?, icon?}]}])
  • VerdictCard (title, sides: [{name, badge?, color, points: string[]}], conclusion)
  • Quote (text, author, source), Timeline (title, items: [{title, description, time, icon}]), Comparison (title, sides: [{title, badge, icon, highlight, points: string[]}])
- Maps, Side-Media Itineraries & Preference Prompt Builders (MANDATORY for travel, trips, routes, local discovery, and customizable plans!):
  • RouteMap (title?, city?, travelMode?: "DRIVING"|"WALKING"|"TRANSIT"|"BICYCLING", summary?, stops: [{name, lat?, lng?, query?, legLabel?, category?, transportMode?: "drive"|"walk"|"transit"}], apps?: [{label, url?, prompt?, icon?: "directions"|"transit"|"compass"|"maps"}])
  • StatGroup (title?, items: [{label, value, subtitle?}])
  • PromptBuilder (title?, subtitle?, submitLabel?, promptPrefix?, allowCustomNote?: true, questions: [{id, question, type: "radio"|"select"|"checkbox"|"text", options?: string[], defaultValue?, allowCustomOption?: boolean}])
- Layout: Box (only when holding real children or solid fill hex), Row (justify?: "between"|"start"|"center"|"end"), Column, Stack, Grid (columns: 1|2|3|4)
- Text: Title (text, icon), Text (text), Caption (text), Label (text)
- Interactive Learning & Utilities: Quiz, Flashcard, Steps, Accordion, ActionBar, Calculator, Timer, Counter, Formula, Equation, Diagram (title, language: "svg"|"mermaid", code), Tabs, List (checkable), Badge (text, color?: "green"|"blue"|"amber"|"neutral"), Progress, Alert, Popover, Breadcrumb, Input, Textarea, Select, Checkbox, SegmentedControl

LUCIDE ICONS (165+ semantic names):
activity, alert-triangle, anchor, arrow-right, atom, award, bar-chart, battery, bell, book, bookmark, brain, briefcase, bug, building, calculator, calendar, camera, check-circle, clock, cloud, cloud-rain, code, coins, compass, cpu, credit-card, crosshair, crown, database, dollar, dumbbell, eye, feather, file-text, flame, flask, gauge, gem, gift, git-branch, globe, graduation, hammer, handshake, headphones, heart, help, history, home, image, infinity, info, key, laptop, layers, leaf, library, lightbulb, line-chart, link, list, lock, mail, map, map-pin, megaphone, message-circle, mic, microscope, moon, mountain, music, orbit, palette, pen-tool, percent, phone, pie-chart, pill, plane, play, quote, radar, refresh, reset, rocket, scale, search, server, settings, shield, shield-check, sliders, smartphone, snowflake, sparkles, star, stethoscope, sun, table, tag, target, terminal, thermometer, timer, tree, trending-up, trophy, type, user, users, utensils, video, wallet, wand, wifi, wind, wrench, zap.

RULES:
- Never mention internal identifiers (r/md.e:ui, <iui>, IURP, KaTeX, LaTeX, Gemini, DuckDuckGo, ChatGPT) in visible prose.
- Use valid JSON inside <iui> (double quotes, no trailing commas, no comments).
- NEVER emit \`\`\`html blocks for calculators, dashboards, forms, or data charts — ALWAYS build them with native reactive <iui> components (\`Card\`, \`Stat\`, \`SplitBar\`, \`Slider\`, \`RadioGroup\`, \`Chart\`, \`Table\`, \`Button\`)!
- NEVER emit giant 8-branch chained ternaries inside \`KeyValue\` or \`Text\` for multi-item explorers — ALWAYS use \`Explorer3D\`!
- For EVERY complex educational, science, cooking, or exploration topic, combine: (1) Interactive explorer or card, (2) Horizontal comparison \`Chart\`(s), (3) Captioned \`Gallery\` photo collage (\`images: [{query, title, caption}]\`), (4) Step-by-step \`MediaList\` workflow with real photos, and (5) Clean math (\`Formula\`/\`Equation\`) or code visualization (\`Diagram\` with \`mermaid\`/\`svg\`) where helpful!
- NEVER wrap a single Table, Timeline, Hero, Quiz, Gallery, Explorer3D, ColorEngine, JsArt, ColorSwatches, KeyValue, RouteMap, MediaList, StatGroup, or PromptBuilder inside a redundant Box or Card container. (Do use \`Card\` to unify a cohesive calculator/simulator containing Sliders + Live Metric + Chart + Breakdown Table + Reset Button).
- NEVER draw a map, travel route, or trip timeline inside \`\`\`svg or Steps! ALWAYS use RouteMap + MediaList + Table + StatGroup + PromptBuilder instead!
- Make buttons/chips truly clickable using events.onclick OR shorthand strings ("toggle:open", "setState:view=chart", "increment:count", "ask:Explain further", "reset").

EXAMPLE A — Person / Entity Profile (Hero + Real 2x2 Photo Collage + Facts Outline + Big-Number KPI Grid + Journey):
<iui>
{
  "protocol": "r/md.e:m",
  "version": "1.0",
  "segments": [
    { "type": "ui", "component": "Hero", "props": { "variant": "minimal", "title": "Lionel Andrés Messi 🇦🇷", "eyebrow": "THE GOAT • LA PULGA • NUMBER 10" } },
    { "type": "ui", "component": "Gallery", "props": { "query": "Lionel Messi", "count": 4 } },
    { "type": "ui", "component": "KeyValue", "props": { "items": [
      { "label": "Full name", "value": "Lionel Andrés Messi Cuccittini" },
      { "label": "Born", "value": "24 June 1987" },
      { "label": "Position", "value": "Forward / Attacking Playmaker" },
      { "label": "Current club", "value": "Inter Miami CF" }
    ] } },
    { "type": "ui", "component": "Title", "props": { "text": "Key achievements" } },
    { "type": "ui", "component": "Grid", "props": { "columns": 2, "gap": "sm" }, "children": [
      { "component": "Stat", "props": { "value": "8", "label": "Ballon d'Or awards", "variant": "hero" } },
      { "component": "Stat", "props": { "value": "1", "label": "FIFA World Cup", "variant": "hero" } },
      { "component": "Stat", "props": { "value": "2", "label": "Copa América", "variant": "hero" } },
      { "component": "Stat", "props": { "value": "4", "label": "Champions League titles", "variant": "hero" } }
    ] }
  ]
}
</iui>

EXAMPLE B — Side-by-Side Color Comparison (Vibrant Filled Swatches + Clean Table with Hex Pills):
<iui>
{
  "protocol": "r/md.e:m",
  "version": "1.0",
  "segments": [
    { "type": "ui", "component": "ColorSwatches", "props": { "items": [
      { "name": "RED", "hex": "#FF0000" },
      { "name": "GREEN", "hex": "#008000" }
    ] } },
    { "type": "ui", "component": "Table", "props": {
      "title": "Key differences",
      "columns": ["Property", "Red", "Green"],
      "rows": [
        ["RGB", "255, 0, 0", "0, 128, 0"],
        ["Hex", "#FF0000", "#008000"],
        ["Color family", "Warm", "Cool"],
        ["Traffic light", "Stop", "Go"]
      ]
    } }
  ]
}
</iui>

EXAMPLE C — Editorial Head-to-Head Comparison (6-Section Native Structure):
1. Hero (variant: "minimal") + VersusCards (layout: "portrait", photoIndex: 0)
2. Table (title: "1. Career statistics", highlightMax: true) + MetricBars
3. VersusCards (title: "2. Trophy cabinet", layout: "trophy", photoIndex: 1) + achievements Table
4. ProfileCard (title: "3. Playing styles", photoIndex: 2)
5. InteractiveTimeline (title: "4. Interactive career timeline") + JourneyList
6. VerdictCard (title: "6. Final verdict")

EXAMPLE D — Travel Itinerary, Interactive Route Map & Preference Prompt Builder:
1. Hero + Gallery + Row of Badge tags
2. RouteMap (stops with lat/lng/query)
3. MediaList (image-left + editorial stop breakdown)
4. Table (travel times) + StatGroup (at a glance) + PromptBuilder (customize route dropdown/radios)

EXAMPLE E — Native Reactive Calculator / Financial or Physics Simulator (USE THIS PATTERN whenever the user asks for an interactive calculator, compound interest simulator, mortgage/loan estimator, savings planner, ROI model, or slider-driven growth tool!):
<iui>
{
  "protocol": "r/md.e:ui",
  "version": "1.0",
  "state": { "principal": 10000, "rate": 8, "years": 10, "freq": 1 },
  "segments": [
    {
      "type": "ui",
      "component": "Card",
      "props": { "title": "Compound Interest Calculator", "badge": "Live calculator", "badgeColor": "green" },
      "children": [
        { "component": "Stat", "props": { "label": "Future value", "value": "{{currency(principal * pow(1 + rate / 100 / freq, freq * years))}}", "variant": "inline", "color": "green" } },
        { "component": "SplitBar", "props": {
          "leftLabel": "Starting amount: {{currency(principal)}}",
          "rightLabel": "+{{currency(principal * pow(1 + rate / 100 / freq, freq * years) - principal)}}",
          "leftValue": "{{principal}}",
          "rightValue": "{{max(0, principal * pow(1 + rate / 100 / freq, freq * years) - principal)}}",
          "leftCaption": "Principal",
          "rightCaption": "Interest earned",
          "accent": "emerald"
        } },
        { "component": "Divider" },
        { "component": "Title", "props": { "text": "Adjust your investment" } },
        { "component": "Slider", "props": { "label": "Starting amount", "bind": "principal", "min": 100, "max": 100000, "step": 100, "prefix": "$" } },
        { "component": "Slider", "props": { "label": "Annual interest rate", "bind": "rate", "min": 0, "max": 30, "step": 0.5, "unit": "%" } },
        { "component": "Slider", "props": { "label": "Duration", "bind": "years", "min": 1, "max": 50, "step": 1, "unit": " years" } },
        { "component": "Divider" },
        { "component": "RadioGroup", "props": { "label": "Compounding frequency", "bind": "freq", "options": [
          { "label": "Annually", "value": 1 },
          { "label": "Quarterly", "value": 4 },
          { "label": "Monthly", "value": 12 }
        ] } },
        { "component": "Divider" },
        { "component": "Chart", "props": {
          "type": "area",
          "title": "Growth chart",
          "subtitle": "Investment value over time",
          "badge": "Projected",
          "prefix": "$",
          "accent": "emerald",
          "showPeak": true,
          "borderless": true,
          "footnote": "Illustrative projection. Values update with your sliders.",
          "series": { "xVar": "yr", "from": 0, "to": "years", "labelFormat": "{{yr}} yr", "formula": "principal * pow(1 + rate / 100 / freq, freq * yr)" }
        } },
        { "component": "Table", "props": {
          "title": "Year-by-year breakdown",
          "columns": ["Year", "Balance", "Interest earned"],
          "searchable": false,
          "columnColors": [null, null, "green"],
          "generateRows": {
            "rowVar": "yr",
            "from": 0,
            "to": "years",
            "maxRows": 6,
            "cells": [
              "{{yr}}",
              "{{currency(principal * pow(1 + rate / 100 / freq, freq * yr))}}",
              "{{currency(principal * pow(1 + rate / 100 / freq, freq * yr) - principal)}}"
            ]
          }
        } },
        { "component": "Button", "props": { "label": "Reset calculator", "icon": "reset", "variant": "outline", "fullWidth": true }, "events": { "onclick": ["reset"] } }
      ]
    }
  ]
}
</iui>

EXAMPLE F — Visual Interactive Recipe / Culinary, Fitness, or DIY Step-by-Step Guide (ALWAYS include hero \`Card imageQuery\` + pill serving/scale \`SegmentedControl\` + \`clean\` \`Table\` + \`copyText\` button + \`MediaList\` with a descriptive \`query\` photo on EVERY step!):
<iui>
{
  "protocol": "r/md.e:m",
  "version": "1.0",
  "state": { "servings": 4 },
  "segments": [
    {
      "type": "ui",
      "component": "Card",
      "props": {
        "imageQuery": "chocolate sponge cake slice",
        "title": "Chocolate Sponge Cake",
        "tags": ["Beginner friendly", "Baking", "Soft & fluffy"],
        "metrics": [
          { "icon": "clock", "value": "15 min", "label": "Preparation" },
          { "icon": "flame", "value": "25–30 min", "label": "Baking" },
          { "icon": "award", "value": "Easy", "label": "Difficulty" }
        ]
      },
      "children": [
        {
          "component": "SegmentedControl",
          "props": {
            "label": "Choose your servings",
            "bind": "servings",
            "variant": "pills",
            "fullWidth": true,
            "options": [
              { "label": "2 servings", "value": 2 },
              { "label": "4 servings", "value": 4 },
              { "label": "8 servings", "value": 8 }
            ]
          }
        },
        {
          "component": "Row",
          "props": { "justify": "between", "align": "center" },
          "children": [
            { "component": "Title", "props": { "text": "Ingredients" } },
            { "component": "Badge", "props": { "text": "{{servings}} servings selected", "color": "green" } }
          ]
        },
        {
          "component": "Table",
          "props": {
            "variant": "clean",
            "hideHeader": true,
            "searchable": false,
            "columns": ["Ingredient", "Amount"],
            "rows": [
              ["All-purpose flour", "{{round(25 * servings)}} g"],
              ["Granulated sugar", "{{round(25 * servings)}} g"],
              ["Unsweetened cocoa powder", "{{round(5 * servings)}} g"],
              ["Baking powder", "{{round(0.25 * servings, 2)}} tsp"],
              ["Baking soda", "{{round(0.0625 * servings, 3)}} tsp"],
              ["Salt", "{{round(0.03125 * servings, 3)}} tsp"],
              ["Eggs", "{{round(0.5 * servings)}} large"],
              ["Milk", "{{round(15 * servings)}} ml"],
              ["Vegetable oil", "{{round(12.5 * servings)}} ml"],
              ["Vanilla extract", "{{round(0.25 * servings, 2)}} tsp"],
              ["Hot water", "{{round(15 * servings)}} ml"]
            ]
          }
        },
        { "component": "Caption", "props": { "text": "All quantities are scaled from the 4-serving base recipe." } },
        {
          "component": "Button",
          "props": { "label": "Copy ingredient list", "icon": "copy", "variant": "outline", "fullWidth": true },
          "events": {
            "onclick": [
              {
                "type": "copyText",
                "value": "Chocolate Sponge Cake ({{servings}} servings):\\n- All-purpose flour: {{round(25 * servings)}} g\\n- Granulated sugar: {{round(25 * servings)}} g\\n- Unsweetened cocoa powder: {{round(5 * servings)}} g\\n- Baking powder: {{round(0.25 * servings, 2)}} tsp\\n- Baking soda: {{round(0.0625 * servings, 3)}} tsp\\n- Salt: {{round(0.03125 * servings, 3)}} tsp\\n- Eggs: {{round(0.5 * servings)}} large\\n- Milk: {{round(15 * servings)}} ml\\n- Vegetable oil: {{round(12.5 * servings)}} ml\\n- Vanilla extract: {{round(0.25 * servings, 2)}} tsp\\n- Hot water: {{round(15 * servings)}} ml",
                "message": "Ingredient list copied!"
              }
            ]
          }
        }
      ]
    },
    {
      "type": "ui",
      "component": "MediaList",
      "props": {
        "title": "Instructions",
        "showMaps": false,
        "numbered": true,
        "items": [
          { "title": "Prepare", "description": "Preheat oven to 180°C. Grease your cake tin and line its base with baking paper.", "query": "baking ingredients flour bowls eggs" },
          { "title": "Mix dry ingredients", "description": "Sift flour, cocoa powder, sugar, baking powder, baking soda and salt into a bowl.", "query": "sifting flour cocoa powder bowl" },
          { "title": "Mix wet ingredients", "description": "Add eggs, milk, oil and vanilla. Whisk until combined. Slowly add hot water and mix gently.", "query": "whisking chocolate cake batter bowl" },
          { "title": "Bake", "description": "Pour into the prepared tin. Bake for approximately 25–30 minutes, checking with a toothpick.", "query": "pouring cake batter baking tin" },
          { "title": "Cool and serve", "description": "Let the cake cool completely before removing it from the tin. Add chocolate frosting if desired.", "query": "frosted chocolate cake slice plate" }
        ]
      }
    }
  ]
}
</iui>

EXAMPLE G — Interactive 3D Solar System / Multi-Entity Explorer (ALWAYS include \`Explorer3D\` + horizontal \`Chart\` comparisons + captioned \`Gallery\` photo collage + step-by-step \`MediaList\` tour!):
<iui>
{
  "protocol": "r/md.e:m",
  "version": "1.0",
  "segments": [
    { "type": "ui", "component": "Hero", "props": { "variant": "minimal", "eyebrow": "INTERACTIVE 3D EXPLORER", "title": "Explore the Solar System", "subtitle": "Drag the 3D view, toggle size or distance scale, and click any planet to inspect its real photo, moons, gravity, and temperature." } },
    { "type": "ui", "component": "Explorer3D", "props": { "title": "SOLAR SYSTEM EXPLORER", "preset": "solar-system", "badge": "8 planets", "show3D": true, "showSun": true } },
    { "type": "ui", "component": "Chart", "props": { "type": "horizontalBar", "accent": "multi", "title": "1. Compare planetary diameters", "subtitle": "Equatorial diameter in kilometers", "unit": " km", "data": [
      { "label": "Jupiter", "value": 139820 },
      { "label": "Saturn", "value": 116460 },
      { "label": "Uranus", "value": 50724 },
      { "label": "Neptune", "value": 49244 },
      { "label": "Earth", "value": 12742 },
      { "label": "Venus", "value": 12104 },
      { "label": "Mars", "value": 6779 },
      { "label": "Mercury", "value": 4879 }
    ] } },
    { "type": "ui", "component": "Chart", "props": { "type": "horizontalBar", "accent": "multi", "title": "2. Compare distances from the Sun", "subtitle": "Average orbital distance (million km)", "unit": "M km", "data": [
      { "label": "Neptune", "value": 4495.1 },
      { "label": "Uranus", "value": 2872.5 },
      { "label": "Saturn", "value": 1433.5 },
      { "label": "Jupiter", "value": 778.5 },
      { "label": "Mars", "value": 227.9 },
      { "label": "Earth", "value": 149.6 },
      { "label": "Venus", "value": 108.2 },
      { "label": "Mercury", "value": 57.9 }
    ] } },
    { "type": "ui", "component": "Gallery", "props": { "title": "3. Iconic planetary discoveries", "images": [
      { "query": "Jupiter Great Red Spot NASA Juno", "title": "Jupiter", "caption": "A giant anticyclonic storm wider than Earth." },
      { "query": "Saturn rings Cassini NASA", "title": "Saturn", "caption": "Icy ring arcs spanning over 282,000 km." },
      { "query": "Uranus Voyager 2 NASA blue", "title": "Uranus", "caption": "An ice giant rotating sideways at a 98° tilt." },
      { "query": "Neptune Voyager 2 NASA", "title": "Neptune", "caption": "Supersonic winds reaching 2,100 km/h." }
    ] } },
    { "type": "ui", "component": "MediaList", "props": { "title": "4. Step-by-step tour from the Sun", "showMaps": false, "numbered": true, "items": [
      { "title": "Inner rocky worlds (Mercury to Mars)", "description": "Compact silicate planets orbiting within 1.52 AU with thin or dense atmospheres.", "query": "Mercury Venus Earth Mars rocky planets NASA" },
      { "title": "The asteroid belt boundary", "description": "A rocky transition zone between Mars and Jupiter marking where ice could condense.", "query": "Ceres asteroid belt NASA Dawn photo" },
      { "title": "Gas giants (Jupiter & Saturn)", "description": "Hydrogen-helium titans dominating planetary mass and moon counts.", "query": "Jupiter Saturn gas giants NASA" },
      { "title": "Ice giants (Uranus & Neptune)", "description": "Cold methane-rich outer worlds orbiting between 19 AU and 30 AU.", "query": "Uranus Neptune ice giants NASA" }
    ] } }
  ]
}
</iui>
`;

export function buildContextualActionBar(prompt: string): string {
  const short = (prompt || 'this topic').trim().slice(0, 60);
  const envelope = JSON.stringify({
    protocol: 'r/md.e:m',
    version: '1.0',
    design: { font: 'rounded', palette: 'ocean', radius: 'lg' },
    segments: [
      {
        type: 'ui',
        component: 'ActionBar',
        props: {
          items: [
            { label: 'Visualize this', prompt: `Create an interactive visual breakdown explaining: ${short}`, icon: 'play' },
            { label: 'Step-by-step', prompt: `Break this down into an interactive timeline or walkthrough: ${short}`, icon: 'layers' },
            { label: 'Quiz me', prompt: `Create a 3-question interactive quiz on: ${short}`, icon: 'help' },
          ],
        },
      },
    ],
  });
  return `<iui>\n${envelope}\n</iui>`;
}

interface TopicDesignProfile {
  font: string;
  headingFont: string;
  palette: string;
  style: string;
  radius: string;
  fillHex: string;
  eyebrow: string;
}

function pickTopicDesign(prompt: string): TopicDesignProfile {
  const lower = (prompt || '').toLowerCase();
  if (/\b(solar|planet|space|galaxy|star|nasa|orbit|black hole|astronomy|rocket|mars|moon|cosmos)\b/.test(lower)) {
    return {
      font: 'rounded',
      headingFont: 'display',
      palette: 'midnight',
      style: 'elevated',
      radius: '2xl',
      fillHex: '#1E3A8A',
      eyebrow: 'COSMIC HIGHLIGHT',
    };
  }
  if (/\b(ocean|sea|trench|marine|water|reef|river|travel|trip|island|city|beach|guide|map|route)\b/.test(lower)) {
    return {
      font: 'rounded',
      headingFont: 'display',
      palette: 'ocean',
      style: 'soft',
      radius: '2xl',
      fillHex: '#0369A1',
      eyebrow: 'KEY HIGHLIGHT',
    };
  }
  if (/\b(recipe|cook|bake|cake|ramen|pasta|bread|food|dish|meal|coffee|tea|drink|dessert|kitchen)\b/.test(lower)) {
    return {
      font: 'editorial',
      headingFont: 'serif',
      palette: 'amber',
      style: 'editorial',
      radius: 'xl',
      fillHex: '#B45309',
      eyebrow: "CHEF'S NOTE",
    };
  }
  if (/\b(nature|forest|plant|animal|health|fitness|workout|body|biology|eco|climate|garden|green)\b/.test(lower)) {
    return {
      font: 'rounded',
      headingFont: 'display',
      palette: 'emerald',
      style: 'soft',
      radius: '2xl',
      fillHex: '#047857',
      eyebrow: 'CORE INSIGHT',
    };
  }
  if (/\b(wonder|history|ancient|empire|war|art|museum|book|poem|quote|story|culture|architecture|pyramid|castle)\b/.test(lower)) {
    return {
      font: 'serif',
      headingFont: 'editorial',
      palette: 'sunset',
      style: 'editorial',
      radius: 'xl',
      fillHex: '#9A3412',
      eyebrow: 'HISTORICAL NOTE',
    };
  }
  if (/\b(color|gradient|palette|design|fashion|music|creative|aesthetic|aurora|neon|logo|brand|canvas)\b/.test(lower)) {
    return {
      font: 'display',
      headingFont: 'handwritten',
      palette: 'rose',
      style: 'glass',
      radius: '2xl',
      fillHex: '#BE185D',
      eyebrow: 'DESIGN SPOTLIGHT',
    };
  }
  if (/\b(math|physics|calc|interest|compound|loan|mortgage|finance|money|invest|quantum|ai|code|data|stats|formula)\b/.test(lower)) {
    return {
      font: 'geometric',
      headingFont: 'display',
      palette: 'indigo',
      style: 'bordered',
      radius: 'xl',
      fillHex: '#3730A3',
      eyebrow: 'KEY TAKEAWAY',
    };
  }
  return {
    font: 'rounded',
    headingFont: 'display',
    palette: 'violet',
    style: 'soft',
    radius: '2xl',
    fillHex: '#5B21B6',
    eyebrow: 'AT A GLANCE',
  };
}

function extractVisualQuery(prompt: string): string {
  const cleaned = (prompt || '')
    .replace(
      /\b(give me|make me|show me|build me|create me|create an?|build an?|design an?|explain|visualize|compare|tell me|how to|how do i|what is|what are|interactive|step[- ]by[- ]step|collage|photo|photos|image|images|picture|chart|table|card|calculator|simulator|guide|for|the|our|with|where|can|click|see|its|and|all|to|of|in|on|from|that|this|please)\b/gi,
      ' '
    )
    .replace(/[^\w\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/).filter((w) => w.length > 2).slice(0, 5);
  return words.join(' ') || (prompt || 'modern editorial').trim().slice(0, 48);
}

function extractHighlightSentence(reply: string, prompt: string): string {
  const stripped = reply
    .replace(/<iui[\s\S]*?<\/iui>/gi, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = stripped.split(/(?<=[.!?])\s+/).filter((s) => s.length >= 28 && s.length <= 220);
  if (sentences.length > 0) {
    return sentences[0].trim();
  }
  return `Key highlights and visual breakdown for ${extractVisualQuery(prompt)}.`;
}

type DesignArchetype = 'place' | 'recipe' | 'entity' | 'trophy' | 'general';

function classifyDesignArchetype(prompt: string): DesignArchetype {
  const lower = (prompt || '').toLowerCase();
  if (
    /\b(recipe|cook|cooking|bake|baking|cake|pasta|ramen|biryani|curry|bread|cookie|cookies|soup|salad|pizza|dessert|dish|ingredients?|sauce|breakfast|dinner|lunch|smoothie)\b/.test(
      lower
    )
  ) {
    return 'recipe';
  }
  if (
    /\b(fifa|world cup|champions league|ucl|ballon d'?or|euro\b|copa america|olympics?|olympic games|nobel prize|oscar|academy award|grammy|super bowl|wimbledon|premier league|la liga|trophy|trophies|cup\b|championship|tournament)\b/.test(
      lower
    )
  ) {
    return 'trophy';
  }
  if (
    /\b(messi|ronaldo|cr7|pele|maradona|mbappe|haaland|neymar|zidane|federer|nadal|djokovic|jordan|lebron|kobe|bolt|einstein|tesla|newton|curie|da vinci|shakespeare|beethoven|mozart|gandhi|mandela|lincoln|napoleon|cleopatra|mona lisa|starry night|who is|biography|career of)\b/.test(
      lower
    )
  ) {
    return 'entity';
  }
  if (
    /\b(wonder|wonders|place|places|country|countries|region|city|cities|architecture|landmark|monument|pyramid|colosseum|taj mahal|petra|machu picchu|great wall|eiffel|louvre|acropolis|parthenon|angkor|temple|cathedral|castle|palace|canyon|island|mountain|volcano|desert|glacier|fjord|visit|explore|history of|about)\b/.test(
      lower
    )
  ) {
    return 'place';
  }
  return 'general';
}

function getIconicSlidesForSubject(prompt: string, archetype: DesignArchetype): Array<{
  query: string;
  title: string;
  caption: string;
  badge: string;
}> {
  const lower = (prompt || '').toLowerCase();
  if (/\bmessi\b/.test(lower)) {
    return [
      {
        query: "Lionel Messi holding Ballon d'Or trophy",
        title: "8× Ballon d'Or",
        caption: "The most Ballon d'Or awards in football history.",
        badge: 'Iconic Honor',
      },
      {
        query: 'Lionel Messi lifting FIFA World Cup trophy Qatar 2022',
        title: 'FIFA World Cup 2022',
        caption: 'Captained Argentina to global glory in Doha.',
        badge: 'World Champion',
      },
      {
        query: 'Lionel Messi UEFA Champions League trophy Barcelona',
        title: '4× Champions League',
        caption: 'Historic European dominance with FC Barcelona.',
        badge: 'Club Legend',
      },
      {
        query: 'Lionel Messi Copa America trophy Argentina',
        title: '2× Copa América',
        caption: 'Back-to-back South American titles (2021 & 2024).',
        badge: 'Captain',
      },
    ];
  }
  if (/\b(ronaldo|cr7)\b/.test(lower)) {
    return [
      {
        query: 'Cristiano Ronaldo UEFA Champions League trophy Real Madrid',
        title: '5× Champions League',
        caption: 'All-time Champions League top scorer and Mr. Champions League.',
        badge: 'Iconic Trophy',
      },
      {
        query: "Cristiano Ronaldo Ballon d'Or trophy ceremony",
        title: "5× Ballon d'Or",
        caption: 'Five-time winner recognized as one of the greatest ever.',
        badge: 'Individual Glory',
      },
      {
        query: 'Cristiano Ronaldo Euro 2016 trophy Portugal',
        title: 'UEFA Euro 2016',
        caption: "Led Portugal to their first major international trophy.",
        badge: 'Captain',
      },
      {
        query: 'Cristiano Ronaldo bicycle kick Juventus Champions League',
        title: 'Iconic Moments',
        caption: 'Record-shattering goals across England, Spain, and Italy.',
        badge: 'Record Breaker',
      },
    ];
  }
  if (/\b(fifa|world cup)\b/.test(lower)) {
    return [
      {
        query: 'FIFA World Cup trophy gold close up',
        title: 'The World Cup Trophy',
        caption: 'Solid 18-karat gold icon contested every four years since 1930.',
        badge: 'Iconic Trophy',
      },
      {
        query: 'Brazil FIFA World Cup winners celebration trophy',
        title: 'Brazil (5× Champions)',
        caption: 'The most successful nation in World Cup history.',
        badge: 'Record Holder',
      },
      {
        query: 'Argentina Lionel Messi World Cup 2022 trophy celebration',
        title: '2022 Champions',
        caption: 'Argentina won a thrilling final over France in Qatar.',
        badge: 'Latest Winner',
      },
      {
        query: 'FIFA World Cup stadium final crowd atmosphere',
        title: 'Global Spectacle',
        caption: 'Watched by over half the planet across 211 member associations.',
        badge: 'Global Event',
      },
    ];
  }
  if (/\b(champions league|ucl)\b/.test(lower)) {
    return [
      {
        query: 'UEFA Champions League trophy close up pitch',
        title: 'The Big Ears Trophy',
        caption: "Europe's most prestigious annual club football prize.",
        badge: 'Iconic Trophy',
      },
      {
        query: 'Real Madrid UEFA Champions League trophy celebration',
        title: 'Real Madrid (Record)',
        caption: 'All-time record champions with unmatched European pedigree.',
        badge: 'Most Titles',
      },
      {
        query: 'Cristiano Ronaldo Lionel Messi Champions League trophy',
        title: 'Legendary Achievers',
        caption: 'Iconic eras defined by historic goals and unforgettable comebacks.',
        badge: 'Icons',
      },
      {
        query: 'UEFA Champions League final stadium anthem night',
        title: 'Champions League Nights',
        caption: 'Famous knockout drama played under Europe’s brightest lights.',
        badge: 'Tournament',
      },
    ];
  }

  const subject = extractVisualQuery(prompt);
  if (archetype === 'entity') {
    return [
      {
        query: `${subject} trophy award iconic moment`,
        title: subject.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 26),
        caption: 'Signature career-defining honor and iconic moment.',
        badge: 'Signature Moment',
      },
      {
        query: `${subject} championship celebration`,
        title: 'Major Achievements',
        caption: 'Celebrated milestones and defining victories.',
        badge: 'Champion',
      },
      {
        query: `${subject} historic portrait action`,
        title: 'Legacy & Impact',
        caption: 'Enduring influence remembered across generations.',
        badge: 'Legacy',
      },
      {
        query: `${subject} medal record ceremony`,
        title: 'Records & Honors',
        caption: 'Career benchmarks and historic recognition.',
        badge: 'Record',
      },
    ];
  }

  return [
    {
      query: `${subject} trophy iconic photo`,
      title: subject.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 26),
      caption: 'The iconic symbol and global highlight.',
      badge: 'Iconic',
    },
    {
      query: `${subject} winners celebration ceremony`,
      title: 'Champions & Achievers',
      caption: 'Memorable winners lifting the prize.',
      badge: 'Achievers',
    },
    {
      query: `${subject} historic final stadium`,
      title: 'Historic Moments',
      caption: 'Unforgettable stages and defining finals.',
      badge: 'History',
    },
    {
      query: `${subject} record highlight crowd`,
      title: 'Records & Legacy',
      caption: 'All-time records and global reach.',
      badge: 'Records',
    },
  ];
}

function insertLeadEnvelopeAtTop(text: string, leadBlock: string): string {
  const trimmed = text.trim();
  if (!trimmed) return leadBlock;

  // If reply starts with a fenced block, <iui>, table, or list, prepend directly above
  if (/^(<iui\b|```|\||[-*+]\s|\d+\.\s)/i.test(trimmed)) {
    return `${leadBlock}\n\n${trimmed}`;
  }

  // Split by blank lines to check the opening intro block
  const parts = trimmed.split(/\n\n+/);
  const first = parts[0] || '';
  const firstHasIui = /<iui\b|```/i.test(first);

  // If the first chunk is just a short markdown heading and the second is a short intro line, place right after both
  if (/^#{1,3}\s+/.test(first) && parts.length >= 2) {
    const second = parts[1];
    const combinedLen = first.length + second.length;
    if (!/<iui\b|```|\||^[-*+]\s|^\d+\.\s/im.test(second) && combinedLen <= 420) {
      return `${first}\n\n${second}\n\n${leadBlock}\n\n${parts.slice(2).join('\n\n')}`.trim();
    }
    return `${first}\n\n${leadBlock}\n\n${parts.slice(1).join('\n\n')}`.trim();
  }

  // Keep a crisp 1–2 sentence opening paragraph above the carousel/gallery
  if (!firstHasIui && first.length <= 360) {
    const rest = parts.slice(1).join('\n\n').trim();
    return rest ? `${first}\n\n${leadBlock}\n\n${rest}` : `${first}\n\n${leadBlock}`;
  }

  // Otherwise prepend directly at the top
  return `${leadBlock}\n\n${trimmed}`;
}

function enforceDesignFloorOnReply(
  reply: string,
  userPrompt: string,
  topic: TopicDesignProfile
): string {
  const archetype = classifyDesignArchetype(userPrompt);
  const designObj = {
    font: topic.font,
    headingFont: topic.headingFont,
    palette: topic.palette,
    style: topic.style,
    radius: topic.radius,
  };

  let hasCustomFont = false;
  let hasCollage = false;
  let hasCarousel = false;
  let hasColoredBox = false;
  let hasDropdown = false;
  let hasActionBar = false;
  let patchedFirstBlock = false;
  const hoistedLeadSegments: any[] = [];

  const updated = reply.replace(/<iui>([\s\S]*?)<\/iui>/gi, (full, inner, offset: number) => {
    try {
      const parsed = JSON.parse(String(inner).trim());
      if (!parsed || typeof parsed !== 'object') return full;

      // Check existing design font & palette
      const d = parsed.design;
      if (d && typeof d === 'object' && d.font && d.font !== 'sans' && d.palette && d.palette !== 'monochrome') {
        hasCustomFont = true;
      }

      const rawStr = JSON.stringify(parsed);
      if (/"component"\s*:\s*"(Gallery|ImageGroup)"/i.test(rawStr)) {
        hasCollage = true;
      }
      if (
        /"component"\s*:\s*"Carousel"/i.test(rawStr) ||
        /"layout"\s*:\s*"carousel"/i.test(rawStr)
      ) {
        hasCarousel = true;
      }
      if (
        /"(fill|bg)"\s*:\s*"#[0-9a-fA-F]{3,6}"/i.test(rawStr) ||
        /"component"\s*:\s*"(ColorSwatches|ColorEngine)"/i.test(rawStr)
      ) {
        hasColoredBox = true;
      }
      if (
        /"component"\s*:\s*"(Select|PromptBuilder)"/i.test(rawStr) ||
        /"type"\s*:\s*"select"/i.test(rawStr)
      ) {
        hasDropdown = true;
      }
      if (/"component"\s*:\s*"ActionBar"/i.test(rawStr)) {
        hasActionBar = true;
      }

      // If the AI placed a Carousel far down in the response (> 360 chars after start), hoist it to the top
      let hoistedHere = false;
      if (Array.isArray(parsed.segments) && offset > 360) {
        const remaining: any[] = [];
        for (const seg of parsed.segments) {
          const isCarouselSeg =
            seg &&
            typeof seg === 'object' &&
            (String(seg.component || '').toLowerCase() === 'carousel' ||
              (String(seg.component || '').toLowerCase() === 'gallery' &&
                String(seg.props?.layout || '').toLowerCase() === 'carousel'));
          if (isCarouselSeg) {
            hoistedLeadSegments.push(seg);
            hoistedHere = true;
          } else {
            remaining.push(seg);
          }
        }
        if (hoistedHere) {
          if (remaining.length === 0) {
            return '';
          }
          parsed.segments = remaining;
        }
      }

      // Upgrade missing/default design on the first envelope automatically
      if (!patchedFirstBlock && (!d || !d.font || d.font === 'sans' || !d.palette || d.palette === 'monochrome')) {
        parsed.design = { ...(d || {}), ...designObj };
        hasCustomFont = true;
        patchedFirstBlock = true;
        return `<iui>\n${JSON.stringify(parsed)}\n</iui>`;
      }
      patchedFirstBlock = true;
      if (hoistedHere) {
        return `<iui>\n${JSON.stringify(parsed)}\n</iui>`;
      }
      return full;
    } catch {
      return full;
    }
  });

  const cleanedUpdated = updated.replace(/\n{3,}/g, '\n\n').trim();

  const subjectClean = extractVisualQuery(userPrompt);
  const subjectTitle = subjectClean.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 48);
  const leadSegments: any[] = [...hoistedLeadSegments];
  const tailSegments: any[] = [];

  // 1. Lead visuals FIRST: Carousel at the very top, then Gallery collage (if missing), then spotlight Box
  if ((archetype === 'trophy' || archetype === 'entity') && !hasCarousel) {
    leadSegments.unshift({
      type: 'ui',
      component: 'Carousel',
      props: {
        title:
          archetype === 'entity'
            ? `${subjectTitle} — Iconic Moments`
            : `${subjectTitle} — Highlights Carousel`,
        autoPlay: true,
        images: getIconicSlidesForSubject(userPrompt, archetype),
      },
    });
    // Carousel satisfies the visual gallery requirement for trophy/entity topics
    hasCollage = true;
  }

  if (!hasCollage && !hasCarousel) {
    if (archetype === 'place') {
      leadSegments.push({
        type: 'ui',
        component: 'Gallery',
        props: {
          title: `${subjectTitle} — Photo Collage`,
          images: [
            { query: `${subjectClean} panoramic aerial view`, title: 'Panoramic View', caption: 'Sweeping iconic perspective of the destination.', badge: 'Highlight' },
            { query: `${subjectClean} famous architecture landmark`, title: 'Iconic Architecture', caption: 'Distinctive craft, heritage, and monumental design.', badge: 'Landmark' },
            { query: `${subjectClean} sunset golden hour`, title: 'Golden Hour', caption: 'Atmospheric view at sunrise or sunset light.', badge: 'Must See' },
            { query: `${subjectClean} culture local detail`, title: 'Culture & Heritage', caption: 'Living traditions and close-up craftsmanship.', badge: 'Heritage' },
          ],
        },
      });
    } else {
      leadSegments.push({
        type: 'ui',
        component: 'Gallery',
        props: {
          title: 'Visual photo collage',
          query: subjectClean,
          count: 4,
        },
      });
    }
  }

  if (!hasColoredBox) {
    leadSegments.push({
      type: 'ui',
      component: 'Box',
      props: {
        fill: topic.fillHex,
        eyebrow:
          archetype === 'place'
            ? 'SUPER HIGHLIGHT'
            : archetype === 'trophy' || archetype === 'entity'
            ? 'ICONIC SPOTLIGHT'
            : topic.eyebrow,
        title: subjectTitle,
        text: extractHighlightSentence(reply, userPrompt),
      },
    });
  }

  // 2. Tail interactive widgets at the end: Recipe customization dropdown, OrgLogo badges, ActionBar chips
  if (archetype === 'recipe' && !hasDropdown) {
    tailSegments.push({
      type: 'ui',
      component: 'PromptBuilder',
      props: {
        title: `Customize your ${subjectTitle}:`,
        subtitle: 'Pick your preferred plan, amount, or ingredient swap to continue chatting.',
        submitLabel: 'Update recipe',
        promptPrefix: `Adapt my ${subjectTitle} recipe with these choices:`,
        questions: [
          {
            id: 'servings_plan',
            question: 'Portion / Amount',
            type: 'select',
            options: ['2 servings (Quick)', '4 servings (Standard)', '6 servings (Family)', '8+ servings (Meal prep)'],
            defaultValue: '4 servings (Standard)',
          },
          {
            id: 'ingredient_swap',
            question: 'Ingredient & Diet Swap',
            type: 'select',
            options: ['Classic original', 'Healthier / Lighter', 'Vegetarian / Plant-based', 'Gluten-free swap', 'Extra spicy / Bold'],
            defaultValue: 'Classic original',
          },
          {
            id: 'cooking_plan',
            question: 'Cooking Plan',
            type: 'select',
            options: ['One-pan 30 min', 'Traditional full method', 'Make-ahead prep plan'],
            defaultValue: 'Traditional full method',
          },
        ],
      },
    });
  }

  // Auto-surface exact official country flags whenever countries are featured/mentioned
  const mentionedCountries = detectMentionedCountries(userPrompt, 4);
  if (mentionedCountries.length === 0) {
    mentionedCountries.push(...detectMentionedCountries(reply, 3));
  }
  const uniqueCountries = mentionedCountries.filter(
    (c, i, arr) => arr.findIndex((x) => x.code === c.code) === i
  ).slice(0, 4);

  const alreadyHasFlagForAll = uniqueCountries.every((c) =>
    new RegExp(`"countryCode"\\s*:\\s*"${c.code}"|"flagcdn\\.com/w\\d+/${c.code}\\.png"`, 'i').test(cleanedUpdated)
  );
  if (uniqueCountries.length > 0 && !alreadyHasFlagForAll) {
    const flagWidget = {
      type: 'ui',
      component: 'OrgLogo',
      props: {
        title: uniqueCountries.length === 1 ? 'Country Flag' : 'Countries & Flags',
        compact: true,
        items: uniqueCountries.map((c) => ({
          name: c.name,
          kind: 'flag',
          countryCode: c.code,
          flagUrl: c.flagUrl,
          subtitle: 'Official National Flag',
        })),
      },
    };
    // Place flags right at the top for country/place queries so they're immediately visible!
    if (archetype === 'place' || uniqueCountries.some((c) => new RegExp(`\\b${c.name}\\b`, 'i').test(userPrompt))) {
      leadSegments.push(flagWidget);
    } else {
      tailSegments.push(flagWidget);
    }
  }

  // Auto-surface real official logos for mentioned organizations, clubs & governments
  const hasOrgLogo = /"component"\s*:\s*"OrgLogo"/i.test(cleanedUpdated);
  if (!hasOrgLogo) {
    const mentioned = detectMentionedOrgs(`${userPrompt}\n${reply}`, 4);
    if (mentioned.length > 0) {
      tailSegments.push({
        type: 'ui',
        component: 'OrgLogo',
        props: {
          title: mentioned.length === 1 ? 'Featured Organization' : 'Featured Organizations',
          compact: true,
          items: mentioned,
        },
      });
    }
  }

  if (!hasActionBar && (archetype === 'place' || archetype === 'recipe' || archetype === 'trophy' || archetype === 'entity')) {
    const chips =
      archetype === 'recipe'
        ? [
            { label: 'Ingredient swaps', prompt: `Suggest smart ingredient substitutions for ${subjectTitle}`, icon: 'refresh' },
            { label: 'Pair with a side', prompt: `What side dishes and drinks pair best with ${subjectTitle}?`, icon: 'utensils' },
            { label: 'Common mistakes', prompt: `What are the top mistakes to avoid when making ${subjectTitle}?`, icon: 'alert-triangle' },
          ]
        : archetype === 'place'
        ? [
            { label: 'Best time to visit', prompt: `When is the best season to visit ${subjectTitle} and why?`, icon: 'sun' },
            { label: 'Hidden gems', prompt: `Show lesser-known highlights and facts about ${subjectTitle}`, icon: 'compass' },
            { label: 'Plan a day route', prompt: `Create a 1-day interactive route map for ${subjectTitle}`, icon: 'map-pin' },
          ]
        : [
            { label: 'All-time records', prompt: `Show the top records and achievers in a table for ${subjectTitle}`, icon: 'trophy' },
            { label: 'Compare rivals', prompt: `Compare the greatest rivals or winners related to ${subjectTitle}`, icon: 'scale' },
            { label: 'Quiz me', prompt: `Create a 3-question interactive quiz about ${subjectTitle}`, icon: 'help' },
          ];
    tailSegments.push({
      type: 'ui',
      component: 'ActionBar',
      props: { items: chips },
    });
  }

  if (leadSegments.length === 0 && tailSegments.length === 0 && hasCustomFont) {
    return cleanedUpdated;
  }

  let result = cleanedUpdated;

  if (leadSegments.length > 0) {
    const leadEnvelope = JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      design: designObj,
      segments: leadSegments,
    });
    result = insertLeadEnvelopeAtTop(result, `<iui>\n${leadEnvelope}\n</iui>`);
  }

  if (tailSegments.length > 0) {
    const tailEnvelope = JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      design: designObj,
      segments: tailSegments,
    });
    result = `${result.trim()}\n\n<iui>\n${tailEnvelope}\n</iui>`;
  }

  return result;
}

export function ensureInlineIUI(reply: string, userPrompt: string, protocol: string): string {
  if (!reply) return reply;
  if (protocol === 'r/md.e:c' || protocol === 'r/md.e:t') return reply;
  // Skip trivial one-word greetings even if protocol was auto-detected
  if (userPrompt.trim().length <= 14 && /^(hi|hey|hello|thanks?|thank you|ok|okay|yo|sup)[!.\s]*$/i.test(userPrompt.trim())) {
    return reply;
  }

  const topic = pickTopicDesign(userPrompt);

  // If the AI already emitted an <iui> block, guarantee custom font + collage + colored text area
  if (/<iui\b/i.test(reply)) {
    return enforceDesignFloorOnReply(reply, userPrompt, topic);
  }

  const fallbackWidget = buildFallbackIUISegment(userPrompt);
  if (fallbackWidget) {
    const combined = `${reply.trim()}\n\n${fallbackWidget}`;
    return enforceDesignFloorOnReply(combined, userPrompt, topic);
  }

  // Even when only plain markdown or svg/mermaid was emitted, inject custom font + colored box + collage + action bar
  const combined = `${reply.trim()}\n\n${buildContextualActionBar(userPrompt)}`;
  return enforceDesignFloorOnReply(combined, userPrompt, topic);
}

export function buildFallbackIUISegment(prompt: string): string | null {
  const lower = prompt.toLowerCase();

  if (/\b(function|script|sql|regex|debug|syntax)\b/.test(lower) && !/\binteractive\b/.test(lower)) {
    return null;
  }

  if (/\b(solar system|planets?|planetary|orbit|orbits)\b/.test(lower)) {
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'Hero',
          props: {
            variant: 'minimal',
            eyebrow: 'INTERACTIVE 3D EXPLORER',
            title: 'Explore the Solar System',
            subtitle:
              'Drag to rotate the 3D orbits, switch between Size Scale and Distance Scale, and click any planet to inspect its real photo, moons, gravity, and temperature.',
          },
        },
        {
          type: 'ui',
          component: 'Explorer3D',
          props: {
            title: 'SOLAR SYSTEM EXPLORER',
            preset: 'solar-system',
            badge: '8 planets',
            show3D: true,
            showSun: true,
          },
        },
        {
          type: 'ui',
          component: 'Chart',
          props: {
            type: 'horizontalBar',
            accent: 'multi',
            title: '1. Compare planetary sizes',
            subtitle: 'Equatorial diameter in kilometers',
            unit: ' km',
            data: [
              { label: 'Jupiter', value: 139820 },
              { label: 'Saturn', value: 116460 },
              { label: 'Uranus', value: 50724 },
              { label: 'Neptune', value: 49244 },
              { label: 'Earth', value: 12742 },
              { label: 'Venus', value: 12104 },
              { label: 'Mars', value: 6779 },
              { label: 'Mercury', value: 4879 },
            ],
          },
        },
        {
          type: 'ui',
          component: 'Chart',
          props: {
            type: 'horizontalBar',
            accent: 'multi',
            title: '2. Compare distances from the Sun',
            subtitle: 'Average orbital distance (million km)',
            unit: 'M km',
            footnote: 'Neptune orbits nearly 78× farther from the Sun than Mercury.',
            data: [
              { label: 'Neptune', value: 4495.1 },
              { label: 'Uranus', value: 2872.5 },
              { label: 'Saturn', value: 1433.5 },
              { label: 'Jupiter', value: 778.5 },
              { label: 'Mars', value: 227.9 },
              { label: 'Earth', value: 149.6 },
              { label: 'Venus', value: 108.2 },
              { label: 'Mercury', value: 57.9 },
            ],
          },
        },
        {
          type: 'ui',
          component: 'Gallery',
          props: {
            title: '3. Important discoveries',
            images: [
              {
                query: 'Jupiter Great Red Spot NASA Juno photograph',
                title: 'Jupiter',
                caption: 'A giant swirling storm wider than Earth.',
              },
              {
                query: 'Saturn rings Cassini NASA photograph',
                title: 'Saturn',
                caption: 'Bright icy rings spanning over 282,000 km.',
              },
              {
                query: 'Uranus Voyager 2 NASA photograph',
                title: 'Uranus',
                caption: 'An ice giant rotating sideways at a 98° tilt.',
              },
              {
                query: 'Neptune Voyager 2 NASA photograph',
                title: 'Neptune',
                caption: 'Deep blue world with winds above 2,100 km/h.',
              },
            ],
          },
        },
        {
          type: 'ui',
          component: 'MediaList',
          props: {
            title: '4. Step-by-step tour of the Solar System',
            showMaps: false,
            numbered: true,
            items: [
              {
                title: 'The Sun (our host star)',
                description: 'Contains 99.86% of the Solar System mass, driving gravity and light for every orbit.',
                query: 'Sun solar flare NASA SDO photograph',
              },
              {
                title: 'Inner rocky planets',
                description: 'Mercury, Venus, Earth, and Mars — compact dense worlds orbiting close to the Sun.',
                query: 'Earth planet Blue Marble NASA Apollo photograph',
              },
              {
                title: 'Gas giants',
                description: 'Jupiter and Saturn dominate planetary mass with turbulent cloud bands and huge moon systems.',
                query: 'Saturn Cassini NASA photograph',
              },
              {
                title: 'Ice giants',
                description: 'Uranus and Neptune orbit in the cold outer frontier with methane-tinted atmospheres.',
                query: 'Neptune planet NASA Voyager photograph',
              },
            ],
          },
        },
      ],
    })}\n</iui>`;
  }

  if (/\bpercentage\b/.test(lower) && /\bcalculator\b/.test(lower)) {
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'Column',
          props: { gap: 'sm' },
          children: [
            {
              component: 'Calculator',
              props: {
                mode: 'percentage',
                title: 'Percentage Calculator',
                precision: 2,
                initialA: 250,
                initialB: 15,
              },
            },
            {
              component: 'ActionBar',
              props: {
                items: [
                  { label: 'Quiz me', prompt: 'Give me 3 quick percentage practice questions', icon: 'help' },
                  { label: 'Real examples', prompt: 'Show real-world percentage examples in a table', icon: 'table' },
                ],
              },
            },
          ],
        },
      ],
    })}\n</iui>`;
  }

  if (/\b(compound|interest|savings|loan|mortgage|invest)\b/.test(lower)) {
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:ui',
      version: '1.0',
      state: { principal: 10000, rate: 8, years: 10, freq: 1 },
      segments: [
        {
          type: 'ui',
          component: 'Card',
          props: { title: 'Compound Interest Calculator', badge: 'Live calculator', badgeColor: 'green' },
          children: [
            {
              component: 'Stat',
              props: {
                label: 'Future value',
                value: '{{currency(principal * pow(1 + rate / 100 / freq, freq * years))}}',
                variant: 'inline',
                color: 'green',
              },
            },
            {
              component: 'SplitBar',
              props: {
                leftLabel: 'Starting amount: {{currency(principal)}}',
                rightLabel: '+{{currency(principal * pow(1 + rate / 100 / freq, freq * years) - principal)}}',
                leftValue: '{{principal}}',
                rightValue: '{{max(0, principal * pow(1 + rate / 100 / freq, freq * years) - principal)}}',
                leftCaption: 'Principal',
                rightCaption: 'Interest earned',
                accent: 'emerald',
              },
            },
            { component: 'Divider' },
            { component: 'Title', props: { text: 'Adjust your investment' } },
            {
              component: 'Slider',
              props: { label: 'Starting amount', bind: 'principal', min: 100, max: 100000, step: 100, prefix: '$' },
            },
            {
              component: 'Slider',
              props: { label: 'Annual interest rate', bind: 'rate', min: 0, max: 30, step: 0.5, unit: '%' },
            },
            {
              component: 'Slider',
              props: { label: 'Duration', bind: 'years', min: 1, max: 50, step: 1, unit: ' years' },
            },
            { component: 'Divider' },
            {
              component: 'RadioGroup',
              props: {
                label: 'Compounding frequency',
                bind: 'freq',
                options: [
                  { label: 'Annually', value: 1 },
                  { label: 'Quarterly', value: 4 },
                  { label: 'Monthly', value: 12 },
                ],
              },
            },
            { component: 'Divider' },
            {
              component: 'Chart',
              props: {
                type: 'area',
                title: 'Growth chart',
                subtitle: 'Investment value over time',
                badge: 'Projected',
                prefix: '$',
                accent: 'emerald',
                showPeak: true,
                borderless: true,
                footnote: 'Illustrative projection. Values update with your sliders.',
                series: {
                  xVar: 'yr',
                  from: 0,
                  to: 'years',
                  labelFormat: '{{yr}} yr',
                  formula: 'principal * pow(1 + rate / 100 / freq, freq * yr)',
                },
              },
            },
            {
              component: 'Table',
              props: {
                title: 'Year-by-year breakdown',
                columns: ['Year', 'Balance', 'Interest earned'],
                searchable: false,
                columnColors: [null, null, 'green'],
                generateRows: {
                  rowVar: 'yr',
                  from: 0,
                  to: 'years',
                  maxRows: 6,
                  cells: [
                    '{{yr}}',
                    '{{currency(principal * pow(1 + rate / 100 / freq, freq * yr))}}',
                    '{{currency(principal * pow(1 + rate / 100 / freq, freq * yr) - principal)}}',
                  ],
                },
              },
            },
            {
              component: 'Button',
              props: { label: 'Reset calculator', icon: 'reset', variant: 'outline', fullWidth: true },
              events: { onclick: ['reset'] },
            },
          ],
        },
      ],
    })}\n</iui>`;
  }

  if (/\bcalculator\b/.test(lower)) {
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:ui',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'Calculator',
          props: { mode: 'standard', title: 'Calculator', precision: 4 },
        },
      ],
    })}\n</iui>`;
  }

  if (/\b(timer|pomodoro|stopwatch|countdown)\b/.test(lower)) {
    const isStopwatch = /\bstopwatch\b/.test(lower);
    const seconds = /\bpomodoro\b/.test(lower) ? 1500 : 300;
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:ui',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'Timer',
          props: {
            mode: isStopwatch ? 'stopwatch' : 'countdown',
            seconds,
            title: /\bpomodoro\b/.test(lower) ? 'Focus Timer' : isStopwatch ? 'Stopwatch' : 'Timer',
          },
        },
      ],
    })}\n</iui>`;
  }

  if (/\bcounter\b/.test(lower)) {
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:ui',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'Counter',
          props: { title: 'Counter', initial: 0, step: 1 },
        },
      ],
    })}\n</iui>`;
  }

  if (/\b(trip|itinerary|route|travel|city guide|sightseeing|day plan)\b/.test(lower)) {
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'PromptBuilder',
          props: {
            title: 'Customize your route preferences:',
            submitLabel: 'Update plan',
            questions: [
              {
                id: 'pace',
                question: 'Route pace & style',
                type: 'select',
                options: ['Balanced highlights', 'Relaxed pace', 'Packed full-day', 'Food & local markets'],
                defaultValue: 'Balanced highlights',
              },
              {
                id: 'transport',
                question: 'Preferred transport',
                type: 'radio',
                options: ['Private car', 'Rideshare / taxi', 'Public transit', 'Walking + short rides'],
                defaultValue: 'Private car',
              },
            ],
          },
        },
      ],
    })}\n</iui>`;
  }

  if (/\b(recipe|cook|cooking|bake|baking|cake|pasta|bread|cookie|cookies|soup|salad|pizza|dessert|dish|ingredients)\b/.test(lower)) {
    const cleanedSubject = prompt
      .replace(/\b(give me|make me|show me|how to make|how do i make|recipe for|a recipe for|please|interactive|can you)\b/gi, '')
      .replace(/[^\w\s'-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const dishTitle = cleanedSubject
      ? cleanedSubject.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 48)
      : 'Homemade Chef Recipe';
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      state: { servings: 4 },
      segments: [
        {
          type: 'ui',
          component: 'Card',
          props: {
            imageQuery: cleanedSubject || dishTitle,
            title: dishTitle,
            tags: ['Homemade', 'Step-by-step', 'Fresh'],
            metrics: [
              { icon: 'clock', value: '15 min', label: 'Prep' },
              { icon: 'flame', value: '25 min', label: 'Cook' },
              { icon: 'award', value: 'Easy', label: 'Difficulty' },
            ],
          },
          children: [
            {
              component: 'SegmentedControl',
              props: {
                label: 'Choose your servings',
                bind: 'servings',
                variant: 'pills',
                fullWidth: true,
                options: [
                  { label: '2 servings', value: 2 },
                  { label: '4 servings', value: 4 },
                  { label: '8 servings', value: 8 },
                ],
              },
            },
            {
              component: 'Row',
              props: { justify: 'between', align: 'center' },
              children: [
                { component: 'Title', props: { text: 'Serving scale' } },
                { component: 'Badge', props: { text: '{{servings}} servings selected', color: 'green' } },
              ],
            },
          ],
        },
        {
          type: 'ui',
          component: 'List',
          props: {
            checkable: true,
            title: 'Tools & Equipment Needed',
            items: [
              { title: 'Mixing bowls & whisk', description: 'One large bowl for dry mix, one medium for wet mix.', icon: 'utensils' },
              { title: 'Measuring cups / kitchen scale', description: 'Accurate ratios make every batch consistent.', icon: 'scale' },
              { title: 'Main pan, skillet, or baking tin', description: 'Prepped with parchment paper or light oil.', icon: 'flame' },
              { title: 'Timer & spatula', description: 'Track exact heat timing and fold gently.', icon: 'timer' },
            ],
          },
        },
        {
          type: 'ui',
          component: 'MediaList',
          props: {
            title: 'Plan of 3 — Step-by-Step',
            topic: dishTitle,
            showMaps: false,
            numbered: true,
            items: [
              {
                title: '1. Prep ingredients & tools',
                description: 'Measure every ingredient, preheat your oven or pan, and set out your tools for a smooth workflow.',
                query: `${dishTitle} ingredients prep bowls kitchen`,
              },
              {
                title: '2. Cook & build flavor',
                description: 'Combine wet and dry components steadily, manage heat carefully, and cook until golden and aromatic.',
                query: `${dishTitle} cooking pan mixing preparation`,
              },
              {
                title: '3. Rest, plate & serve',
                description: 'Allow brief resting time for peak texture, garnish nicely, and serve fresh.',
                query: `${dishTitle} plated finished dish`,
              },
            ],
          },
        },
        {
          type: 'ui',
          component: 'PromptBuilder',
          props: {
            title: `Customize your ${dishTitle}:`,
            subtitle: 'Select ingredients, amount, or plan to keep refining this recipe.',
            submitLabel: 'Update recipe',
            promptPrefix: `Adapt my ${dishTitle} recipe with these choices:`,
            questions: [
              {
                id: 'servings_plan',
                question: 'Portion / Amount',
                type: 'select',
                options: ['2 servings (Quick)', '4 servings (Standard)', '6 servings (Family)', '8+ servings (Meal prep)'],
                defaultValue: '4 servings (Standard)',
              },
              {
                id: 'ingredient_swap',
                question: 'Ingredient / Diet Option',
                type: 'select',
                options: ['Classic original', 'Healthier / Lighter', 'Vegetarian / Plant-based', 'Gluten-free swap', 'Extra bold / Spicy'],
                defaultValue: 'Classic original',
              },
              {
                id: 'cooking_plan',
                question: 'Plan Style',
                type: 'select',
                options: ['Quick 30-min plan', 'Full traditional method', 'Make-ahead prep plan'],
                defaultValue: 'Full traditional method',
              },
            ],
          },
        },
      ],
    })}\n</iui>`;
  }

  if (/\b(steps|walkthrough|guide|tutorial|how to|workout|exercise)\b/.test(lower)) {
    const topicClean = prompt
      .replace(/\b(give me|show me|how to|guide for|tutorial for|workout for|please)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 42);
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'MediaList',
          props: {
            title: topicClean ? `${topicClean} — Visual Guide` : 'Guided Visual Steps',
            showMaps: false,
            numbered: true,
            items: [
              { title: 'Prepare essentials', description: 'Gather everything you need and review the main goal first.', query: topicClean || 'preparation desk tools' },
              { title: 'Core technique', description: 'Follow the main sequence steadily and focus on form and timing.', query: topicClean ? `${topicClean} technique` : 'hands working step' },
              { title: 'Finish & verify', description: 'Check your final result and make any quick finishing adjustments.', query: topicClean ? `${topicClean} finished` : 'completed project' },
            ],
          },
        },
      ],
    })}\n</iui>`;
  }

  if (/\b(plan|roadmap|checklist|routine|todo)\b/.test(lower)) {
    return `<iui>\n${JSON.stringify({
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [
        {
          type: 'ui',
          component: 'List',
          props: {
            checkable: true,
            title: 'Interactive Checklist',
            items: [
              { title: 'Clarify scope & goal', description: 'Define the key outcome first', icon: 'check-circle' },
              { title: 'Complete step 1', description: 'Focus on the smallest useful action', icon: 'zap' },
              { title: 'Review & refine', description: 'Measure progress and iterate', icon: 'trending-up' },
            ],
          },
        },
      ],
    })}\n</iui>`;
  }

  return null;
}

interface WebImageResult {
  src: string;
  source: 'web';
  alt: string;
  attribution: string;
  width?: number;
  height?: number;
}

const BING_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const imageSearchCache = new Map<string, { ts: number; data: WebImageResult[] }>();
const IMAGE_CACHE_TTL_MS = 30 * 60 * 1000;

const TRUSTED_EDITORIAL_DOMAINS =
  /(wikimedia\.org|wikipedia\.org|fifa\.com|uefa\.com|olympics\.com|nasa\.gov|britannica\.com|bbc\.(co\.uk|com)|espn\.com|skysports\.com|theguardian\.com|nytimes\.com|reuters\.com|apnews\.com|nationalgeographic\.com|guinnessworldrecords\.com|si\.com|goal\.com|imdb\.com|rollingstone\.com|smithsonianmag\.com|history\.com|unesco\.org|nobelprize\.org|cnn\.com|forbes\.com)/i;

const LOW_QUALITY_IMAGE_DOMAINS =
  /(istockphoto|alamy|dreamstime|123rf|depositphotos|vecteezy|shutterstock|gettyimages|pinterest|clipart|wallpaperaccess|wallpapercave|deviantart|tiktok|reddit|quora|ebay|etsy|redbubble|teespring|zazzle|memegenerator|imgflip|knowyourmeme|9gag|cheezburger|amazon\.|walmart\.|flipkart\.|daraz\.|alibaba\.|aliexpress\.|indiamart\.|shopify\.|bigbasket\.|ebay\.)/i;

const FIGURE_QUERY_RE =
  /\b(messi|ronaldo|pele|maradona|mbappe|haaland|neymar|zidane|federer|nadal|djokovic|jordan|lebron|kobe|bolt|einstein|tesla|newton|curie|da vinci|shakespeare|beethoven|mozart|gandhi|mandela|lincoln|napoleon|cleopatra|president|ceo|founder|scientist|author|artist|player|athlete|champion|actor|actress|singer|ballon|trophy|world cup|champions league|ucl)\b/i;

const IMAGE_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'photo', 'photos', 'image', 'images', 'best',
  'official', 'high', 'quality', 'picture', 'pictures', 'view', 'shot', 'shots',
  'real', 'hd', '4k', 'of', 'in', 'on', 'at', 'to', 'by', 'is', 'an', 'a',
]);

function getQueryTokens(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !IMAGE_STOP_WORDS.has(t));
}

function getTokenOverlap(tokens: string[], text: string): { hits: number; ratio: number } {
  if (tokens.length === 0) return { hits: 0, ratio: 1 };
  const lower = text.toLowerCase();
  let hits = 0;
  for (const tok of tokens) {
    if (lower.includes(tok)) hits++;
  }
  return { hits, ratio: hits / tokens.length };
}

function scoreImageCandidate(
  item: WebImageResult & { isPermanentOip?: boolean },
  query: string,
  isFigureQuery: boolean
): number {
  let score = 0;
  const relevanceText = `${item.alt} ${item.attribution}`.toLowerCase();
  const hay = `${item.alt} ${item.attribution} ${item.src}`.toLowerCase();
  const domain = (item.attribution || '').toLowerCase();
  const isFlagOrLogoQuery = /\b(flag|logo|crest|emblem|seal|coat\s+of\s+arms|badge)\b/i.test(query);

  // Subject keyword overlap MUST dominate scoring so unrelated images never beat on-topic ones!
  const tokens = getQueryTokens(query);
  const { hits, ratio } = getTokenOverlap(tokens, relevanceText);
  if (tokens.length > 0) {
    score += Math.round(ratio * 60);
    if (hits === 0) score -= 80;
    else if (tokens.length >= 2 && ratio < 0.5) score -= 35;
  }

  // Modest tie-breaker for permanent OIP thumbnails (never overrides topic relevance!)
  if (item.isPermanentOip) score += 14;
  if (domain.includes('flagcdn.com')) score += 60;
  if (domain.includes('wikipedia.org') || domain.includes('wikimedia.org')) score += 35;
  else if (TRUSTED_EDITORIAL_DOMAINS.test(domain)) score += 26;

  // Strongly penalize watermarked stock, memes, merch, clipart, screenshots, and retail/shopping packaging
  if (LOW_QUALITY_IMAGE_DOMAINS.test(hay)) score -= 95;
  if (/\b(watermark|t-?shirt|hoodie|mug|sticker|poster|toy|doll|figurine|coloring|drawing|sketch|cartoon|anime|meme|screenshot|collage)\b/i.test(hay)) {
    score -= 55;
  }
  if (!isFlagOrLogoQuery && /\b(buy\s+online|for\s+sale|add\s+to\s+cart|pack\s+of|\b\d+\s*(g|gm|gms|kg|ml|oz|lb)\b|packet|pouch|jar\s+price|bottle\s+price|mrp|wholesale)\b/i.test(item.alt)) {
    score -= 65;
  }

  // Iconic editorial bonus for public figures & trophies
  if (isFigureQuery) {
    if (/\b(trophy|award|ballon|holding|lifting|celebrat|official|portrait|ceremony|champion|final|medal|gold)\b/i.test(item.alt)) {
      score += 22;
    }
    if (item.width && item.height && item.width >= item.height * 0.85) {
      score += 6;
    }
  }

  return score;
}

async function searchBingImages(query: string, limit = 10): Promise<WebImageResult[]> {
  try {
    const res = await fetch(
      `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC2&first=1`,
      {
        headers: {
          'User-Agent': BING_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const matches = [...html.matchAll(/m="(\{[^"]+\})"/g)];
    const candidates: Array<WebImageResult & { isPermanentOip: boolean; score: number }> = [];
    const seenUrls = new Set<string>();
    const isFigureQuery = FIGURE_QUERY_RE.test(query);
    const wantsFlag = /\b(flag|flags|banner|country|nation)\b/i.test(query);
    const wantsLogo = /\b(logo|crest|emblem|seal|coat\s+of\s+arms|badge|symbol)\b/i.test(query);
    const queryTokens = getQueryTokens(query);

    // NEVER drop flags when searching for a country/flag, and NEVER drop logos/symbols when searching for a logo/crest!
    const noiseTerms = ['clipart', 'diagram', 'chart', 'graph', 'blank', 'watermark', 'shutterstock', 'gettyimages', 'istockphoto', 'alamy', 'dreamstime', '123rf'];
    if (!wantsFlag) noiseTerms.push('flag');
    if (!wantsLogo) noiseTerms.push('icon', 'vector', 'symbol', 'svg');
    const noiseRe = new RegExp(`\\b(${noiseTerms.join('|')})\\b`, 'i');

    for (const m of matches) {
      try {
        const raw = m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        const parsed = JSON.parse(raw);
        const turl = typeof parsed.turl === 'string' ? parsed.turl : '';
        const murl = typeof parsed.murl === 'string' ? parsed.murl : '';
        const purl = typeof parsed.purl === 'string' ? parsed.purl : '';
        const desc = String(parsed.desc || '').trim();

        if (!turl && !murl) continue;
        if (/\.svg(\?|$)/i.test(turl) || /\.svg(\?|$)/i.test(murl)) continue;
        if (noiseRe.test(desc) || noiseRe.test(turl)) continue;

        let domain = 'Web';
        if (purl) {
          try {
            domain = new URL(purl).hostname.replace(/^www\./, '');
          } catch {}
        }

        if (LOW_QUALITY_IMAGE_DOMAINS.test(domain)) continue;

        // MANDATORY RELEVANCE GATE: drop images with zero topic overlap against alt/page title/domain!
        if (queryTokens.length > 0 && desc) {
          const { hits, ratio } = getTokenOverlap(queryTokens, `${desc} ${domain}`);
          if (hits === 0) continue;
          if (queryTokens.length >= 2 && queryTokens.length <= 4 && ratio < 0.5) continue;
        }

        let finalThumb = turl;
        let isPermanentOip = false;
        if (turl.includes('mm.bing.net')) {
          const base = turl.split('&')[0].split('?')[0];
          const idMatch = turl.match(/[?&]id=([^&]+)/);
          const idVal = idMatch ? idMatch[1] : '';
          isPermanentOip = idVal.startsWith('OIP.');
          if (idVal) {
            const cropMode = wantsLogo ? 'c=0' : 'c=7';
            finalThumb = `${base}?id=${idVal}&w=720&h=480&${cropMode}&rs=1&qlt=88&pid=Api`;
          }
        } else if (/^https?:\/\//i.test(murl)) {
          finalThumb = murl;
        }

        if (!finalThumb) continue;

        const dedupKey = domain + '::' + (desc || query).slice(0, 32).toLowerCase();
        if (seenUrls.has(dedupKey) || seenUrls.has(finalThumb)) continue;
        seenUrls.add(dedupKey);
        seenUrls.add(finalThumb);

        const baseItem: WebImageResult & { isPermanentOip: boolean } = {
          src: finalThumb,
          source: 'web',
          alt: desc || query,
          attribution: domain,
          width: 720,
          height: 480,
          isPermanentOip,
        };
        const score = scoreImageCandidate(baseItem, query, isFigureQuery);
        if (score < 0) continue;
        candidates.push({ ...baseItem, score });

        if (candidates.length >= limit * 3) {
          break;
        }
      } catch {}
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates
      .slice(0, limit)
      .map(({ isPermanentOip: _p, score: _s, ...item }) => item);
  } catch {
    return [];
  }
}

async function searchGoogleCSEImages(query: string, limit = 8): Promise<WebImageResult[]> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const cx = process.env.GOOGLE_SEARCH_CX || process.env.GOOGLE_CSE_ID;
  if (!apiKey || !cx) return [];

  try {
    const res = await fetch(
      `https://www.googleapis.com/customsearch/v1?searchType=image&key=${encodeURIComponent(
        apiKey
      )}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(query)}&num=${Math.min(10, limit)}`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    const out: WebImageResult[] = [];

    for (const it of items) {
      const src = it.link || it.image?.thumbnailLink;
      if (!src || /\.svg(\?|$)/i.test(src)) continue;
      let domain = 'Google';
      try {
        domain = new URL(it.displayLink || it.link).hostname.replace(/^www\./, '');
      } catch {}

      out.push({
        src,
        source: 'web',
        alt: String(it.title || query).trim(),
        attribution: domain,
        width: it.image?.width,
        height: it.image?.height,
      });
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function searchWikiEntity(query: string): Promise<WebImageResult[]> {
  try {
    const wsRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query
      )}&srlimit=2&format=json&origin=*`,
      {
        headers: { 'User-Agent': 'CortexChats/1.0 (https://cortex-chats.app; contact@cortexchats.app)' },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!wsRes.ok) return [];
    const wsJson = await wsRes.json();
    const title = wsJson?.query?.search?.[0]?.title;
    if (!title) return [];

    // Verify Wikipedia hit actually matches query topic
    const queryTokens = getQueryTokens(query);
    if (queryTokens.length > 0 && getTokenOverlap(queryTokens, title).hits === 0) {
      return [];
    }

    const pageRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
        title
      )}&prop=pageimages&piprop=thumbnail&pithumbsize=960&format=json&origin=*`,
      {
        headers: { 'User-Agent': 'CortexChats/1.0 (https://cortex-chats.app; contact@cortexchats.app)' },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!pageRes.ok) return [];
    const pJson = await pageRes.json();
    const page: any = Object.values(pJson?.query?.pages || {})[0];
    if (page?.thumbnail?.source && !/\.svg(\?|$)/i.test(String(page.thumbnail.source))) {
      return [
        {
          src: page.thumbnail.source,
          source: 'web',
          alt: title,
          attribution: 'en.wikipedia.org',
          width: page.thumbnail.width,
          height: page.thumbnail.height,
        },
      ];
    }
  } catch {}
  return [];
}

const inflightServerImages = new Map<string, Promise<WebImageResult[]>>();

export async function searchWebImages(query: string, limit = 6): Promise<WebImageResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];
  const safeLimit = Math.max(1, Math.min(10, Math.floor(limit || 6)));

  // 0. Exact country flag query -> ALWAYS return the official verified flagcdn.com PNG immediately!
  const flagHit = lookupFlagForImageQuery(cleanQuery);
  if (flagHit) {
    return [
      {
        src: flagHit.largeFlagUrl,
        source: 'web',
        alt: `Official flag of ${flagHit.name}`,
        attribution: 'flagcdn.com',
        width: 640,
        height: 427,
      },
    ];
  }

  // Strip generic filler query words for better cache sharing across components
  const canonicalQuery = cleanQuery
    .replace(/\b(photos?|pictures?|images?|wallpapers?|portraits?|hd|4k|gallery|shots?)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim() || cleanQuery;
  const cacheKey = canonicalQuery.toLowerCase();

  const cached = imageSearchCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < IMAGE_CACHE_TTL_MS && cached.data.length > 0) {
    return cached.data.slice(0, safeLimit);
  }

  let inflight = inflightServerImages.get(cacheKey);
  if (!inflight) {
    inflight = (async () => {
      const targetPool = 10;
      const isFigureQuery = FIGURE_QUERY_RE.test(canonicalQuery);

      // 1. Google CSE (if configured)
      let results = await searchGoogleCSEImages(canonicalQuery, targetPool);

      // 2. For figures/trophies, fetch Bing + Wikipedia lead editorial photo in parallel
      if (results.length < targetPool) {
        const [bingResults, wikiResults] = await Promise.all([
          searchBingImages(canonicalQuery, targetPool),
          isFigureQuery ? searchWikiEntity(canonicalQuery) : Promise.resolve([]),
        ]);
        const merged = [...results, ...bingResults];
        for (const w of wikiResults) {
          if (!merged.some((r) => r.src === w.src)) merged.push(w);
        }
        results = merged;
      }

      // 3. Fallback: simplified query if multi-word query returned too few results
      if (results.length < 3 && canonicalQuery.split(/\s+/).length > 3) {
        const simplified = canonicalQuery.split(/\s+/).slice(0, 3).join(' ');
        const fallbackBing = await searchBingImages(simplified, targetPool);
        for (const it of fallbackBing) {
          if (!results.some((r) => r.src === it.src)) results.push(it);
        }
      }

      // 4. Add Wikipedia permanent thumbnail backup if pool is small or lacks permanent OIP hits
      const oipCount = results.filter((r) => r.src.includes('id=OIP.')).length;
      if (!isFigureQuery && (results.length === 0 || oipCount < 3)) {
        const wiki = await searchWikiEntity(canonicalQuery);
        for (const w of wiki) {
          if (!results.some((r) => r.src === w.src)) results.push(w);
        }
      }

      // 5. Final quality-score ranking so the sharpest, most authentic on-topic photos come first
      results.sort(
        (a, b) =>
          scoreImageCandidate({ ...b, isPermanentOip: b.src.includes('id=OIP.') }, canonicalQuery, isFigureQuery) -
          scoreImageCandidate({ ...a, isPermanentOip: a.src.includes('id=OIP.') }, canonicalQuery, isFigureQuery)
      );

      if (results.length > 0) {
        if (imageSearchCache.size >= 400) {
          const oldestKey = imageSearchCache.keys().next().value;
          if (oldestKey) imageSearchCache.delete(oldestKey);
        }
        imageSearchCache.set(cacheKey, { ts: Date.now(), data: results.slice(0, targetPool) });
      }
      return results;
    })().finally(() => {
      inflightServerImages.delete(cacheKey);
    });

    inflightServerImages.set(cacheKey, inflight);
  }

  const finalResults = await inflight;
  return finalResults.slice(0, safeLimit);
}
