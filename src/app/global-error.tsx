'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#faf8f5] px-6 text-center text-[#26211d]">
        <h1 className="font-serif text-3xl font-medium">Something went wrong</h1>
        <p className="mt-2 max-w-md text-sm text-[#665d55]">
          An unexpected error occurred. Please reload or try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-10 cursor-pointer items-center justify-center rounded-md bg-[#26211d] px-6 text-sm font-medium text-[#faf8f5]"
        >
          Try Again
        </button>
      </body>
    </html>
  );
}
