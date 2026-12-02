"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { partnerActivity, type Partner } from "@/lib/engine/partners";
import { BUSINESS_TYPES, Choice, Icon, Req } from "../ui";
import { useState } from "react";
import { MapPin } from "../map-pin";

export default function Kenalan() {
  const { profile, imported, rows, setProfile, t, lang } = useStore();
  const [mapOpen, setMapOpen] = useState<number | null>(null); // one map at a time: each open is a billed map load
  const partners = profile.partners;
  const setPartner = (i: number, p: Partial<Partner>) => setProfile({ partners: partners.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  // Once files are imported, show how many transactions each name finds, so the owner can fix the spelling.
  const found = imported ? partnerActivity(partners, imported.bank, rows) : null;
  const num = (k: "monthsOperating" | "loanAmount") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setProfile({ [k]: Number(e.target.value.replace(/\D/g, "")) || 0 });

  return (
    <>
      <h1 className="title">{t("Kenalan dulu, biar cek kesiapan KUR-nya pas", "First, tell us about your business so the loan check fits")}</h1>
      <p className="sub">
        {t("Lima menit. Data kamu disimpan di HP ini saja dan tidak dikirim ke bank. Lihat", "Five minutes. Your data stays on this phone and isn't sent to a bank. See")}{" "}
        <Link href="/syarat">{t("Syarat & privasi", "Terms & privacy")}</Link>.
      </p>

      <label className="field">
        <span>{t("Nama kamu", "Your name")} <Req /></span>
        <input className="input" value={profile.ownerName} onChange={(e) => setProfile({ ownerName: e.target.value })} placeholder={t("Contoh: Rina Wulandari", "e.g. Rina Wulandari")} autoComplete="name" />
      </label>
      <label className="field">
        <span>{t("Nama usaha", "Business name")} <Req /></span>
        <input className="input" value={profile.businessName} onChange={(e) => setProfile({ businessName: e.target.value })} placeholder={t("Contoh: Warung Bu Rina", "e.g. Warung Bu Rina")} />
      </label>
      <label className="field">
        <span>{t("Jenis usaha", "Type of business")} <Req /></span>
        <select className="input" value={profile.businessType} onChange={(e) => setProfile({ businessType: e.target.value })}>
          {BUSINESS_TYPES.map(([id, en]) => <option key={id} value={id}>{t(id, en)}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{t("Sudah berjalan berapa bulan?", "How many months has it been running?")} <Req /></span>
        <input className="input" inputMode="numeric" value={profile.monthsOperating || ""} onChange={num("monthsOperating")} placeholder="12" />
      </label>
      <label className="field">
        <span>{t("Mau pinjam berapa?", "How much do you want to borrow?")} <Req /></span>
        <input className="input" inputMode="numeric" value={profile.loanAmount ? profile.loanAmount.toLocaleString("id-ID") : ""} onChange={num("loanAmount")} placeholder="25.000.000" />
        <small>{t("KUR Mikro biasanya Rp10–50 juta.", "A government-backed micro loan is usually Rp10–50 million.")}</small>
      </label>
      <fieldset className="field">
        <legend>{t("Supplier dan pembeli", "Suppliers and buyers")} <Req optional /></legend>
        <small>{t(
          "Tidak wajib. Petugas bank kadang menelepon mereka untuk mengecek sampel transaksi. Tulis nama seperti di mutasi bank, supaya transaksinya bisa kami temukan.",
          "Not required. Bank officers sometimes phone them to check a sample of your transactions. Write each name as it appears on your bank statement so we can find its transactions.")}</small>
        {partners.map((p, i) => {
          const hits = found?.[i]?.txns.length;
          return (
            <div className="panel partner" key={i}>
              <input className="input" value={p.name} onChange={(e) => setPartner(i, { name: e.target.value })} aria-label={t("Nama supplier atau pembeli", "Supplier or buyer name")} placeholder={t("Contoh: PT Sumber Pangan Jaya", "e.g. PT Sumber Pangan Jaya")} />
              <div className="partner-row">
                <Choice<Partner["role"]> name={`role-${i}`} value={p.role} onChange={(role) => setPartner(i, { role })}
                  options={[["supplier", "Supplier"], ["buyer", t("Pembeli", "Buyer")]]} />
                <input className="input" type="tel" inputMode="tel" value={p.phone} onChange={(e) => setPartner(i, { phone: e.target.value })} aria-label={t("Nomor HP", "Phone number")} placeholder="08xx" />
                <button type="button" className="btn quiet" onClick={() => { setMapOpen(null); setProfile({ partners: partners.filter((_, j) => j !== i) }); }}>{t("Hapus", "Remove")}</button>
              </div>
              <div className="partner-row">
                <input className="input" value={p.address ?? ""} onChange={(e) => setPartner(i, { address: e.target.value, lat: undefined, lng: undefined })} aria-label={t("Alamat", "Address")} placeholder={t("Alamat (opsional)", "Address (optional)")} autoComplete="off" />
                <button type="button" className="btn quiet" aria-expanded={mapOpen === i} onClick={() => setMapOpen(mapOpen === i ? null : i)}>
                  {mapOpen === i ? t("Tutup peta", "Close map") : t("Pilih di peta", "Pick on map")}
                </button>
              </div>
              {mapOpen === i && <MapPin key={i} value={p} lang={lang} t={t} onPick={(pin) => setPartner(i, pin)} />}
              {found && p.name.trim() && (
                <small>{hits
                  ? t(`${hits} transaksi ditemukan di mutasi dan Excel. Lihat rinciannya di Paket bukti.`, `${hits} ${hits === 1 ? "transaction" : "transactions"} found in your statement and Excel. See them in the Evidence pack.`)
                  : t("Belum ditemukan di mutasi atau Excel. Cek ejaannya sesuai mutasi bank.", "Not found in your statement or Excel yet. Check the spelling against your bank statement.")}</small>
              )}
            </div>
          );
        })}
        <div className="btn-row" style={{ marginTop: 0 }}>
          <button type="button" className="btn ghost" onClick={() => setProfile({ partners: [...partners, { name: "", role: "supplier", phone: "" }] })}>
            {t("+ Tambah supplier atau pembeli", "+ Add a supplier or buyer")}
          </button>
        </div>
      </fieldset>

      <div className="note"><Icon name="info" /><span>{t("Saat ini Jejak hanya bisa membaca rekap Excel. Foto halaman buku catatan belum didukung, jadi pindahkan rekapnya ke Excel dulu.", "For now Jejak can only read an Excel recap. Photos of notebook pages aren't supported yet, so move your recap into Excel first.")}</span></div>

    </>
  );
}
