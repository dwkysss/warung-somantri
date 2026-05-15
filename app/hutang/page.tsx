"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  CheckCircle,
  X,
  RotateCcw,
  Calendar,
  PackageOpen,
  Minus,
  Loader2,
} from "lucide-react";
import { supabase } from "../lib/supabase"; // Import koneksi database

// --- TIPE DATA ---
interface Barang {
  id: string;
  nama: string;
  harga: number;
}

interface CartItem {
  idBarang: string;
  nama: string;
  harga: number;
  qty: number;
}

interface Hutang {
  id: string;
  nama: string;
  tanggal: string;
  total: number;
  status: "Belum Lunas" | "Lunas";
  rincian: CartItem[];
}

export default function HutangPage() {
  const [hutang, setHutang] = useState<Hutang[]>([]);
  const [daftarBarangTersedia, setDaftarBarangTersedia] = useState<Barang[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);

  // --- STATE UI & FILTER ---
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "Semua" | "Belum Lunas" | "Lunas"
  >("Semua");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // --- STATE MODAL FORM ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [formData, setFormData] = useState<Partial<Hutang>>({});
  const [searchBarangQuery, setSearchBarangQuery] = useState("");

  // --- 1. AMBIL DATA DARI SUPABASE SAAT HALAMAN DIBUKA ---
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);

    // Tarik data Hutang & data Barang secara bersamaan (Paralel)
    const [resHutang, resBarang] = await Promise.all([
      supabase
        .from("hutang")
        .select("*")
        .order("tanggal", { ascending: false }),
      supabase
        .from("barang")
        .select("id, nama, harga")
        .order("nama", { ascending: true }),
    ]);

    // Format data hutang dari Supabase ke state UI kita
    if (!resHutang.error && resHutang.data) {
      const formattedHutang: Hutang[] = resHutang.data.map((item) => ({
        id: item.id,
        nama: item.nama_pelanggan,
        tanggal: item.tanggal,
        total: Number(item.total_harga),
        status: item.status as "Belum Lunas" | "Lunas",
        rincian: item.rincian_barang || [],
      }));
      setHutang(formattedHutang);
    }

    if (!resBarang.error && resBarang.data) {
      setDaftarBarangTersedia(resBarang.data);
    }

    setIsLoading(false);
  };

  // --- LOGIKA FILTER TAMPILAN ---
  const hutangTampil = useMemo(() => {
    let hasil = hutang;
    if (searchQuery)
      hasil = hasil.filter((h) =>
        h.nama.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    if (statusFilter !== "Semua")
      hasil = hasil.filter((h) => h.status === statusFilter);
    if (startDate) hasil = hasil.filter((h) => h.tanggal >= startDate);
    if (endDate) hasil = hasil.filter((h) => h.tanggal <= endDate);
    return hasil;
  }, [hutang, searchQuery, statusFilter, startDate, endDate]);

  const hasilCariBarang = useMemo(() => {
    if (!searchBarangQuery) return [];
    return daftarBarangTersedia.filter((b) =>
      b.nama.toLowerCase().includes(searchBarangQuery.toLowerCase()),
    );
  }, [searchBarangQuery, daftarBarangTersedia]);

  // --- FUNGSI AKSI DATABASE (UPDATE & DELETE) ---
  const handleToggleLunas = async (item: Hutang) => {
    const statusBaru = item.status === "Lunas" ? "Belum Lunas" : "Lunas";

    // Update ke database
    const { error } = await supabase
      .from("hutang")
      .update({ status: statusBaru })
      .eq("id", item.id);

    if (!error) {
      setHutang((prev) =>
        prev.map((h) => (h.id === item.id ? { ...h, status: statusBaru } : h)),
      );
    }
  };

  const handleHapus = async (id: string, nama: string) => {
    if (window.confirm(`Hapus catatan hutang ${nama}?`)) {
      const { error } = await supabase.from("hutang").delete().eq("id", id);
      if (!error) {
        setHutang((prev) => prev.filter((h) => h.id !== id));
      }
    }
  };

  const formatTanggal = (tgl: string) =>
    new Date(tgl).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // --- FUNGSI MODAL & KERANJANG (CART) ---
  const handleTambahBaru = () => {
    setFormData({
      nama: "",
      tanggal: new Date().toISOString().split("T")[0],
      total: 0,
      status: "Belum Lunas",
      rincian: [],
    });
    setIsEditMode(false);
    setIsModalOpen(true);
    setSearchBarangQuery("");
  };

  const handleEditClick = (item: Hutang) => {
    setFormData(item);
    setIsEditMode(true);
    setIsModalOpen(true);
    setSearchBarangQuery("");
  };

  const tambahKeKeranjang = (barang: Barang) => {
    if (!formData.rincian) return;
    const rincianSekarang = [...formData.rincian];
    const indexAda = rincianSekarang.findIndex(
      (item) => item.idBarang === barang.id,
    );

    if (indexAda !== -1) rincianSekarang[indexAda].qty += 1;
    else
      rincianSekarang.push({
        idBarang: barang.id,
        nama: barang.nama,
        harga: barang.harga,
        qty: 1,
      });

    const totalBaru = rincianSekarang.reduce(
      (sum, item) => sum + item.harga * item.qty,
      0,
    );
    setFormData({ ...formData, rincian: rincianSekarang, total: totalBaru });
    setSearchBarangQuery("");
  };

  const ubahQty = (idBarang: string, delta: number) => {
    if (!formData.rincian) return;
    let rincianBaru = formData.rincian
      .map((item) => {
        if (item.idBarang === idBarang)
          return { ...item, qty: item.qty + delta };
        return item;
      })
      .filter((item) => item.qty > 0);

    const totalBaru = rincianBaru.reduce(
      (sum, item) => sum + item.harga * item.qty,
      0,
    );
    setFormData({ ...formData, rincian: rincianBaru, total: totalBaru });
  };

  // --- SIMPAN KE SUPABASE ---
  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.rincian || formData.rincian.length === 0) {
      alert("Harap tambahkan minimal 1 barang ke dalam bon!");
      return;
    }

    // Format data untuk Supabase
    const payload = {
      nama_pelanggan: formData.nama,
      tanggal: formData.tanggal,
      total_harga: formData.total,
      status: formData.status,
      rincian_barang: formData.rincian,
    };

    if (isEditMode && formData.id) {
      const { error } = await supabase
        .from("hutang")
        .update(payload)
        .eq("id", formData.id);
      if (!error) {
        setHutang((prev) =>
          prev.map((h) =>
            h.id === formData.id ? ({ ...h, ...formData } as Hutang) : h,
          ),
        );
        setIsModalOpen(false);
      }
    } else {
      const { data, error } = await supabase
        .from("hutang")
        .insert([payload])
        .select();
      if (!error && data) {
        const itemBaru: Hutang = {
          id: data[0].id,
          nama: data[0].nama_pelanggan,
          tanggal: data[0].tanggal,
          total: Number(data[0].total_harga),
          status: data[0].status,
          rincian: data[0].rincian_barang || [],
        };
        setHutang([itemBaru, ...hutang]);
        setIsModalOpen(false);
      }
    }
  };

  return (
    <div className="p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Catatan Hutang</h1>
      </header>

      {/* FILTER & PENCARIAN */}
      <div className="space-y-3 mb-6 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500 bg-white"
            placeholder="Cari nama pelanggan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 flex flex-col">
            <label className="text-[10px] text-slate-500 mb-1 flex items-center gap-1">
              <Calendar size={10} /> Dari Tanggal
            </label>
            <input
              type="date"
              className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="flex-1 flex flex-col">
            <label className="text-[10px] text-slate-500 mb-1 flex items-center gap-1">
              <Calendar size={10} /> Sampai Tanggal
            </label>
            <input
              type="date"
              className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="mt-4 p-2 text-slate-400 hover:text-red-500"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          {["Semua", "Belum Lunas", "Lunas"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status as any)}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium border transition-colors ${statusFilter === status ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200"}`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* LIST KARTU HUTANG */}
      <div className="space-y-4 pb-6">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-blue-500" size={24} />
          </div>
        ) : hutangTampil.length > 0 ? (
          hutangTampil.map((item) => (
            <div
              key={item.id}
              className={`bg-white border p-4 rounded-xl shadow-sm transition-all ${item.status === "Lunas" ? "border-green-200 opacity-75" : "border-red-200"}`}
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3
                    className={`font-bold ${item.status === "Lunas" ? "text-slate-600 line-through decoration-slate-300" : "text-slate-800"}`}
                  >
                    {item.nama}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatTanggal(item.tanggal)}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-sm font-bold ${item.status === "Lunas" ? "text-green-600" : "text-red-600"}`}
                  >
                    Rp {item.total.toLocaleString("id-ID")}
                  </p>
                  <span
                    className={`inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${item.status === "Lunas" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>

              {item.rincian && item.rincian.length > 0 && (
                <div className="mb-4 bg-slate-50 border border-slate-100 p-2.5 rounded-lg flex items-start gap-2">
                  <PackageOpen
                    size={14}
                    className="text-slate-400 mt-0.5 flex-shrink-0"
                  />
                  <p className="text-xs text-slate-600 leading-relaxed italic">
                    {item.rincian.map((r) => `${r.qty}x ${r.nama}`).join(", ")}
                  </p>
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                <button
                  onClick={() => handleToggleLunas(item)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${item.status === "Lunas" ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-green-50 text-green-700 hover:bg-green-100"}`}
                >
                  {item.status === "Lunas" ? (
                    <>
                      <RotateCcw size={14} /> Batal Lunas
                    </>
                  ) : (
                    <>
                      <CheckCircle size={14} /> Lunaskan
                    </>
                  )}
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditClick(item)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md border border-slate-100"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => handleHapus(item.id, item.nama)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md border border-slate-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-10 text-slate-500 text-sm">
            Belum ada catatan hutang.
          </div>
        )}
      </div>

      <button
        onClick={handleTambahBaru}
        className="fixed bottom-24 right-6 md:right-[calc(50%-13rem)] bg-red-600 text-white p-4 rounded-full shadow-lg hover:bg-red-700 active:scale-95 transition-transform flex items-center justify-center z-10"
      >
        <Plus size={24} />
      </button>

      {/* MODAL FORM KASBON */}
      {isModalOpen && formData && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md max-h-[90vh] rounded-2xl shadow-xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800">
                {isEditMode ? "Edit Bon" : "Buat Bon Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-4">
              <form
                id="form-kasbon"
                onSubmit={handleSimpan}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Nama Pelanggan
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.nama || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, nama: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
                      placeholder="Misal: Kang Asep"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.tanggal || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, tanggal: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <hr className="border-slate-100" />

                {/* PENCARIAN BARANG */}
                <div>
                  <label className="block text-xs font-medium text-slate-800 mb-2">
                    Tambahkan Barang Kasbon
                  </label>
                  <div className="relative mb-2">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search size={16} className="text-slate-400" />
                    </div>
                    <input
                      type="text"
                      placeholder="Cari nama barang dari database..."
                      value={searchBarangQuery}
                      onChange={(e) => setSearchBarangQuery(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  {searchBarangQuery && (
                    <div className="bg-white border border-slate-200 rounded-lg shadow-md max-h-40 overflow-y-auto mb-4">
                      {hasilCariBarang.length > 0 ? (
                        hasilCariBarang.map((b) => (
                          <div
                            key={b.id}
                            className="flex justify-between items-center p-2 border-b last:border-b-0 hover:bg-slate-50"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-700">
                                {b.nama}
                              </p>
                              <p className="text-xs text-slate-500">
                                Rp {b.harga.toLocaleString("id-ID")}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => tambahKeKeranjang(b)}
                              className="bg-blue-100 text-blue-700 p-1.5 rounded-md hover:bg-blue-200"
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                        ))
                      ) : (
                        <p className="p-3 text-center text-xs text-slate-500">
                          Barang tidak ditemukan. Pastikan sudah input di menu
                          Barang.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* KERANJANG */}
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">
                    Rincian Bon:
                  </h4>
                  {!formData.rincian || formData.rincian.length === 0 ? (
                    <p className="text-xs text-center py-4 text-slate-400 italic">
                      Belum ada barang ditambahkan.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {formData.rincian.map((item) => (
                        <div
                          key={item.idBarang}
                          className="flex justify-between items-center bg-white p-2 rounded border border-slate-100"
                        >
                          <div className="flex-1">
                            <p className="text-sm font-medium text-slate-800">
                              {item.nama}
                            </p>
                            <p className="text-xs text-blue-600 font-semibold">
                              Rp{" "}
                              {(item.harga * item.qty).toLocaleString("id-ID")}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 border border-slate-200 rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() => ubahQty(item.idBarang, -1)}
                              className="text-slate-500 p-1 hover:bg-slate-100 rounded"
                            >
                              {item.qty === 1 ? (
                                <Trash2 size={14} className="text-red-500" />
                              ) : (
                                <Minus size={14} />
                              )}
                            </button>
                            <span className="text-sm font-medium w-4 text-center">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => ubahQty(item.idBarang, 1)}
                              className="text-slate-500 p-1 hover:bg-slate-100 rounded"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status || "Belum Lunas"}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as "Belum Lunas" | "Lunas",
                      })
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="Belum Lunas">Belum Lunas</option>
                    <option value="Lunas">Lunas</option>
                  </select>
                </div>
              </form>
            </div>

            <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">
                  Total Hutang
                </p>
                <p className="text-xl font-bold text-red-600">
                  Rp {(formData.total || 0).toLocaleString("id-ID")}
                </p>
              </div>
              <button
                type="submit"
                form="form-kasbon"
                className="bg-red-600 px-6 py-2.5 rounded-lg text-white font-medium hover:bg-red-700 active:scale-95 transition-transform"
              >
                Simpan Bon
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
