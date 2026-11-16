import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { CouponPage } from '@features/commerce/marketing/coupons/components/CouponPage';
import { getCoupons } from '@services/api/marketing/coupons/couponApi';

const route = '/dashboard/marketing/coupons';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingCouponsPage() {
  const data = await getCoupons();
  return <CouponPage data={data} />;
}
