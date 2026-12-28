import { WorkspaceAuthSkeleton } from '@/components/common/skeleton-loaders';
import { cn } from '@/lib/utils';

export function WorkspaceLoadingView({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative top-[74px] h-[calc(100vh-74px)] w-full overflow-hidden bg-background',
        className
      )}
    >
      <WorkspaceAuthSkeleton />
    </div>
  );
}
