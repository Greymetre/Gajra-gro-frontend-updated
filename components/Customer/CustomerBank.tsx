import React, { useEffect, useState } from "react";
import Router, { useRouter } from "next/router";
import {
  Button,
  Card,
  Col,
  Dropdown,
  Row,
  Table,
  Image,
  Form,
  Tabs,
  Tab,
  ProgressBar,
  Modal,
  Spinner,
} from "react-bootstrap";
import {
  backendCustomersBankInfo,
  backendCustomersBankVerified,
  backendCustomersUpiVerified,
  backendCustomersClearBank,
  backendCustomersClearUpi,
  backendCustomerkycVerified,
  backendCustomerkycRejected,
  backendCustomerkycChecked,
  backendCustomerKycDuplicates,
  backendCustomerKycUpload,
  backendGetCustomerInfo,
} from "../../helpers/backend_helper";
import {
  CustomerBankDetailInterface,
  initialBankDetail,
  initialKycData,
} from "../../interfaces/customer.interface";
import {
  IMAGE_URL,
  CUSTOMER_DEMO_IMAGE,
  WHITE_CHECKED_IMAGE,
} from "../../utils/constant";
import { Formik, FormikHelpers, useFormik, useFormikContext } from "formik";
import * as yup from "yup";
import { objectAppendIntoformData } from "../../utils/utility";
import KycImageViewer, {
  KycViewerField,
  KycViewerImage,
  KycViewerNumberField,
} from "./KycImageViewer";
import KycDuplicateModal, {
  KycDuplicate,
  duplicatesFromError,
} from "./KycDuplicateModal";
import { formatTabDate } from "./customerTabHelpers";
const schema = yup.object().shape({
  // gstinNo: yup.string().optional().matches(/^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[0-9]{1}[A-Z1-9]{1})?$/, 'Invalid GSTIN'),
  gstinNo: yup.string().optional(),
  panNo: yup
    .string()
    .optional()
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i, "Invalid PAN number"),
  aadharNo: yup
    .string()
    .nullable()
    .matches(/^[0-9]{12}$/, "Invalid Aadhaar No"),
  otherNo: yup.string().optional(),
  otherName: yup.string().optional(),
  accountNo: yup
    .string()
    .nullable()
    .matches(/^\d{9,18}$/, "Invalid Bank Account No"),
  // ifsc: yup.string().nullable().matches(/^[A-Za-z]{4}\d{7}$/, 'Invalid IFSC Code'),
  ifsc: yup.string().nullable(),
  holderName: yup.string().nullable(),
  bankName: yup.string().nullable(),
  upiNumber: yup
    .string()
    .nullable()
    ,


    upi_number : yup.string().nullable(),

});

const CustomerBank = ({
  customerid,
  customerInfo,
}: {
  customerid: any;
  customerInfo: any;
}) => {
  const router = useRouter();
  const [customerBankInfo, setCustomerBankInfo] =
    useState<CustomerBankDetailInterface>(initialBankDetail);
  const [gstinFile, setGstinFile] = useState<File | null>(null);
  const [aadharFile, setAadharFile] = useState<File | null>(null);
  const [panFile, setPanFile] = useState<File | null>(null);
  const [otherFile, setOtherFile] = useState<File | null>(null);
  const [aadharBackFile, setAadharBackFile] = useState<File | null>(null);
  const [passbookFile, setPassbookFile] = useState<File | null>(null);
  const [upiFile, setUpiFile] = useState<File | null>(null);

  const [aadharImage, setAadharImage] = useState<string | null>(null);
  const [panImage, setPanImage] = useState<string | null>(null);
  const [gstinImage, setGstinImage] = useState<string | null>(null);
  const [otherImage, setOtherImage] = useState<string | null>(null);
  const [passbookImage, setPassBookImage] = useState<string | null>(null);

  const [upiImage, setUpiImage] = useState<string | null>(null);


  const [aadharBackImage, setAadharBackImage] = useState<string | null>(null);
  // Fresh customer record, refetched after verify/reject so the page reflects
  // the new status without a browser refresh. Falls back to the parent prop.
  const [liveInfo, setLiveInfo] = useState<any>(null);
  const kyc = liveInfo || customerInfo;

  // Only refreshes status flags; keeps any unsaved edits in the form.
  const refreshKycStatus = async () => {
    await backendGetCustomerInfo(customerid).then((res) => {
      if (!res.isError) {
        setLiveInfo(res.data);
        setCustomerBankInfo(res.data);
      }
    });
  };

  const fetchCustomerBankDetail = async () => {
    await backendGetCustomerInfo(customerid).then((res) => {
      console.log("resresresresresresresres" , res)
      if (!res.isError) {
        console.log( "0-0-0-0-0-0-0-0-" , res.data);
        setCustomerBankInfo(res.data);
        setLiveInfo(res.data);
        for (const [key, value] of Object.entries(res.data)) {
          if (initialKycData.hasOwnProperty(key)) {
            formik.setFieldValue(key, value);

            console.log("this are the key val;ue" , key, value)
          }
          if (key === "gstinImage" && typeof value === "string") {
            setGstinImage(value ? IMAGE_URL + value : null);
          }
          if (key === "panImage" && typeof value === "string") {
            setPanImage(value ? IMAGE_URL + value : null);
          }
          if (key === "aadharFrontImage" && typeof value === "string") {
            setAadharImage(value ? IMAGE_URL + value : null);
          }
          if (key === "aadharBackImage" && typeof value === "string") {
            setAadharBackImage(value ? IMAGE_URL + value : null);
          }
          if (key === "otherFrontImage" && typeof value === "string") {
            setOtherImage(value ? IMAGE_URL + value : null);
          }
          if (key === "passbookImage" && typeof value === "string") {
            setPassBookImage(value ? IMAGE_URL + value : null);
          }
          if (key === "upiImage" && typeof value === "string") {
            setUpiImage(value ? IMAGE_URL + value : null);
          }
        }
      }
    });
    // await backendCustomersBankInfo({ customerid: customerid }).then((res) => {
    //     if (res.isError == false) {
    //         setCustomerBankInfo(res.data)
    //         for (const [key, value] of Object.entries(res.data)) {
    //             if (initialKycData.hasOwnProperty(key)) {
    //               formik.setFieldValue(key, value);
    //             }
    //           }
    //     }
    // })
  };
  useEffect(() => {
    if (customerid) {
      fetchCustomerBankDetail();
      formik.setFieldValue("customerid", customerid);
    }
  }, [customerid]);
console.log("customeridcustomerid" , customerid)
  const handelCustomerBankVerified = async () => {
    if (window.confirm("Are you sure to verified this bankinfo?")) {
      await backendCustomersBankVerified({ customerid: customerid }).then(
        (res) => {
          if (res.isError == false) {
            setCustomerBankInfo(res.data);
          }
        }
      );
    }
  };

  const handelCustomerUpiVerified = async () => {
    if (window.confirm("Are you sure to verified this upi?")) {
      await backendCustomersUpiVerified({
        customerid: customerid,
        upiNumber: customerBankInfo.upiNumber,
      }).then((res) => {
        if (res.isError == false) {
          setCustomerBankInfo(res.data);
        }
      });
    }
  };



  const handelCustomerUpiClear = async () => {
    if (window.confirm("Are you sure to clear this upi?")) {
      await backendCustomersClearUpi({ customerid: customerid }).then((res) => {
        if (res.isError == false) {
          setCustomerBankInfo(res.data);
        }
      });
    }
  };

  const handelCustomerBankClear = async () => {
    if (window.confirm("Are you sure to clear this bank info?")) {
      await backendCustomersClearBank({ customerid: customerid }).then(
        (res) => {
          if (res.isError == false) {
            setCustomerBankInfo(res.data);
          }
        }
      );
    }
  };

  // Popup: the KYC document is already uploaded by other customers (Checked / Verify blocked).
  const [duplicatePopup, setDuplicatePopup] = useState<{
    kycdocs?: string;
    duplicates: KycDuplicate[];
  } | null>(null);
  const verifiedToDoc = (verifiedTo?: string) =>
    (/^verified\.(\w+)Verified$/.exec(verifiedTo || "") || [])[1];

  // Both return true on success so the image viewer can update its status.
  const handelCustomerkycVerified = async (iData: any) => {
    if (window.confirm("Are you sure to verified this kyc?")) {
      try {
        const ok = await backendCustomerkycVerified(iData).then(
          (res) => res.isError == false
        );
        if (ok) await refreshKycStatus();
        return ok;
      } catch (error: any) {
        const duplicate = duplicatesFromError(error);
        if (duplicate) {
          setDuplicatePopup({
            kycdocs: duplicate.kycdocs || verifiedToDoc(iData?.verifiedTo),
            duplicates: duplicate.duplicates,
          });
        } else {
          const message = error?.response?.data?.message;
          window.alert(
            (Array.isArray(message) ? message.join(", ") : message) ||
              "Could not verify this document. Please try again."
          );
        }
        return false;
      }
    }
    return false;
  };
  // Confirmation popup for un-verifying; resolves true once the API call
  // succeeds, false if the admin cancels or the call fails.
  const [unverifyConfirm, setUnverifyConfirm] = useState<{
    iData: any;
    label: string;
    resolve: (ok: boolean) => void;
  } | null>(null);
  const [unverifyBusy, setUnverifyBusy] = useState(false);
  const unverifyLabels: Record<string, string> = {
    "verified.gstinVerified": "GSTIN",
    "verified.panVerified": "PAN",
    "verified.aadharVerified": "Aadhar",
    "verified.otherVerified": "Other Document",
    "verified.bankVerified": "Bank / Passbook",
    "verified.upiVerified": "UPI",
  };
  const handelCustomerkycUnverified = (iData: any) =>
    new Promise<boolean>((resolve) => {
      setUnverifyConfirm({
        iData,
        label: unverifyLabels[iData?.verifiedTo] || "this KYC document",
        resolve,
      });
    });
  const closeUnverifyConfirm = (ok: boolean) => {
    unverifyConfirm?.resolve(ok);
    setUnverifyConfirm(null);
  };
  const confirmUnverify = async () => {
    if (!unverifyConfirm) return;
    setUnverifyBusy(true);
    try {
      const ok = await backendCustomerkycVerified({
        ...unverifyConfirm.iData,
        verified: false,
      }).then((res) => res.isError == false);
      if (ok) await refreshKycStatus();
      closeUnverifyConfirm(ok);
    } catch (e) {
      closeUnverifyConfirm(false);
    } finally {
      setUnverifyBusy(false);
    }
  };
  const handelCustomerkycRejected = async (iData: any) => {
    if (window.confirm("Are you sure to reject this kyc?")) {
      const ok = await backendCustomerkycRejected(iData).then(
        (res) => res.isError == false
      );
      // Reject keeps the document but changes its verified / checked status, so reload all.
      if (ok) await fetchCustomerBankDetail();
      return ok;
    }
    return false;
  };
  // "Checked" checkbox: the sales team has checked this document; the mark is shown in SFA.
  // A verified document is always treated as checked.
  const [checkingDoc, setCheckingDoc] = useState<string | null>(null);
  // From the image viewer, docNo / details carry what the admin typed so far; they are saved with the check.
  const handelCustomerkycChecked = async (
    kycdocs: string,
    checked: boolean,
    docNo?: string,
    details?: Record<string, string>
  ): Promise<boolean> => {
    // Checking needs a sales person (Assigned User) on the customer; the API enforces it too
    if (checked && !kyc?.userInfo?._id) {
      window.alert("Please assign a sales person to this customer first (Detail tab → Assignment → Assigned User).");
      return false;
    }
    setCheckingDoc(kycdocs);
    try {
      const res: any = await backendCustomerkycChecked({
        customerid: customerid,
        kycdocs: kycdocs,
        checked: checked,
        ...(checked && docNo ? { docNo } : {}),
        ...(checked && details ? { details } : {}),
      });
      if (res?.isError) {
        window.alert(res?.message || "Could not update the Checked status.");
        return false;
      }
      await refreshKycStatus();
      return true;
    } catch (error: any) {
      const duplicate = duplicatesFromError(error);
      if (duplicate) {
        setDuplicatePopup({
          kycdocs: duplicate.kycdocs || kycdocs,
          duplicates: duplicate.duplicates,
        });
        return false;
      }
      const message = error?.response?.data?.message;
      window.alert(
        (Array.isArray(message) ? message.join(", ") : message) ||
          "Could not update the Checked status. Please try again."
      );
      return false;
    } finally {
      setCheckingDoc(null);
    }
  };
  const docChecked = (kycdocs: string) => kyc?.kycChecked?.[kycdocs] || null;

  const handleInputChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value, type } = event.target;
    console.log("this is a ba;le" ,  name, "0-0-" , value, "0-0-" ,  type , "-0-0-0")
    formik.setFieldValue(name, type === "number" ? parseInt(value) : value);
  };
  console.log("hello bro 8888888888888888888888")
// console.log(formik.values , "909090909090909")
  const handleFormSubmit = async () => {
    try {
      formik.setSubmitting(true);
      const formData = new FormData();
      console.log("this is a formdata" , formData)
      const iData = await objectAppendIntoformData(formData, formik.values, "");
      if (aadharFile) {
        await iData.append("aadharimage", aadharFile);
      }
      if (gstinFile) {
        await iData.append("gstinimage", gstinFile);
      }
      if (panFile) {
        await iData.append("panimage", panFile);
      }
      if (otherFile) {
        await iData.append("otherimage", otherFile);
      }
      if (aadharBackFile) {
        await iData.append("aadharBackImage", aadharBackFile);
      }
      if (passbookFile) {
        await iData.append("passbookImage", passbookFile);
      }
      if (upiFile) {
        await iData.append("upiImage", upiFile);
      }
      const formDataObject = Object.fromEntries(iData.entries());
      console.log("Form Data as Object:", formDataObject);
      




      backendCustomerKycUpload(iData)
        .then((result) => {
          if (!result.isError) {
            // router.reload();
            router.push("/customer");
          } else {
          }
        })
        .catch((err) => {});





    } catch (e) {
      console.log(e, "Error in the Login");
    }
  };

  const formik = useFormik({
    initialValues: initialKycData,
    enableReinitialize: true,
    validationSchema: schema,
    onSubmit: handleFormSubmit,
  });
  // Plain render helpers (called as functions, not components) so the
  // uncontrolled switches / file inputs are not remounted on re-render.
  const pickImage = (
    event: React.ChangeEvent<HTMLInputElement>,
    setFile: (file: File) => void,
    setPreview: (src: string) => void
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      setFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const renderStatus = (verified?: boolean, kycdocs?: string) => {
    const checkedInfo = kycdocs ? docChecked(kycdocs) : null;
    return (
      <>
        <span
          className={`cd-badge ${verified ? "cd-badge-success" : "cd-badge-warn"}`}
        >
          {verified ? "Verified" : "Not Verified"}
        </span>
        {!verified && checkedInfo?.checked && checkedInfo?.approved && (
          <span
            className="cd-badge"
            style={{ background: "#dcfce7", color: "#166534", marginLeft: 6 }}
            title={[
              checkedInfo.approvedByName ? `Approved by ${checkedInfo.approvedByName} (sales person)` : "Approved by the sales person",
              checkedInfo.approvedAt ? new Date(checkedInfo.approvedAt).toLocaleString() : "",
            ].filter(Boolean).join(" • ")}
          >
            Approved{checkedInfo.approvedByName ? ` by ${checkedInfo.approvedByName}` : ""} • Ready to verify
          </span>
        )}
        {!verified && checkedInfo?.checked && !checkedInfo?.approved && (
          <span
            className="cd-badge"
            style={{ background: "#dbeafe", color: "#1e40af", marginLeft: 6 }}
            title={[
              checkedInfo.byName ? `Checked by ${checkedInfo.byName}` : "Checked",
              checkedInfo.at ? formatTabDate(checkedInfo.at) : "",
            ].filter(Boolean).join(" • ")}
          >
            Checked
          </span>
        )}
        {/* Kept after approval / verification too, so the check date is always visible */}
        {checkedInfo?.checked && checkedInfo?.at && (
          <span style={{ fontSize: 12, fontWeight: 400, color: "#667085", marginLeft: 8 }}>
            Checked on {formatTabDate(checkedInfo.at)}
            {checkedInfo.byName ? ` by ${checkedInfo.byName}` : ""}
          </span>
        )}
      </>
    );
  };

  // submitted: the document has an image or number; one never submitted can't be checked or rejected
  const renderVerifyControls = (
    verifiedTo: string,
    kycdocs: string,
    defaultChecked?: boolean,
    submitted: boolean = true
  ) => (
    <div className="kyc-controls" title={submitted ? undefined : "Document not uploaded yet"}>
      <Form.Check
        type="checkbox"
        id={`kyc-checked-${kycdocs}`}
        label="Checked"
        title={
          defaultChecked
            ? "Verified documents are already checked"
            : docChecked(kycdocs)?.approved
              ? "Approved by the sales person; verify or reject it"
              : "Sales team has checked this document (shown in SFA)"
        }
        checked={!!defaultChecked || !!docChecked(kycdocs)?.checked}
        disabled={!submitted || !!defaultChecked || !!docChecked(kycdocs)?.approved || checkingDoc === kycdocs}
        onChange={(e) => handelCustomerkycChecked(kycdocs, e.target.checked)}
      />
      <Form.Check
        type="switch"
        label="Verified"
        onChange={(e) => {
          const { value, checked } = e.target;
          // Switching off un-verifies the document.
          const handler = checked
            ? handelCustomerkycVerified
            : handelCustomerkycUnverified;
          handler({
            customerid: customerid,
            verifiedTo: verifiedTo,
          });
        }}
        checked={!!defaultChecked}
      />
      <Form.Check
        className="text-danger"
        type="switch"
        label="Reject"
        checked={false}
        disabled={!submitted}
        onChange={(e) => {
          const { value, checked } = e.target;
          if (checked) {
            handelCustomerkycRejected({
              customerid: customerid,
              kycdocs: kycdocs,
            });
          }
        }}
      />
    </div>
  );

  type KycDocKey = "gstin" | "pan" | "aadhar" | "other" | "bank" | "upi";
  const [viewer, setViewer] = useState<{ doc: KycDocKey; index: number } | null>(
    null
  );
  // Editable detail fields shown in the viewer; saved together with verify.
  const customerNameField: KycViewerField = {
    label: "Customer Name",
    name: "contactPerson",
    value: kyc?.contactPerson || "",
  };
  const firmNameField: KycViewerField = {
    label: "Firm Name",
    name: "firmName",
    value: kyc?.firmName || "",
  };
  const kycDocs: Record<
    KycDocKey,
    {
      title: string;
      images: KycViewerImage[];
      numberField: KycViewerNumberField & { name: keyof typeof formik.values };
      fields: KycViewerField[];
      verifiedTo: string;
      verified?: boolean;
      canVerify: boolean;
    }
  > = {
    gstin: {
      title: "GSTIN",
      images: [{ src: gstinImage || "", label: "GSTIN" }],
      numberField: {
        name: "gstinNo",
        label: "GSTIN No",
        value: formik.values.gstinNo,
        uppercase: true,
      },
      fields: [firmNameField],
      verifiedTo: "verified.gstinVerified",
      verified: kyc?.gstinVerified,
      canVerify: !!(kyc?.gstinImage || kyc?.gstinNo),
    },
    pan: {
      title: "PAN",
      images: [{ src: panImage || "", label: "PAN" }],
      numberField: {
        name: "panNo",
        label: "PAN No",
        value: formik.values.panNo,
        uppercase: true,
        validate: (v) =>
          /^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(v) ? null : "Invalid PAN number",
      },
      fields: [customerNameField, firmNameField],
      verifiedTo: "verified.panVerified",
      verified: kyc?.panVerified,
      canVerify: !!(kyc?.panImage || kyc?.panNo),
    },
    aadhar: {
      title: "Aadhar",
      images: [
        { src: aadharImage || "", label: "Front" },
        { src: aadharBackImage || "", label: "Back" },
      ],
      numberField: {
        name: "aadharNo",
        label: "Aadhar No",
        value: formik.values.aadharNo,
        validate: (v) => (/^[0-9]{12}$/.test(v) ? null : "Invalid Aadhaar No"),
      },
      fields: [
        customerNameField,
        {
          label: "Address on Record",
          value: [kyc?.address, kyc?.city, kyc?.state]
            .filter(Boolean)
            .join(", "),
        },
      ],
      verifiedTo: "verified.aadharVerified",
      verified: kyc?.aadharVerified,
      canVerify: !!(kyc?.aadharFrontImage || kyc?.aadharNo),
    },
    other: {
      title: "Other Document",
      images: [{ src: otherImage || "", label: "Other" }],
      numberField: {
        name: "otherNo",
        label: "Other Doc No",
        value: formik.values.otherNo,
      },
      fields: [customerNameField],
      verifiedTo: "verified.otherVerified",
      verified: kyc?.otherVerified,
      canVerify: !!(kyc?.otherFrontImage || kyc?.otherNo),
    },
    bank: {
      title: "Bank / Passbook",
      images: [{ src: passbookImage || "", label: "Passbook" }],
      numberField: {
        name: "accountNo",
        label: "Account No",
        value: formik.values.accountNo,
        validate: (v) =>
          /^\d{9,18}$/.test(v) ? null : "Invalid Bank Account No",
      },
      fields: [
        {
          label: "Account Holder Name",
          name: "holderName",
          value: formik.values.holderName,
        },
        { label: "Bank Name", name: "bankName", value: formik.values.bankName },
        {
          label: "IFSC",
          name: "ifsc",
          value: formik.values.ifsc,
          uppercase: true,
          validate: (v) =>
            /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(v) ? null : "Invalid IFSC code",
        },
        customerNameField,
      ],
      verifiedTo: "verified.bankVerified",
      verified: kyc?.bankVerified,
      canVerify: true,
    },
    upi: {
      title: "UPI",
      images: [{ src: upiImage || "", label: "UPI" }],
      numberField: {
        name: "upiNumber",
        label: "UPI Number",
        value: formik.values.upiNumber,
      },
      fields: [
        customerNameField,
        { label: "Mobile", value: kyc?.mobile },
      ],
      verifiedTo: "verified.upiVerified",
      verified: kyc?.upiVerified,
      canVerify: true,
    },
  };
  const openViewer = (doc: KycDocKey, src: string | null) => {
    const images = kycDocs[doc].images.filter((i) => i.src);
    const index = Math.max(
      0,
      images.findIndex((i) => i.src === src)
    );
    setViewer({ doc, index });
  };
  const activeDoc = viewer ? kycDocs[viewer.doc] : null;
  // Values saved from the viewer (verify / checked) are mirrored in the form
  // so a later Upload doesn't send the old values back. Blank values are not
  // saved by the API, so they are not mirrored either.
  const mirrorViewerValues = (
    docNo?: string,
    details?: Record<string, string>
  ) => {
    if (activeDoc && docNo) {
      formik.setFieldValue(
        activeDoc.numberField.name,
        activeDoc.numberField.uppercase ? docNo.toUpperCase() : docNo
      );
    }
    if (details) {
      (["holderName", "bankName", "ifsc"] as const).forEach((key) => {
        if (details[key]) {
          formik.setFieldValue(
            key,
            key === "ifsc" ? details[key].toUpperCase() : details[key]
          );
        }
      });
    }
  };

  const renderUpload = (
    doc: KycDocKey,
    label: string,
    preview: string | null,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  ) => (
    <div className="kyc-upload">
      <div className="kyc-preview">
        {preview ? (
          <button
            type="button"
            className="kyc-preview-btn"
            title="Click to view & verify"
            onClick={() => openViewer(doc, preview)}
          >
            <Image src={preview} />
            <span className="kyc-preview-hint">🔍 Click to view</span>
          </button>
        ) : (
          <span>No image</span>
        )}
      </div>
      <Form.Label className="kyc-upload-label">{label}</Form.Label>
      <Form.Control
        type="file"
        accept="image/*"
        size="sm"
        onChange={onChange}
      />
    </div>
  );

  const renderTextField = (
    name: keyof typeof formik.values,
    label: string,
    placeholder: string
  ) => (
    <Form.Group className="form-group mb-3">
      <Form.Label htmlFor={String(name)}>{label}</Form.Label>
      <Form.Control
        type="text"
        name={String(name)}
        onChange={handleInputChange}
        value={formik.values[name] as any}
        onBlur={formik.handleBlur}
        required={true}
        autoComplete="off"
        placeholder={placeholder}
      />
      {formik.errors[name] && (
        <div className="text-danger small">{formik.errors[name] as any}</div>
      )}
    </Form.Group>
  );

  return (
    <div className="kyc-wrap">
      <div className="cd-tab-toolbar">
        <div>
          <h5 className="mb-0">KYC Documents</h5>
          <p className="cd-muted-note mb-0">
            Upload or update documents, then click Upload to save.
          </p>
        </div>
        <Button
          className="btn btn-dark cd-btn"
          disabled={!formik.isValid}
          onClick={() => {
            if (formik.isValid) {
              formik.handleSubmit();
            } else {
              console.log("is invalid", !formik.isValid);
            }
          }}
        >
          <Image src={IMAGE_URL + WHITE_CHECKED_IMAGE} /> Upload{" "}
        </Button>
      </div>

      {/* GSTIN */}
      <div className="kyc-section">
        <div className="kyc-section-head">
          <div className="kyc-section-title">
            <h6>GSTIN</h6>
            {(kyc?.gstinImage || kyc?.gstinNo) &&
              renderStatus(kyc?.gstinVerified, "gstin")}
          </div>
          {(kyc?.gstinImage || kyc?.gstinNo) &&
            renderVerifyControls(
              "verified.gstinVerified",
              "gstin",
              kyc?.gstinVerified
            )}
        </div>
        <Row className="g-3">
          <Col lg={4} md={6} xs={12}>
            {renderUpload("gstin", "GSTIN Image", gstinImage, (event) =>
              pickImage(event, setGstinFile, setGstinImage)
            )}
          </Col>
          <Col lg={4} md={6} xs={12}>
            {renderTextField("gstinNo", "GSTIN No", "GSTIN No")}
          </Col>
        </Row>
      </div>

      {/* PAN */}
      <div className="kyc-section">
        <div className="kyc-section-head">
          <div className="kyc-section-title">
            <h6>PAN</h6>
            {(kyc?.panImage || kyc?.panNo) &&
              renderStatus(kyc?.panVerified, "pan")}
          </div>
          {(kyc?.panImage || kyc?.panNo) &&
            renderVerifyControls(
              "verified.panVerified",
              "pan",
              kyc?.panVerified
            )}
        </div>
        <Row className="g-3">
          <Col lg={4} md={6} xs={12}>
            {renderUpload("pan", "PAN Image", panImage, (event) =>
              pickImage(event, setPanFile, setPanImage)
            )}
          </Col>
          <Col lg={4} md={6} xs={12}>
            {renderTextField("panNo", "PAN No", "PAN No")}
          </Col>
        </Row>
      </div>

      {/* Aadhar */}
      <div className="kyc-section">
        <div className="kyc-section-head">
          <div className="kyc-section-title">
            <h6>Aadhar</h6>
            {(kyc?.aadharFrontImage || kyc?.aadharNo) &&
              renderStatus(kyc?.aadharVerified, "aadhar")}
          </div>
          {(kyc?.aadharFrontImage || kyc?.aadharNo) &&
            renderVerifyControls(
              "verified.aadharVerified",
              "aadhar",
              kyc?.aadharVerified
            )}
        </div>
        <Row className="g-3">
          <Col lg={4} md={6} xs={12}>
            {renderUpload("aadhar", "Aadhar Front", aadharImage, (event) =>
              pickImage(event, setAadharFile, setAadharImage)
            )}
          </Col>
          <Col lg={4} md={6} xs={12}>
            {renderUpload("aadhar", "Aadhar Back", aadharBackImage, (event) =>
              pickImage(event, setAadharBackFile, setAadharBackImage)
            )}
          </Col>
          <Col lg={4} md={12} xs={12}>
            {renderTextField("aadharNo", "Aadhar No", "Aadhar No")}
          </Col>
        </Row>
      </div>

      {/* Other */}
      <div className="kyc-section">
        <div className="kyc-section-head">
          <div className="kyc-section-title">
            <h6>Other Document</h6>
            {(kyc?.otherFrontImage || kyc?.otherNo) &&
              renderStatus(kyc?.otherVerified, "other")}
          </div>
          {(kyc?.otherFrontImage || kyc?.otherNo) &&
            renderVerifyControls(
              "verified.otherVerified",
              "other",
              kyc?.otherVerified
            )}
        </div>
        <Row className="g-3">
          <Col lg={4} md={6} xs={12}>
            {renderUpload("other", "Other Image", otherImage, (event) =>
              pickImage(event, setOtherFile, setOtherImage)
            )}
          </Col>
          <Col lg={4} md={6} xs={12}>
            {renderTextField("otherNo", "Other Doc No", "Other Doc No")}
          </Col>
        </Row>
      </div>

      {/* Bank */}
      <div className="kyc-section">
        <div className="kyc-section-head">
          <div className="kyc-section-title">
            <h6>Bank / Passbook</h6>
            {renderStatus(kyc?.bankVerified, "bank")}
          </div>
          {renderVerifyControls(
            "verified.bankVerified",
            "bank",
            kyc?.bankVerified,
            !!(passbookImage || customerBankInfo?.accountNo)
          )}
        </div>
        <Row className="g-3">
          <Col lg={4} md={6} xs={12}>
            {renderUpload("bank", "Passbook / Cheque Image", passbookImage, (event) =>
              pickImage(event, setPassbookFile, setPassBookImage)
            )}
          </Col>
          <Col lg={8} md={6} xs={12}>
            <Row>
              <Col md={6} xs={12}>
                {renderTextField("accountNo", "Account No", "Account No")}
              </Col>
              <Col md={6} xs={12}>
                {renderTextField(
                  "holderName",
                  "Account Holder Name",
                  "Account Holder Name"
                )}
              </Col>
              <Col md={6} xs={12}>
                {renderTextField("bankName", "Bank Name", "Bank Name")}
              </Col>
              <Col md={6} xs={12}>
                {renderTextField("ifsc", "IFSC", "IFSC")}
              </Col>
            </Row>
          </Col>
        </Row>
      </div>

      {/* UPI */}
      <div className="kyc-section">
        <div className="kyc-section-head">
          <div className="kyc-section-title">
            <h6>UPI</h6>
            {renderStatus(kyc?.upiVerified, "upi")}
          </div>
          {renderVerifyControls(
            "verified.upiVerified",
            "upi",
            kyc?.upiVerified,
            !!(upiImage || customerBankInfo?.upiNumber)
          )}
        </div>
        <Row className="g-3">
          <Col lg={4} md={6} xs={12}>
            {renderUpload("upi", "UPI Image", upiImage, (event) =>
              pickImage(event, setUpiFile, setUpiImage)
            )}
          </Col>
          <Col lg={4} md={6} xs={12}>
            {renderTextField("upiNumber", "UPI Number", "Enter UPI Number")}
          </Col>
        </Row>
      </div>

      {customerBankInfo.accountNo ? (
        <div className="kyc-section mb-0">
          <div className="kyc-section-head">
            <div className="kyc-section-title">
              <h6>Saved Bank Account</h6>
              {renderStatus(customerBankInfo.verified)}
            </div>
            <div className="kyc-controls">
              <Form.Check
                type="switch"
                label="Verified"
                onChange={(e) => {
                  const { value, checked } = e.target;
                  if (checked) {
                    handelCustomerBankVerified();
                  }
                }}
                defaultChecked={customerBankInfo.verified}
              />
              <Form.Check
                className="text-danger"
                type="switch"
                label="Reject"
                onChange={(e) => {
                  const { value, checked } = e.target;
                  if (checked) {
                    handelCustomerBankClear();
                  }
                }}
              />
            </div>
          </div>
          <div className="cd-grid">
            <div className="cd-field">
              <label>Account No</label>
              <span>{customerBankInfo.accountNo}</span>
            </div>
            <div className="cd-field">
              <label>Holder Name</label>
              <span>{customerBankInfo.holderName || "-"}</span>
            </div>
            <div className="cd-field">
              <label>Bank Name</label>
              <span>{customerBankInfo.bankName || "-"}</span>
            </div>
            <div className="cd-field">
              <label>Account Type</label>
              <span>{customerBankInfo.accountType || "-"}</span>
            </div>
            <div className="cd-field">
              <label>IFSC</label>
              <span>{customerBankInfo.ifsc || "-"}</span>
            </div>
          </div>
        </div>
      ) : null}

      <KycImageViewer
        show={!!viewer}
        onHide={() => setViewer(null)}
        title={activeDoc?.title || ""}
        images={activeDoc ? activeDoc.images.filter((i) => i.src) : []}
        initialIndex={viewer?.index || 0}
        fields={activeDoc?.fields || []}
        numberField={activeDoc?.numberField}
        verified={activeDoc?.verified}
        canVerify={!!activeDoc?.canVerify}
        onVerify={async (docNo, details) => {
          const ok = await handelCustomerkycVerified({
            customerid: customerid,
            verifiedTo: activeDoc?.verifiedTo,
            docNo,
            details,
          });
          if (ok) mirrorViewerValues(docNo, details);
          return ok;
        }}
        checked={viewer ? !!docChecked(viewer.doc)?.checked : false}
        checkedInfo={
          viewer && docChecked(viewer.doc)?.checked
            ? [
                docChecked(viewer.doc)?.byName
                  ? `Checked by ${docChecked(viewer.doc)?.byName}`
                  : "Checked",
                docChecked(viewer.doc)?.at
                  ? formatTabDate(docChecked(viewer.doc)?.at)
                  : "",
              ]
                .filter(Boolean)
                .join(" • ")
            : undefined
        }
        // Hidden once the sales person has approved it (the API refuses changes then).
        onCheck={
          viewer && !docChecked(viewer.doc)?.approved
            ? async (checked, docNo, details) => {
                const ok = await handelCustomerkycChecked(
                  viewer.doc,
                  checked,
                  docNo,
                  details
                );
                if (ok && checked) mirrorViewerValues(docNo, details);
                return ok;
              }
            : undefined
        }
        checkDuplicates={
          viewer
            ? (docNo) =>
                backendCustomerKycDuplicates({
                  customerid: customerid,
                  kycdocs: viewer.doc,
                  ...(docNo ? { docNo } : {}),
                }).then((res: any) => (Array.isArray(res?.data) ? res.data : []))
            : undefined
        }
        onDuplicateBlocked={(duplicates) =>
          setDuplicatePopup({ kycdocs: viewer?.doc, duplicates })
        }
        onUnverify={() =>
          handelCustomerkycUnverified({
            customerid: customerid,
            verifiedTo: activeDoc?.verifiedTo,
          })
        }
        onReject={() =>
          handelCustomerkycRejected({
            customerid: customerid,
            kycdocs: viewer?.doc,
          })
        }
      />

      <KycDuplicateModal
        show={!!duplicatePopup}
        onHide={() => setDuplicatePopup(null)}
        kycdocs={duplicatePopup?.kycdocs}
        duplicates={duplicatePopup?.duplicates || []}
      />

      <Modal
        show={!!unverifyConfirm}
        onHide={() => !unverifyBusy && closeUnverifyConfirm(false)}
        centered
        className="kyc-confirm-modal"
        backdropClassName="kyc-confirm-backdrop"
      >
        <Modal.Header closeButton={!unverifyBusy}>
          <Modal.Title>Unverify {unverifyConfirm?.label}?</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          The {unverifyConfirm?.label} document will be marked as{" "}
          <strong>Not Verified</strong>. You can correct the number and verify
          it again afterwards.
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            disabled={unverifyBusy}
            onClick={() => closeUnverifyConfirm(false)}
          >
            Cancel
          </Button>
          <Button
            variant="warning"
            disabled={unverifyBusy}
            onClick={confirmUnverify}
          >
            {unverifyBusy ? (
              <Spinner as="span" animation="border" size="sm" />
            ) : (
              "Yes, Unverify"
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default CustomerBank;
