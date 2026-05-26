import { Loader2 } from "lucide-react";

export function LoadingSpinner({ className }: { className?: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-8">
      <Loader2 className={`size-8 animate-spin text-primary ${className || ""}`} />
    </div>
  );
}

export function ErrorState({ title = "Error", message }: { title?: string, message?: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-4">
        <span className="font-bold text-xl">!</span>
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      {message && <p className="text-sm text-muted-foreground mt-2">{message}</p>}
    </div>
  );
}
