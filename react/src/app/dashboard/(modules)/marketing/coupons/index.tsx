import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { MarketingCouponPage } from '@features/marketing/components/MarketingCouponPage';
import { getCoupons } from '@services/api/marketing/marketingApi';

const route = '/dashboard/marketing/coupons';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingCouponsPage() {
  const data = await getCoupons();
  return <MarketingCouponPage data={data} />;
}
