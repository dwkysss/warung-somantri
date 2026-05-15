"use client";

import { useState, useEffect } from "react";
import {
  FileDown,
  Printer,
  FileText,
  Trash2,
  Edit3,
  Plus,
  Save,
  X,
  Loader2,
  LayoutDashboard,
  Package,
  Users,
} from "lucide-react";
import { supabase } from "./lib/supabase";

interface Catatan {
  id: string;
  teks: string;
  waktu: string;
}

export default function Home() {
  const [daftarCatatan, setDaftarCatatan] = useState<Catatan[]>([]);
  const [inputCatatan, setInputCatatan] = useState("");
  const [idCatatanEdit, setIdCatatanEdit] = useState<string | null>(null);

  // STATE DASHBOARD
  const [totalJenisBarang, setTotalJenisBarang] = useState(0);
  const [totalNominalHutang, setTotalNominalHutang] = useState(0);
  const [jumlahPelangganHutang, setJumlahPelangganHutang] = useState(0); // State baru

  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingCatatan, setIsLoadingCatatan] = useState(true);

  useEffect(() => {
    fetchDataAwal();
  }, []);

  const fetchDataAwal = async () => {
    setIsLoadingStats(true);
    setIsLoadingCatatan(true);

    // Ambil field nama_pelanggan juga untuk dihitung
    const [resCatatan, resBarang, resHutang] = await Promise.all([
      supabase
        .from("catatan")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("barang").select("id", { count: "exact", head: true }),
      supabase
        .from("hutang")
        .select("total_harga, nama_pelanggan")
        .eq("status", "Belum Lunas"),
    ]);

    if (!resCatatan.error) setDaftarCatatan(resCatatan.data || []);
    if (!resBarang.error) setTotalJenisBarang(resBarang.count || 0);

    if (!resHutang.error && resHutang.data) {
      // 1. Hitung Total Nominal
      const total = resHutang.data.reduce(
        (sum, item) => sum + Number(item.total_harga),
        0,
      );
      setTotalNominalHutang(total);

      // 2. Hitung Pelanggan Unik (menggunakan Set agar nama yang sama tidak dihitung ganda)
      const pelangganUnik = new Set(
        resHutang.data.map((item) => item.nama_pelanggan.toLowerCase().trim()),
      );
      setJumlahPelangganHutang(pelangganUnik.size);
    }

    setIsLoadingStats(false);
    setIsLoadingCatatan(false);
  };

  const tambahAtauSimpanCatatan = async () => {
    if (!inputCatatan.trim()) return;
    if (idCatatanEdit !== null) {
      const { error } = await supabase
        .from("catatan")
        .update({ teks: inputCatatan })
        .eq("id", idCatatanEdit);
      if (!error) {
        setDaftarCatatan((prev) =>
          prev.map((c) =>
            c.id === idCatatanEdit ? { ...c, teks: inputCatatan } : c,
          ),
        );
        setIdCatatanEdit(null);
      }
    } else {
      const waktuSekarang = new Date().toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      });
      const { data, error } = await supabase
        .from("catatan")
        .insert([{ teks: inputCatatan, waktu: waktuSekarang }])
        .select();
      if (!error && data) setDaftarCatatan([data[0], ...daftarCatatan]);
    }
    setInputCatatan("");
  };

  const hapusCatatan = async (id: string) => {
    if (confirm("Hapus catatan ini?")) {
      const { error } = await supabase.from("catatan").delete().eq("id", id);
      if (!error) setDaftarCatatan((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="p-6 print:hidden">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Warung Somantri</h1>
        <p className="text-sm text-slate-500">Ringkasan hari ini</p>
      </header>

      {/* DASHBOARD REAL-TIME */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        {/* KARTU BARANG */}
        <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-sm relative overflow-hidden">
          <div className="absolute -right-2 -top-2 bg-blue-50 p-4 rounded-full text-blue-200">
            <Package size={40} />
          </div>
          <p className="text-xs text-blue-600 font-bold mb-1 relative z-10">
            Stok Barang
          </p>
          {isLoadingStats ? (
            <Loader2 className="animate-spin text-blue-200" size={20} />
          ) : (
            <div className="relative z-10">
              <h2 className="text-2xl font-black text-blue-900 leading-tight">
                {totalJenisBarang}
              </h2>
              <p className="text-[10px] text-blue-500 font-medium mt-0.5">
                Jenis Terdaftar
              </p>
            </div>
          )}
        </div>

        {/* KARTU HUTANG */}
        <div className="bg-white p-4 rounded-2xl border border-red-100 shadow-sm relative overflow-hidden">
          <div className="absolute -right-2 -top-2 bg-red-50 p-4 rounded-full text-red-200">
            <Users size={40} />
          </div>
          <p className="text-xs text-red-600 font-bold mb-1 relative z-10">
            Total Hutang
          </p>
          {isLoadingStats ? (
            <Loader2 className="animate-spin text-red-200" size={20} />
          ) : (
            <div className="relative z-10">
              <h2 className="text-xl font-black text-red-900 leading-tight">
                {totalNominalHutang >= 1000000
                  ? `Rp ${(totalNominalHutang / 1000000).toFixed(1)}jt`
                  : `Rp ${(totalNominalHutang / 1000).toFixed(0)}rb`}
              </h2>
              <p className="text-[10px] text-red-500 font-medium mt-0.5 flex items-center gap-1">
                Dari {jumlahPelangganHutang} Pelanggan
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SEKSI CATATAN */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileText size={20} className="text-slate-700" />
            <h3 className="font-bold text-slate-800">Catatan Warung</h3>
          </div>
        </div>

        <div className="relative mb-6">
          <textarea
            rows={3}
            placeholder="Tulis pengingat di sini..."
            value={inputCatatan}
            onChange={(e) => setInputCatatan(e.target.value)}
            className="w-full border-2 border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 bg-yellow-50/30"
          />
          <button
            onClick={tambahAtauSimpanCatatan}
            className="mt-2 w-full bg-blue-600 py-2.5 rounded-lg text-sm font-bold text-white shadow-sm active:scale-95 transition-transform flex justify-center items-center gap-2"
          >
            {idCatatanEdit !== null ? (
              <>
                <Save size={16} /> Simpan Perubahan
              </>
            ) : (
              <>
                <Plus size={16} /> Tambah Catatan
              </>
            )}
          </button>
        </div>

        <div className="space-y-3">
          {isLoadingCatatan ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-blue-500" size={24} />
            </div>
          ) : (
            daftarCatatan.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 p-3 rounded-xl shadow-sm"
              >
                <p className="text-sm text-slate-700 whitespace-pre-wrap mb-3">
                  {item.teks}
                </p>
                <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                  <span className="text-[10px] text-slate-400">
                    {item.waktu}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setIdCatatanEdit(item.id);
                        setInputCatatan(item.teks);
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => hapusCatatan(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
