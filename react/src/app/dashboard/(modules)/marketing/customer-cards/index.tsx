import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { MarketingCardPage } from '@features/marketing/components/MarketingCardPage';
import { getMarketingCards } from '@services/api/marketing/marketingApi';

const route = '/dashboard/marketing/customer-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingCustomerCardsPage() {
  const data = await getMarketingCards('customer');
  return <MarketingCardPage kind='customer' data={data} />;
}
