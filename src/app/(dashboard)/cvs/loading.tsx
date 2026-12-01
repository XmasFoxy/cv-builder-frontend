import { LocalizedText } from "@/components/providers/language-provider";
import { CvsTable } from "./cvs-table";

export default function Loading() {
  return (
    <section data-cvs-page>
      <h1 className="text-base font-medium"><LocalizedText message="CVs" /></h1>
      <CvsTable />
    </section>
  );
}
