import { LocalizedText } from "@/components/providers/language-provider";
import { ErrorScreen } from "./error-screen";

export function UnsupportedDeviceScreen() {
  return (
    <ErrorScreen
      heading="Oops"
      description={
        <>
          <LocalizedText message="This app isn’t supported on mobile devices." />
          <span className="block"><LocalizedText message="Please open it on a desktop or tablet to continue." /></span>
        </>
      }
    />
  );
}
