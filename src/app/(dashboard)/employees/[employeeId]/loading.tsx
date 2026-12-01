import { LocalizedText } from "@/components/providers/language-provider";

export default function Loading() {
  return <p role="status" className="text-[#626262]"><LocalizedText message="Loading employee…" /></p>;
}
