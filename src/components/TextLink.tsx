import type { LinkProps } from 'react-router-dom';
import { Link } from 'react-router-dom';

type TextLinkProps = LinkProps & { className?: string };

export function TextLink({ className, ...props }: TextLinkProps) {
  const classes = ['cds--link', className].filter(Boolean).join(' ');
  return <Link className={classes} {...props} />;
}
