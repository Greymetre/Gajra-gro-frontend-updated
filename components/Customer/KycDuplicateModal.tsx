import React from "react";
import { Button, Modal, Table } from "react-bootstrap";

/** Another customer who uploaded the same KYC document number (from the API). */
export interface KycDuplicate {
  _id: string;
  refno?: number | null;
  sfaCustomerId?: number | null;
  firmName?: string;
  contactPerson?: string;
  mobile?: string;
  phoneCode?: string;
  customerType?: string;
  city?: string;
  state?: string;
  active?: boolean;
  documentVerified?: boolean;
  createdAt?: string | null;
  documentNo?: string;
}

export const KYC_DOC_LABELS: Record<string, string> = {
  gstin: "GSTIN",
  pan: "PAN",
  aadhar: "Aadhaar",
  other: "Document",
  bank: "Bank account",
  upi: "UPI ID",
};

/** The duplicates carried by a blocked Checked / Verify API error, if any. */
export const duplicatesFromError = (
  error: any
): { kycdocs?: string; duplicates: KycDuplicate[] } | null => {
  const data = error?.response?.data || error;
  return Array.isArray(data?.duplicates) && data.duplicates.length
    ? { kycdocs: data.kycdocs, duplicates: data.duplicates }
    : null;
};

/** Table of the other customers; shared by the popup and the viewer warning. */
export const KycDuplicateTable = ({
  duplicates,
}: {
  duplicates: KycDuplicate[];
}) => (
  <Table size="sm" bordered responsive className="mb-0 bg-white">
    <thead>
      <tr>
        <th>Customer</th>
        <th>Mobile</th>
        <th>Type</th>
        <th>City / State</th>
        <th>Status</th>
        <th />
      </tr>
    </thead>
    <tbody>
      {duplicates.map((d) => (
        <tr key={d._id}>
          <td>
            <strong>{d.firmName || "-"}</strong>
            {d.contactPerson ? (
              <div className="small text-muted">{d.contactPerson}</div>
            ) : null}
            {d.refno ? (
              <div className="small text-muted">Ref no: {d.refno}</div>
            ) : null}
          </td>
          <td>
            {d.mobile ? (
              <a href={`tel:${d.phoneCode || "+91"}${d.mobile}`}>{d.mobile}</a>
            ) : (
              "-"
            )}
          </td>
          <td>{d.customerType || "-"}</td>
          <td>{[d.city, d.state].filter(Boolean).join(", ") || "-"}</td>
          <td>
            <div>{d.active === false ? "Inactive" : "Active"}</div>
            <div className="small">
              {d.documentVerified ? (
                <span className="text-success">Document verified</span>
              ) : (
                <span className="text-muted">Document not verified</span>
              )}
            </div>
          </td>
          <td>
            <a
              className="btn btn-sm btn-outline-secondary"
              href={`/customer/${d._id}/`}
              target="_blank"
              rel="noreferrer"
            >
              Open
            </a>
          </td>
        </tr>
      ))}
    </tbody>
  </Table>
);

/** Popup: this KYC document is already uploaded by other customers, so it cannot be checked / verified. */
const KycDuplicateModal = ({
  show,
  onHide,
  kycdocs,
  duplicates,
}: {
  show: boolean;
  onHide: () => void;
  kycdocs?: string;
  duplicates: KycDuplicate[];
}) => {
  const label = (kycdocs && KYC_DOC_LABELS[kycdocs]) || "document";
  const docNo = duplicates[0]?.documentNo;
  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      size="lg"
      className="kyc-confirm-modal"
      backdropClassName="kyc-confirm-backdrop"
    >
      <Modal.Header closeButton>
        <Modal.Title className="text-danger">
          ⚠ {label} already uploaded by another customer
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>
          This {label}
          {docNo ? (
            <>
              {" "}
              (<strong>{docNo}</strong>)
            </>
          ) : null}{" "}
          is already uploaded by the customer
          {duplicates.length > 1 ? "s" : ""} below. It cannot be checked,
          approved or verified for this customer.
        </p>
        <KycDuplicateTable duplicates={duplicates} />
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default KycDuplicateModal;
