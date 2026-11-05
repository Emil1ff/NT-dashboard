import type {
  SalesReturnPageKind,
  SalesReturnRecord,
  SalesReturnResponse
} from './salesReturnTypes';

const records: Record<SalesReturnPageKind, SalesReturnRecord[]> = {
  list: [],
  requests: []
};

export async function getSalesReturns(kind: SalesReturnPageKind): Promise<SalesReturnResponse> {
  return {
    success: true,
    items: records[kind].map((item) => ({ ...item }))
  };
}
