import { cn } from '@/lib/utils';
import * as React from 'react';
import { Platform, TextInput } from 'react-native';

function Input({ className, onFocus, onBlur, ...props }: React.ComponentProps<typeof TextInput>) {
  // Native has no :focus styles, so track focus to draw the primary (jade) border.
  const [focused, setFocused] = React.useState(false);

  return (
    <TextInput
      className={cn(
        'flex h-12 w-full min-w-0 flex-row items-center rounded-lg border border-input bg-card px-3.5 py-1 text-base leading-5 text-foreground font-normal dark:bg-input/30',
        focused && 'border-primary',
        props.editable === false &&
          cn(
            'opacity-50',
            Platform.select({ web: 'disabled:pointer-events-none disabled:cursor-not-allowed' })
          ),
        Platform.select({
          web: cn(
            'outline-none transition-[color,box-shadow] selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground',
            'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30',
            'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive'
          ),
          native: 'placeholder:text-muted-foreground/60',
        }),
        className
      )}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      {...props}
    />
  );
}

export { Input };
