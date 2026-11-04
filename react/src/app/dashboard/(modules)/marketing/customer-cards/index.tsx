import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/marketing/customer-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function MarketingCustomerCardsPage() {
  return <BusinessModuleRoute route={route} />;
}
