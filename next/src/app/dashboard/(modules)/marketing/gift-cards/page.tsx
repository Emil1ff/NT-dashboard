import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/marketing/gift-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function MarketingGiftCardsPage() {
  return <BusinessModuleRoute route={route} />;
}
