"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  ArrowUpDown,
  Pencil,
  X,
  Trash2,
  Loader2,
} from "lucide-react";
import { supabase } from "../lib/supabase";

interface Barang {
  id: string;
  nama: string;
  stok: number;
  harga: number;
  kategori: string;
}

export default function BarangPage() {
  const [barang, setBarang] = useState<Barang[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // State UI
  const [searchQuery, setSearchQuery] = useState("");
  const [kategoriAktif, setKategoriAktif] = useState("Semua");
  const [sortBy, setSortBy] = useState("huruf_asc");

  // State Modal & Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [formData, setFormData] = useState<Partial<Barang>>({});

  // STATE BARU: Untuk mengatur apakah user sedang mengetik kategori baru atau memilih yang ada
  const [isKategoriBaru, setIsKategoriBaru] = useState(false);

  // --- 1. AMBIL DATA DARI SUPABASE ---
  useEffect(() => {
    fetchBarang();
  }, []);

  const fetchBarang = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("barang")
      .select("*")
      .order("nama", { ascending: true });

    if (!error && data) setBarang(data);
    setIsLoading(false);
  };

  // Mengambil daftar kategori unik khusus dari database (tanpa "Semua")
  const kategoriTersedia = Array.from(
    new Set(barang.map((b) => b.kategori).filter(Boolean)),
  );
  // Daftar kategori untuk filter tampilan (ditambah "Semua")
  const daftarKategoriFilter = ["Semua", ...kategoriTersedia];

  // Logika Filter & Sort di sisi Client
  const barangTampil = useMemo(() => {
    let hasil = barang;
    if (searchQuery)
      hasil = hasil.filter((b) =>
        b.nama.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    if (kategoriAktif !== "Semua")
      hasil = hasil.filter((b) => b.kategori === kategoriAktif);

    hasil = [...hasil].sort((a, b) => {
      if (sortBy === "huruf_asc") return a.nama.localeCompare(b.nama);
      if (sortBy === "huruf_desc") return b.nama.localeCompare(a.nama);
      if (sortBy === "harga_asc") return a.harga - b.harga;
      if (sortBy === "harga_desc") return b.harga - a.harga;
      return 0;
    });
    return hasil;
  }, [barang, searchQuery, kategoriAktif, sortBy]);

  // --- 2. FUNGSI TAMBAH, EDIT, & HAPUS ---
  const handleTambahBaru = () => {
    // Jika belum ada kategori sama sekali di database, langsung minta ketik baru
    const defaultKategori =
      kategoriTersedia.length > 0 ? kategoriTersedia[0] : "";
    setFormData({ nama: "", stok: 0, harga: 0, kategori: defaultKategori });
    setIsKategoriBaru(kategoriTersedia.length === 0);
    setIsEditMode(false);
    setIsModalOpen(true);
  };

  const handleEditClick = (item: Barang) => {
    setFormData(item);
    setIsKategoriBaru(false); // Asumsikan pakai kategori lama
    setIsEditMode(true);
    setIsModalOpen(true);
  };

  const handleHapus = async (id: string, nama: string) => {
    if (window.confirm(`Yakin ingin menghapus ${nama} dari daftar barang?`)) {
      const { error } = await supabase.from("barang").delete().eq("id", id);
      if (!error) setBarang((prev) => prev.filter((b) => b.id !== id));
      else alert("Gagal menghapus data!");
    }
  };

  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();

    // Format agar kategori baru tidak ada spasi berlebih di awal/akhir
    const dataDisimpan = {
      ...formData,
      kategori: formData.kategori?.trim(),
    };

    if (isEditMode && formData.id) {
      const { error } = await supabase
        .from("barang")
        .update(dataDisimpan)
        .eq("id", formData.id);
      if (!error) {
        setBarang((prev) =>
          prev.map((b) =>
            b.id === formData.id ? (dataDisimpan as Barang) : b,
          ),
        );
        setIsModalOpen(false);
      }
    } else {
      const { data, error } = await supabase
        .from("barang")
        .insert([dataDisimpan])
        .select();
      if (!error && data) {
        setBarang([...barang, data[0]]);
        setIsModalOpen(false);
      }
    }
  };

  return (
    <div className="p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Daftar Barang</h1>
      </header>

      {/* Bagian Pencarian & Pengurutan */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
            placeholder="Cari nama barang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="relative">
          <select
            className="appearance-none bg-white border border-slate-200 py-2 pl-3 pr-8 rounded-xl text-sm outline-none focus:border-blue-500"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="huruf_asc">A - Z</option>
            <option value="huruf_desc">Z - A</option>
            <option value="harga_asc">Termurah</option>
            <option value="harga_desc">Termahal</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
            <ArrowUpDown size={14} />
          </div>
        </div>
      </div>

      {/* Kategori Filter */}
      <div className="flex overflow-x-auto gap-2 mb-6 pb-2 scrollbar-hide">
        {daftarKategoriFilter.map((kategori) => (
          <button
            key={kategori}
            onClick={() => setKategoriAktif(kategori)}
            className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              kategoriAktif === kategori
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            {kategori}
          </button>
        ))}
      </div>

      {/* List Barang */}
      <div className="space-y-3 pb-6">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-blue-500" size={24} />
          </div>
        ) : barangTampil.length > 0 ? (
          barangTampil.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm flex justify-between items-center relative"
            >
              <div>
                <h3 className="font-semibold text-slate-800">{item.nama}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
                    {item.kategori}
                  </span>
                  <p className="text-xs text-slate-500">
                    Stok:{" "}
                    <span
                      className={`font-medium ${item.stok < 10 ? "text-red-500" : "text-slate-700"}`}
                    >
                      {item.stok}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-bold text-blue-600">
                    Rp {item.harga?.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => handleEditClick(item)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 bg-slate-50 rounded-md border border-slate-100"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleHapus(item.id, item.nama)}
                    className="p-1.5 text-slate-400 hover:text-red-600 bg-slate-50 rounded-md border border-slate-100"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-10 text-slate-500 text-sm">
            Barang tidak ditemukan.
          </div>
        )}
      </div>

      <button
        onClick={handleTambahBaru}
        className="fixed bottom-24 right-6 md:right-[calc(50%-13rem)] bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 active:scale-95 transition-transform flex items-center justify-center z-10"
      >
        <Plus size={24} />
      </button>

      {/* MODAL FORM TAMBAH/EDIT */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800">
                {isEditMode ? "Edit Barang" : "Tambah Barang Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSimpan} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  required
                  value={formData.nama || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, nama: e.target.value })
                  }
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Stok
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.stok === undefined ? "" : formData.stok}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        stok: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.harga === undefined ? "" : formData.harga}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        harga: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* FITUR BARU: PILIH ATAU KETIK KATEGORI */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Kategori
                </label>

                {isKategoriBaru || kategoriTersedia.length === 0 ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="Ketik nama kategori..."
                      value={formData.kategori || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, kategori: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                    {kategoriTersedia.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsKategoriBaru(false);
                          setFormData({
                            ...formData,
                            kategori: kategoriTersedia[0],
                          });
                        }}
                        className="px-3 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                ) : (
                  <select
                    required
                    value={formData.kategori || kategoriTersedia[0]}
                    onChange={(e) => {
                      if (e.target.value === "TAMBAH_BARU") {
                        setIsKategoriBaru(true);
                        setFormData({ ...formData, kategori: "" });
                      } else {
                        setFormData({ ...formData, kategori: e.target.value });
                      }
                    }}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 bg-white"
                  >
                    {kategoriTersedia.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                    <option
                      value="TAMBAH_BARU"
                      className="font-bold text-blue-600 bg-blue-50"
                    >
                      + Tambah Kategori Baru...
                    </option>
                  </select>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.98] transition-transform"
                >
                  Simpan Barang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
