import dynamic from "next/dynamic";

// pdfjs-dist v5 needs browser APIs (DOMMatrix), so render the viewer client-side only.
const CatalogueViewer = dynamic(
  () => import("../components/Catalogue/CatalogueViewer"),
  { ssr: false }
);

const Catalogue = () => <CatalogueViewer />;

export default Catalogue;
