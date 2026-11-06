import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { MarketingCardPage } from '@features/marketing/components/MarketingCardPage';
import { getMarketingCards } from '@services/api/marketing/marketingApi';

const route = '/dashboard/marketing/gift-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingGiftCardsPage() {
  const data = await getMarketingCards('gift');
  return <MarketingCardPage kind='gift' data={data} />;
}
