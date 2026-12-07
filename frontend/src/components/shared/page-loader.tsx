import { LoaderCircle } from "lucide-react";

export default function PageLoader() {
  return (
    <div className="flex min-h-[300px] items-center justify-center">
      <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />
    </div>
  );
}