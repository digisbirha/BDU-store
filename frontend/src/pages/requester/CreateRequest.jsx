import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  CircleUserRound,
  FileWarning,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Upload,
  UserRound,
  CheckCircle2,
  X,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { createRequest } from "../../services/requestService";
import documentService from "../../services/documentService";
import api from "../../services/api";
import bduLogo from "../../assets/logo.png";
import RequesterPageFooter from "../../components/layout/RequesterPageFooter";

const blankRow = {
  item: "",
  category: "",
  unit: "",
  requested: 0,
  approved: 0,
};
const navItems = [
  ["Dashboard", LayoutDashboard],
  ["New Request", Plus],
  ["My Requests", FileText],
  ["Material Returns", RotateCcw],
  ["Loss Reports", FileWarning],
  ["My Approvals", CheckCircle2],
  ["Items Catalog", Package],
  ["Profile", UserRound],
];

const fieldClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

const requestTypeCategories = {
  "Office and stationery supplies": ["Office and Stationery"],
  "Teaching and laboratory materials": ["Teaching and Laboratory"],
  "IT and electronic equipment": ["IT and Electronics"],
  "Maintenance and facility materials": ["Maintenance and Facilities"],
  "Research materials": ["Teaching and Laboratory"],
  "Fixed asset transfer": ["Fixed Assets"],
};

const matchesRequestType = (category, requestType) =>
  !requestType ||
  !requestTypeCategories[requestType] ||
  requestTypeCategories[requestType].includes(category);

const createRequestCode = () => {
  const year = new Date().getFullYear();
  const timePart = Date.now().toString().slice(-7);
  const randomPart = Math.floor(Math.random() * 100).toString().padStart(2, "0");
  return `REQ-${year}-${timePart}${randomPart}`;
};

const getSavedDraft = () => {
  try {
    const draft = JSON.parse(localStorage.getItem("bdu-smart-request-draft") || "null");
    return draft?.form && Array.isArray(draft.rows) ? draft : null;
  } catch {
    return null;
  }
};

export default function CreateRequestPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [profilePhoto] = useState(() => localStorage.getItem('bdu-profile-photo') || '');
  const catalogItem = location.state?.catalogItem;
  const savedDraft = getSavedDraft();
  const [rows, setRows] = useState(() => savedDraft?.rows || [
    {
      ...blankRow,
      item: catalogItem?.id || catalogItem?._id || catalogItem?.name || "",
      unit: catalogItem?.unit || "",
      requested: catalogItem?.available > 0 ? 1 : 0,
    },
    { ...blankRow },
  ]);
  const [form, setForm] = useState(() => {
    const draftForm = savedDraft?.form || {
      purpose: "",
      requestType: "",
      department: user?.department || "",
      deliveryLocation: "",
      sourceLocation: "Main Store",
      contactPhone: user?.phone || "",
      justification: "",
      requestedDate: new Date().toISOString().slice(0, 10),
      requiredDate: "",
      priority: "Medium",
      remarks: "",
    };
    return { ...draftForm, requestCode: draftForm.requestCode || createRequestCode() };
  });
  const [files, setFiles] = useState([]);
  const [itemOptions, setItemOptions] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(savedDraft ? "Draft restored. Continue where you left off." : "");
  const [submittedRequestCode, setSubmittedRequestCode] = useState("");
  const [missingMaterialOpen, setMissingMaterialOpen] = useState(false);
  const [missingMaterial, setMissingMaterial] = useState({ name: "", quantity: "", purpose: "" });
  const [missingMaterialSaving, setMissingMaterialSaving] = useState(false);
  const [missingMaterialNotice, setMissingMaterialNotice] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const filteredItemOptions = useMemo(
    () =>
      itemOptions.filter(([, , , category]) =>
        matchesRequestType(category, form.requestType),
      ),
    [itemOptions, form.requestType],
  );
  const categories = useMemo(
    () =>
      [
        ...new Set(
          filteredItemOptions
            .map(([, , , category]) => category)
            .filter(Boolean),
        ),
      ].sort(),
    [filteredItemOptions],
  );
  const units = useMemo(
    () =>
      [
        ...new Set(filteredItemOptions.map(([, unit]) => unit).filter(Boolean)),
      ].sort(),
    [filteredItemOptions],
  );
  const getRowItemOptions = (row) =>
    filteredItemOptions.filter(
      ([, unit, , category]) =>
        (!row.category || category === row.category) &&
        (!row.unit || unit === row.unit),
    );
  const getRowAvailability = (row) => {
    const selectedItem = getItemOption(row.item);
    const requested = Number(row.requested || 0);
    if (!selectedItem || selectedItem[5] !== 'consumable' || requested < 1) return null;
    const available = Number(selectedItem[4] || 0);
    return requested > available ? { requested, available, shortage: requested - available, selectedItem } : null;
  };
  const getRowAlternatives = (row) => {
    const shortage = getRowAvailability(row);
    if (!shortage) return [];
    return getRowItemOptions(row)
      .filter(([, unit, id, , available, materialType]) => id !== row.item && materialType === 'consumable' && unit === shortage.selectedItem[1] && Number(available || 0) >= shortage.requested)
      .slice(0, 3);
  };
  const getRowCategories = (row) =>
    [
      ...new Set(
        filteredItemOptions
          .filter(([, unit]) => !row.unit || unit === row.unit)
          .map(([, , , category]) => category)
          .filter(Boolean),
      ),
    ].sort();
  const getRowUnits = (row) =>
    [
      ...new Set(
        filteredItemOptions
          .filter(([, , , category]) => !row.category || category === row.category)
          .map(([, unit]) => unit)
          .filter(Boolean),
      ),
    ].sort();
  const totalItems = rows.filter((row) => row.item).length;
  const totalQuantity = useMemo(
    () => rows.reduce((total, row) => total + Number(row.requested || 0), 0),
    [rows],
  );
  const updateForm = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));
  const updateRow = (index, field, value) =>
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    );
  const getItemOption = (itemId) => itemOptions.find(([, , id]) => id === itemId);
  const changeRequestType = (requestType) => {
    updateForm("requestType", requestType);
    setRows((current) =>
      current.map((row) => {
        const selectedItem = itemOptions.find(([, , id]) => id === row.item);
        return selectedItem && !matchesRequestType(selectedItem[3], requestType)
          ? { ...row, item: "", category: "", unit: "" }
          : row;
      }),
    );
  };
  const addRow = () => setRows((current) => [...current, { ...blankRow }]);
  const removeRow = (index) =>
    setRows((current) =>
      current.length > 1
        ? current.filter((_, rowIndex) => rowIndex !== index)
        : current,
    );
  const saveDraft = () => {
    localStorage.setItem(
      "bdu-smart-request-draft",
      JSON.stringify({ form, rows }),
    );
    setNotice("Draft saved. You can return and continue this request.");
  };
  const submitMissingMaterial = async (event) => {
    event.preventDefault();
    const requestedQuantity = Number(missingMaterial.quantity);
    if (!missingMaterial.name.trim() || !Number.isInteger(requestedQuantity) || requestedQuantity < 1 || !missingMaterial.purpose.trim()) {
      setMissingMaterialNotice("Enter the material name, quantity, and purpose so Store Management can source it.");
      return;
    }
    setMissingMaterialSaving(true);
    setMissingMaterialNotice("");
    try {
      const response = await api.post("/support", {
        name: user?.name || "Requester",
        email: user?.email || "",
        department: user?.department || form.department,
        employeeId: user?.employeeId,
        subject: `Material sourcing request: ${missingMaterial.name.trim()}`,
        message: `Material: ${missingMaterial.name.trim()}\nQuantity needed: ${requestedQuantity}\nPurpose: ${missingMaterial.purpose.trim()}\nRequired date: ${form.requiredDate || "Not specified"}`,
        source: "Contact",
        priority: form.priority === "High" ? "Urgent" : "Normal",
      });
      setMissingMaterial({ name: "", quantity: "", purpose: "" });
      const ticketId = response.data?.data?.id;
      setMissingMaterialNotice(`Sourcing request${ticketId ? ` #${ticketId.slice(-8)}` : ""} saved for Admin review in Account Requests > Material Sourcing. It is not added to your requisition until the item is cataloged.`);
    } catch (error) {
      setMissingMaterialNotice(error.response?.data?.message || "The sourcing request could not be sent.");
    } finally {
      setMissingMaterialSaving(false);
    }
  };
  const submit = async (event) => {
    event.preventDefault();
    const selectedRows = rows.filter(
      (row) => row.item && Number(row.requested) > 0,
    );
    if (
      !form.purpose ||
      !form.requestCode.trim() ||
      !form.requestType ||
      !form.department ||
      !form.sourceLocation ||
      !form.deliveryLocation ||
      !form.justification ||
      !selectedRows.length
    ) {
      setNotice(
        "Complete the request details and add at least one item with a quantity.",
      );
      return;
    }
    setSaving(true);
    setNotice("");
    if (form.requiredDate && form.requiredDate < form.requestedDate) {
      setNotice("The required date cannot be earlier than the request date.");
      setSaving(false);
      return;
    }
    try {
      const requestItems = selectedRows.map((row) => {
        const selectedItem = itemOptions.find(
          ([name, , id]) => id === row.item || name === row.item,
        );
        return {
          item:
            selectedItem?.[2] ||
            (row.item === catalogItem?.name ? catalogItem.id : undefined),
          quantity: Number(row.requested),
        };
      });
      if (requestItems.some((item) => !item.item)) {
        setNotice("This material is not in the catalog yet. Ask Store Management to add it before submitting a tracked request.");
        setSaving(false);
        return;
      }
      const response = await createRequest({
        requestTitle: form.purpose,
        requestCode: form.requestCode.trim(),
        requestType: form.requestType,
        items: requestItems,
        deliveryLocation: form.deliveryLocation,
        sourceLocation: form.sourceLocation,
        contactPhone: form.contactPhone,
        justification: form.justification,
        priority: form.priority,
        reason: form.justification,
        requestDate: form.requestedDate,
        requiredDate: form.requiredDate || undefined,
      });
      const availabilitySnapshot = response.data?.data?.availabilitySnapshot || [];
      const waitForStockCount = availabilitySnapshot.filter((entry) => entry.shortageQuantity > 0).length;
      const requestId = response.data?.data?._id;
      setSubmittedRequestCode(response.data?.data?.requestCode || response.data?.data?.requestId || "");
      if (requestId && files.length) {
        await Promise.all(
          files.map((file) => {
            const formData = new FormData();
            formData.append("document", file);
            formData.append("referenceId", requestId);
            formData.append("referenceModel", "MaterialRequest");
            return documentService.uploadDocument(formData);
          }),
        );
      }
      localStorage.removeItem("bdu-smart-request-draft");
      const submittedMessage = files.length
        ? "Request submitted to your Department Head with documents attached."
        : "Request submitted to your Department Head for approval.";
      setNotice(waitForStockCount
        ? `${submittedMessage} ${waitForStockCount} line${waitForStockCount === 1 ? ' is' : 's are'} flagged to wait for stock; availability will be checked again before issue.`
        : submittedMessage);
      setForm((current) => ({
        ...current,
        requestCode: createRequestCode(),
        purpose: "",
        requestType: "",
        deliveryLocation: "",
        justification: "",
        requestedDate: new Date().toISOString().slice(0, 10),
        requiredDate: "",
        priority: "Medium",
        remarks: "",
      }));
      setRows([{ ...blankRow }]);
      setFiles([]);
    } catch (error) {
      setNotice(error.response?.data?.message || "Unable to submit request.");
    } finally {
      setSaving(false);
    }
  };
  const selectNav = (label) => {
    setMobileNavOpen(false);
    if (label === "Dashboard") navigate("/dashboard");
    if (label === "My Requests") navigate("/requests/my-requests");
    if (label === "Material Returns") navigate("/dashboard?section=material-returns");
    if (label === "Loss Reports") navigate("/dashboard?section=loss-reports");
    if (label === "My Approvals") navigate("/requests/my-approvals");
    if (label === "Items Catalog") navigate("/items/catalog");
    if (label === "Profile") navigate("/profile");
    if (label === "Notifications") navigate("/notifications");
  };
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    let mounted = true;
    api
      .get("/inventory?includeCatalog=true&limit=100")
      .then(({ data }) => {
        if (!mounted) return;
        const options = (data.data || [])
            .filter(
              (entry) =>
                entry.item?.isActive !== false &&
                entry.item?._id &&
                entry.item?.name,
            )
            .map((entry) => [
              entry.item.name,
              entry.item.unit || "",
              entry.item._id,
              entry.item.category?.name || "",
              entry.quantityOnHand ?? 0,
              entry.item.materialType || "consumable",
            ]);
        setItemOptions(options);
        setRows((current) => current.map((row) => {
          const selected = options.find(([, , id, ,]) => id === row.item) || options.find(([name]) => name === row.item);
          return selected ? { ...row, item: selected[2], unit: selected[1], category: selected[3] } : row;
        }));
      })
      .catch(() => {
        if (mounted) setNotice("Unable to load available materials.");
      })
      .finally(() => {
        if (mounted) setItemsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen bg-[#f8fbfa] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#124a35] text-white md:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => selectNav(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${label === "New Request" ? "bg-[#2ca653] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
          <div className="my-5 border-t border-white/15" />
          <button
            type="button"
            onClick={() => selectNav("Notifications")}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold text-emerald-50 hover:bg-white/10"
          >
            <Bell className="h-4 w-4" />
            Notifications
            <span className="ml-auto rounded-full bg-emerald-500 px-2 py-0.5 text-[10px]">
              2
            </span>
          </button>
        </nav>
        <button
          type="button"
          onClick={handleLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 md:hidden"
          role="presentation"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="h-full w-72 bg-[#0b3156] p-4 text-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <span className="text-sm font-black">User navigation</span>
              <button type="button" onClick={() => setMobileNavOpen(false)} className="rounded-lg p-2 hover:bg-white/10" aria-label="Close navigation">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1 py-5">
              {navItems.map(([label, Icon]) => (
                <button key={label} type="button" onClick={() => selectNav(label)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold ${label === 'New Request' ? 'bg-[#1689c7] text-white' : 'text-emerald-50 hover:bg-white/10'}`}>
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
              <button type="button" onClick={() => selectNav('Notifications')} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold text-emerald-50 hover:bg-white/10">
                <Bell className="h-4 w-4" />
                Notifications
              </button>
            </nav>
            <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 border-t border-white/15 px-2 pt-4 text-xs font-semibold hover:text-emerald-200">
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </aside>
        </div>
      )}
      <main className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setMobileNavOpen((value) => !value)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-extrabold text-[#164b37]">
                New Material Request
              </h1>
              <p className="text-[11px] text-slate-500">
                Dashboard <span className="mx-1">&gt;</span> New Request
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 text-[10px] sm:flex">
              <CalendarDays className="h-4 w-4" />
              <b>{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date())}</b>
              <span className="text-slate-400">{new Intl.DateTimeFormat('en', { weekday: 'long' }).format(new Date())}</span>
            </div>
            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-emerald-100">
                {profilePhoto ? (
                  <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <CircleUserRound className="h-5 w-5 text-emerald-700" />
                )}
              </div>
              <div className="hidden text-left text-[10px] sm:block">
                <b>{user?.name || "Authenticated user"}</b>
                <p className="text-slate-500">User</p>
              </div>
              <ChevronDown className="h-3 w-3" />
            </div>
          </div>
        </header>
        <form
          onSubmit={submit}
          className="mx-auto grid max-w-[1400px] gap-5 p-5 lg:p-7 xl:grid-cols-[minmax(0,1fr)_270px]"
        >
          <div className="space-y-5">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:p-6">
              <div className="mb-5 flex items-center gap-2 border-b border-slate-100 pb-4">
                <FileText className="h-5 w-5 text-emerald-700" />
                <h2 className="text-sm font-extrabold">Request Information</h2>
              </div>
              <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
                <label className="text-[11px] font-semibold">
                  Request No. (Auto-generated) <span className="text-red-500">*</span>
                  <input
                    required
                    value={submittedRequestCode || form.requestCode}
                    onChange={(event) => updateForm("requestCode", event.target.value.toUpperCase())}
                    placeholder="Generated request reference"
                    maxLength={40}
                    pattern="[A-Za-z0-9][A-Za-z0-9-]{2,39}"
                    disabled={Boolean(submittedRequestCode)}
                    className={`${fieldClass} mt-1.5 ${submittedRequestCode ? "bg-emerald-50 font-bold text-emerald-700" : ""}`}
                  />
                  <span className="mt-1 block text-[10px] font-normal text-slate-500">Generated automatically when New Request opens. You may edit it if needed.</span>
                </label>
                <label className="text-[11px] font-semibold">
                  Priority Level <span className="text-red-500">*</span>
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      updateForm("priority", event.target.value)
                    }
                    className={`${fieldClass} mt-1.5`}
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </label>
                <label className="text-[11px] font-semibold">
                  Purpose <span className="text-red-500">*</span>
                  <select
                    required
                    value={form.purpose}
                    onChange={(event) =>
                      updateForm("purpose", event.target.value)
                    }
                    className={`${fieldClass} mt-1.5`}
                  >
                    <option value="">Select purpose</option>
                    <option>Teaching and instruction</option>
                    <option>Research and laboratory work</option>
                    <option>Office administration</option>
                    <option>Maintenance and facilities</option>
                    <option>Conference or university event</option>
                    <option>Examination and assessment</option>
                    <option>Student services</option>
                    <option>Other university activity</option>
                  </select>
                </label>
                <label className="text-[11px] font-semibold">
                  Request Type <span className="text-red-500">*</span>
                  <select
                    required
                    value={form.requestType}
                    onChange={(event) => changeRequestType(event.target.value)}
                    className={`${fieldClass} mt-1.5`}
                  >
                    <option value="">Select request type</option>
                    <option>Office and stationery supplies</option>
                    <option>Teaching and laboratory materials</option>
                    <option>IT and electronic equipment</option>
                    <option>Maintenance and facility materials</option>
                    <option>Research materials</option>
                    <option>Fixed asset transfer</option>
                    <option>Event and meeting supplies</option>
                    <option>Other university need</option>
                  </select>
                </label>
                <label className="text-[11px] font-semibold">
                  Required Date
                  <input
                    type="date"
                    value={form.requiredDate}
                    onChange={(event) =>
                      updateForm("requiredDate", event.target.value)
                    }
                    className={`${fieldClass} mt-1.5`}
                  />
                </label>
                <label className="text-[11px] font-semibold">
                  Department <span className="text-red-500">*</span>
                  <input
                    required
                    value={form.department}
                    onChange={(event) =>
                      updateForm("department", event.target.value)
                    }
                    placeholder="Select department"
                    className={`${fieldClass} mt-1.5`}
                  />
                </label>
                <label className="text-[11px] font-semibold">
                  Source / Current Location{" "}
                  <span className="text-red-500">*</span>
                  <input
                    required
                    value={form.sourceLocation}
                    onChange={(event) =>
                      updateForm("sourceLocation", event.target.value)
                    }
                    placeholder="Current store, building, or room"
                    className={`${fieldClass} mt-1.5`}
                  />
                </label>
                <label className="text-[11px] font-semibold">
                  Delivery Location <span className="text-red-500">*</span>
                  <input
                    required
                    value={form.deliveryLocation}
                    onChange={(event) =>
                      updateForm("deliveryLocation", event.target.value)
                    }
                    placeholder="Building, room, or store pickup"
                    className={`${fieldClass} mt-1.5`}
                  />
                </label>
                <label className="md:col-span-2 text-[11px] font-semibold">
                  User Contact
                  <input
                    value={form.contactPhone}
                    onChange={(event) =>
                      updateForm("contactPhone", event.target.value)
                    }
                    placeholder="Phone or extension"
                    className={`${fieldClass} mt-1.5`}
                  />
                </label>
                <label className="md:col-span-2 text-[11px] font-semibold">
                  Justification / Operational Need{" "}
                  <span className="text-red-500">*</span>
                  <textarea
                    required
                    value={form.justification}
                    onChange={(event) =>
                      updateForm("justification", event.target.value)
                    }
                    placeholder="Explain why these materials are needed and who will use them"
                    rows="4"
                    className={`${fieldClass} mt-1.5 resize-none`}
                  />
                </label>
                <label className="text-[11px] font-semibold">
                  Requested Date <span className="text-red-500">*</span>
                  <input
                    required
                    type="date"
                    value={form.requestedDate}
                    onChange={(event) =>
                      updateForm("requestedDate", event.target.value)
                    }
                    className={`${fieldClass} mt-1.5`}
                  />
                </label>
              </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-emerald-700" />
                  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-extrabold">Request Items</h2><button type="button" onClick={() => { setMissingMaterialOpen((value) => !value); setMissingMaterialNotice(""); }} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] font-bold text-amber-800 hover:bg-amber-100">Material not in catalog?</button></div>
                  {missingMaterialOpen && <form onSubmit={submitMissingMaterial} className="mt-4 grid gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:grid-cols-2"><div><label className="text-[10px] font-bold text-slate-700">Material name<input value={missingMaterial.name} onChange={(event) => setMissingMaterial((current) => ({ ...current, name: event.target.value }))} className={`${fieldClass} mt-1.5`} placeholder="e.g. specialized toner" /></label></div><div><label className="text-[10px] font-bold text-slate-700">Quantity needed<input type="number" min="1" value={missingMaterial.quantity} onChange={(event) => setMissingMaterial((current) => ({ ...current, quantity: event.target.value }))} className={`${fieldClass} mt-1.5`} /></label></div><label className="sm:col-span-2 text-[10px] font-bold text-slate-700">Why is it needed?<textarea value={missingMaterial.purpose} onChange={(event) => setMissingMaterial((current) => ({ ...current, purpose: event.target.value }))} className={`${fieldClass} mt-1.5 min-h-20 resize-y`} placeholder="Explain the work or request this material supports." /></label><div className="flex flex-wrap items-center gap-3 sm:col-span-2"><button type="submit" disabled={missingMaterialSaving} className="rounded-lg bg-amber-700 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-60">{missingMaterialSaving ? "Sending..." : "Send sourcing request"}</button>{missingMaterialNotice && <span className="text-[10px] font-semibold text-amber-900">{missingMaterialNotice}</span>}</div></form>}
                </div>
                <span className="text-xs text-slate-500">
                  {totalQuantity} total units
                </span>
              </div>
              <div className="overflow-x-auto">
                <div className="min-w-[700px]">
                  <div className="grid grid-cols-[28px_1.4fr_1fr_0.8fr_1fr_1fr_44px] gap-3 px-2 pb-2 text-[10px] font-bold text-slate-500">
                    <span>#</span>
                    <span>
                      Item <i className="text-red-500">*</i>
                    </span>
                    <span>Category</span>
                    <span>Unit</span>
                    <span>
                      Quantity Requested <i className="text-red-500">*</i>
                    </span>
                    <span>Quantity Approved</span>
                    <span>Actions</span>
                  </div>
                  {rows.map((row, index) => (
                    <div
                      key={index}
                      className="mb-3 grid grid-cols-[28px_1.4fr_1fr_0.8fr_1fr_1fr_44px] items-center gap-3"
                    >
                      <span className="px-2 text-[11px]">{index + 1}</span>
                      <select
                        required
                        value={row.item || ""}
                        disabled={itemsLoading || !filteredItemOptions.length}
                        onChange={(event) => {
                          const value = event.target.value;
                          const selectedItem = itemOptions.find(
                            ([, , id]) => id === value,
                          );
                          if (
                            rows.some(
                              (entry, rowIndex) =>
                                rowIndex !== index && entry.item === value,
                            )
                          ) {
                            setNotice(
                              "Each request row must use a different item.",
                            );
                            return;
                          }
                          setRows((current) =>
                            current.map((entry, rowIndex) =>
                              rowIndex === index
                                ? {
                                    ...entry,
                                    item: value,
                                    unit: selectedItem?.[1] || "",
                                    category: selectedItem?.[3] || "",
                                  }
                                : entry,
                            ),
                          );
                        }}
                        className={fieldClass}
                      >
                        <option value="">
                          {itemsLoading
                            ? "Loading store items..."
                            : filteredItemOptions.length
                              ? "Select item"
                              : "No matching store items"}
                        </option>
                        {getRowItemOptions(row).map(([item, , id, , available, materialType]) => (
                            <option key={id} value={id}>
                              {item} ({materialType === "non_consumable" ? `${available} asset${available === 1 ? "" : "s"} available` : available > 0 ? `${available} in stock` : "out of stock - request replenishment"})
                            </option>
                          ))}
                      </select>
                      {getRowAvailability(row) && <div role="status" className="col-span-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[10px] text-amber-950"><p className="font-bold">{getRowAvailability(row).available} currently available; {getRowAvailability(row).requested} requested.</p><p className="mt-1">Continue waiting for stock through the approval process, or switch to an available same-category alternative.</p>{getRowAlternatives(row).length > 0 && <div className="mt-2 flex flex-wrap gap-2">{getRowAlternatives(row).map(([name, unit, id, , available]) => <button key={id} type="button" onClick={() => { setRows((current) => current.map((entry, rowIndex) => rowIndex === index ? { ...entry, item: id, unit } : entry)); setNotice(`${name} selected as an available alternative.`); }} className="rounded-md border border-amber-300 bg-white px-2.5 py-1.5 font-bold text-amber-900 hover:bg-amber-100">Use {name} ({available} available)</button>)}</div>}</div>}
                      <select
                        required
                        value={row.category || ""}
                        disabled={itemsLoading || !categories.length}
                        onChange={(event) =>
                          setRows((current) => current.map((entry, rowIndex) => {
                            if (rowIndex !== index) return entry;
                            const category = event.target.value;
                            const compatibleUnits = getRowUnits({ ...entry, category });
                            return {
                              ...entry,
                              category,
                              item: "",
                              unit: compatibleUnits.includes(entry.unit) ? entry.unit : "",
                            };
                          }))
                        }
                        className={fieldClass}
                      >
                        <option value="">Select category</option>
                        {getRowCategories(row).map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                      <select
                        required
                        value={row.unit || ""}
                        disabled={itemsLoading || !units.length}
                        onChange={(event) => {
                          const value = event.target.value;
                          const selectedItem = getItemOption(row.item);
                          const compatibleCategories = getRowCategories({ ...row, unit: value });
                          setRows((current) => current.map((entry, rowIndex) => rowIndex === index ? {
                            ...entry,
                            unit: value,
                            item: selectedItem && selectedItem[1] === value ? entry.item : "",
                            category: compatibleCategories.includes(entry.category) ? entry.category : "",
                          } : entry));
                        }}
                        className={fieldClass}
                      >
                        <option value="">{itemsLoading ? "Loading units..." : "Select unit"}</option>
                        {getRowUnits(row).map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                      </select>
                      <input
                        required
                        type="number"
                        min="1"
                        value={row.requested}
                        onChange={(event) =>
                          updateRow(index, "requested", event.target.value)
                        }
                        className={fieldClass}
                      />
                      <input
                        disabled
                        value={row.item ? "Pending approval" : ""}
                        aria-label={`Approval status for item ${index + 1}`}
                        className={`${fieldClass} bg-slate-50 text-slate-500`}
                      />
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        aria-label="Remove item"
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={addRow}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-400 px-3 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
              >
                <Plus className="h-4 w-4" />
                Add Another Item
              </button>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:p-6">
              <p className="text-xs font-bold">
                Attachments{" "}
                <span className="font-normal text-slate-500">(Optional)</span>
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Upload related documents such as quotations or specifications.
              </p>
              <div className="mt-3 rounded-lg border border-dashed border-slate-300 p-4 text-center">
                <Upload className="mx-auto h-5 w-5 text-emerald-600" />
                <input
                  type="file"
                  multiple
                  onChange={(event) =>
                    setFiles(Array.from(event.target.files || []))
                  }
                  className="mt-2 w-full text-xs text-slate-500 file:mr-2 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-emerald-700"
                />
                <p className="mt-1 text-[10px] text-slate-500">
                  {files.length
                    ? `${files.length} file(s) selected`
                    : "PDF, JPG, PNG (Max. 5MB each)"}
                </p>
              </div>
            </section>
          </div>
          <aside className="space-y-5">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-extrabold">Request Summary</h2>
              <div className="mt-4 divide-y divide-slate-100 text-xs">
                <div className="flex justify-between py-3">
                  <span>Total Items</span>
                  <b className="rounded bg-emerald-50 px-2 py-1 text-emerald-700">
                    {totalItems}
                  </b>
                </div>
                <div className="flex justify-between py-3">
                  <span>Total Quantity</span>
                  <b>{totalQuantity}</b>
                </div>
                <div className="flex justify-between py-3">
                  <span>Priority</span>
                  <b className="rounded bg-orange-50 px-2 py-1 text-orange-600">
                    {form.priority}
                  </b>
                </div>
                <div className="flex justify-between py-3">
                  <span>Status</span>
                  <b className="rounded bg-blue-50 px-2 py-1 text-blue-600">
                    Draft
                  </b>
                </div>
              </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-extrabold">Request Process Flow</h2>
              <ol className="mt-5 space-y-5 text-xs">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <Check className="h-4 w-4" />
                  </span>
                  <span>
                    <b>1. Submitted</b>
                    <small className="mt-1 block text-slate-500">
                      Your request will be submitted
                    </small>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-500">
                    ⌛
                  </span>
                  <span>
                    <b>2. Under Review (Head)</b>
                    <small className="mt-1 block text-slate-500">
                      Request will be reviewed by Head
                    </small>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-500">
                    ♙
                  </span>
                  <span>
                    <b>3. Authorized (Property Admin)</b>
                    <small className="mt-1 block text-slate-500">
                      Property Administrator will authorize
                    </small>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-500">
                    ♙
                  </span>
                  <span>
                    <b>4. Issued (Storekeeper)</b>
                    <small className="mt-1 block text-slate-500">
                      Items will be issued by Storekeeper
                    </small>
                  </span>
                </li>
              </ol>
            </section>
            <section className="rounded-xl border border-blue-100 bg-blue-50 p-5 text-xs">
              <b>Important Notes</b>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-slate-700">
                <li>Please ensure all item details are correct.</li>
                <li>Attach related documents if available.</li>
                <li>You can track your request in My Requests.</li>
                <li>For urgent requests, contact your Head.</li>
              </ul>
            </section>
          </aside>
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end xl:col-span-2">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveDraft}
              className="rounded-lg border border-emerald-600 px-5 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#087f3f] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#066b35] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {saving ? "Submitting..." : "Submit Request"}
            </button>
          </div>
          {notice && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 xl:col-span-2">
              <span>{notice}</span>
              {submittedRequestCode && <button type="button" onClick={() => navigate("/requests/my-requests")} className="inline-flex items-center rounded-md bg-emerald-700 px-3 py-2 text-[11px] font-bold text-white hover:bg-emerald-800">View request</button>}
            </div>
          )}
        </form>
        <RequesterPageFooter />
      </main>
    </div>
  );
}
