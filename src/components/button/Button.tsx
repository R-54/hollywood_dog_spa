import type { ComponentProps } from 'react';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonClasses.ts';

type Props = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** A button for actions, such as submitting a form. Use `ButtonLink` for navigation. */
export default function Button({ variant, size, className, type = 'button', ...props }: Props) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
