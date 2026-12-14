import { useNavigate } from "react-router";
import HeroBg from "../assets/hero.jpg";
import { Calculator, ChartCandlestick, CircleDollarSign, HardDrive } from "lucide-react";

export default function Welcome() {
    const navigate = useNavigate();

    return (
        <div className="relative flex h-dvh w-full overflow-hidden flex-col items-center justify-center gap-2 px-4 py-3 sm:gap-4 sm:px-8 sm:py-6">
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
            <div className="relative z-10 flex flex-col items-center gap-2 sm:gap-4">
                {/* Heading */}
                <div className="flex flex-col items-center gap-2">
                    <div className="w-14 h-14 rounded-full bg-linear-to-br from-yellow-100 to-orange-100 flex items-center justify-center shadow-md ring-4 ring-white/80 sm:w-20 sm:h-20">
                        <span className="text-3xl sm:text-4xl">👋</span>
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
                <ul className="flex flex-col gap-1.5 text-sm sm:gap-3">
                    {[
                        { icon: Calculator, title: "Hitung HPP Produk", description: "Secara Akurat dan Mudah" },
                        { icon: CircleDollarSign, title: "Tentukan Harga Jual", description: "Dapatkan rekomendasi harga terbaik" },
                        { icon: ChartCandlestick, title: "Pantau Margin & Laba", description: "Lihat potensi keuntungan produk" },
                        { icon: HardDrive, title: "Simpan Data Lokal", description: "Data aman di perangkat anda" },
                    ].map(({ icon: Icon, title, description }) => (
                        <li key={title} className="flex items-center gap-2 bg-white/80 backdrop-blur-sm px-3 py-1 rounded-xl shadow-sm sm:gap-3 sm:px-5 sm:py-2.5">
                            <span className="p-1.5 rounded-full bg-emerald-100 flex items-center justify-center sm:p-2.5">
                                <Icon className="size-4 text-emerald-600 sm:size-5" />
                            </span>
                            <div className="grid">
                                <span className="text-slate-700 font-medium text-xs sm:text-base">{title}</span>
                                <span className="text-slate-500 text-[10px] sm:text-sm">{description}</span>
                            </div>
                        </li>
                    ))}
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