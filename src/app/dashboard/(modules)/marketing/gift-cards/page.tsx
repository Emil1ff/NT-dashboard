import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/marketing/gift-cards';

export const metadata = getBusinessModuleMetadata(route);

export default function MarketingGiftCardsPage() {
  return <BusinessModuleRoute route={route} />;
}
