import type { ComponentProps } from 'react';
import { buttonClasses, type ButtonSize, type ButtonVariant } from '@/components/button/buttonClasses.ts';

type Props = ComponentProps<'a'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** A link styled as a button, for navigation such as call-to-action anchors. */
export default function ButtonLink({ variant, size, className, ...props }: Props) {
  return <a className={buttonClasses(variant, size, className)} {...props} />;
}
