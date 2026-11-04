'use server';

import { overviewMock } from './overviewMock';
import type { OverviewData } from './overviewTypes';

export async function getOverview(): Promise<OverviewData> {
  return structuredClone(overviewMock);
}
