import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Col,
  Dropdown,
  Row,
  Table,
  Image,
  Form,
  Accordion,
  Spinner,
  InputGroup,
  Offcanvas,
} from "react-bootstrap";
import {
  Download,
  PencilSquare,
  PlusCircleFill,
  XCircleFill,
  XSquare,
} from "react-bootstrap-icons";
import { useDispatch, useSelector } from "react-redux";
import BreadcrumbComponent from "../../components/Common/BreadcrumbComponent";
import Layout from "../../components/Layout";
import PaginationNav from "../../components/Common/PaginationNav";
import {
  backendCustomerImport,
  backendDeleteCustomer,
  backendGetAllCustomers,
  backendGetCustomerKycCounts,
  backendRefreshMechanicCategories,
  backendGetMechanicCategorySummary,
} from "../../helpers/backend_helper";
import Link from "next/link";
import editimg from "../../assets/images/auth/edit-3.svg";
import avatarimg from "../../assets/images/user/avatar-2.jpg";
import InfiniteScroll from "react-infinite-scroll-component";
import * as XLSX from "xlsx";
import { read, utils, writeFile } from "xlsx";
import {
  CUSTOMER_DEMO_IMAGE,
  EDIT_DEMO_IMAGE,
  EXCEL_DEMO_IMAGE,
  IMAGE_URL,
  PROFILE_DEMO_IMAGE,
  WHITE_FILTER_IMAGE,
  WHITE_PLUS_CIRCLE_IMAGE,
} from "../../utils/constant";
import ReactPaginate from "react-paginate";
// import { useRouter } from 'next/router';
import {
  CustomerFilterInterface,
  CustomerProfileViewInterface,
  initialFilterCustomer,
} from "../../interfaces/customer.interface";
import SelectUserList from "../../components/InputFields/SelectUserList";
import {
  PaginationCustomerInterface,
  PaginationInterface,
  ResPaginateInterface,
  initialCustomerPagination,
  initialPagination,
  initialResPaginate,
} from "../../interfaces/pagination.interface";
import { handleExportTemplate } from "../../utils/utility";
import { useRouter } from "next/navigation";
import Select from "react-select";
import MechanicCategoryTiles, {
  MechanicCategorySummary,
} from "../../components/Customer/MechanicCategoryTiles";
import MechanicCategoryBadge, {
  MECHANIC_CATEGORIES,
} from "../../components/Customer/MechanicCategoryBadge";

interface KeyValue {
  [key: string]: any;
}
interface customerTypeOptions {
  label: string;
  options: string;
}
const Customer = React.forwardRef((props, ref) => {
  const router = useRouter();
  const permissionData = useSelector(
    (state: any) => state?.permission?.permission
  );
  const moduleAccess =
    Array.isArray(permissionData) &&
    permissionData.reduce((acc: any, item: any) => {
      switch (item) {
        case "customers.read":
          return { ...acc, canRead: true };
        case "customers.update":
          return { ...acc, canUpdate: true };
        case "customers.delete":
          return { ...acc, canDelete: true };
        case "customers.create":
          return { ...acc, canCreate: true };
        case "customers.export":
          return { ...acc, canExport: true };
        case "customers.import":
          return { ...acc, canImport: true };
        default:
          return acc;
      }
    }, {});
  const [showCreateForm, setShowCreateForm] = useState(false);
  const toggleShowCreateForm = () => {
    setShowCreateForm(!showCreateForm);
  };
  const initialCustomer = {
    _id: "",
    firmName: "",
    contactPerson: "",
    mobile: 0,
    phoneCode: "",
    email: "",
    customerType: "",
    address: {
      postalCode: "",
      address: "",
      city: "",
      state: "",
      country: "",
    },
    password: "",
  };
  const [isLoading, setIsLoading] = useState(true);
  const [initialCustomerData, setInitialCustomerData] =
    useState(initialCustomer);
  const [paginationData, setPaginationData] =
    useState<PaginationCustomerInterface>(initialCustomerPagination);
  const [resPaginateData, setResPaginateData] =
    useState<ResPaginateInterface>(initialResPaginate);
  const [filterData, setFilterData] = useState<CustomerFilterInterface>(
    initialFilterCustomer
  );
  // Changing a filter starts again from the first page; both updates render together.
  const updateFilterData = (data: typeof filterData) => {
    setFilterData(data);
    setPaginationData((prev) => ({ ...prev, currentPage: 1 }));
  };
  const [search, setSearch] = useState("");
  const customerList = useSelector((state: any) => state?.customers?.customers);
  const [customerData, setCustomerData] = useState<
    Array<CustomerProfileViewInterface>
  >([]);
  const [requestFileData, setRequestFileData] = useState<KeyValue[]>([]);
  const dispatch = useDispatch();
  // const fetchCustomers = async () => {
  //   await backendGetAllCustomers({ ...filterData, ...paginationData }).then(
  //     (res) => {
  //       const { docs, paginate } = res.data;
  //       let totalData =
  //         Array.isArray(paginate) && paginate.length && paginate[0].totalDocs;
  //       setResPaginateData({
  //         ...resPaginateData,
  //         totalDocs: totalData,
  //         totalPages: Math.ceil(totalData / paginationData.recordPerPage),
  //       });
  //       setCustomerData(docs);
  //       setIsLoading(false);
  //     }
  //   );
  // };
  // useEffect(() => {
  //   setIsLoading(true);
  //   fetchCustomers();
  // }, [paginationData, filterData]);

  const fetchCustomers = async (isStale: () => boolean = () => false) => {
    await backendGetAllCustomers({ ...filterData, ...paginationData }).then(
      (res) => {
        // a newer filter/search was applied while this one was loading
        if (isStale()) return;
        const { docs, paginate } = res.data;
        let totalData =
          Array.isArray(paginate) && paginate.length && paginate[0].totalDocs;
        setResPaginateData({
          ...resPaginateData,
          totalDocs: totalData,
          totalPages: Math.ceil(totalData / paginationData.recordPerPage),
        });
        setCustomerData(docs);
        setIsLoading(false);
      }
    ).catch(() => {
      if (isStale()) return;
      setCustomerData([]);
      setIsLoading(false);
    });
  };
  useEffect(() => {
    let stale = false;
    setIsLoading(true);
    // wait until typing in the search box pauses instead of querying on every key
    const timer = setTimeout(() => fetchCustomers(() => stale), 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [paginationData, filterData]);

  // Filter drawer: KYC status counts follow every other filter, so they refresh when those change
  const KYC_STATUSES = ["Pending", "Checked", "Rejected", "Incomplete", "Partially Approved", "Approved", "All"];
  const [showFilters, setShowFilters] = useState(false);
  const [kycCounts, setKycCounts] = useState<Record<string, number> | null>(null);
  const selectedKycStatuses: string[] = Array.isArray(paginationData.condition)
    ? paginationData.condition
    : [];
  useEffect(() => {
    if (!showFilters) return;
    let stale = false;
    const timer = setTimeout(() => {
      backendGetCustomerKycCounts({ ...filterData, ...paginationData })
        .then((res: any) => {
          if (!stale) setKycCounts(res?.data || null);
        })
        .catch(() => {});
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [
    showFilters,
    filterData,
    paginationData.search,
    paginationData.startDate,
    paginationData.endDate,
  ]);
  const toggleKycStatus = (status: string, checked: boolean) => {
    setPaginationData({
      ...paginationData,
      currentPage: 1,
      condition: checked
        ? Array.from(new Set([...selectedKycStatuses, status]))
        : selectedKycStatuses.filter((item) => item !== status),
    });
  };
  const clearAllFilters = () => {
    setFilterData(initialFilterCustomer);
    setPaginationData({
      ...paginationData,
      currentPage: 1,
      condition: [],
      startDate: "",
      endDate: "",
    });
  };

  // Tiles above the list: mechanics per category; a click filters the list on that category
  const [categorySummary, setCategorySummary] = useState<MechanicCategorySummary | null>(null);
  const fetchCategorySummary = async () => {
    try {
      const res: any = await backendGetMechanicCategorySummary();
      setCategorySummary(res?.data || null);
    } catch (e) {
      setCategorySummary(null);
    }
  };
  useEffect(() => {
    fetchCategorySummary();
  }, []);
  const handleCategoryTileSelect = (categories: string[]) => {
    updateFilterData({
      ...filterData,
      loyaltyCategory: categories,
      // only mechanics have a category
      customerType: categories.length ? ["Mechanic"] : filterData.customerType,
    });
  };

  // Manual sync of mechanic categories (the backend also does it every night)
  const [categoryRefreshing, setCategoryRefreshing] = useState(false);
  const [categoryRefreshResult, setCategoryRefreshResult] = useState("");
  const handleRefreshMechanicCategories = async () => {
    setCategoryRefreshing(true);
    setCategoryRefreshResult("");
    try {
      const res: any = await backendRefreshMechanicCategories();
      const data = res?.data || {};
      const counts = data.counts || {};
      setCategoryRefreshResult(
        `Categories updated (${data.period || ""}): ` +
          MECHANIC_CATEGORIES.map((c) => `${c} ${counts[c] ?? 0}`).join(", ")
      );
      fetchCustomers();
      fetchCategorySummary();
    } catch (e) {
      setCategoryRefreshResult("Category refresh failed, please try again.");
    }
    setCategoryRefreshing(false);
  };

  const handleEditCustomer = (user: any) => {
    window.scrollTo(0, 0);
    setInitialCustomerData(user);
    setShowCreateForm(true);
  };
  const handleDeleteItem = (id: string) => {
    backendDeleteCustomer(id)
      .then((result) => {
        if (!result.isError) {
        } else {
        }
      })
      .catch((err) => {});
  };

  // The list always shows 20 per page; "Show" only picks how many rows Export Excel downloads,
  // fetched with the same filters
  const EXPORT_COUNTS = [20, 200, 500, 1000, 2000, 5000, 10000];
  const [exportCount, setExportCount] = useState(EXPORT_COUNTS[0]);
  const [exporting, setExporting] = useState(false);
  // Which block of exportCount rows to download: with 20, page 1 = rows 1-20, page 2 = 21-40 ...
  const [exportPage, setExportPage] = useState(1);
  const exportTotal = Number(resPaginateData.totalDocs) || 0;
  const exportTotalPages = Math.max(Math.ceil(exportTotal / exportCount), 1);
  // Follow the list: its current page (or a changed filter/count) picks the block holding its first row
  useEffect(() => {
    const firstRow = (paginationData.currentPage - 1) * paginationData.recordPerPage;
    setExportPage(Math.floor(firstRow / exportCount) + 1);
  }, [paginationData, filterData, exportCount]);
  const handleOnExport = async () => {
    const count = exportCount;
    const page = exportPage;
    setExporting(true);
    let rows: any[] = [];
    try {
      const res: any = await backendGetAllCustomers({
        ...filterData,
        ...paginationData,
        currentPage: page,
        recordPerPage: count,
      });
      rows = res?.data?.docs || [];
    } catch (e) {
      setExporting(false);
      return;
    }
    if (!rows.length) {
      setExporting(false);
      return;
    }
    const firstRowNo = (page - 1) * count + 1;
    const mappedArray = await Promise.all(
      rows.map(async (customer: any) => {
        customer.createdAt = customer.createdAt
          ? new Date(customer.createdAt).toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
              year: "numeric",
              month: "2-digit",
              day: "numeric",
            })
          : "";
        // location is stored as { coordinates: [longitude, latitude] }; xlsx can't write objects
        const { location, ...rest } = customer;
        const coordinates = location?.coordinates;
        const hasCoordinates =
          Array.isArray(coordinates) && coordinates.length >= 2 && (coordinates[0] || coordinates[1]);
        return {
          ...rest,
          latitude: hasCoordinates ? Number(coordinates[1]) : "",
          longitude: hasCoordinates ? Number(coordinates[0]) : "",
        };
      })
    );
    var wb = XLSX.utils.book_new(),
      ws = XLSX.utils.json_to_sheet(mappedArray);
    XLSX.utils.book_append_sheet(wb, ws, `Page ${page}`);
    XLSX.writeFile(
      wb,
      `customers_page-${page}_${firstRowNo}-${firstRowNo + rows.length - 1}.xlsx`
    );
    setExporting(false);
  };
  const handleFilterChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value, type } = event.target;
    updateFilterData({
      ...filterData,
      [name]: type === "number" ? parseInt(value) : value,
    });
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const newData = await readXlsxFile(file);
        await setRequestFileData(newData);
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleFileUploadSubmit = async () => {
    try {
      const dataArray = Object.values(requestFileData);
      backendCustomerImport(dataArray)
        .then((result) => {
          if (!result.isError) {
            router.refresh();
          } else {
          }
        })
        .catch((err) => {
          console.log("error", err);
        });
    } catch (e) {
      console.log(e, "Error in the Login");
    }
  };

  function readXlsxFile(file: File): Promise<KeyValue[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        // Convert the array of arrays into an array of objects with key-value pairs
        const keys = jsonData[0];
        const values = jsonData.slice(1);
        const dataObjects = values.map((value: any) => {
          const obj: KeyValue = {};
          Array.isArray(keys) &&
            keys.forEach((key: string, index: number) => {
              obj[key] = value[index];
            });
          return obj;
        });
        resolve(dataObjects);
      };
      reader.onerror = (e) => {
        reject(e);
      };
      reader.readAsArrayBuffer(file);
    });
  }

  const handleExportTemplate = async () => {
    const headers = [
      {
        firmName: "",
        contactPerson: "",
        mobile: "",
        email: "",
        customerType: "",
        postalCode: "",
        address: "",
        city: "",
        state: "",
        country: "",
        status: "",
        createdBy: "",
        assignUser: "",
      },
    ];
    var wb = utils.book_new(),
      ws = utils.json_to_sheet(headers);
    utils.book_append_sheet(wb, ws, "Data");
    writeFile(wb, "customerTemplate.xlsx");
  };

  const customerTypeOptions  = [
    { value: 'Mechanic', label: 'Mechanic' },
    { value: 'Retailer', label: 'Retailer' },

  ]

  // mechanic loyalty category filter; "None" = mechanics without a scan in the period
  const mechanicCategoryOptions = [
    ...MECHANIC_CATEGORIES.map((c) => ({ value: c, label: c })),
    { value: "None", label: "Not classified" },
  ];

  return (
    <Layout>
      <BreadcrumbComponent
        firstItem={{ href: "/dashboard", label: "Home" }}
        secondItem={{ href: "", label: "" }}
        itemlabel="Customer List"
      />
      <Row>
        <Col xl={12} sm={12} xs={12}>
          <Row className="align-items-center mb-4">
            <Col xl={12} sm={12} xs={12}>
              <div className="cl-toolbar">
                {categoryRefreshResult ? (
                  <div className="alert alert-info py-2 mb-2" style={{ fontSize: 13 }}>
                    {categoryRefreshResult}
                  </div>
                ) : null}
                <div className="cl-toolbar-top">
                  <div className="cl-title">
                    <h3 className="mb-0">Customer List</h3>
                    <span className="cl-count">
                      {resPaginateData.totalDocs ?? 0}
                    </span>
                  </div>
                  <div className="cl-actions">
                    {moduleAccess?.canExport ? (
                      <Button
                        onClick={handleOnExport}
                        disabled={exporting || isLoading}
                        className="cl-btn-outline"
                        variant="outline-light"
                      >
                        {exporting ? (
                          <>
                            <Spinner as="span" animation="border" size="sm" className="me-2" />
                            Exporting...
                          </>
                        ) : (
                          <>
                            <Image src={IMAGE_URL + EXCEL_DEMO_IMAGE} /> Export Excel
                          </>
                        )}
                      </Button>
                    ) : null}
                    {moduleAccess?.canUpdate ? (
                      <Button
                        onClick={handleRefreshMechanicCategories}
                        disabled={categoryRefreshing}
                        className="cl-btn-outline"
                        variant="outline-light"
                        title="Recalculate Platinum / Gold / Silver / Bronze of every mechanic"
                      >
                        {categoryRefreshing ? (
                          <>
                            <Spinner as="span" animation="border" size="sm" className="me-2" />
                            Refreshing...
                          </>
                        ) : (
                          "Refresh Mechanic Category"
                        )}
                      </Button>
                    ) : null}
                    {moduleAccess?.canCreate ? (
                      <Link href={{ pathname: "/customer/create" }}>
                        <Button className="cl-btn-dark" variant="dark">
                          <Image src={IMAGE_URL + WHITE_PLUS_CIRCLE_IMAGE} /> Add
                          Customer
                        </Button>
                      </Link>
                    ) : null}
                    <Button
                      className="cl-btn-dark"
                      variant="dark"
                      onClick={() => setShowFilters(true)}
                    >
                      <Image src={IMAGE_URL + WHITE_FILTER_IMAGE} /> Filters
                    </Button>
                  </div>
                </div>
                <div className="cl-toolbar-row">
                  <Form.Control
                    className="cl-search"
                    type="text"
                    onChange={(e) => {
                      // drop the old results right away, so they are not mistaken for search matches
                      setCustomerData([]);
                      setPaginationData({
                        ...paginationData,
                        currentPage: 1,
                        search: e.target.value,
                      });
                    }}
                    value={paginationData.search}
                    autoComplete="off"
                    placeholder="Search by name, phone, ref no..."
                  />
                  <Form.Group className="cl-show mb-0">
                    <Form.Label className="mb-0">Show</Form.Label>
                    <Form.Select
                      value={exportCount}
                      onChange={(e: any) => setExportCount(Number(e.target.value))}
                    >
                      {EXPORT_COUNTS.map((count) => (
                        <option key={count} value={count}>
                          {count}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                  {moduleAccess?.canExport ? (
                    <Form.Group className="cl-show cl-export-page mb-0">
                      <Form.Label className="mb-0">Export Page</Form.Label>
                      <Form.Select
                        value={exportPage}
                        disabled={exporting || isLoading}
                        onChange={(e: any) => setExportPage(Number(e.target.value))}
                      >
                        {Array.from({ length: exportTotalPages }, (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {`${i + 1} (${Math.min(i * exportCount + 1, exportTotal)}-${Math.min(
                              (i + 1) * exportCount,
                              exportTotal
                            )})`}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  ) : null}
                  <div className="cl-import">
                    {moduleAccess?.canImport ? (
                      <Button
                        onClick={handleExportTemplate}
                        className="cl-btn-outline"
                        variant="outline-light"
                      >
                        <Download /> Template
                      </Button>
                    ) : null}
                    <InputGroup className="cl-upload">
                      <Form.Control
                        type="file"
                        accept=".xlsx"
                        onChange={handleFileChange}
                      />
                      <Button
                        className="btn btn-dark"
                        onClick={handleFileUploadSubmit}
                      >
                        {" "}
                        Upload
                      </Button>
                    </InputGroup>
                  </div>
                </div>
              </div>
            </Col>
            <Col xl={12} sm={12} xs={12} className="mt-4">
              <MechanicCategoryTiles
                summary={categorySummary}
                selected={filterData.loyaltyCategory || []}
                onSelect={handleCategoryTileSelect}
              />
            </Col>
            <Offcanvas
              show={showFilters}
              onHide={() => setShowFilters(false)}
              placement="end"
              className="cl-filter-drawer"
            >
              <Offcanvas.Header closeButton>
                <Offcanvas.Title>
                  Filters{" "}
                  <span className="cl-count">
                    {(resPaginateData.totalDocs ?? 0).toLocaleString("en-IN")}
                  </span>
                </Offcanvas.Title>
              </Offcanvas.Header>
              <Offcanvas.Body>
                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold">Created Date</Form.Label>
                  <Row>
                    <Col xs={6}>
                      <Form.Label className="small text-muted">From</Form.Label>
                      <Form.Control
                        type="date"
                        name="startDate"
                        onChange={(e) => {
                          setPaginationData({
                            ...paginationData,
                            currentPage: 1,
                            startDate: e.target.value,
                          });
                        }}
                        value={paginationData.startDate}
                        autoComplete="off"
                      />
                    </Col>
                    <Col xs={6}>
                      <Form.Label className="small text-muted">To</Form.Label>
                      <Form.Control
                        type="date"
                        name="endDate"
                        onChange={(e) => {
                          setPaginationData({
                            ...paginationData,
                            currentPage: 1,
                            endDate: e.target.value,
                          });
                        }}
                        value={paginationData.endDate}
                        autoComplete="off"
                      />
                    </Col>
                  </Row>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold d-block">Created By</Form.Label>
                  <Form.Check
                    inline
                    id="filter-existing"
                    type="checkbox"
                    label="Existing"
                    checked={!!filterData.existing}
                    onChange={(e) =>
                      updateFilterData({ ...filterData, existing: e.target.checked })
                    }
                  />
                  <Form.Check
                    inline
                    id="filter-self"
                    type="checkbox"
                    label="Self"
                    checked={!!filterData.self}
                    onChange={(e) =>
                      updateFilterData({ ...filterData, self: e.target.checked })
                    }
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold d-block mb-0">KYC Status</Form.Label>
                  <Form.Text className="d-block mb-2 text-muted">
                    Only customers who have scanned at least one QR code
                  </Form.Text>
                  {KYC_STATUSES.map((status) => (
                    <Form.Check
                      key={status}
                      id={`filter-kyc-${status.replace(/ /g, "-")}`}
                      type="checkbox"
                      className="mb-2"
                      label={
                        <>
                          {status}
                          <span className="badge rounded-pill bg-light text-dark border ms-2">
                            {kycCounts ? (kycCounts[status] ?? 0).toLocaleString("en-IN") : "…"}
                          </span>
                        </>
                      }
                      checked={selectedKycStatuses.includes(status)}
                      onChange={(e) => toggleKycStatus(status, e.target.checked)}
                    />
                  ))}
                </Form.Group>

                <div className="mb-4">
                  <SelectUserList
                    handleInputChange={handleFilterChange}
                    fieldname="userid"
                    fieldvalue={filterData.userid}
                  />
                </div>

                <Form.Group className="mb-4">
                  <Form.Label htmlFor="customerType" className="fw-semibold">Customer Type</Form.Label>
                  <Select
                    inputId="customerType"
                    options={customerTypeOptions}
                    value={customerTypeOptions.find(
                      (option) => option.value === filterData?.customerType[0]
                    ) || null}
                    onChange={(e: any) => {
                      updateFilterData({
                        ...filterData,
                        customerType: e ? [e.value] : [],
                      });
                    }}
                    isClearable
                    isSearchable={false}
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label htmlFor="mechanicCategory" className="fw-semibold">Mechanic Category</Form.Label>
                  <Select
                    inputId="mechanicCategory"
                    isMulti
                    isClearable
                    placeholder="All categories"
                    options={mechanicCategoryOptions}
                    value={mechanicCategoryOptions.filter((option) =>
                      (filterData.loyaltyCategory || []).includes(option.value)
                    )}
                    onChange={(selected: any) => {
                      updateFilterData({
                        ...filterData,
                        loyaltyCategory: (selected || []).map((option: any) => option.value),
                      });
                    }}
                    isSearchable={false}
                  />
                </Form.Group>

                <div className="d-flex gap-2 pt-2">
                  <Button variant="outline-secondary" className="flex-fill" onClick={clearAllFilters}>
                    Clear all
                  </Button>
                  <Button variant="dark" className="flex-fill" onClick={() => setShowFilters(false)}>
                    Show {(resPaginateData.totalDocs ?? 0).toLocaleString("en-IN")} customers
                  </Button>
                </div>
              </Offcanvas.Body>
            </Offcanvas>
          </Row>
        </Col>

        {/* <Col md={4} className="border-end"> */}
        {/*       <Row>
                              <Form.Label> Created Date</Form.Label>
                              <Form.Group
                                as={Row}
                                className="mb-4"
                                controlId="formHorizontalEmail"
                              >
                                <Col md={6}>
                                  <Form.Label> From</Form.Label>
                                  <Form.Control
                                    type="date"
                                    name="startDate"
                                    onChange={(e) => {
                                      setPaginationData({
                                        ...paginationData,
                                        currentPage: 1,
                                        startDate: e.target.value,
                                      });
                                    }}
                                    value={paginationData.startDate}
                                    required={true}
                                    autoComplete="off"
                                    placeholder="Start Date"
                                  />

                                  <Form.Label> To</Form.Label>
                                  <Form.Control
                                    type="date"
                                    name="endDate"
                                    onChange={(e) => {
                                      setPaginationData({
                                        ...paginationData,
                                        currentPage: 1,
                                        endDate: e.target.value,
                                      });
                                    }}
                                    value={paginationData.endDate}
                                    required={true}
                                    autoComplete="off"
                                    placeholder="End Date"
                                  />
                                </Col>
                              <Col sm={6}>
                                  <Form.Label> From</Form.Label>
                                  <Form.Control
                                    type="date"
                                    name="startDate"
                                    onChange={(e) => {
                                      updateFilterData({
                                        ...filterData,
                                        startDate: e.target.value,
                                      });
                                    }}
                                    value={filterData.startDate}
                                    required={true}
                                    autoComplete="off"
                                    placeholder="Start Date"
                                  />
                                </Col>
                                <Col sm={6}>
                                  <Form.Label> To</Form.Label>
                                  <Form.Control
                                    type="date"
                                    name="endDate"
                                    onChange={(e) => {
                                      updateFilterData({
                                        ...filterData,
                                        endDate: e.target.value,
                                      });
                                    }}
                                    value={filterData.endDate}
                                    required={true}
                                    autoComplete="off"
                                    placeholder="End Date"
                                  />
                                </Col> 
                              </Form.Group>
                            </Row>
                          </Col>
                          <Col md={4} className="border-end">
                            <h5>KYC Status</h5>
                            <Col className="form-check m-2 ">
                              <Form.Check
                                inline
                                className="form-check pt-1 pr-4"
                                name="condition"
                                type="checkbox"
                                value="Pending"
                                label="Pending"
                                onChange={(e) => {
                                  const { value, checked } = e.target;
                                  var condition = paginationData.condition
                                    ? JSON.parse(
                                        JSON.stringify(paginationData.condition)
                                      )
                                    : [];
                                  if (checked) {
                                    condition.push(value);
                                  } else {
                                    condition =condition.paginationData(
                                      function (item: string) {
                                        return item !== value;
                                      }
                                    );
                                  }
                                  setPaginationData({
                                    ...paginationData,
                                    currentPage: 1,
                                    condition: Array.from(new Set(condition)),
                                  });
                                }}
                                defaultChecked={
                                  Array.isArray(paginationData.pointType)
                                    ? paginationData.pointType.some(
                                        (item) => item == "Pending"
                                      )
                                    : false
                                }
                              />
                            </Col>
                            <Col className="form-check m-2">
                              <Form.Check
                                inline
                                className="form-check pt-2 pr-4"
                                name="pointType"
                                type="checkbox"
                                value="Gajra Gro Loyalty Program"
                                label="Gajra Gro Loyalty Program"
                                onChange={(e) => {
                                  const { value, checked } = e.target;
                                  var pointType = filterData.pointType
                                    ? JSON.parse(
                                        JSON.stringify(filterData.pointType)
                                      )
                                    : [];
                                  if (checked) {
                                    pointType.push(value);
                                  } else {
                                    pointType = pointType.filter(function (
                                      item: string
                                    ) {
                                      return item !== value;
                                    });
                                  }
                                  updateFilterData({
                                    ...filterData,
                                    pointType: Array.from(new Set(pointType)),
                                  });
                                }}
                                defaultChecked={
                                  Array.isArray(filterData.pointType)
                                    ? filterData.pointType.some(
                                        (item) =>
                                          item == "Gajra Gro Loyalty Program"
                                      )
                                    : false
                                }
                              />
                            </Col>{" "}
                            <Col className="form-check m-2">
                              <Form.Check
                                inline
                                className="form-check pt-4 pr-10"
                                name="pointType"
                                type="checkbox"
                                value="Coupon Scan"
                                label="Coupon Scan"
                                onChange={(e) => {
                                  const { value, checked } = e.target;
                                  var pointType = paginationData.pointType
                                    ? JSON.parse(
                                        JSON.stringify(paginationData.pointType)
                                      )
                                    : [];
                                  if (checked) {
                                    pointType.push(value);
                                  } else {
                                    pointType = pointType.paginationData(
                                      function (item: string) {
                                        return item !== value;
                                      }
                                    );
                                  }
                                  setPaginationData({
                                    ...paginationData,
                                    currentPage: 1,
                                    pointType: Array.from(new Set(pointType)),
                                  });
                                }}
                                defaultChecked={
                                  Array.isArray(paginationData.pointType)
                                    ? paginationData.pointType.some(
                                        (item) => item == "Coupon Scan"
                                      )
                                    : false
                                }
                              />
                            </Col>
                            <Col className="form-check m-2 ">
                              <Form.Check
                                inline
                                className="form-check  m-r-4"
                                name="pointType"
                                type="checkbox"
                                value="Gajra Loyalty2"
                                label="Gajra Loyalty2"
                                onChange={(e) => {
                                  const { value, checked } = e.target;
                                  var pointType = paginationData.pointType
                                    ? JSON.parse(
                                        JSON.stringify(paginationData.pointType)
                                      )
                                    : [];
                                  if (checked) {
                                    pointType.push(value);
                                  } else {
                                    condition = condition.paginationData(
                                      function (item: string) {
                                        return item !== value;
                                      }
                                    );
                                  }
                                  setPaginationData({
                                    ...paginationData,
                                    currentPage: 1,
                                    condition: Array.from(new Set(condition)),
                                  });
                                }}
                                defaultChecked={
                                  Array.isArray(paginationData.condition)
                                    ? paginationData.condition.some(
                                        (item) => item == "Approved"
                                      )
                                    : false
                                }
                              />
                            </Col>
                          </Col>
                          <Col>
                            <Form.Check
                              inline
                              className="form-check  m-r-4"
                              name="condition"
                              type="checkbox"
                              value="All"
                              label="All"
                              onChange={(e) => {
                                const { value, checked } = e.target;
                                var condition = paginationData.condition
                                  ? JSON.parse(
                                      JSON.stringify(paginationData.condition)
                                    )
                                  : [];
                                if (checked) {
                                  pointType.push(value);
                                } else {
                                  condition = condition.paginationData(
                                    function (item: string) {
                                      return item !== value;
                                    }
                                  );
                                }
                                setPaginationData({
                                  ...paginationData,
                                  currentPage: 1,
                                  condition: Array.from(new Set(condition)),
                                });
                              }}
                              defaultChecked={
                                Array.isArray(paginationData.condition)
                                  ? paginationData.condition.some(
                                      (item) => item == "All"
                                    )
                                  : false
                              }
                            />
                          </Col>{" "} */}

        {/* <Accordion defaultActiveKey="0" className="mb-3">
                <CustomToggle eventKey="1"></CustomToggle>
                <Accordion.Collapse eventKey="1">
                  <Card className="text-start prod-p-card bg-white">
                    <Card.Body>
                      <Row>
                        <Col md={4} className="border-end">
                          <Row>
                            <Form.Label> Created Date</Form.Label>
                            <Form.Group
                              as={Row}
                              className="mb-3"
                              controlId="formHorizontalEmail"
                            >
                              <Col sm={6}>
                                <Form.Label> From</Form.Label>
                                <Form.Control
                                  type="date"
                                  name="startDate"
                                  onChange={(e) => {
                                    updateFilterData({
                                      ...filterData,
                                      startDate: e.target.value,
                                    });
                                  }}
                                  value={filterData.startDate}
                                  required={true}
                                  autoComplete="off"
                                  placeholder="Start Date"
                                />
                              </Col>
                              <Col sm={6}>
                                <Form.Label> To</Form.Label>
                                <Form.Control
                                  type="date"
                                  name="endDate"
                                  onChange={(e) => {
                                    updateFilterData({
                                      ...filterData,
                                      endDate: e.target.value,
                                    });
                                  }}
                                  value={filterData.endDate}
                                  required={true}
                                  autoComplete="off"
                                  placeholder="End Date"
                                />
                              </Col>
                            </Form.Group>
                          </Row>
                        </Col>
                        <Col md={4} className="border-end">
                          <Row>
                            <Form.Group
                              as={Row}
                              className="mb-3"
                              controlId="formHorizontalEmail"
                            >
                              <Col sm={6}>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="existing"
                                  type="checkbox"
                                  value="Existing"
                                  label="Existing"
                                  onChange={(e) => {
                                    const { value, checked } = e.target;
                                    updateFilterData({
                                      ...filterData,
                                      existing: checked,
                                    });
                                  }}
                                  defaultChecked={filterData.existing}
                                />
                              </Col>

                              <Col sm={6}>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="coupon_based"
                                  type="checkbox"
                                  value="Self"
                                  label="Self"
                                  onChange={(e) => {
                                    const { value, checked } = e.target;
                                    updateFilterData({
                                      ...filterData,
                                      self: checked,
                                    });
                                  }}
                                  defaultChecked={filterData.self}
                                />
                              </Col>
                             
                            </Form.Group>
                          </Row>
                        {/* <Row className="border-top">
                             <Form.Label>KYC Status</Form.Label>
                            <Form.Group
                              as={Row}
                              className="mb-3"
                              controlId="formHorizontalEmail"
                            > */}
        {/* <Col sm={7}>
                                <h6>All</h6>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name=""
                                  type="checkbox"
                                  label="All"
                                  onChange={async (e) => {
                                    const { value, checked } = e.target;
                                    if (checked) {
                                      updateFilterData({
                                        ...filterData,
                                        Pending: "",
                                      });
                                    }
                                  }}
                                  // value={filterData.}
                                />
                              </Col>

                              <Col sm={7}>
                                Pending<br/>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="Pending"
                                  type="checkbox"
                                  label="Pending"
                                  onChange={async (e) => {
                                    const { value, checked } = e.target;
                                    if (checked) {
                                      updateFilterData({
                                        ...filterData,
                                        Pending: "Pending",
                                      });
                                    }
                                  }}
                                  value={filterData.Pending}
                                />
                              </Col>
                              <Col sm={5}>
                                Rejected
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="Rejected"
                                  type="checkbox"
                                  label="Rejected"
                                  onChange={async (e) => {
                                    const { value, checked } = e.target;
                                    if (checked) {
                                      updateFilterData({
                                        ...filterData,
                                        Rejected: "Rejected",
                                      });
                                    }
                                  }}
                                  value={filterData.Rejected}
                                />
                                 <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="status"
                                  type="checkbox"
                                  value="Rejected"
                                  label="Rejected"
                                  onChange={async (e) => {
                                    const { value, checked } = e.target;
                                    if (checked) {
                                      const types = filterData.Pending;
                                      types.push(value);
                                      updateFilterData({
                                        ...filterData,
                                        Pending: types,
                                      });
                                    } else {
                                      const types =
                                        await filterData.Pending.filter(
                                          (e: string) => e !== value
                                        );
                                      updateFilterData({
                                        ...filterData,
                                        Pending: types,
                                      });
                                    }
                                  }}
                                  defaultChecked={filterData.Pending.includes(
                                    "Rejected"
                                  )}
                                /> 
                              </Col>
                              <Col sm={7}>
                                Incomplete
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="Incomplete"
                                  type="checkbox"
                                  // value="Incomplete"
                                  label="Incomplete"
                                  onChange={async (e) => {
                                    const { value, checked } = e.target;
                                    if (checked) {
                                      // const types = filterData.Incomplete;
                                      // types.push(value);
                                      updateFilterData({
                                        ...filterData,
                                        Incomplete: "Incomplete",
                                      });
                                    }
                                    // else {
                                    //   const types =
                                    //     await filterData.Incomplete.filter(
                                    //       (e: string) => e !== value
                                    //     );
                                    //   updateFilterData({
                                    //     ...filterData,
                                    //     Incomplete: types,
                                    //   });
                                    // }
                                  }}
                                  // onChange={(e) => {
                                  //   updateFilterData({
                                  //     ...filterData,
                                  //     Incomplete: e.target.value,
                                  //   });
                                  // }}
                                  value={filterData.Incomplete}
                                  defaultChecked={filterData.Incomplete}
                                />
                                {/* <Form.Control
                                  //inline
                                  className="form- pt-2 pr-4"
                                  name="Incomplete"
                                  type="text"
                                  onChange={(e) => {
                                    updateFilterData({
                                      ...filterData,
                                      Incomplete: e.target.value,
                                    });
                                  }}
                                  value={filterData.Incomplete}
                                /> 
                              </Col>
                              <Col sm={5}>
                                Approved
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="Approved"
                                  type="checkbox"
                                  label="Approved"
                                  onChange={async (e) => {
                                    const { value, checked } = e.target;
                                    if (checked) {
                                      // const types = filterData.Incomplete;
                                      // types.push(value);
                                      updateFilterData({
                                        ...filterData,
                                        Approved: "Approved",
                                      });
                                    }
                                  }}
                                  value={filterData.Approved}
                                  // value="Approved"
                                  // onChange={
                                  //   //async
                                  //   (e) => {
                                  //     const { value, checked } = e.target;
                                  //   }
                                  // }
                                  //   if (checked) {
                                  //     const types = filterData.Approved;
                                  //     types.push(value);
                                  //     updateFilterData({
                                  //       ...filterData,
                                  //       status: types,
                                  //     });
                                  //   } else {
                                  //     const types =
                                  //       await filterData.Approved.filter(
                                  //         (e: string) => e !== value
                                  //       );
                                  //     updateFilterData({
                                  //       ...filterData,
                                  //       Pending: types,
                                  //     });
                                  //   }
                                  // }}
                                  // defaultChecked={
                                  //   filterData.Approved
                                  //   // .includes("Approved")
                                  // }
                                />
                              </Col>
                           </Row>
                           </Col>
                            </Form.Group>
                          </Row>
                          {/* <Row>
                            <Form.Label>Points</Form.Label>
                            <Form.Range />
                          </Row> 
                        </Col>*/}

        {/* <div className="p-3">
                            <h5>Existing</h5>
                            <Row className='mt-3 gx-0'>
                              <Col md={12} className='form-check mb-2'>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  name="coupon_based"
                                  type="checkbox"
                                  value="Pending"
                                  label="Pending"
                                  onChange={(e) => {
                                    const { value, checked } = e.target;
                                    var status = (filterData.status) ? JSON.parse(JSON.stringify(filterData.status)) : [];
                                    if (checked) {
                                      status.push(value);
                                    }
                                    else {
                                      status = status.filter(function (item: string) {
                                        return item !== value
                                      })
                                    }
                                    updateFilterData({ ...filterData, status: Array.from(new Set(status)) })
                                  }}
                                  defaultChecked={
                                    Array.isArray(filterData.status) ? filterData.status.some((item) => item == "Pending") : false
                                  }
                                />
                              </Col>
                              <Col md={12} className='form-check mb-2'>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  type="checkbox"
                                  value="Approved"
                                  label="Approved"
                                  onChange={(e) => {
                                    const { value, checked } = e.target;
                                    var status = (filterData.status) ? JSON.parse(JSON.stringify(filterData.status)) : [];
                                    if (checked) {
                                      status.push(value);
                                    }
                                    else {
                                      status = status.filter(function (item: string) {
                                        return item !== value
                                      })
                                    }
                                    updateFilterData({ ...filterData, status: Array.from(new Set(status)) })
                                  }}
                                  defaultChecked={
                                    Array.isArray(filterData.status) ? filterData.status.some((item) => item == "Approved") : false
                                  }
                                />
                              </Col>
                              <Col md={12} className='form-check mb-2'>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  type="checkbox"
                                  value="Reject"
                                  label="Reject"
                                  onChange={(e) => {
                                    const { value, checked } = e.target;
                                    var status = (filterData.status) ? JSON.parse(JSON.stringify(filterData.status)) : [];
                                    if (checked) {
                                      status.push(value);
                                    }
                                    else {
                                      status = status.filter(function (item: string) {
                                        return item !== value
                                      })
                                    }
                                    updateFilterData({ ...filterData, status: Array.from(new Set(status)) })
                                  }}
                                  defaultChecked={
                                    Array.isArray(filterData.status) ? filterData.status.some((item) => item == "Reject") : false
                                  }
                                />
                              </Col>
                              <Col md={12} className='form-check mb-2'>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  type="checkbox"
                                  value="Success"
                                  label="Success"
                                  onChange={(e) => {
                                    const { value, checked } = e.target;
                                    var status = (filterData.status) ? JSON.parse(JSON.stringify(filterData.status)) : [];
                                    if (checked) {
                                      status.push(value);
                                    }
                                    else {
                                      status = status.filter(function (item: string) {
                                        return item !== value
                                      })
                                    }
                                    updateFilterData({ ...filterData, status: Array.from(new Set(status)) })
                                  }}
                                  defaultChecked={
                                    Array.isArray(filterData.status) ? filterData.status.some((item) => item == "Success") : false
                                  }
                                />
                              </Col>
                              <Col md={12} className='form-check mb-2'>
                                <Form.Check
                                  inline
                                  className="form-check pt-2 pr-4"
                                  type="checkbox"
                                  value="Fail"
                                  label="Fail"
                                  onChange={(e) => {
                                    const { value, checked } = e.target;
                                    var status = (filterData.status) ? JSON.parse(JSON.stringify(filterData.status)) : [];
                                    if (checked) {
                                      status.push(value);
                                    }
                                    else {
                                      status = status.filter(function (item: string) {
                                        return item !== value
                                      })
                                    }
                                    updateFilterData({ ...filterData, status: Array.from(new Set(status)) })
                                  }}
                                  defaultChecked={
                                    Array.isArray(filterData.status) ? filterData.status.some((item) => item == "Fail") : false
                                  }
                                />
                              </Col>
                            </Row>
                          </div> */}

        <Col xl={12} sm={12} xs={12} className="mb-2">
          <PaginationNav
            align="start"
            currentPage={paginationData.currentPage}
            totalPages={resPaginateData.totalPages}
            disabled={isLoading}
            onPageChange={(page) =>
              setPaginationData({ ...paginationData, currentPage: page })
            }
          />
        </Col>
        {Array.isArray(customerData) &&
          customerData.map((item, index) => {
            return (
              <Col xl={4} md={6} sm={6} xs={12} key={index} className="mb-4">
                <Card className="cl-card h-100">
                  <Card.Body>
                    <div className="cl-card-head">
                      <Link
                        className="cl-card-identity"
                        href={{
                          pathname: "/customer/" + item._id,
                        }}
                      >
                        <Image
                          src={
                            item.avatar
                              ? IMAGE_URL + item.avatar
                              : IMAGE_URL + PROFILE_DEMO_IMAGE
                          }
                          alt="User image"
                          className="cl-avatar"
                        />
                        <div className="cl-card-name">
                          <h6 className="mb-1">{item?.firmName}</h6>
                          <div className="cl-card-tags">
                            {item.customerType ? (
                              <span className="cl-badge">
                                {item.customerType}
                              </span>
                            ) : null}
                            {item.customerType === "Mechanic" ? (
                              <MechanicCategoryBadge
                                category={item.mechanicCategory}
                                title={
                                  item.mechanicCategory
                                    ? `${item.mechanicLevelCode} · ${Number(item.mechanicCategoryPoints || 0).toLocaleString("en-IN")} pts · ${item.mechanicCategoryPeriod}`
                                    : "No coupon scan in the last 12 months"
                                }
                              />
                            ) : null}
                            <span className="cl-ref">
                              Ref No: {item.refno}
                            </span>
                          </div>
                        </div>
                      </Link>
                      {moduleAccess?.canUpdate ? (
                        <Link
                          href={{
                            pathname: "/customer/create",
                            query: { id: item._id },
                          }}
                        >
                          <Button
                            className="cl-edit"
                            variant="outline-light"
                            title="Edit customer"
                          >
                            <Image src={IMAGE_URL + EDIT_DEMO_IMAGE} />
                          </Button>
                        </Link>
                      ) : null}
                    </div>

                    <div className="cl-login">
                      Login At:{" "}
                      <span>
                        {item.loginAt
                          ? new Date(item.loginAt).toLocaleString()
                          : "Never"}
                      </span>
                      {typeof item.totalPoints === "number" ? (
                        <>
                          {" · "}Points:{" "}
                          <span>{item.totalPoints.toLocaleString("en-IN")}</span>
                        </>
                      ) : null}
                    </div>

                    <div className="cl-fields">
                      <div className="cl-field">
                        <label>Contact Person</label>
                        <span>{item.contactPerson || "-"}</span>
                      </div>
                      <div className="cl-field">
                        <label>Phone</label>
                        <span>{item.mobile || "-"}</span>
                      </div>
                      <div className="cl-field">
                        <label>Email</label>
                        <span>{item.email || "-"}</span>
                      </div>
                      <div className="cl-field">
                        <label>State</label>
                        <span>{item?.state || "-"}</span>
                      </div>
                      <div className="cl-field">
                        <label>Created By</label>
                        <span>{item.createdBy || "-"}</span>
                      </div>
                      <div className="cl-field">
                        <label>Assigned User</label>
                        <span>{item.assignUser || "-"}</span>
                      </div>
                      <div className="cl-field cl-field-full">
                        <label>Address</label>
                        <span>
                          {[item?.address, item?.city, item?.state, item?.postalCode]
                            .filter(Boolean)
                            .join(", ") || "-"}
                        </span>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        {isLoading ? (
          <Col xl={12} sm={12} xs={12} className="mb-3 text-center">
            <Spinner animation="border" />
          </Col>
        ) : null}
        {!isLoading && Array.isArray(customerData) && !customerData.length ? (
          <Col xl={12} sm={12} xs={12} className="mb-3 text-center text-muted py-4">
            {paginationData.search?.trim()
              ? `No customer found for "${paginationData.search.trim()}"`
              : "No customers match these filters"}
          </Col>
        ) : null}
      </Row>
    </Layout>
  );
});
export default Customer;
