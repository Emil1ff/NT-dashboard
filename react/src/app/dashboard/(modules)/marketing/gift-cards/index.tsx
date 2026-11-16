import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { GiftCardsPage } from '@features/commerce/marketing/gift-cards/components/GiftCardsPage';
import { getGiftCards } from '@services/api/marketing/gift-cards/giftCardApi';

const route = '/dashboard/marketing/gift-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingGiftCardsPage() {
  const data = await getGiftCards();
  return <GiftCardsPage data={data} />;
}
