import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { GiftCardsPage } from '@features/commerce/marketing/gift-cards/components/GiftCardsPage';

const route = '/dashboard/marketing/gift-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingGiftCardsPage() {
  return <GiftCardsPage />;
}
