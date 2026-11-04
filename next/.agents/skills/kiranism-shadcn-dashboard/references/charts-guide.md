# Charts & Analytics Guide

## Overview Architecture

Keep the overview route thin and keep chart composition inside the overview feature:

```text
src/app/dashboard/overview/
|-- page.tsx                   # Renders the overview feature
`-- error.tsx                  # Route-level error boundary

src/features/overview/components/
|-- OverviewPage.tsx          # Page composition and responsive grid
|-- AreaGraph.tsx
|-- BarGraph.tsx
|-- PieGraph.tsx
`-- RecentSales.tsx
```

Do not create a parallel route slot for every dashboard widget. Parallel routes are routing primitives for independent navigation states, not a component organization system.

## Route Page

The route imports one concrete feature component:

```tsx
import { Overview } from '@features/overview/components/OverviewPage';

export default function OverviewPage() {
  return <Overview />;
}
```

## Feature Composition

`OverviewPage.tsx` owns the page container, stats cards, and chart grid:

```tsx
import PageContainer from '@core/layout/PageContainer';
import { AreaGraph } from './AreaGraph';
import { BarGraph } from './BarGraph';
import { PieGraph } from './PieGraph';
import { RecentSales } from './RecentSales';

export function Overview() {
  return (
    <PageContainer pageTitle='Dashboard' pageDescription='Overview analytics.'>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7'>
        <div className='col-span-4'>
          <AreaGraph />
        </div>
        <div className='col-span-4 md:col-span-3'>
          <RecentSales />
        </div>
        <div className='col-span-4'>
          <BarGraph />
        </div>
        <div className='col-span-4 md:col-span-3'>
          <PieGraph />
        </div>
      </div>
    </PageContainer>
  );
}
```

## Data and Loading

- Static chart data renders directly; never add artificial delays.
- Fetch initial dynamic data in a Server Component through the matching service.
- Start independent requests together with `Promise.all`.
- If a slow chart must stream independently, place a local `Suspense` boundary around its feature section and keep the fallback beside that section.
- Use a parallel route only when the section has its own navigation state or URL behavior.

## Chart Components

Chart components use Recharts through the shared shadcn chart primitives. Keep chart configuration and display-only data near the chart:

```tsx
'use client';

import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@shared/components/ui/Chart';

const chartConfig = {
  desktop: { label: 'Desktop', color: 'var(--chart-1)' },
  mobile: { label: 'Mobile', color: 'var(--chart-2)' }
} satisfies ChartConfig;
```

Use theme variables `--chart-1` through `--chart-5`; do not hard-code colors that break across themes.

## Adding a Chart

1. Create a PascalCase chart component in `src/features/overview/components`.
2. Register any new icon in `src/shared/components/Icons.tsx`.
3. Import the chart directly into `OverviewPage.tsx`.
4. Add a responsive grid cell around it.
5. Add local Suspense only when the chart performs a genuinely slow independent read.

Common Recharts combinations:

- `AreaChart` + `Area`
- `BarChart` + `Bar`
- `LineChart` + `Line`
- `PieChart` + `Pie`
- `RadarChart` + `Radar`
- `RadialBarChart` + `RadialBar`
