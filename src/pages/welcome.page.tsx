import { useNavigate } from "react-router";
import HeroBg from "../assets/hero.jpg";
import { Calculator, ChartCandlestick, CircleDollarSign, HardDrive } from "lucide-react";

export default function Welcome() {
    const navigate = useNavigate();

    return (
        <div className="relative flex min-h-dvh overflow-hidden flex-col items-center justify-center gap-4 overflow-y-auto px-4 py-8 sm:gap-6 sm:px-8">
            {/* Background dengan blur */}
            <div className="absolute inset-0 z-0">
                <img
                    src={HeroBg}
                    alt="UMKM Background"
                    className="w-full h-full object-cover blur-sm scale-110"
                />
                <div className="absolute inset-0 bg-linear-to-b from-slate-50/80 via-white/70 to-blue-50/80 backdrop-blur-sm" />
            </div>

            {/* Konten utama */}
            <div className="relative z-10 flex flex-col items-center gap-6">
                {/* Heading */}
                <div className="flex flex-col items-center gap-2">
                    <div className="w-20 h-20 rounded-full bg-linear-to-br from-yellow-100 to-orange-100 flex items-center justify-center shadow-md ring-4 ring-white/80">
                        <span className="text-4xl">👋</span>
                    </div>
                    <span className="text-2xl font-extrabold tracking-tight text-slate-800 text-center sm:text-3xl">
                        Selamat Datang di Cost Wise
                    </span>
                </div>

                {/* Deskripsi */}
                <p className="text-sm text-slate-600 text-center max-w-xs leading-relaxed">
                    Aplikasi kalkulator HPP untuk UMKM anda
                </p>

                {/* Checklist Fitur */}
                <ul className="flex flex-col gap-3 text-sm">
                    <li className="flex items-center gap-3 bg-white/80 backdrop-blur-sm px-5 py-2.5 rounded-xl shadow-sm">
                        <span className="p-2.5 rounded-full bg-emerald-100 flex items-center justify-center">
                            <Calculator className="text-emerald-600" />
                        </span>
                        <div className="grid">
                            <span className="text-slate-700 font-medium text-base">Hitung HPP Produk</span>
                            <span className="text-slate-500 text-sm">Secara Akurat dan Mudah</span>
                        </div>
                    </li>
                    <li className="flex items-center gap-3 bg-white/80 backdrop-blur-sm px-5 py-2.5 rounded-xl shadow-sm">
                        <span className="p-2.5 rounded-full bg-emerald-100 flex items-center justify-center">
                            <CircleDollarSign className="text-emerald-600" />
                        </span>
                        <div className="grid">
                            <span className="text-slate-700 font-medium text-base">Tentukan Harga Jual</span>
                            <span className="text-slate-500 text-sm">Dapatkan rekomendasi harga terbaik</span>
                        </div>
                    </li>
                    <li className="flex items-center gap-3 bg-white/80 backdrop-blur-sm px-5 py-2.5 rounded-xl shadow-sm">
                        <span className="p-2.5 rounded-full bg-emerald-100 flex items-center justify-center">
                            <ChartCandlestick className="text-emerald-600" />
                        </span>
                        <div className="grid">
                            <span className="text-slate-700 font-medium text-base">Pantau Margin & Laba</span>
                            <span className="text-slate-500 text-sm">Lihat potensi keuntungan produk</span>
                        </div>
                    </li>
                    <li className="flex items-center gap-3 bg-white/80 backdrop-blur-sm px-5 py-2.5 rounded-xl shadow-sm">
                        <span className="p-2.5 rounded-full bg-emerald-100 flex items-center justify-center">
                            <HardDrive className="text-emerald-600" />
                        </span>
                        <div className="grid">
                            <span className="text-slate-700 font-medium text-base">Simpan Data Lokal</span>
                            <span className="text-slate-500 text-sm">Data aman di perangkat anda</span>
                        </div>
                    </li>
                </ul>

                {/* Info tambahan */}
                <div className="flex flex-col items-center gap-0.5">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5">
                        <span className="text-blue-500">🔒</span>
                        Tidak perlu membuat akun.
                    </span>
                </div>

                {/* Tombol Mulai */}
                <button
                    onClick={() => navigate("/onboarding")}
                    className="w-full mt-2 py-2.5 bg-linear-to-r from-emerald-600 to-green-300 text-white font-bold text-base rounded-full shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
                >
                    Mulai Sekarang
                </button>
            </div>
        </div>
    );
}