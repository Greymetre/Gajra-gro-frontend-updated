import React, { useEffect, useRef, useState } from "react";
import { Button, Modal, Spinner } from "react-bootstrap";
import { KycDuplicate, KycDuplicateTable } from "./KycDuplicateModal";

export interface KycViewerImage {
  src: string;
  label: string;
}

export interface KycViewerField {
  label: string;
  value?: any;
  /** When set, the field is editable and saved under this key on verify. */
  name?: string;
  placeholder?: string;
  uppercase?: boolean;
  /** Returns an error message, or null when the value is acceptable. */
  validate?: (value: string) => string | null;
}

/** The document number the admin cross-checks (or types in) before verifying. */
export interface KycViewerNumberField {
  label: string;
  value?: string;
  placeholder?: string;
  uppercase?: boolean;
  /** Returns an error message, or null when the value is acceptable. */
  validate?: (value: string) => string | null;
}

const LENS_SIZE = 180;
const MIN_ZOOM = 1.5;
const MAX_ZOOM = 6;

/**
 * Image with a circular magnifier lens that follows the pointer.
 * Rotation is applied to the wrapper, and the pointer position is mapped back
 * into the unrotated image space so the lens always shows what is under it.
 */
const ImageMagnifier = ({
  src,
  zoom,
  rotation,
  lensEnabled,
}: {
  src: string;
  zoom: number;
  rotation: number;
  lensEnabled: boolean;
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const img = imgRef.current;
    if (!img || !lensEnabled) return;
    const rect = img.getBoundingClientRect();
    const w = img.offsetWidth;
    const h = img.offsetHeight;
    // Offset from the visual centre, rotated back into image space.
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const rad = (-rotation * Math.PI) / 180;
    const x = dx * Math.cos(rad) - dy * Math.sin(rad) + w / 2;
    const y = dx * Math.sin(rad) + dy * Math.cos(rad) + h / 2;
    if (x < 0 || y < 0 || x > w || y > h) {
      setLens(null);
      return;
    }
    setLens({ x, y });
  };

  const img = imgRef.current;
  const w = img?.offsetWidth || 0;
  const h = img?.offsetHeight || 0;

  return (
    <div
      className={`kyc-mag-stage ${lensEnabled ? "kyc-mag-active" : ""}`}
      onPointerMove={handleMove}
      onPointerLeave={() => setLens(null)}
    >
      <div
        className="kyc-mag-rotor"
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <img
          ref={imgRef}
          src={src}
          alt="KYC document"
          draggable={false}
          className="kyc-mag-img"
        />
        {lensEnabled && lens ? (
          <div
            className="kyc-mag-lens"
            style={{
              width: LENS_SIZE,
              height: LENS_SIZE,
              left: lens.x - LENS_SIZE / 2,
              top: lens.y - LENS_SIZE / 2,
              backgroundImage: `url("${src}")`,
              backgroundSize: `${w * zoom}px ${h * zoom}px`,
              backgroundPosition: `${-(lens.x * zoom - LENS_SIZE / 2)}px ${-(
                lens.y * zoom -
                LENS_SIZE / 2
              )}px`,
            }}
          />
        ) : null}
      </div>
    </div>
  );
};

const KycImageViewer = ({
  show,
  onHide,
  title,
  images,
  initialIndex = 0,
  fields,
  numberField,
  verified,
  canVerify,
  onVerify,
  onUnverify,
  onReject,
  checked,
  checkedInfo,
  onCheck,
  checkDuplicates,
  onDuplicateBlocked,
}: {
  show: boolean;
  onHide: () => void;
  title: string;
  images: KycViewerImage[];
  initialIndex?: number;
  fields: KycViewerField[];
  numberField?: KycViewerNumberField;
  verified?: boolean;
  canVerify: boolean;
  /** Receives the (possibly edited) document number and editable fields. */
  onVerify: (
    docNo?: string,
    details?: Record<string, string>
  ) => Promise<boolean | void>;
  onUnverify?: () => Promise<boolean | void>;
  onReject: () => Promise<boolean | void>;
  /** Sales team has checked this document (ignored once verified). */
  checked?: boolean;
  /** Tooltip / note text for the Checked badge, e.g. "Checked by X • date". */
  checkedInfo?: string;
  /**
   * Marks the document as checked (or un-checked) and saves the number and
   * editable fields typed in so far. Omit to hide the Checked button.
   */
  onCheck?: (
    checked: boolean,
    docNo?: string,
    details?: Record<string, string>
  ) => Promise<boolean | void>;
  /**
   * Other customers with the same document number (the typed one, or the
   * stored one when blank). While any exist, Verify / Checked are blocked.
   */
  checkDuplicates?: (docNo: string) => Promise<KycDuplicate[]>;
  /** Called instead of Verify / Checked when the document is a duplicate. */
  onDuplicateBlocked?: (duplicates: KycDuplicate[]) => void;
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(2.5);
  const [rotation, setRotation] = useState(0);
  const [lensEnabled, setLensEnabled] = useState(true);
  const [busy, setBusy] = useState<
    "verify" | "unverify" | "reject" | "check" | "uncheck" | null
  >(null);
  const [docNo, setDocNo] = useState("");
  const [details, setDetails] = useState<Record<string, string>>({});
  // Verified details are locked until the admin chooses to edit them.
  const [editing, setEditing] = useState(false);

  const editableFields = fields.filter((f) => f.name);
  const initialDetails = () =>
    editableFields.reduce<Record<string, string>>((acc, f) => {
      acc[f.name as string] =
        f.value !== undefined && f.value !== null ? String(f.value) : "";
      return acc;
    }, {});
  const detailsKey = editableFields
    .map((f) => `${f.name}=${f.value ?? ""}`)
    .join("|");

  useEffect(() => {
    if (show) {
      setIndex(initialIndex);
      setRotation(0);
      setDocNo(numberField?.value || "");
      setDetails(initialDetails());
      setEditing(false);
    }
  }, [show, initialIndex]);

  // Keep the inputs in sync when the parent reloads the record (e.g. after
  // un-verifying) while the admin is not typing.
  useEffect(() => {
    if (show && !editing) {
      setDocNo(numberField?.value || "");
      setDetails(initialDetails());
    }
  }, [numberField?.value, detailsKey]);

  // Other customers who uploaded the same document number.
  const [duplicates, setDuplicates] = useState<KycDuplicate[]>([]);
  const [dupChecking, setDupChecking] = useState(false);
  const dupRequest = useRef(0);
  // Kept in a ref: the parent passes a new function on every render.
  const checkDuplicatesRef = useRef(checkDuplicates);
  checkDuplicatesRef.current = checkDuplicates;
  const hasDuplicateCheck = !!checkDuplicates;
  useEffect(() => {
    const check = checkDuplicatesRef.current;
    if (!show || !check) {
      setDuplicates([]);
      return;
    }
    const requestId = ++dupRequest.current;
    setDupChecking(true);
    // Wait for typing to pause before asking the server.
    const timer = setTimeout(async () => {
      try {
        const found = await check(docNo.trim());
        if (dupRequest.current === requestId) setDuplicates(found || []);
      } catch (e) {
        if (dupRequest.current === requestId) setDuplicates([]);
      } finally {
        if (dupRequest.current === requestId) setDupChecking(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [show, title, docNo, hasDuplicateCheck]);
  // A different document was opened: forget the previous one's result.
  useEffect(() => setDuplicates([]), [title]);
  const isDuplicate = duplicates.length > 0;

  const current = images[index];
  const numberLocked = !!verified && !editing;
  const trimmedNo = docNo.trim();
  const numberError =
    numberField && trimmedNo
      ? numberField.validate?.(trimmedNo) || null
      : null;
  const numberMissing = !!numberField && !trimmedNo;
  const detailErrors = editableFields.reduce<Record<string, string>>(
    (acc, f) => {
      const v = (details[f.name as string] || "").trim();
      const err = v ? f.validate?.(v) : null;
      if (err) acc[f.name as string] = err;
      return acc;
    },
    {}
  );
  const hasDetailError = Object.keys(detailErrors).length > 0;
  const trimmedDetails = () =>
    Object.fromEntries(
      Object.entries(details).map(([k, v]) => [k, (v || "").trim()])
    );

  const run = async (
    kind: "verify" | "unverify" | "reject" | "check" | "uncheck"
  ) => {
    if ((kind === "verify" || kind === "check") && isDuplicate) {
      onDuplicateBlocked?.(duplicates);
      return;
    }
    setBusy(kind);
    try {
      const docArg = numberField ? trimmedNo : undefined;
      const detailArg = editableFields.length ? trimmedDetails() : undefined;
      const ok = await (kind === "verify"
        ? onVerify(docArg, detailArg)
        : kind === "check"
        ? onCheck?.(true, docArg, detailArg)
        : kind === "uncheck"
        ? onCheck?.(false)
        : kind === "unverify"
        ? onUnverify?.()
        : onReject());
      if (!ok) return;
      // The parent refreshes the KYC data on success. Close after verify /
      // reject / check so the updated page is visible; stay open after
      // un-verify / un-check so the details can be corrected straight away.
      if (kind === "unverify") setEditing(false);
      else if (kind !== "uncheck") onHide();
    } finally {
      setBusy(null);
    }
  };

  const status = verified
    ? { text: "Verified", cls: "cd-badge-success" }
    : { text: "Not Verified", cls: "cd-badge-warn" };

  return (
    <Modal
      show={show}
      onHide={onHide}
      size="xl"
      centered
      dialogClassName="kyc-viewer-modal"
    >
      <Modal.Header closeButton>
        <Modal.Title className="kyc-viewer-title">
          {title}
          <span className={`cd-badge ${status.cls}`}>{status.text}</span>
          {!verified && checked ? (
            <span
              className="cd-badge"
              style={{ background: "#dbeafe", color: "#1e40af", marginLeft: 6 }}
              title={checkedInfo || "Checked"}
            >
              Checked
            </span>
          ) : null}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="kyc-viewer-body">
        <div className="kyc-viewer-image">
          <div className="kyc-viewer-tools">
            <Button
              size="sm"
              variant={lensEnabled ? "dark" : "outline-secondary"}
              onClick={() => setLensEnabled(!lensEnabled)}
            >
              🔍 Lens {lensEnabled ? "On" : "Off"}
            </Button>
            <div className="kyc-zoom">
              <span>Zoom</span>
              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.5}
                value={zoom}
                disabled={!lensEnabled}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
              />
              <span className="kyc-zoom-val">{zoom}x</span>
            </div>
            <Button
              size="sm"
              variant="outline-secondary"
              onClick={() => setRotation((r) => (r + 90) % 360)}
            >
              ⟳ Rotate
            </Button>
            {current ? (
              <a
                className="btn btn-sm btn-outline-secondary"
                href={current.src}
                target="_blank"
                rel="noreferrer"
              >
                Open original
              </a>
            ) : null}
          </div>

          {current ? (
            <ImageMagnifier
              key={current.src}
              src={current.src}
              zoom={zoom}
              rotation={rotation}
              lensEnabled={lensEnabled}
            />
          ) : (
            <div className="kyc-mag-stage kyc-mag-empty">No image</div>
          )}

          {images.length > 1 ? (
            <div className="kyc-thumbs">
              {images.map((img, i) => (
                <button
                  type="button"
                  key={img.src + i}
                  className={`kyc-thumb ${i === index ? "active" : ""}`}
                  onClick={() => {
                    setIndex(i);
                    setRotation(0);
                  }}
                >
                  <img src={img.src} alt={img.label} />
                  <span>{img.label}</span>
                </button>
              ))}
            </div>
          ) : null}
          <p className="cd-muted-note mb-0">
            Move the cursor over the image to magnify. Use Rotate for sideways
            photos.
          </p>
        </div>

        <div className="kyc-viewer-details">
          <h6 className="cd-section-title">Cross-check Details</h6>
          <div className="kyc-viewer-fields">
            {numberField ? (
              <div className="cd-field">
                <label htmlFor="kyc-viewer-docno">{numberField.label}</label>
                <input
                  id="kyc-viewer-docno"
                  type="text"
                  className={`form-control kyc-viewer-input ${
                    numberError ? "is-invalid" : ""
                  }`}
                  value={docNo}
                  readOnly={numberLocked}
                  autoComplete="off"
                  placeholder={
                    numberField.placeholder || `Enter ${numberField.label}`
                  }
                  onChange={(e) =>
                    setDocNo(
                      numberField.uppercase
                        ? e.target.value.toUpperCase()
                        : e.target.value
                    )
                  }
                />
                {numberError ? (
                  <div className="text-danger small">{numberError}</div>
                ) : !numberLocked && !numberField.value ? (
                  <div className="cd-muted-note small">
                    Not entered yet. Type it from the image, then verify.
                  </div>
                ) : null}
              </div>
            ) : null}
            {fields.map((f) =>
              f.name ? (
                <div className="cd-field" key={f.label}>
                  <label htmlFor={`kyc-viewer-${f.name}`}>{f.label}</label>
                  <input
                    id={`kyc-viewer-${f.name}`}
                    type="text"
                    className={`form-control kyc-viewer-input ${
                      detailErrors[f.name] ? "is-invalid" : ""
                    }`}
                    value={details[f.name] ?? ""}
                    readOnly={numberLocked}
                    autoComplete="off"
                    placeholder={f.placeholder || `Enter ${f.label}`}
                    onChange={(e) => {
                      const value = f.uppercase
                        ? e.target.value.toUpperCase()
                        : e.target.value;
                      setDetails((d) => ({ ...d, [f.name as string]: value }));
                    }}
                  />
                  {detailErrors[f.name] ? (
                    <div className="text-danger small">
                      {detailErrors[f.name]}
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="cd-field" key={f.label}>
                  <label>{f.label}</label>
                  <span className="kyc-viewer-value">
                    {f.value !== undefined && f.value !== null && f.value !== ""
                      ? String(f.value)
                      : "-"}
                  </span>
                </div>
              )
            )}
          </div>

          {isDuplicate ? (
            <div
              className="alert alert-danger mt-3 mb-2 p-2"
              role="alert"
              style={{ fontSize: 13 }}
            >
              <strong>
                ⚠ Already uploaded by {duplicates.length} other customer
                {duplicates.length > 1 ? "s" : ""}.
              </strong>{" "}
              This document cannot be checked, approved or verified.
              <div className="mt-2">
                <KycDuplicateTable duplicates={duplicates} />
              </div>
            </div>
          ) : dupChecking ? (
            <p className="cd-muted-note small mt-2 mb-0">
              Checking whether another customer uploaded this document…
            </p>
          ) : null}

          <div className="kyc-viewer-actions">
            {canVerify ? (
              <>
                {numberLocked ? (
                  <>
                    {numberField || editableFields.length ? (
                      <Button
                        variant="outline-secondary"
                        className="cd-btn"
                        disabled={!!busy}
                        onClick={() => setEditing(true)}
                      >
                        ✎ Edit details
                      </Button>
                    ) : null}
                    {onUnverify ? (
                      <Button
                        variant="outline-warning"
                        className="cd-btn"
                        disabled={!!busy}
                        onClick={() => run("unverify")}
                      >
                        {busy === "unverify" ? (
                          <Spinner as="span" animation="border" size="sm" />
                        ) : (
                          "↺ Unverify"
                        )}
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <>
                    <Button
                      variant="success"
                      className="cd-btn"
                      disabled={
                        !!busy ||
                        numberMissing ||
                        !!numberError ||
                        hasDetailError
                      }
                      onClick={() => run("verify")}
                    >
                      {busy === "verify" ? (
                        <Spinner as="span" animation="border" size="sm" />
                      ) : verified ? (
                        "✓ Save & Verify"
                      ) : (
                        "✓ Verify"
                      )}
                    </Button>
                    {onCheck && !verified ? (
                      <Button
                        variant="outline-primary"
                        className="cd-btn"
                        title="Save the details typed above and mark this document as Checked (shown in SFA)"
                        disabled={!!busy || !!numberError || hasDetailError}
                        onClick={() => run("check")}
                      >
                        {busy === "check" ? (
                          <Spinner as="span" animation="border" size="sm" />
                        ) : checked ? (
                          "☑ Save (Checked)"
                        ) : (
                          "☑ Checked"
                        )}
                      </Button>
                    ) : null}
                    {onCheck && !verified && checked ? (
                      <Button
                        variant="link"
                        className="cd-btn"
                        disabled={!!busy}
                        onClick={() => run("uncheck")}
                      >
                        {busy === "uncheck" ? (
                          <Spinner as="span" animation="border" size="sm" />
                        ) : (
                          "Uncheck"
                        )}
                      </Button>
                    ) : null}
                    {editing ? (
                      <Button
                        variant="link"
                        className="cd-btn"
                        disabled={!!busy}
                        onClick={() => {
                          setEditing(false);
                          setDocNo(numberField?.value || "");
                          setDetails(initialDetails());
                        }}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </>
                )}
                <Button
                  variant="outline-danger"
                  className="cd-btn"
                  disabled={!!busy}
                  onClick={() => run("reject")}
                >
                  {busy === "reject" ? (
                    <Spinner as="span" animation="border" size="sm" />
                  ) : (
                    "✕ Reject"
                  )}
                </Button>
              </>
            ) : (
              <p className="cd-muted-note mb-0">
                Save the document number or image first to verify.
              </p>
            )}
          </div>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default KycImageViewer;
