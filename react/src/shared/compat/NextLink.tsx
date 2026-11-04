import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { Link as RouterLink } from 'react-router-dom';

export interface NextLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  replace?: boolean;
  prefetch?: boolean;
  scroll?: boolean;
}

const NextLink = forwardRef<HTMLAnchorElement, NextLinkProps>(function NextLink(
  { href, replace, prefetch: _prefetch, scroll: _scroll, children, ...props },
  ref
) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) {
    return (
      <a ref={ref} href={href} {...props}>
        {children}
      </a>
    );
  }

  return (
    <RouterLink ref={ref} to={href} replace={replace} {...props}>
      {children}
    </RouterLink>
  );
});

export default NextLink;
