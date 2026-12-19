import { siteMarkup } from "./site-markup";

export default function Home() {
  return <div dangerouslySetInnerHTML={{ __html: siteMarkup }} />;
}
