import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/marketing/coupons';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function MarketingCouponsPage() {
  return <BusinessModuleRoute route={route} />;
}
