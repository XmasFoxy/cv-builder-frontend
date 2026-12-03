import { LocalizedText } from "@/components/providers/language-provider";

export default function Loading() {
  return <p role="status" className="text-(--dashboard-muted)"><LocalizedText message="Loading employee…" /></p>;
}
