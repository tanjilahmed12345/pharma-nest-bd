import { AccountWishlistContent } from '@/features/account/components/account-wishlist-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('account.wishlist');

export default function WishlistPage() {
  return <AccountWishlistContent />;
}
