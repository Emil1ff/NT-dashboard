import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { CustomerCardsPage } from '@features/commerce/marketing/customer-cards/components/CustomerCardsPage';
import { getCustomerCards } from '@services/api/marketing/customer-cards/customerCardApi';

const route = '/dashboard/marketing/customer-cards';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingCustomerCardsPage() {
  const data = await getCustomerCards();
  return <CustomerCardsPage data={data} />;
}
