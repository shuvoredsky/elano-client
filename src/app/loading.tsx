import { Container } from '@/components/common/container';
import { Skeleton } from '@/components/ui/skeleton';

export default function RootLoading() {
  return (
    <Container className="space-y-10 py-10">
      <Skeleton className="h-64 w-full rounded-lg sm:h-96" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="aspect-[3/4] w-full rounded-md" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </div>
    </Container>
  );
}
