import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { CouponPage } from '@features/commerce/marketing/coupons/components/CouponPage';

const route = '/dashboard/marketing/coupons';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function MarketingCouponsPage() {
  return <CouponPage />;
}
