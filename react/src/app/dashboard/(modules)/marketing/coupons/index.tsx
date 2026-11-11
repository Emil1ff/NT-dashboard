import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { CouponPage } from '@features/marketing/coupons/components/CouponPage';
import { getCoupons } from '@services/api/marketing/coupons/couponApi';

const route = '/dashboard/marketing/coupons';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingCouponsPage() {
  const data = await getCoupons();
  return <CouponPage data={data} />;
}
