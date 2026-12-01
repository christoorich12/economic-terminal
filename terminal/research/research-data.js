// Hand-authored placeholder research dataset — Development Preview / Sample
// Research, not live data (see research-badges.js for the visual treatment
// every widget that reads this module applies). Covers the 9 instruments
// named in the Phase 5 spec. QQQ/SPY are funds, not companies — their
// entries reuse the same schema shape with index/ETF-appropriate content
// (no "10-Q", no single-company thesis) rather than a separate schema.
//
// Every widget in the Research workspace (res-library-tools.js,
// res-reader-tools.js, res-context-tools.js, res-ai-tools.js) reads
// exclusively from this module — there is no per-widget hardcoded content.

export const RESEARCH_INSTRUMENTS = {
  NVDA: {
    ticker: 'NVDA', name: 'NVIDIA Corporation', kind: 'company',
    sector: 'Technology', industry: 'Semiconductors',
    blurb: 'Designs GPUs and AI accelerator systems (Hopper/Blackwell) and the CUDA software stack that has become the default platform for training and serving large models.',
    metrics: {
      marketCap: '$3.28T', price: '$134.20', peRatio: 41.6, forwardPE: 29.8,
      revenueGrowthYoY: '+69%', grossMargin: '74.8%', operatingMargin: '61.2%',
      fcfMargin: '46.5%', epsTTM: '$3.23', dividendYield: '0.03%',
    },
    thesis: {
      bullShort: 'Data-center compute demand still outstripping supply; Blackwell ramp extends the lead over merchant-silicon and custom-ASIC alternatives.',
      bearShort: 'Hyperscaler capex growth decelerates or shifts toward in-house silicon (TPU, Trainium, MTIA) faster than the bull case assumes.',
    },
    risks: [
      'Export-control changes to China materially reduce addressable data-center revenue with limited notice.',
      'Customer concentration — a handful of hyperscalers represent a large share of data-center revenue.',
      'Gross margin normalizes as Blackwell ramps and competitive ASIC pricing pressure builds.',
      'Multi-year capex cycle from hyperscalers proves less durable than consensus currently assumes.',
    ],
    catalysts: [
      'Blackwell Ultra / Rubin roadmap execution and yield ramp through FY2027.',
      'Sovereign AI build-outs (national compute programs) as a new demand bucket outside the traditional hyperscaler base.',
      'NVLink/networking attach rate expanding revenue per rack beyond the GPU itself.',
      'Enterprise on-prem inference adoption as a second demand wave behind training.',
    ],
    valuation: { verdict: 'Rich vs. broad market, defensible vs. own growth rate', method: 'Blended DCF + forward EV/EBITDA vs. semiconductor growth peers', fairValueRange: '$118 – $148' },
    comparables: [
      { ticker: 'AMD', peRatio: 32.1, revenueGrowth: '+35%' },
      { ticker: 'AVGO', peRatio: 38.4, revenueGrowth: '+44%' },
      { ticker: 'TSM', peRatio: 24.7, revenueGrowth: '+31%' },
    ],
    relatedSymbols: ['AMD', 'AVGO', 'TSM', 'MU', 'SMCI'],
    relatedNews: [
      { title: 'NVIDIA data-center revenue guidance raised for third consecutive quarter', source: 'Sample Wire', date: '2026-07-18' },
      { title: 'Blackwell Ultra sampling to key hyperscaler partners begins', source: 'Sample Wire', date: '2026-07-09' },
      { title: 'Report: sovereign AI compute orders now a double-digit share of backlog', source: 'Sample Wire', date: '2026-06-28' },
    ],
    tags: ['AI', 'Semiconductors', 'Mega Cap', 'Data Center'],
    ai: {
      executiveSummary: 'NVIDIA remains the primary supplier of the compute layer underpinning the current AI investment cycle. Demand signals from hyperscaler capex guidance continue to outpace even upwardly-revised supply, and the CUDA software moat keeps switching costs high for large training workloads.',
      bullThesis: 'The bull case rests on three legs: (1) training compute demand continues compounding as frontier labs chase the next scaling threshold, (2) inference compute — historically a smaller share of the mix — becomes a second, more durable demand driver as deployed model usage grows, and (3) the software/networking stack (CUDA, NVLink, Spectrum-X) extends pricing power beyond the raw silicon, defending gross margin even as unit competition increases.',
      bearThesis: 'The bear case centers on customer concentration and capital-cycle risk: a small number of hyperscalers drive an outsized share of revenue, and several are simultaneously the company\'s largest customers and its most credible long-term competitors via custom silicon. A capex digestion pause — even a temporary one — would disproportionately hit a stock priced for continued acceleration.',
      riskFactors: 'Export-control policy remains the single largest tail risk to the China-exposed portion of the business. Secondarily, memory and packaging (CoWoS) supply constraints could cap near-term shipment growth independent of demand.',
      catalysts: 'Blackwell Ultra ramp, Rubin platform disclosures, sovereign AI program announcements, and enterprise inference adoption metrics are the catalysts most likely to move the stock over the next two-to-four quarters.',
      valuationSummary: 'Current multiples price in sustained above-40% revenue growth for several more years. That is a high bar, but not an unprecedented one for this company\'s own trailing history — the debate is about durability, not the current print.',
      competitivePosition: 'Effectively the default platform for AI training today. AMD\'s Instinct line and custom ASICs (Google TPU, Amazon Trainium, Microsoft Maia) are the credible competitive threats, more so on inference than training in the near term.',
      economicSensitivity: 'Lower direct macro sensitivity than a typical cyclical semiconductor name — demand is currently capex-cycle-driven rather than end-market-consumer-driven — but a broad risk-off equity repricing would still compress the multiple regardless of fundamentals.',
      crossAssetRelationships: 'Trades as a high-beta proxy for AI-capex sentiment; often moves with hyperscaler capex commentary, semiconductor equipment names (ASML, AMAT), and — more loosely — with real yields, since a large share of its valuation sits in distant-year cash flows.',
      industryAnalysis: 'Semiconductor industry economics have shifted decisively toward AI accelerators as the highest-value segment, structurally advantaging suppliers with both leading-edge process access and a mature software ecosystem. NVIDIA sits at the center of that shift, though industry-wide capacity (packaging, HBM) remains the binding constraint on growth for every player, not just NVIDIA.',
    },
    documents: [
      {
        id: 'nvda-note-1', type: 'Research Note', title: 'NVDA — Initiating Coverage: The Compute Supercycle', updated: '2026-06-02',
        body:
`# NVDA — Initiating Coverage

**Rating:** Overweight (Sample Research)
**Fair Value Range:** $118 – $148

## Summary

NVIDIA sits at the center of the current AI infrastructure build-out. Demand
for training and inference compute has, for six consecutive quarters,
outpaced even the company's own upwardly-revised supply guidance.

## Key Points

- Data-center segment now represents the substantial majority of total revenue.
- Gross margin has held in the mid-70s despite a major architecture transition (Hopper → Blackwell), an unusual outcome historically.
- **CUDA software lock-in** remains the most durable part of the moat — more durable, in our view, than any single hardware generation's performance lead.

## What Would Change Our View

1. Evidence that hyperscaler capex growth is decelerating on a *forward-looking* basis (not just a tough comparison).
2. A sustained gross margin decline below the low-70s that isn't explained by mix shift.
3. Meaningful market-share loss to custom ASICs in **inference**, specifically (training share loss is a smaller near-term risk).

*This note uses illustrative sample figures for workspace development purposes and is not investment advice.*`,
      },
      {
        id: 'nvda-10q', type: '10-Q', title: 'NVDA 10-Q — Q1 FY2027 (Excerpt)', updated: '2026-05-21',
        body:
`# NVIDIA Corporation — Form 10-Q (Excerpt)
### For the quarterly period ended April 27, 2026

*Sample excerpt for workspace development — not the actual filing.*

## Item 2. Management's Discussion and Analysis

Revenue for the quarter was driven primarily by continued demand for our
data center platforms, including Blackwell architecture products which
began volume shipments during the period.

**Revenue by segment (illustrative):**

- Data Center: the substantial majority of total revenue, growing on both a sequential and year-over-year basis
- Gaming: modest sequential growth on new desktop GPU launches
- Professional Visualization: stable, low-growth
- Automotive: growing off a small base on new design wins

Gross margin was pressured modestly quarter-over-quarter by the ramp of a
new architecture, consistent with prior product-transition patterns, and
is expected to recover as yields mature over subsequent quarters.

## Item 1A. Risk Factors (Selected)

Our results are subject to significant fluctuation based on export
regulations affecting shipments to certain jurisdictions, on the
concentration of revenue among a limited number of large customers, and on
our ability to secure sufficient advanced packaging and memory supply to
meet demand.`,
      },
      {
        id: 'nvda-transcript', type: 'Earnings Transcript', title: 'NVDA Q1 FY2027 Earnings Call (Excerpt)', updated: '2026-05-22',
        body:
`# NVIDIA Q1 FY2027 Earnings Call — Excerpt

*Sample transcript excerpt for workspace development purposes.*

**Operator:** Welcome to NVIDIA's earnings conference call.

**CFO (prepared remarks):** Demand for our Blackwell platform continues to
exceed our supply through the year, and we expect this dynamic to persist
as customers bring new AI factories online. We are increasing our capital
expenditure guidance for the coming year to support packaging and testing
capacity.

**Analyst Q&A — Sample Analyst, Sample Bank:** Can you speak to the
trajectory of gross margin as Blackwell ramps, and when you'd expect a
return to prior levels?

**CFO:** We expect gross margin to improve through the year as yields
mature, consistent with the pattern we saw in the prior architecture
transition. We remain confident in our full-year target range.

**Analyst Q&A — Sample Analyst 2, Sample Bank:** How are you thinking
about the mix between training and inference demand going forward?

**CEO:** Inference is growing faster than training as more of our
customers move models into production. We view this as expanding, not
cannibalizing, total demand for accelerated compute.`,
      },
    ],
  },

  AMD: {
    ticker: 'AMD', name: 'Advanced Micro Devices, Inc.', kind: 'company',
    sector: 'Technology', industry: 'Semiconductors',
    blurb: 'Designs CPUs (EPYC, Ryzen) and GPUs/AI accelerators (Instinct MI-series), positioned as the primary merchant-silicon alternative to NVIDIA in data-center AI compute.',
    metrics: {
      marketCap: '$268B', price: '$164.50', peRatio: 52.3, forwardPE: 27.4,
      revenueGrowthYoY: '+32%', grossMargin: '53.6%', operatingMargin: '20.1%',
      fcfMargin: '14.2%', epsTTM: '$3.15', dividendYield: '0.0%',
    },
    thesis: {
      bullShort: 'MI350/MI400-series Instinct accelerators give large AI buyers a credible second source, expanding AMD\'s share of a rapidly growing data-center AI budget.',
      bearShort: 'Software ecosystem (ROCm) still trails CUDA meaningfully; share gains could stall outside of a small number of large, engineering-intensive customers.',
    },
    risks: [
      'ROCm software maturity remains the key gating factor for broader AI accelerator adoption.',
      'Server CPU competition from both Intel\'s roadmap and hyperscaler custom silicon (Arm-based).',
      'AI accelerator revenue is concentrated among a small number of large customers in the early ramp phase.',
    ],
    catalysts: [
      'MI400-series design wins at additional hyperscalers beyond the current lead customers.',
      'EPYC server CPU share gains continuing against an aging competitive roadmap.',
      'ROCm software stack maturity milestones narrowing the gap with CUDA for common training/inference workloads.',
    ],
    valuation: { verdict: 'Priced for successful AI accelerator ramp; limited room for execution missteps', method: 'Sum-of-the-parts (Client/Server CPU + Data Center AI) vs. peer multiples', fairValueRange: '$142 – $178' },
    comparables: [
      { ticker: 'NVDA', peRatio: 41.6, revenueGrowth: '+69%' },
      { ticker: 'INTC', peRatio: null, revenueGrowth: '+2%' },
      { ticker: 'AVGO', peRatio: 38.4, revenueGrowth: '+44%' },
    ],
    relatedSymbols: ['NVDA', 'INTC', 'AVGO', 'MU'],
    relatedNews: [
      { title: 'AMD Instinct MI400 sampling confirmed for late-year launch', source: 'Sample Wire', date: '2026-07-15' },
      { title: 'Server CPU share gains continue for fourth straight quarter, per sample channel checks', source: 'Sample Wire', date: '2026-07-02' },
    ],
    tags: ['AI', 'Semiconductors', 'Data Center', 'CPU'],
    ai: {
      executiveSummary: 'AMD is the most credible merchant-silicon alternative to NVIDIA in AI accelerators, while continuing to take server CPU share on a comparatively uncontested roadmap. The near-term debate is less about demand and more about the pace of software-ecosystem maturity.',
      bullThesis: 'As AI compute demand outstrips any single supplier\'s capacity, large buyers have strong incentive to qualify and scale a second source. AMD\'s Instinct roadmap, paired with steady EPYC share gains, gives it two growing legs rather than one.',
      bearThesis: 'Software remains the gating item. ROCm has closed distance with CUDA on headline benchmarks but is still less mature for the long tail of workloads, which could slow the rate of budget shift away from the incumbent.',
      riskFactors: 'Concentration of early AI accelerator revenue among a small number of large customers; competitive response from both NVIDIA\'s roadmap cadence and hyperscaler in-house silicon.',
      catalysts: 'MI400 design-win breadth, ROCm maturity milestones, and continued EPYC share-gain data points.',
      valuationSummary: 'The stock is priced with meaningful AI-accelerator success already assumed; the CPU business alone would not support current multiples on its own.',
      competitivePosition: 'Clear #2 in AI accelerators, #1 or #2 in server CPUs depending on the measure, with the gap to the AI accelerator leader still substantial but narrowing.',
      economicSensitivity: 'Moderate — the client (PC) segment carries typical consumer-cyclicality, while data center is presently more capex-cycle-driven than macro-driven.',
      crossAssetRelationships: 'Frequently trades as a lower-beta, higher-optionality complement to NVDA within AI-compute-themed baskets; also sensitive to PC-cycle data given the client CPU/GPU segments.',
      industryAnalysis: 'The semiconductor industry\'s AI-accelerator segment has room for more than one large supplier given the scale of demand, but industry economics still reward whoever ships the most complete software/hardware stack fastest. AMD\'s server-CPU leadership gives it a distribution advantage into the same customer base it is now selling AI accelerators to.',
    },
    documents: [
      {
        id: 'amd-note-1', type: 'Research Note', title: 'AMD — The Credible Second Source', updated: '2026-06-10',
        body:
`# AMD — The Credible Second Source

**Rating:** Overweight (Sample Research)
**Fair Value Range:** $142 – $178

## Thesis

AMD is the most credible merchant-silicon alternative to the AI accelerator
market leader. The bull case does not require AMD to *win* — only to
capture a durable, growing minority share of a market that is itself
expanding faster than most models assumed twelve months ago.

## What We're Watching

- **ROCm maturity** — the single biggest swing factor for how much share AMD can realistically take.
- Breadth of MI400 design wins beyond the current handful of anchor customers.
- EPYC server CPU share trend, which we view as lower-risk than the AI accelerator ramp and a useful valuation floor.

*Sample research for workspace development purposes only.*`,
      },
      {
        id: 'amd-10q', type: '10-Q', title: 'AMD 10-Q — Q1 2026 (Excerpt)', updated: '2026-05-06',
        body:
`# Advanced Micro Devices, Inc. — Form 10-Q (Excerpt)
### For the quarterly period ended March 28, 2026

*Sample excerpt for workspace development — not the actual filing.*

## Item 2. Management's Discussion and Analysis

Data Center segment revenue increased year-over-year, driven by growth in
both server CPU and Instinct GPU product lines. Client segment revenue
also increased, reflecting a recovering PC market and share gains in
premium desktop and notebook processors.

## Item 1A. Risk Factors (Selected)

Our ability to compete effectively in AI accelerators depends in part on
the continued development of our software ecosystem relative to
competitors' more established platforms.`,
      },
    ],
  },

  TSLA: {
    ticker: 'TSLA', name: 'Tesla, Inc.', kind: 'company',
    sector: 'Consumer Discretionary', industry: 'Automotive & EV',
    blurb: 'Electric vehicle manufacturer and energy-storage/generation company, increasingly framed by management (and priced by the market) as an AI/robotics story via Full Self-Driving and Optimus.',
    metrics: {
      marketCap: '$1.02T', price: '$318.40', peRatio: 118.7, forwardPE: 84.2,
      revenueGrowthYoY: '+8%', grossMargin: '18.2%', operatingMargin: '7.4%',
      fcfMargin: '4.1%', epsTTM: '$2.68', dividendYield: '0.0%',
    },
    thesis: {
      bullShort: 'FSD/robotaxi and Optimus optionality justify a valuation far above what the auto business alone would support, if either scales.',
      bearShort: 'Core vehicle delivery growth has slowed sharply while competitive EV pricing pressure compresses auto gross margin.',
    },
    risks: [
      'Vehicle delivery growth has decelerated meaningfully from prior-year rates amid rising EV competition.',
      'Regulatory approval timelines for autonomous ride-hailing remain uncertain and vary by jurisdiction.',
      'Auto gross margin sensitive to pricing actions taken to defend unit volume.',
      'Key-person dependency on public communications and strategic direction.',
    ],
    catalysts: [
      'Robotaxi service geographic expansion beyond initial launch markets.',
      'FSD (Supervised) take-rate and mileage data continuing to improve.',
      'Optimus production-line milestones and any disclosed unit economics.',
      'Lower-cost vehicle platform ramp to defend volume against competitive pricing.',
    ],
    valuation: { verdict: 'Priced substantially above auto-peer multiples on embedded optionality, not current earnings', method: 'Sum-of-the-parts: auto (peer multiple) + energy (peer multiple) + FSD/robotaxi optionality (scenario-weighted)', fairValueRange: '$210 – $340 (wide range reflects optionality-driven valuation)' },
    comparables: [
      { ticker: 'GM', peRatio: 6.8, revenueGrowth: '+1%' },
      { ticker: 'F', peRatio: 8.9, revenueGrowth: '-2%' },
      { ticker: 'BYDDF', peRatio: 22.4, revenueGrowth: '+21%' },
    ],
    relatedSymbols: ['GM', 'F', 'RIVN', 'BYDDF'],
    relatedNews: [
      { title: 'Robotaxi service expands to additional metro areas in sample pilot phase', source: 'Sample Wire', date: '2026-07-11' },
      { title: 'Q2 deliveries roughly in line with lowered sample consensus estimates', source: 'Sample Wire', date: '2026-07-02' },
    ],
    tags: ['EV', 'Automotive', 'AI', 'Robotics'],
    ai: {
      executiveSummary: 'Tesla trades less like an automaker and more like an option on autonomy and robotics succeeding at scale. The core vehicle business is decelerating and facing margin pressure, while the bull case increasingly rests on FSD/robotaxi and Optimus.',
      bullThesis: 'If supervised or unsupervised FSD reaches broad regulatory approval and consumer trust, the addressable market shifts from "car buyer" to "miles of transportation," a much larger number. Optimus adds a second, largely un-modeled option on humanoid robotics.',
      bearThesis: 'The core auto business is showing real deceleration and margin pressure from EV competition, particularly out of China. If autonomy timelines slip further, the stock has limited support from auto fundamentals alone at the current multiple.',
      riskFactors: 'Regulatory approval pacing for autonomous ride-hailing; competitive EV pricing pressure on auto gross margin; execution risk on both FSD reliability and Optimus manufacturing.',
      catalysts: 'Robotaxi geographic expansion, FSD safety/mileage disclosures, Optimus production updates, lower-cost model launch.',
      valuationSummary: 'On auto fundamentals alone the stock would screen expensive versus peers; the premium is a market-assigned probability on autonomy/robotics optionality, which is inherently difficult to bound with precision.',
      competitivePosition: 'Leading EV brand in several core markets but facing intensifying, often lower-priced competition, especially from Chinese manufacturers; autonomy positioning is more differentiated than the core vehicle lineup at this point.',
      economicSensitivity: 'High — vehicle purchases are rate- and consumer-confidence-sensitive discretionary spend; higher-for-longer rates are a headwind to affordability-driven demand.',
      crossAssetRelationships: 'Often trades with a distinct beta from the broader auto sector, more correlated with high-multiple/long-duration growth names and retail-investor risk appetite than with traditional automaker peers.',
      industryAnalysis: 'The automotive industry is mid-transition from internal combustion to electric drivetrains, with Chinese manufacturers now setting the pace on cost. The industry\'s next inflection point — autonomous driving — is less about manufacturing scale and more about software/data advantages, a different competitive axis than the one legacy automakers have traditionally competed on.',
    },
    documents: [
      {
        id: 'tsla-note-1', type: 'Research Note', title: 'TSLA — Two Businesses, One Stock', updated: '2026-06-15',
        body:
`# TSLA — Two Businesses, One Stock

**Rating:** Neutral (Sample Research)
**Fair Value Range:** $210 – $340

## Summary

We separate the investment case into two distinct pieces: a **decelerating
core auto business** facing real competitive and margin pressure, and a
**large, difficult-to-bound optionality bucket** (FSD/robotaxi, Optimus)
that the market is currently assigning substantial value to.

## Bull / Bear in One Line Each

- **Bull:** Autonomy or robotics scales faster than skeptics expect, unlocking a much larger addressable market than "cars."
- **Bear:** Auto fundamentals keep decelerating while autonomy timelines keep slipping, and the multiple has nothing left to stand on.

*Sample research for workspace development purposes only — not investment advice.*`,
      },
      {
        id: 'tsla-transcript', type: 'Earnings Transcript', title: 'TSLA Q2 2026 Earnings Call (Excerpt)', updated: '2026-07-23',
        body:
`# Tesla Q2 2026 Earnings Call — Excerpt

*Sample transcript excerpt for workspace development purposes.*

**CEO (prepared remarks):** This quarter we continued to expand our
robotaxi service footprint and are pleased with the safety data we're
seeing relative to human drivers on a comparable basis.

**Analyst Q&A — Sample Analyst, Sample Bank:** Can you give us a sense of
the path to profitability for the robotaxi business specifically?

**CFO:** We're still early in the rollout and focused on safety validation
before we optimize for unit economics. We'll share more detail as the
fleet scales.`,
      },
    ],
  },

  MSFT: {
    ticker: 'MSFT', name: 'Microsoft Corporation', kind: 'company',
    sector: 'Technology', industry: 'Software & Cloud',
    blurb: 'Diversified software and cloud infrastructure company (Azure, Microsoft 365, GitHub, LinkedIn) with the deepest commercial OpenAI integration of any large-cap platform.',
    metrics: {
      marketCap: '$3.41T', price: '$459.80', peRatio: 36.2, forwardPE: 30.9,
      revenueGrowthYoY: '+15%', grossMargin: '69.4%', operatingMargin: '46.8%',
      fcfMargin: '28.3%', epsTTM: '$12.71', dividendYield: '0.7%',
    },
    thesis: {
      bullShort: 'Azure AI services and Copilot attach rates give Microsoft the clearest enterprise AI monetization path of any large platform vendor.',
      bearShort: 'Massive AI capex commitments compress free cash flow while Copilot monetization ramps more slowly than the spend implies.',
    },
    risks: [
      'AI infrastructure capital expenditure growing faster than directly attributable AI revenue in the near term.',
      'OpenAI relationship — commercially central but structurally complex — carries governance and competitive-dynamics risk.',
      'Regulatory scrutiny of cloud/AI bundling practices in multiple jurisdictions.',
    ],
    catalysts: [
      'Microsoft 365 Copilot seat attach-rate disclosures.',
      'Azure AI services growth rate relative to overall Azure growth (mix shift as a margin signal).',
      'Additional enterprise agreements bundling Copilot into core productivity contracts.',
    ],
    valuation: { verdict: 'Premium multiple, supported by best-in-class margin structure and clearest enterprise AI monetization path', method: 'DCF + forward EV/FCF vs. mega-cap software peers', fairValueRange: '$410 – $505' },
    comparables: [
      { ticker: 'GOOGL', peRatio: 24.1, revenueGrowth: '+14%' },
      { ticker: 'AMZN', peRatio: 38.6, revenueGrowth: '+12%' },
      { ticker: 'ORCL', peRatio: 41.3, revenueGrowth: '+16%' },
    ],
    relatedSymbols: ['GOOGL', 'AMZN', 'ORCL', 'NVDA'],
    relatedNews: [
      { title: 'Azure growth accelerates on AI services mix shift, sample commentary suggests', source: 'Sample Wire', date: '2026-07-20' },
      { title: 'Microsoft 365 Copilot seat count reaches new sample milestone', source: 'Sample Wire', date: '2026-07-08' },
    ],
    tags: ['AI', 'Cloud', 'Software', 'Mega Cap'],
    ai: {
      executiveSummary: 'Microsoft combines the broadest enterprise software distribution surface with one of the deepest AI infrastructure buildouts, giving it arguably the clearest near-term path from AI capex to AI revenue among mega-cap platforms.',
      bullThesis: 'Copilot rides on top of an installed base most competitors cannot match, and Azure benefits structurally from enterprise AI workload growth regardless of which foundation model ultimately wins any given workload.',
      bearThesis: 'Capital intensity has risen sharply, and free cash flow margin has compressed as a result; if Copilot attach and AI-services growth disappoint relative to the spend, the market could re-rate the multiple lower even with solid headline growth.',
      riskFactors: 'Capex-to-revenue conversion timing, OpenAI relationship complexity, and regulatory attention on bundling practices.',
      catalysts: 'Copilot seat growth, Azure AI mix shift, new large enterprise AI agreements.',
      valuationSummary: 'Trades at a premium to the broad market but roughly in line with, or at a discount to, several mega-cap software peers on a growth-adjusted basis.',
      competitivePosition: 'Top-tier hyperscaler with the deepest current enterprise AI distribution channel via Microsoft 365 and Azure.',
      economicSensitivity: 'Lower than average — enterprise software spend has historically been stickier than consumer discretionary spend through cycles, though large capex commitments add a new sensitivity to the cost of capital.',
      crossAssetRelationships: 'Trades as a "quality" mega-cap tech holding; often a relative safe-haven within the AI trade during risk-off rotations out of higher-beta semiconductor/AI names.',
      industryAnalysis: 'The enterprise software and cloud infrastructure industry is undergoing its own platform shift as AI capabilities move from experimental to embedded-by-default. Incumbents with large existing distribution channels are structurally advantaged in this transition versus AI-native challengers that still need to build enterprise trust and integration depth from scratch.',
    },
    documents: [
      {
        id: 'msft-note-1', type: 'Research Note', title: 'MSFT — The Clearest AI Monetization Path', updated: '2026-06-05',
        body:
`# MSFT — The Clearest AI Monetization Path

**Rating:** Overweight (Sample Research)
**Fair Value Range:** $410 – $505

## Summary

Among mega-cap platforms, Microsoft has the most direct route from AI
infrastructure spend to AI-attributable revenue, via **Azure AI services**
and **Microsoft 365 Copilot** riding on an unmatched enterprise
distribution base.

## Watch Items

- Copilot seat attach rate and net-new ARR contribution.
- Azure growth decomposition (AI services vs. core migration workloads).
- Free cash flow margin trend as capex intensity normalizes (or doesn't).

*Sample research for workspace development purposes only.*`,
      },
      {
        id: 'msft-10q', type: '10-Q', title: 'MSFT 10-Q — Q3 FY2026 (Excerpt)', updated: '2026-04-25',
        body:
`# Microsoft Corporation — Form 10-Q (Excerpt)
### For the quarterly period ended March 31, 2026

*Sample excerpt for workspace development — not the actual filing.*

## Item 2. Management's Discussion and Analysis

Intelligent Cloud revenue grew year-over-year, driven by Azure and other
cloud services, including growth in AI services. Productivity and Business
Processes revenue grew, driven in part by Microsoft 365 Commercial
products and cloud services growth, including seat additions for AI-
enabled offerings.

Capital expenditures, including finance leases, increased year-over-year
to support cloud and AI infrastructure demand.`,
      },
    ],
  },

  GOOGL: {
    ticker: 'GOOGL', name: 'Alphabet Inc.', kind: 'company',
    sector: 'Communication Services', industry: 'Internet & Search',
    blurb: 'Parent of Google Search, YouTube, Google Cloud, and DeepMind — controls its own TPU silicon stack, giving it a distinct cost structure for AI training and inference versus peers reliant on merchant GPUs.',
    metrics: {
      marketCap: '$2.18T', price: '$179.60', peRatio: 24.1, forwardPE: 20.8,
      revenueGrowthYoY: '+14%', grossMargin: '58.2%', operatingMargin: '32.6%',
      fcfMargin: '22.7%', epsTTM: '$7.45', dividendYield: '0.4%',
    },
    thesis: {
      bullShort: 'In-house TPU silicon gives Alphabet a structurally lower AI compute cost basis, while Search integration of Gemini defends the core franchise against disintermediation risk.',
      bearShort: 'Generative AI answer engines (including Alphabet\'s own) pose a genuine long-run risk to the traditional search-ad click model.',
    },
    risks: [
      'AI-native answer experiences could reduce traditional search ad click-through economics over time, including from Alphabet\'s own products.',
      'Antitrust and regulatory proceedings affecting search distribution and ad-tech practices in multiple jurisdictions.',
      'Cloud segment still runs at lower margin than the two larger hyperscaler peers.',
    ],
    catalysts: [
      'Gemini integration depth into Search (AI Overviews / AI Mode) and impact on query volume and monetization.',
      'Google Cloud margin expansion trajectory as scale improves.',
      'TPU external/Cloud customer adoption as a differentiated compute offering versus GPU-only providers.',
    ],
    valuation: { verdict: 'Below several mega-cap AI peers on a growth-adjusted basis, reflecting search-disruption-risk discount', method: 'Sum-of-the-parts: Search/YouTube + Cloud + Other Bets vs. peer multiples', fairValueRange: '$165 – $205' },
    comparables: [
      { ticker: 'MSFT', peRatio: 36.2, revenueGrowth: '+15%' },
      { ticker: 'META', peRatio: 27.8, revenueGrowth: '+19%' },
      { ticker: 'AMZN', peRatio: 38.6, revenueGrowth: '+12%' },
    ],
    relatedSymbols: ['MSFT', 'META', 'AMZN', 'TSM'],
    relatedNews: [
      { title: 'Gemini-powered AI Mode expands to additional sample markets', source: 'Sample Wire', date: '2026-07-14' },
      { title: 'Google Cloud operating margin reaches new sample high', source: 'Sample Wire', date: '2026-07-01' },
    ],
    tags: ['AI', 'Search', 'Cloud', 'Mega Cap'],
    ai: {
      executiveSummary: 'Alphabet sits in an unusual position: it owns both the AI capability most likely to disrupt search and the search franchise being disrupted. Its in-house TPU stack also gives it a distinct cost structure versus GPU-dependent peers.',
      bullThesis: 'If Alphabet successfully integrates generative AI into Search without materially eroding monetization, it defends the core franchise while its TPU cost advantage supports superior AI unit economics versus peers paying market GPU prices.',
      bearThesis: 'Even a successful AI integration could structurally lower ad load or click-through economics over time, and Alphabet is not the only company that can build a good AI answer engine — the moat around "the way people search" is genuinely being tested for the first time in two decades.',
      riskFactors: 'Search monetization model transition risk, ongoing antitrust/regulatory proceedings, and cloud segment competitive intensity.',
      catalysts: 'AI Mode/AI Overviews monetization data, Cloud margin trajectory, external TPU adoption.',
      valuationSummary: 'Trades at a discount to several AI-exposed mega-cap peers, which we read as the market pricing in real (not hypothetical) search-disruption risk rather than a lack of AI capability.',
      competitivePosition: 'Owns leading assets in search, video (YouTube), and a fast-growing cloud business, plus one of a small number of credible frontier AI labs (DeepMind/Google DeepMind).',
      economicSensitivity: 'Moderate — advertising revenue has some cyclicality tied to brand and performance-marketing budgets; Cloud is more enterprise-spend-driven and typically stickier.',
      crossAssetRelationships: 'Often trades as the "value" option within mega-cap AI names given its multiple discount to peers; also a bellwether for digital ad spend broadly.',
      industryAnalysis: 'The internet search industry faces its first genuine architectural challenge in two decades from generative AI answer engines. Industry economics built around the sponsored-link click model are being tested industry-wide, not just at Alphabet, which somewhat levels the competitive field even for the incumbent leader.',
    },
    documents: [
      {
        id: 'googl-note-1', type: 'Research Note', title: 'GOOGL — Owns the Disruption and the Disrupted', updated: '2026-06-08',
        body:
`# GOOGL — Owns the Disruption and the Disrupted

**Rating:** Overweight (Sample Research)
**Fair Value Range:** $165 – $205

## Summary

Alphabet is simultaneously the owner of one of the strongest frontier AI
labs and the incumbent whose core business (search advertising) is most
exposed to being disrupted by exactly that technology.

## Why the Discount May Be Too Wide

- **TPU cost advantage** — proprietary silicon means AI compute costs are structurally lower than for GPU-dependent peers.
- Early AI Mode / AI Overviews data has not shown the monetization collapse some feared.
- Cloud margins are inflecting positively as the business scales.

*Sample research for workspace development purposes only.*`,
      },
      {
        id: 'googl-10q', type: '10-Q', title: 'GOOGL 10-Q — Q1 2026 (Excerpt)', updated: '2026-04-28',
        body:
`# Alphabet Inc. — Form 10-Q (Excerpt)
### For the quarterly period ended March 31, 2026

*Sample excerpt for workspace development — not the actual filing.*

## Item 2. Management's Discussion and Analysis

Google Services revenue grew, driven by Google Search & other and YouTube
ads. Google Cloud revenue grew, driven by both Google Cloud Platform and
Google Workspace, with operating margin improving year-over-year as the
business continues to scale.`,
      },
    ],
  },

  META: {
    ticker: 'META', name: 'Meta Platforms, Inc.', kind: 'company',
    sector: 'Communication Services', industry: 'Social Media & Advertising',
    blurb: 'Operates Facebook, Instagram, WhatsApp, and Messenger; funding one of the largest AI infrastructure build-outs of any company via advertising cash flow, with open-weight Llama models as a stated strategic differentiator.',
    metrics: {
      marketCap: '$1.47T', price: '$586.30', peRatio: 27.8, forwardPE: 23.5,
      revenueGrowthYoY: '+19%', grossMargin: '81.9%', operatingMargin: '43.1%',
      fcfMargin: '24.6%', epsTTM: '$21.09', dividendYield: '0.3%',
    },
    thesis: {
      bullShort: 'AI-driven ad-recommendation and creative-generation tools are already lifting core advertising ROI, funding a massive infrastructure buildout without needing external AI revenue to justify the spend.',
      bearShort: 'Reality Labs losses continue at scale with an unclear path to profitability, and AI capex growth pressures near-term free cash flow.',
    },
    risks: [
      'Reality Labs (AR/VR/metaverse) segment continues to post substantial operating losses with no clear near-term profitability timeline.',
      'AI infrastructure capex growing faster than revenue in the near term, pressuring free cash flow margin.',
      'Regulatory and platform-policy risk (privacy, minors\' safety, antitrust) across multiple jurisdictions.',
    ],
    catalysts: [
      'Advertising ROI improvement metrics from AI-driven ad-ranking and generative creative tools.',
      'Llama model adoption and its role in the broader open-weight AI ecosystem.',
      'Any disclosed path toward Reality Labs segment loss reduction.',
    ],
    valuation: { verdict: 'Reasonable relative to growth given advertising business is already monetizing AI investment, discounted for Reality Labs losses', method: 'Sum-of-the-parts: Family of Apps (peer multiple) less Reality Labs losses (capitalized)', fairValueRange: '$520 – $650' },
    comparables: [
      { ticker: 'GOOGL', peRatio: 24.1, revenueGrowth: '+14%' },
      { ticker: 'SNAP', peRatio: null, revenueGrowth: '+11%' },
      { ticker: 'PINS', peRatio: 28.9, revenueGrowth: '+15%' },
    ],
    relatedSymbols: ['GOOGL', 'SNAP', 'PINS', 'NVDA'],
    relatedNews: [
      { title: 'Meta AI-driven ad tools cited in sample advertiser survey as improving ROI', source: 'Sample Wire', date: '2026-07-16' },
      { title: 'Reality Labs sample quarterly loss narrows sequentially', source: 'Sample Wire', date: '2026-07-03' },
    ],
    tags: ['AI', 'Advertising', 'Social Media', 'Mega Cap'],
    ai: {
      executiveSummary: 'Meta is unusual among AI-infrastructure spenders in that its core advertising business is already demonstrably monetizing AI investment today, via improved ad targeting, ranking, and generative creative tools — reducing reliance on a future, unproven AI revenue line.',
      bullThesis: 'Every dollar of AI capex has a relatively short, visible path to ROI through the existing advertising engine, which is a structurally different (and lower-risk) setup than peers spending against a still-hypothetical new revenue stream.',
      bearThesis: 'Reality Labs remains a large, sustained cash drain with no clearly telegraphed path to breakeven, and aggregate capital intensity across both AI infrastructure and Reality Labs continues to pressure free cash flow margin.',
      riskFactors: 'Reality Labs losses, regulatory/platform-policy risk, and capex growth outpacing near-term revenue growth.',
      catalysts: 'Advertising ROI/AI-attribution data points, Llama ecosystem adoption, Reality Labs loss trajectory.',
      valuationSummary: 'Trades at a reasonable multiple relative to growth once the advertising business is considered in isolation; the market appears to apply a meaningful discount for ongoing Reality Labs losses.',
      competitivePosition: 'Largest social advertising platform by reach; Llama\'s open-weight strategy differentiates Meta\'s AI positioning from closed-model peers and has driven broad developer adoption.',
      economicSensitivity: 'Moderate-to-high — advertising budgets are cyclical and among the first corporate spending categories cut in a downturn.',
      crossAssetRelationships: 'Correlates with broader digital-advertising demand and, more loosely, with consumer discretionary spending trends given advertiser budget sensitivity to consumer demand.',
      industryAnalysis: 'The digital advertising industry has moved decisively toward AI-optimized ad delivery and creative generation, raising the effective cost of competing without a large first-party data and compute advantage — a dynamic that favors the largest platforms, including Meta, over smaller ad-tech competitors.',
    },
    documents: [
      {
        id: 'meta-note-1', type: 'Research Note', title: 'META — AI Capex With a Visible ROI Loop', updated: '2026-06-12',
        body:
`# META — AI Capex With a Visible ROI Loop

**Rating:** Overweight (Sample Research)
**Fair Value Range:** $520 – $650

## Summary

Unlike peers funding AI infrastructure against a largely hypothetical
future revenue line, Meta's core advertising engine is **already**
demonstrating measurable ROI from AI-driven ranking and generative
creative tools today.

## Key Debate

The market's discount to peers is best explained by **Reality Labs**
losses, not by skepticism about the core AI thesis. The stock's path
higher likely depends more on Reality Labs loss trajectory than on
anything happening in the advertising business.

*Sample research for workspace development purposes only.*`,
      },
      {
        id: 'meta-10q', type: '10-Q', title: 'META 10-Q — Q1 2026 (Excerpt)', updated: '2026-04-24',
        body:
`# Meta Platforms, Inc. — Form 10-Q (Excerpt)
### For the quarterly period ended March 31, 2026

*Sample excerpt for workspace development — not the actual filing.*

## Item 2. Management's Discussion and Analysis

Family of Apps revenue grew year-over-year, driven by online advertising
revenue, reflecting increases in both the number of ad impressions
delivered and the average price per ad. Reality Labs continued to
generate an operating loss, reflecting ongoing investment in the segment.`,
      },
    ],
  },

  MU: {
    ticker: 'MU', name: 'Micron Technology, Inc.', kind: 'company',
    sector: 'Technology', industry: 'Semiconductors (Memory)',
    blurb: 'Memory and storage semiconductor manufacturer (DRAM, NAND, and High Bandwidth Memory) — HBM has become a critical, capacity-constrained input for AI accelerator systems.',
    metrics: {
      marketCap: '$142B', price: '$128.90', peRatio: 18.4, forwardPE: 11.2,
      revenueGrowthYoY: '+47%', grossMargin: '38.6%', operatingMargin: '24.3%',
      fcfMargin: '9.8%', epsTTM: '$7.01', dividendYield: '0.4%',
    },
    thesis: {
      bullShort: 'HBM demand from AI accelerator makers is capacity-constrained industry-wide, giving Micron pricing power in a historically brutally cyclical, commoditized business.',
      bearShort: 'Memory remains a cyclical commodity business; HBM strength could mask incremental oversupply building in conventional DRAM/NAND.',
    },
    risks: [
      'Memory pricing is historically highly cyclical and can reverse sharply on industry-wide capacity additions.',
      'HBM customer concentration among a small number of AI accelerator makers.',
      'Capital intensity of leading-edge memory manufacturing requires sustained high utilization to earn adequate returns.',
    ],
    catalysts: [
      'HBM4 qualification and ramp at major AI accelerator customers.',
      'Conventional DRAM/NAND pricing trend as an industry-wide supply/demand signal.',
      'Capacity expansion announcements (or delays) from Micron and competitors as a read on future supply.',
    ],
    valuation: { verdict: 'Inexpensive on trailing multiples versus AI-compute peers, reflecting the market\'s inherent skepticism toward memory-cycle durability', method: 'Cyclically-adjusted P/E and EV/EBITDA vs. own historical range and memory peers', fairValueRange: '$105 – $150' },
    comparables: [
      { ticker: 'NVDA', peRatio: 41.6, revenueGrowth: '+69%' },
      { ticker: 'AMD', peRatio: 52.3, revenueGrowth: '+32%' },
      { ticker: '000660.KS', peRatio: 14.1, revenueGrowth: '+38%' },
    ],
    relatedSymbols: ['NVDA', 'AMD', 'AVGO'],
    relatedNews: [
      { title: 'HBM4 samples ship to key AI accelerator customers, sample industry sources say', source: 'Sample Wire', date: '2026-07-17' },
      { title: 'DRAM contract pricing rises for third consecutive quarter in sample channel data', source: 'Sample Wire', date: '2026-06-30' },
    ],
    tags: ['AI', 'Semiconductors', 'Memory', 'Data Center'],
    ai: {
      executiveSummary: 'Micron is the clearest way to invest in AI infrastructure demand through the memory layer specifically, with High Bandwidth Memory (HBM) transforming what has historically been a brutally cyclical commodity business into one with real near-term pricing power.',
      bullThesis: 'HBM is capacity-constrained across the entire industry, not just at Micron, and qualification cycles for next-generation HBM at major AI accelerator customers create a multi-year visibility window that memory investors have rarely had before.',
      bearThesis: 'Memory has cycled from shortage to glut many times before; strong HBM pricing could be masking early signs of oversupply building in conventional DRAM/NAND, and history argues for skepticism about "this time is different."',
      riskFactors: 'Cyclicality risk, customer concentration in HBM, and capital intensity requiring sustained high utilization.',
      catalysts: 'HBM4 qualification/ramp, conventional memory pricing trends, capacity expansion signals from Micron and peers.',
      valuationSummary: 'Trades at a meaningful discount to AI-compute peers on trailing multiples, which reflects the market\'s structurally higher discount rate for a historically cyclical business, even one currently benefiting from AI-driven demand.',
      competitivePosition: 'One of three major global memory manufacturers, with a leadership position in HBM alongside its largest Korean competitor.',
      economicSensitivity: 'High historically — memory is one of the most cyclical semiconductor sub-sectors — though the current cycle is more AI-capex-driven than a typical PC/smartphone-led memory cycle.',
      crossAssetRelationships: 'Often trades as a higher-beta, more cyclical complement to AI-compute names like NVDA/AMD; also sensitive to broader semiconductor cycle indicators (PC/smartphone unit demand).',
      industryAnalysis: 'The memory semiconductor industry has historically been one of the most brutally cyclical corners of technology hardware. The emergence of AI-driven HBM demand is the first structural (not just cyclical) demand shift the industry has seen in years, though the industry\'s capital-intensive, commoditized character has not fundamentally changed.',
    },
    documents: [
      {
        id: 'mu-note-1', type: 'Research Note', title: 'MU — The Memory Layer of the AI Stack', updated: '2026-06-18',
        body:
`# MU — The Memory Layer of the AI Stack

**Rating:** Overweight (Sample Research)
**Fair Value Range:** $105 – $150

## Summary

High Bandwidth Memory has changed Micron's near-term earnings profile more
than any development since the introduction of DDR standards. The question
for investors is less "does HBM demand exist" (it clearly does, and is
capacity-constrained) and more **"how long does the pricing power last
before the industry over-builds capacity, as it always eventually does."**

## Balance of Risks

- HBM4 qualification progress is the single most important near-term catalyst.
- Conventional DRAM/NAND pricing is the "canary" metric to watch for early oversupply signs.

*Sample research for workspace development purposes only.*`,
      },
      {
        id: 'mu-10q', type: '10-Q', title: 'MU 10-Q — Q2 FY2026 (Excerpt)', updated: '2026-03-19',
        body:
`# Micron Technology, Inc. — Form 10-Q (Excerpt)
### For the quarterly period ended February 26, 2026

*Sample excerpt for workspace development — not the actual filing.*

## Item 2. Management's Discussion and Analysis

Revenue increased year-over-year, driven primarily by higher DRAM pricing
and growth in High Bandwidth Memory shipments to data center customers.
Gross margin improved sequentially, reflecting favorable pricing trends
across the memory portfolio.`,
      },
    ],
  },

  AAPL: {
    ticker: 'AAPL', name: 'Apple Inc.', kind: 'company',
    sector: 'Technology', industry: 'Consumer Hardware',
    blurb: 'Designs iPhone, Mac, iPad, and wearables, monetized alongside a large and growing high-margin Services business; the slowest of the mega-caps to disclose a distinct generative-AI infrastructure strategy.',
    metrics: {
      marketCap: '$3.35T', price: '$224.70', peRatio: 32.6, forwardPE: 29.1,
      revenueGrowthYoY: '+6%', grossMargin: '46.4%', operatingMargin: '31.2%',
      fcfMargin: '27.8%', epsTTM: '$6.89', dividendYield: '0.5%',
    },
    thesis: {
      bullShort: 'The largest installed base of premium consumer devices in the world is a distinct, durable AI distribution advantage once on-device/Apple Intelligence features mature and drive a genuine upgrade cycle.',
      bearShort: 'Apple has visibly lagged mega-cap peers in shipping compelling generative AI features, risking share loss to competitors with faster AI release cadences.',
    },
    risks: [
      'Generative AI feature rollout (Apple Intelligence) has faced delays relative to initial announcements.',
      'iPhone unit growth remains structurally lower than in prior device cycles, in mature smartphone markets.',
      'China represents a significant revenue base with both macro and regulatory/geopolitical sensitivity.',
      'Regulatory scrutiny of App Store practices across multiple jurisdictions.',
    ],
    catalysts: [
      'Apple Intelligence feature rollout pace and reception across supported devices.',
      'Any disclosed AI-related partnership expansions beyond the current arrangement.',
      'Services revenue growth as a continued high-margin offset to hardware-cycle maturity.',
      'iPhone upgrade-cycle data if AI features prove to be a genuine purchase driver.',
    ],
    valuation: { verdict: 'Premium multiple relative to hardware-revenue growth rate, supported by Services mix shift and capital-return program', method: 'Sum-of-the-parts: Hardware (peer multiple) + Services (higher multiple) blended', fairValueRange: '$195 – $245' },
    comparables: [
      { ticker: 'MSFT', peRatio: 36.2, revenueGrowth: '+15%' },
      { ticker: 'GOOGL', peRatio: 24.1, revenueGrowth: '+14%' },
      { ticker: 'SSNLF', peRatio: 12.8, revenueGrowth: '+9%' },
    ],
    relatedSymbols: ['MSFT', 'GOOGL', 'QQQ'],
    relatedNews: [
      { title: 'Apple Intelligence feature set expands in latest sample OS release', source: 'Sample Wire', date: '2026-07-19' },
      { title: 'Services revenue reaches new sample quarterly high', source: 'Sample Wire', date: '2026-07-04' },
    ],
    tags: ['Consumer Hardware', 'Services', 'Mega Cap'],
    ai: {
      executiveSummary: 'Apple\'s AI positioning is distinct from other mega-caps: rather than leading on frontier model capability or infrastructure scale, its bet is that the world\'s largest premium device installed base becomes the primary AI distribution and monetization surface once features mature.',
      bullThesis: 'A billion-plus premium device users represent an unmatched distribution channel; if Apple Intelligence features (and any partnership-driven capabilities) reach parity with competitors, the upgrade-cycle and Services-attach implications are significant.',
      bearThesis: 'Apple has visibly trailed peers in shipping generative AI capability, and a slower cadence risks real share loss in AI-forward use cases, along with a weaker-than-hoped upgrade cycle if AI features fail to differentiate the hardware.',
      riskFactors: 'AI feature execution/delay risk, structurally slower core hardware unit growth, China exposure, and regulatory risk to Services/App Store economics.',
      catalysts: 'Apple Intelligence rollout cadence and reception, partnership updates, Services growth, upgrade-cycle data.',
      valuationSummary: 'Trades at a premium justified primarily by the high-margin, recurring-revenue Services mix shift and an aggressive capital-return program, more so than by current AI positioning specifically.',
      competitivePosition: 'Unmatched premium hardware installed base and brand loyalty; currently a follower rather than a leader on generative AI feature capability.',
      economicSensitivity: 'Moderate — premium hardware upgrade cycles have some discretionary-spend sensitivity, partially offset by a large, stickier Services revenue base.',
      crossAssetRelationships: 'Large weight in major indices (heavily represented in QQQ/SPY) means it has an outsized effect on broad index performance independent of company-specific news.',
      industryAnalysis: 'The consumer hardware industry\'s growth has slowed as smartphone/PC replacement cycles lengthen industry-wide. The next industry growth vector is widely expected to be on-device AI capability driving a fresh upgrade cycle — a thesis still largely unproven at an industry level, not just for Apple specifically.',
    },
    documents: [
      {
        id: 'aapl-note-1', type: 'Research Note', title: 'AAPL — The Distribution Bet', updated: '2026-06-20',
        body:
`# AAPL — The Distribution Bet

**Rating:** Neutral (Sample Research)
**Fair Value Range:** $195 – $245

## Summary

Apple's AI strategy is a bet on **distribution over frontier capability** —
that owning the world's largest premium device base matters more, over
time, than shipping the single best model. The execution risk is real: the
company has visibly trailed peers on release cadence.

## What Would Move Us to Overweight

- Clear evidence Apple Intelligence is driving incremental upgrade demand, not just feature parity.
- Services growth sustaining current mid-teens-or-better growth rates.

*Sample research for workspace development purposes only.*`,
      },
      {
        id: 'aapl-10q', type: '10-Q', title: 'AAPL 10-Q — Q2 FY2026 (Excerpt)', updated: '2026-05-01',
        body:
`# Apple Inc. — Form 10-Q (Excerpt)
### For the quarterly period ended March 28, 2026

*Sample excerpt for workspace development — not the actual filing.*

## Item 2. Management's Discussion and Analysis

Services net sales increased year-over-year, reflecting growth across the
Services portfolio. iPhone net sales were roughly stable year-over-year.
The Company continued to invest in research and development, including
work related to artificial intelligence features across its product
lineup.`,
      },
    ],
  },

  QQQ: {
    ticker: 'QQQ', name: 'Invesco QQQ Trust', kind: 'fund',
    sector: 'ETF', industry: 'Nasdaq-100 Index Tracker',
    blurb: 'Tracks the Nasdaq-100 Index — heavily weighted toward mega-cap technology and communication-services names, making it a common proxy for "AI trade" beta.',
    metrics: {
      marketCap: '$335B AUM', price: '$521.40', peRatio: 31.8, forwardPE: 27.4,
      revenueGrowthYoY: 'n/a (index fund)', grossMargin: 'n/a', operatingMargin: 'n/a',
      fcfMargin: 'n/a', epsTTM: 'n/a', dividendYield: '0.5%',
    },
    thesis: {
      bullShort: 'Concentrated exposure to the mega-cap technology names driving the current AI capex and earnings cycle, in a single liquid instrument.',
      bearShort: 'Top-10 holding concentration is unusually high by historical standards, meaning single-stock AI disappointments can move the whole index disproportionately.',
    },
    risks: [
      'Concentration risk — a small number of mega-cap names represent a large share of index weight.',
      'Rate sensitivity — long-duration growth-heavy composition is more sensitive to real-yield moves than the broader market.',
      'Sector concentration in technology/communication services reduces diversification benefits versus a broad-market fund.',
    ],
    catalysts: [
      'Mega-cap constituent earnings season, given outsized index weight of the largest holdings.',
      'Real-yield trajectory, given the index\'s long-duration growth tilt.',
      'Quarterly/annual rebalancing changes to index composition and weights.',
    ],
    valuation: { verdict: 'Index-level multiple reflects the blended valuation of its mega-cap technology constituents', method: 'Weighted-average constituent multiples', fairValueRange: 'Tracks constituent fair values; no independent fund-level valuation' },
    comparables: [
      { ticker: 'SPY', peRatio: 24.6, revenueGrowth: 'n/a' },
      { ticker: 'XLK', peRatio: 33.2, revenueGrowth: 'n/a' },
    ],
    relatedSymbols: ['NVDA', 'MSFT', 'AAPL', 'GOOGL', 'META', 'SPY'],
    relatedNews: [
      { title: 'Nasdaq-100 rebalance sample preview: weight changes among top constituents', source: 'Sample Wire', date: '2026-07-05' },
    ],
    tags: ['ETF', 'Index', 'Technology'],
    ai: {
      executiveSummary: 'QQQ is the most common single-instrument proxy for mega-cap technology and AI-trade beta. Its return profile is now dominated by a small number of very large constituent weights.',
      bullThesis: 'A single liquid instrument for broad exposure to the companies most directly benefiting from the AI infrastructure and monetization cycle, without single-stock selection risk.',
      bearThesis: 'Concentration has risen to levels that reduce the diversification benefit investors typically expect from an "index" product — a handful of names now drive the large majority of index-level return variance.',
      riskFactors: 'Concentration risk, rate/duration sensitivity, and sector (technology) concentration.',
      catalysts: 'Mega-cap constituent earnings, real-yield moves, periodic index rebalancing.',
      valuationSummary: 'Fund-level valuation is a weighted blend of constituent valuations — currently skewed toward a small number of premium-multiple mega-cap names.',
      competitivePosition: 'n/a — passive index-tracking instrument rather than an operating company.',
      economicSensitivity: 'High sensitivity to real yields and growth-stock risk appetite given its long-duration, technology-heavy composition.',
      crossAssetRelationships: 'Closely tracks mega-cap technology sentiment; often used as a hedging or expression vehicle for views on the AI trade broadly rather than any single constituent.',
      industryAnalysis: 'As a Nasdaq-100 tracker, QQQ\'s industry exposure is a direct read on technology-sector concentration trends across the broader market — a dynamic increasingly relevant to portfolio construction industry-wide, not specific to any single constituent.',
    },
    documents: [
      {
        id: 'qqq-note-1', type: 'Economic Report', title: 'QQQ — Concentration Note', updated: '2026-07-01',
        body:
`# QQQ — Concentration Note

*Sample index-level commentary for workspace development purposes.*

## Summary

Nasdaq-100 top-10 constituent weight has climbed to a level that is high
relative to the index's own multi-decade history. This has real
implications for anyone using QQQ as a "diversified technology" exposure
rather than what it has effectively become: a concentrated bet on a
handful of mega-cap AI-exposed names.

## Implications

- Single-constituent earnings surprises can move the whole index more than in prior periods.
- Correlation among top holdings has increased, reducing the internal diversification benefit.

*Sample research for workspace development purposes only.*`,
      },
    ],
  },

  SPY: {
    ticker: 'SPY', name: 'SPDR S&P 500 ETF Trust', kind: 'fund',
    sector: 'ETF', industry: 'S&P 500 Index Tracker',
    blurb: 'Tracks the S&P 500 Index — the most widely used single proxy for the broad U.S. equity market, increasingly influenced by the same mega-cap technology concentration visible in QQQ.',
    metrics: {
      marketCap: '$625B AUM', price: '$682.10', peRatio: 24.6, forwardPE: 22.1,
      revenueGrowthYoY: 'n/a (index fund)', grossMargin: 'n/a', operatingMargin: 'n/a',
      fcfMargin: 'n/a', epsTTM: 'n/a', dividendYield: '1.2%',
    },
    thesis: {
      bullShort: 'Single-instrument exposure to the broad U.S. equity market, still the default benchmark and core holding for most institutional and retail portfolios.',
      bearShort: 'Index-level concentration in a small number of mega-cap technology names has risen to multi-decade highs, reducing the diversification benefit long assumed to come with "the S&P 500."',
    },
    risks: [
      'Top-10 constituent concentration has risen to levels that reduce diversification versus the index\'s own history.',
      'Valuation sits above long-run historical average on several standard measures.',
      'Macro/rate-policy sensitivity given the market-cap-weighted tilt toward long-duration growth names.',
    ],
    catalysts: [
      'Federal Reserve policy-rate trajectory and forward guidance.',
      'Aggregate S&P 500 earnings growth relative to consensus through the reporting season.',
      'Breadth metrics (percentage of constituents above key moving averages) as a signal of market health beneath the index level.',
    ],
    valuation: { verdict: 'Above long-run historical average multiple, concentrated in a subset of constituents', method: 'Weighted-average constituent multiples vs. long-run historical index average', fairValueRange: 'Tracks constituent fair values; no independent fund-level valuation' },
    comparables: [
      { ticker: 'QQQ', peRatio: 31.8, revenueGrowth: 'n/a' },
      { ticker: 'DIA', peRatio: 22.9, revenueGrowth: 'n/a' },
    ],
    relatedSymbols: ['QQQ', 'DIA', 'IWM', 'NVDA', 'MSFT', 'AAPL'],
    relatedNews: [
      { title: 'S&P 500 breadth metrics diverge from headline index performance, sample data shows', source: 'Sample Wire', date: '2026-07-10' },
    ],
    tags: ['ETF', 'Index', 'Broad Market'],
    ai: {
      executiveSummary: 'SPY remains the default proxy for "the market," but its return and risk characteristics are now more influenced by mega-cap technology performance than at any point in recent decades, blurring the traditional distinction between a "broad market" and a "growth/technology" allocation.',
      bullThesis: 'Still the most liquid, lowest-cost way to hold broad U.S. equity exposure, with a strong long-run historical track record across market regimes.',
      bearThesis: 'The diversification an investor thinks they\'re buying with "the S&P 500" is meaningfully less than it was a decade ago, given how much of index-level return now comes from a small handful of mega-cap names — a risk that is easy to underappreciate.',
      riskFactors: 'Concentration risk, above-average valuation on several standard measures, and macro/rate sensitivity.',
      catalysts: 'Fed policy trajectory, aggregate earnings season results, market-breadth trend.',
      valuationSummary: 'Fund-level multiple sits above its own long-run historical average, concentrated in a relatively narrow set of constituents.',
      competitivePosition: 'n/a — passive index-tracking instrument rather than an operating company.',
      economicSensitivity: 'High — as the broad-market proxy, it is directly sensitive to aggregate economic growth, rate policy, and corporate earnings trends.',
      crossAssetRelationships: 'The reference point most other cross-asset relative-performance and correlation analysis in this workspace is measured against.',
      industryAnalysis: 'As the S&P 500 tracker, SPY\'s sector composition has shifted meaningfully toward technology over the past decade — a broad-market structural trend with implications for how "diversified" a simple index allocation actually is today, industry-wide.',
    },
    documents: [
      {
        id: 'spy-note-1', type: 'Economic Report', title: 'SPY — Breadth and Concentration Note', updated: '2026-07-06',
        body:
`# SPY — Breadth and Concentration Note

*Sample index-level commentary for workspace development purposes.*

## Summary

Headline S&P 500 index performance has, in recent quarters, masked
meaningfully weaker performance beneath the surface. **Breadth metrics**
(the share of constituents trading above key moving averages, advance/
decline trends) have at times diverged notably from the index's own
headline return.

## Why It Matters

A narrow, mega-cap-driven advance is historically a different — and
typically less durable — market regime than a broad-based one. This is a
key input into the workspace's Market Regime classification, not a
standalone signal.

*Sample research for workspace development purposes only.*`,
      },
    ],
  },
};

// Library-tree sections beyond individual companies — populated enough to
// look complete, but each links to a short stub document rather than a
// full per-item research profile (see research-canvas.js plan notes: full
// coverage of every industry/theme is future scope, not this phase).
export const RESEARCH_THEME_SECTIONS = [
  {
    id: 'industries', label: 'Industries',
    items: [
      { id: 'semiconductors', label: 'Semiconductors' },
      { id: 'software-cloud', label: 'Software & Cloud' },
      { id: 'auto-ev', label: 'Automotive & EV' },
      { id: 'social-advertising', label: 'Social Media & Advertising' },
      { id: 'consumer-hardware', label: 'Consumer Hardware' },
    ],
  },
  {
    id: 'macro', label: 'Macro',
    items: [
      { id: 'fed-policy', label: 'Federal Reserve Policy' },
      { id: 'inflation', label: 'Inflation Trends' },
      { id: 'labor-market', label: 'Labor Market' },
      { id: 'global-growth', label: 'Global Growth Outlook' },
    ],
  },
  {
    id: 'economy', label: 'Economy',
    items: [
      { id: 'gdp', label: 'GDP & Output' },
      { id: 'consumer-spending', label: 'Consumer Spending' },
      { id: 'housing', label: 'Housing Market' },
    ],
  },
  {
    id: 'fixed-income', label: 'Fixed Income',
    items: [
      { id: 'treasury-curve', label: 'Treasury Yield Curve' },
      { id: 'credit-spreads', label: 'Corporate Credit Spreads' },
      { id: 'ig-hy', label: 'Investment Grade vs. High Yield' },
    ],
  },
  {
    id: 'commodities', label: 'Commodities',
    items: [
      { id: 'crude-oil', label: 'Crude Oil' },
      { id: 'gold', label: 'Gold' },
      { id: 'industrial-metals', label: 'Industrial Metals' },
    ],
  },
  {
    id: 'crypto', label: 'Crypto',
    items: [
      { id: 'btc-theme', label: 'Bitcoin' },
      { id: 'eth-theme', label: 'Ethereum & L1s' },
      { id: 'stablecoins', label: 'Stablecoin Regulation' },
    ],
  },
  {
    id: 'ai-theme', label: 'AI',
    items: [
      { id: 'ai-capex', label: 'AI Infrastructure Capex Cycle' },
      { id: 'ai-monetization', label: 'AI Monetization Across Software' },
      { id: 'ai-regulation', label: 'AI Policy & Regulation' },
    ],
  },
];

function stubDocFor(sectionLabel, itemLabel) {
  return {
    id: 'stub_' + itemLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    type: 'Research Note',
    title: itemLabel,
    updated: '2026-07-01',
    body:
`# ${itemLabel}

**${sectionLabel}**

*Development Preview — Sample Research*

Full coverage of this theme is not yet built. This stub exists so the
Research Library's navigation tree reflects the workspace's intended
final scope. Company-level research (NVDA, AMD, TSLA, MSFT, GOOGL, META,
MU, AAPL, QQQ, SPY) is fully populated with sample data — thematic/
industry/macro deep dives are planned for a follow-on phase.`,
  };
}

// Flat lookup: 'NVDA' -> instrument, 'semiconductors' -> { section, item, doc }
// so widgets can resolve any Library click without re-walking the tree.
export function getInstrument(ticker) {
  return RESEARCH_INSTRUMENTS[ticker] || null;
}

export function getThemeStub(itemId) {
  for (const section of RESEARCH_THEME_SECTIONS) {
    const item = section.items.find((i) => i.id === itemId);
    if (item) return { section, item, doc: stubDocFor(section.label, item.label) };
  }
  return null;
}

export function getDocument(ticker, docId) {
  const instrument = getInstrument(ticker);
  return instrument?.documents.find((d) => d.id === docId) || null;
}

export function searchResearch(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return { instruments: [], themes: [] };
  const instruments = Object.values(RESEARCH_INSTRUMENTS).filter((i) =>
    i.ticker.toLowerCase().includes(q) || i.name.toLowerCase().includes(q) ||
    i.tags.some((t) => t.toLowerCase().includes(q))
  );
  const themes = [];
  for (const section of RESEARCH_THEME_SECTIONS) {
    for (const item of section.items) {
      if (item.label.toLowerCase().includes(q)) themes.push({ section, item });
    }
  }
  return { instruments, themes };
}
