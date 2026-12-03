import { cn } from '@/lib/utils';
import Image from 'next/image';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showIcon?: boolean;
  gradient?: boolean;
  animated?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
  xl: 'text-2xl',
};

const iconSizeClasses = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-10 w-10',
  xl: 'h-11 w-11',
};

export function BrandIcon({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/kame-crew-icon.svg"
      alt=""
      aria-hidden="true"
      width={44}
      height={44}
      className={cn('shrink-0', className)}
      unoptimized
    />
  );
}

export function Logo({
  size = 'md',
  showIcon = false,
  gradient = false,
  animated = false,
  className,
}: LogoProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 font-extrabold tracking-tight',
        sizeClasses[size],
        animated && 'transition-all duration-300',
        className
      )}
    >
      {showIcon && <BrandIcon className={iconSizeClasses[size]} />}
      <span
        className={cn(
          gradient &&
            'bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text text-transparent'
        )}
      >
        Kame<span className="text-primary">Crew</span>
      </span>
    </span>
  );
}
