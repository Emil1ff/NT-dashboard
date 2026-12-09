import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { CustomerCardsPage } from '@features/commerce/marketing/customer-cards/components/CustomerCardsPage';

const route = '/dashboard/marketing/customer-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingCustomerCardsPage() {
  return <CustomerCardsPage />;
}
