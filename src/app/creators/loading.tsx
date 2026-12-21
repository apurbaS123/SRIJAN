import { FormSkeleton } from "@/components/ui";

export default function LoadingCreators() {
  return (
    <div className="container page">
      <FormSkeleton rows={3} label="Loading creator information" />
    </div>
  );
}
