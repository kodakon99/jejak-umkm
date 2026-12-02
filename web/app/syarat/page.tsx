"use client";
// The intro terms, readable any time, plus the owner's way to wipe everything from this phone.
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Terms } from "../intro";

export default function Syarat() {
  const { t, accepted, fmtStamp, reset } = useStore();
  const [sure, setSure] = useState(false);
  return (
    <>
      <h1 className="title">{t("Tentang Jejak, syarat & privasi", "About Jejak, terms & privacy")}</h1>
      {accepted && <p className="sub">{t(`Kamu setuju pada ${fmtStamp(accepted.at)} (versi ${accepted.version}).`, `You agreed on ${fmtStamp(accepted.at)} (version ${accepted.version}).`)}</p>}
      <Terms />

      <div className="section">
        <h2>{t("Hapus semua data saya", "Delete all my data")}</h2>
        <p className="small">{t("Menghapus profil, jawaban, file yang diimpor, perbaikan, dan rencana dari HP ini. Tidak bisa dibatalkan. Simpan dulu paket bukti atau Excel yang sudah dibetulkan kalau masih perlu.",
          "Removes your profile, answers, imported files, fixes and plan from this phone. This can't be undone. Save your evidence pack or fixed Excel first if you still need them.")}</p>
        <div className="btn-row">
          {!sure
            ? <button type="button" className="btn ghost" onClick={() => setSure(true)}>{t("Hapus semua data saya", "Delete all my data")}</button>
            : <>
                <button type="button" className="btn danger" onClick={reset}>{t("Ya, hapus sekarang", "Yes, delete now")}</button>
                <button type="button" className="btn quiet" onClick={() => setSure(false)}>{t("Batal", "Cancel")}</button>
              </>}
        </div>
      </div>

      <div className="btn-row"><Link className="btn" href="/kenalan">{t("Kembali ke Jejak", "Back to Jejak")}</Link></div>
    </>
  );
}
