import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../lib/supabase";
import "./AdminDashboard.css";
const menus = [
  { id: "overview", icon: "\u2302", label: "Ringkasan" },
  { id: "customers", icon: "\u2659", label: "Data Pelanggan" },
  { id: "orders", icon: "\u25A4", label: "Kelola Pesanan" },
  { id: "measurements", icon: "\u2301", label: "Data Ukuran" },
  { id: "payments", icon: "\u25A3", label: "Pembayaran" },
  { id: "status", icon: "\u25F7", label: "Status Pengerjaan" }
];
const pageTitles = {
  overview: "Ringkasan",
  customers: "Data Pelanggan",
  orders: "Kelola Pesanan",
  measurements: "Data Ukuran",
  payments: "Kelola Pembayaran",
  status: "Status Pengerjaan"
};
const formatRupiah = (value) => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
}).format(value || 0);
const formatDate = (value) => new Date(value).toLocaleDateString("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric"
});
const statusLabels = {
  menunggu_konfirmasi: "Menunggu Konfirmasi",
  menunggu_pengukuran: "Menunggu Pengukuran",
  sedang_dikerjakan: "Sedang Dikerjakan",
  siap_diambil: "Siap Diambil",
  selesai_diambil: "Selesai Diambil",
  dibatalkan: "Dibatalkan"
};
export default function AdminDashboard() {
  const { profile, user } = useAuth();
  const [activeMenu, setActiveMenu] = useState("overview");
  const [stats, setStats] = useState({
    customers: 0,
    orders: 0,
    working: 0,
    ready: 0
  });
  const [latestOrders, setLatestOrders] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerError, setCustomerError] = useState("");
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [savingOrder, setSavingOrder] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  useEffect(() => {
    async function loadDashboard() {
      setLoadingData(true);
      setErrorMessage("");
      const [
        customersResult,
        ordersResult,
        workingResult,
        readyResult,
        latestResult
      ] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
        supabase.from("orders").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "sedang_dikerjakan"),
        supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "siap_diambil"),
        supabase.from("orders").select("id, customer_id, service_type, garment_type, status, total_price, created_at").order("created_at", { ascending: false }).limit(5)
      ]);
      const firstError = [
        customersResult,
        ordersResult,
        workingResult,
        readyResult,
        latestResult
      ].find((result) => result.error);
      if (firstError) {
        setErrorMessage(firstError.error.message);
        setLoadingData(false);
        return;
      }
      setStats({
        customers: customersResult.count ?? 0,
        orders: ordersResult.count ?? 0,
        working: workingResult.count ?? 0,
        ready: readyResult.count ?? 0
      });
      const orders2 = latestResult.data ?? [];
      const customerIds = [...new Set(orders2.map((order) => order.customer_id))];
      let customerMap = {};
      if (customerIds.length > 0) {
        const { data: customers2 } = await supabase.from("profiles").select("id, full_name").in("id", customerIds);
        customerMap = Object.fromEntries(
          (customers2 ?? []).map((customer) => [
            customer.id,
            customer.full_name || "Pelanggan"
          ])
        );
      }
      setLatestOrders(
        orders2.map((order) => ({
          ...order,
          customerName: customerMap[order.customer_id] || "Pelanggan"
        }))
      );
      setLoadingData(false);
    }
    loadDashboard();
  }, []);
  async function loadCustomers() {
    setLoadingCustomers(true);
    setCustomerError("");
    async function loadCustomers2() {
      setLoadingCustomers(true);
      setCustomerError("");
      const { data: data2, error: error2 } = await supabase.from("profiles").select("id, full_name, phone, role, created_at").eq("role", "customer").order("created_at", { ascending: false });
      if (error2) {
        setCustomerError(error2.message);
        setCustomers([]);
      } else {
        setCustomers(data2 || []);
      }
      setLoadingCustomers(false);
    }
    async function loadOrders2() {
      setLoadingOrders(true);
      setOrderError("");
      const { data: data2, error: error2 } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (error2) {
        setOrderError(error2.message);
        setOrders([]);
        setLoadingOrders(false);
        return;
      }
      const customerIds = [...new Set((data2 || []).map((order) => order.customer_id))];
      let customerMap = {};
      if (customerIds.length > 0) {
        const { data: customerData, error: customerError2 } = await supabase.from("profiles").select("id, full_name, phone").in("id", customerIds);
        if (customerError2) {
          setOrderError(customerError2.message);
        } else {
          customerMap = Object.fromEntries(
            (customerData || []).map((customer) => [
              customer.id,
              {
                name: customer.full_name || "Pelanggan",
                phone: customer.phone || "-"
              }
            ])
          );
        }
      }
      setOrders(
        (data2 || []).map((order) => ({
          ...order,
          customerName: customerMap[order.customer_id]?.name || "Pelanggan",
          customerPhone: customerMap[order.customer_id]?.phone || "-"
        }))
      );
      setLoadingOrders(false);
    }
    useEffect(() => {
      if (activeMenu === "customers") loadCustomers2();
      if (activeMenu === "orders") loadOrders2();
    }, [activeMenu]);
    async function saveOrderChanges2(order) {
      setSavingOrder(order.id);
      setOrderError("");
      const { error: error2 } = await supabase.from("orders").update({
        total_price: Number(order.total_price),
        status: order.status
      }).eq("id", order.id);
      if (error2) {
        setOrderError(error2.message);
      } else {
        await loadOrders2();
      }
      setSavingOrder("");
    }
    function updateOrderField2(orderId, field, value) {
      setOrders(
        (current) => current.map(
          (order) => order.id === orderId ? { ...order, [field]: value } : order
        )
      );
    }
    const { data, error } = await supabase.from("profiles").select("id, full_name, phone, role, created_at").eq("role", "customer").order("created_at", { ascending: false });
    if (error) {
      setCustomerError(error.message);
      setCustomers([]);
    } else {
      setCustomers(data || []);
    }
    setLoadingCustomers(false);
  }
  useEffect(() => {
    if (activeMenu === "customers") {
      loadCustomers();
    }
  }, [activeMenu]);
  async function loadCustomers() {
    setLoadingCustomers(true);
    setCustomerError("");
    const { data, error } = await supabase.from("profiles").select("id, full_name, phone, role, created_at").eq("role", "customer").order("created_at", { ascending: false });
    if (error) {
      setCustomerError(error.message);
      setCustomers([]);
    } else {
      setCustomers(data || []);
    }
    setLoadingCustomers(false);
  }
  useEffect(() => {
    if (activeMenu === "customers") {
      loadCustomers();
    }
  }, [activeMenu]);
  async function handleLogout() {
    await supabase.auth.signOut();
  }
  const adminName = profile?.full_name || user?.email || "Admin";
  return /* @__PURE__ */ React.createElement("main", { className: "admin-layout" }, /* @__PURE__ */ React.createElement("aside", { className: "admin-sidebar" }, /* @__PURE__ */ React.createElement("div", { className: "admin-brand" }, /* @__PURE__ */ React.createElement("div", { className: "admin-brand-icon" }, "NT"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Narra Tailor"), /* @__PURE__ */ React.createElement("p", null, "ADMIN PANEL"))), /* @__PURE__ */ React.createElement("div", { className: "admin-menu-label" }, "MENU UTAMA"), /* @__PURE__ */ React.createElement("nav", { className: "admin-nav" }, menus.map((menu) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: menu.id,
      className: `admin-nav-item ${activeMenu === menu.id ? "active" : ""}`,
      onClick: () => setActiveMenu(menu.id)
    },
    /* @__PURE__ */ React.createElement("span", { className: "admin-nav-icon" }, menu.icon),
    /* @__PURE__ */ React.createElement("span", null, menu.label)
  ))), /* @__PURE__ */ React.createElement("div", { className: "admin-sidebar-bottom" }, /* @__PURE__ */ React.createElement("div", { className: "admin-account" }, /* @__PURE__ */ React.createElement("div", { className: "admin-avatar" }, adminName.charAt(0).toUpperCase()), /* @__PURE__ */ React.createElement("div", { className: "admin-account-info" }, /* @__PURE__ */ React.createElement("strong", null, adminName), /* @__PURE__ */ React.createElement("span", null, "Administrator"))), /* @__PURE__ */ React.createElement("button", { className: "admin-logout", onClick: handleLogout }, /* @__PURE__ */ React.createElement("span", null, "\u21AA"), " Keluar"))), /* @__PURE__ */ React.createElement("section", { className: "admin-main" }, /* @__PURE__ */ React.createElement("header", { className: "admin-topbar" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "admin-breadcrumb" }, "NARRA TAILOR / ADMIN"), /* @__PURE__ */ React.createElement("h1", null, pageTitles[activeMenu])), /* @__PURE__ */ React.createElement("div", { className: "admin-topbar-date" }, /* @__PURE__ */ React.createElement("span", null, "\u25F7"), (/* @__PURE__ */ new Date()).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }))), activeMenu === "overview" ? /* @__PURE__ */ React.createElement("div", { className: "admin-content" }, /* @__PURE__ */ React.createElement("section", { className: "admin-welcome" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", null, "SELAMAT DATANG"), /* @__PURE__ */ React.createElement("h2", null, "Halo, ", adminName, "!"), /* @__PURE__ */ React.createElement("span", null, "Berikut ringkasan aktivitas usaha jahit Narra Tailor.")), /* @__PURE__ */ React.createElement("div", { className: "admin-welcome-decoration" }, "\u2726")), /* @__PURE__ */ React.createElement("div", { className: "admin-section-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Ringkasan Usaha"), /* @__PURE__ */ React.createElement("p", null, "Pantau aktivitas usaha melalui informasi berikut."))), errorMessage && /* @__PURE__ */ React.createElement("div", { className: "admin-error" }, "Gagal memuat data: ", errorMessage), /* @__PURE__ */ React.createElement("section", { className: "admin-stat-grid" }, /* @__PURE__ */ React.createElement("article", { className: "admin-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "admin-stat-icon sage" }, "\u2659"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", null, "Total Pelanggan"), /* @__PURE__ */ React.createElement("h3", null, loadingData ? "..." : stats.customers), /* @__PURE__ */ React.createElement("span", null, "Data pelanggan terdaftar"))), /* @__PURE__ */ React.createElement("article", { className: "admin-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "admin-stat-icon cream" }, "\u25A4"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", null, "Total Pesanan"), /* @__PURE__ */ React.createElement("h3", null, loadingData ? "..." : stats.orders), /* @__PURE__ */ React.createElement("span", null, "Seluruh pesanan masuk"))), /* @__PURE__ */ React.createElement("article", { className: "admin-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "admin-stat-icon blue" }, "\u2702"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", null, "Sedang Dikerjakan"), /* @__PURE__ */ React.createElement("h3", null, loadingData ? "..." : stats.working), /* @__PURE__ */ React.createElement("span", null, "Pesanan dalam pengerjaan"))), /* @__PURE__ */ React.createElement("article", { className: "admin-stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "admin-stat-icon green" }, "\u2713"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", null, "Siap Diambil"), /* @__PURE__ */ React.createElement("h3", null, loadingData ? "..." : stats.ready), /* @__PURE__ */ React.createElement("span", null, "Pesanan selesai dijahit")))), /* @__PURE__ */ React.createElement("section", { className: "admin-table-card" }, /* @__PURE__ */ React.createElement("div", { className: "admin-table-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Pesanan Terbaru"), /* @__PURE__ */ React.createElement("p", null, "Lima pesanan terakhir dari pelanggan.")), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "admin-view-all",
      onClick: () => setActiveMenu("orders")
    },
    "Lihat Pesanan ",
    /* @__PURE__ */ React.createElement("span", null, "\u2192")
  )), /* @__PURE__ */ React.createElement("div", { className: "admin-table-scroll" }, /* @__PURE__ */ React.createElement("table", { className: "admin-table" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Pelanggan"), /* @__PURE__ */ React.createElement("th", null, "Jenis Layanan"), /* @__PURE__ */ React.createElement("th", null, "Pakaian"), /* @__PURE__ */ React.createElement("th", null, "Tanggal"), /* @__PURE__ */ React.createElement("th", null, "Status"), /* @__PURE__ */ React.createElement("th", null, "Harga"))), /* @__PURE__ */ React.createElement("tbody", null, loadingData ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "6", className: "admin-table-empty" }, "Memuat data pesanan...")) : latestOrders.length === 0 ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "6", className: "admin-table-empty" }, "Belum ada pesanan masuk.")) : latestOrders.map((order) => /* @__PURE__ */ React.createElement("tr", { key: order.id }, /* @__PURE__ */ React.createElement("td", { className: "admin-customer-cell" }, order.customerName), /* @__PURE__ */ React.createElement("td", null, order.service_type === "vermak" ? "Vermak" : "Jahit Baru"), /* @__PURE__ */ React.createElement("td", null, order.garment_type), /* @__PURE__ */ React.createElement("td", null, formatDate(order.created_at)), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: `admin-status status-${order.status}` }, statusLabels[order.status] || order.status)), /* @__PURE__ */ React.createElement("td", null, formatRupiah(order.total_price))))))))) : activeMenu === "customers" ? /* @__PURE__ */ React.createElement("div", { className: "admin-content" }, /* @__PURE__ */ React.createElement("section", { className: "admin-section-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Daftar Pelanggan"), /* @__PURE__ */ React.createElement("p", null, "Informasi pelanggan yang sudah terdaftar di Narra Tailor.")), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "admin-refresh-button",
      onClick: loadCustomers,
      disabled: loadingCustomers
    },
    "\u21BB ",
    loadingCustomers ? "Memuat..." : "Muat Ulang"
  )), /* @__PURE__ */ React.createElement("section", { className: "admin-customer-summary" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "Total Pelanggan"), /* @__PURE__ */ React.createElement("h2", null, customers.length), /* @__PURE__ */ React.createElement("p", null, "Pelanggan terdaftar")), /* @__PURE__ */ React.createElement("div", { className: "admin-customer-summary-icon" }, "\u2659")), /* @__PURE__ */ React.createElement("section", { className: "admin-table-card" }, /* @__PURE__ */ React.createElement("div", { className: "admin-table-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Data Pelanggan"), /* @__PURE__ */ React.createElement("p", null, "Daftar akun pelanggan Narra Tailor."))), /* @__PURE__ */ React.createElement("div", { className: "admin-search-wrapper" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      className: "admin-search-input",
      placeholder: "Cari nama atau nomor HP pelanggan...",
      value: customerSearch,
      onChange: (e) => setCustomerSearch(e.target.value)
    }
  )), customerError && /* @__PURE__ */ React.createElement("div", { className: "admin-error" }, "Gagal memuat pelanggan: ", customerError), /* @__PURE__ */ React.createElement("div", { className: "admin-table-scroll" }, /* @__PURE__ */ React.createElement("table", { className: "admin-table" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "No."), /* @__PURE__ */ React.createElement("th", null, "Nama Pelanggan"), /* @__PURE__ */ React.createElement("th", null, "Nomor HP"), /* @__PURE__ */ React.createElement("th", null, "Tanggal Bergabung"), /* @__PURE__ */ React.createElement("th", null, "Status Akun"))), /* @__PURE__ */ React.createElement("tbody", null, loadingCustomers ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "5", className: "admin-table-empty" }, "Memuat data pelanggan...")) : customers.filter((customer) => {
    const keyword = customerSearch.toLowerCase();
    return (customer.full_name || "").toLowerCase().includes(keyword) || (customer.phone || "").toLowerCase().includes(keyword);
  }).length === 0 ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "5", className: "admin-table-empty" }, customerSearch ? "Pelanggan tidak ditemukan." : "Belum ada pelanggan terdaftar.")) : customers.filter((customer) => {
    const keyword = customerSearch.toLowerCase();
    return (customer.full_name || "").toLowerCase().includes(keyword) || (customer.phone || "").toLowerCase().includes(keyword);
  }).map((customer, index) => /* @__PURE__ */ React.createElement("tr", { key: customer.id }, /* @__PURE__ */ React.createElement("td", null, index + 1), /* @__PURE__ */ React.createElement("td", { className: "admin-customer-cell" }, customer.full_name || "Belum ada nama"), /* @__PURE__ */ React.createElement("td", null, customer.phone || "-"), /* @__PURE__ */ React.createElement("td", null, customer.created_at ? formatDate(customer.created_at) : "-"), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: "admin-customer-active" }, "Aktif"))))))))) : activeMenu === "orders" ? /* @__PURE__ */ React.createElement("div", { className: "admin-content" }, /* @__PURE__ */ React.createElement("section", { className: "admin-section-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Daftar Pesanan"), /* @__PURE__ */ React.createElement("p", null, "Kelola pesanan yang masuk dari pelanggan Narra Tailor.")), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "admin-refresh-button",
      onClick: loadOrders,
      disabled: loadingOrders
    },
    "\u21BB ",
    loadingOrders ? "Memuat..." : "Muat Ulang"
  )), /* @__PURE__ */ React.createElement("section", { className: "admin-customer-summary" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "Total Pesanan"), /* @__PURE__ */ React.createElement("h2", null, orders.length), /* @__PURE__ */ React.createElement("p", null, "Seluruh pesanan pelanggan")), /* @__PURE__ */ React.createElement("div", { className: "admin-customer-summary-icon" }, "\u25A4")), /* @__PURE__ */ React.createElement("section", { className: "admin-table-card" }, /* @__PURE__ */ React.createElement("div", { className: "admin-table-heading" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Data Pesanan Masuk"), /* @__PURE__ */ React.createElement("p", null, "Atur harga dan status setiap pesanan."))), /* @__PURE__ */ React.createElement("div", { className: "admin-search-wrapper" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "admin-search-input",
      type: "text",
      placeholder: "Cari nama pelanggan atau pakaian...",
      value: orderSearch,
      onChange: (e) => setOrderSearch(e.target.value)
    }
  )), orderError && /* @__PURE__ */ React.createElement("div", { className: "admin-error" }, orderError), /* @__PURE__ */ React.createElement("div", { className: "admin-table-scroll" }, /* @__PURE__ */ React.createElement("table", { className: "admin-table" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Pelanggan"), /* @__PURE__ */ React.createElement("th", null, "Layanan"), /* @__PURE__ */ React.createElement("th", null, "Jenis Pakaian"), /* @__PURE__ */ React.createElement("th", null, "Jumlah"), /* @__PURE__ */ React.createElement("th", null, "Tanggal Pesanan"), /* @__PURE__ */ React.createElement("th", null, "Harga (Rp)"), /* @__PURE__ */ React.createElement("th", null, "Status"), /* @__PURE__ */ React.createElement("th", null, "Aksi"))), /* @__PURE__ */ React.createElement("tbody", null, loadingOrders ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "8", className: "admin-table-empty" }, "Memuat data pesanan...")) : orders.filter((order) => {
    const keyword = orderSearch.toLowerCase();
    return order.customerName.toLowerCase().includes(keyword) || (order.garment_type || "").toLowerCase().includes(keyword);
  }).length === 0 ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "8", className: "admin-table-empty" }, "Belum ada pesanan yang ditemukan.")) : orders.filter((order) => {
    const keyword = orderSearch.toLowerCase();
    return order.customerName.toLowerCase().includes(keyword) || (order.garment_type || "").toLowerCase().includes(keyword);
  }).map((order) => /* @__PURE__ */ React.createElement("tr", { key: order.id }, /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("strong", null, order.customerName), /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("small", null, order.customerPhone)), /* @__PURE__ */ React.createElement("td", null, order.service_type === "vermak" ? "Vermak" : "Jahit Baru"), /* @__PURE__ */ React.createElement("td", null, order.garment_type, order.description && /* @__PURE__ */ React.createElement("small", { className: "admin-order-description" }, order.description)), /* @__PURE__ */ React.createElement("td", null, order.quantity), /* @__PURE__ */ React.createElement("td", null, formatDate(order.created_at)), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "admin-order-price",
      type: "number",
      min: "0",
      value: order.total_price ?? 0,
      onChange: (e) => updateOrderField(
        order.id,
        "total_price",
        e.target.value
      )
    }
  )), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
    "select",
    {
      className: "admin-order-status",
      value: order.status,
      onChange: (e) => updateOrderField(
        order.id,
        "status",
        e.target.value
      )
    },
    Object.entries(statusLabels).map(([value, label]) => /* @__PURE__ */ React.createElement("option", { key: value, value }, label))
  )), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "admin-save-order",
      onClick: () => saveOrderChanges(order),
      disabled: savingOrder === order.id
    },
    savingOrder === order.id ? "Menyimpan..." : "Simpan"
  ))))))))) : /* @__PURE__ */ React.createElement("div", { className: "admin-content" }, /* @__PURE__ */ React.createElement("section", { className: "admin-placeholder" }, /* @__PURE__ */ React.createElement("div", { className: "admin-placeholder-icon" }, menus.find((menu) => menu.id === activeMenu)?.icon), /* @__PURE__ */ React.createElement("h2", null, pageTitles[activeMenu]), /* @__PURE__ */ React.createElement("p", null, "Bagian ini akan kita bangun selanjutnya agar admin dapat mengelola ", pageTitles[activeMenu].toLowerCase(), " dengan mudah."), /* @__PURE__ */ React.createElement("span", { className: "admin-coming-soon" }, "DALAM TAHAP PENGEMBANGAN"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "admin-back-button",
      onClick: () => setActiveMenu("overview")
    },
    "\u2190 Kembali ke Ringkasan"
  )))));
}
