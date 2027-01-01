import HtmlDocument from "@/components/HtmlDocument";

// The CMS is in English
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <HtmlDocument lang="en">{children}</HtmlDocument>;
}
