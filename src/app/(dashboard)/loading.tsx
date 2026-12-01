import { LocalizedText } from "@/components/providers/language-provider";

export default function Loading() {
  return <p role="status"><LocalizedText message="Loading..." /></p>;
}
