import React, { useEffect, useState } from "react"

export type GmYetkiliSeviyesi = "gm_yetkili_1" | "gm_yetkili_2" | "gm_yetkili_3"

export interface GmYetkiliBilgisi {
  id: GmYetkiliSeviyesi
  ad: string
  kisaAd: string
  minIndirim: number
  maxIndirim: number
  gonderebilecegiYetkililer: GmYetkiliSeviyesi[]
  yetkiEtiketi: string
  aciklama: string
  badgeCls: string
}

export const GM_YETKILI_LISTESI: GmYetkiliBilgisi[] = [
  {
    id: "gm_yetkili_1",
    ad: "GM Yetkili 1",
    kisaAd: "GM Yetkili 1",
    minIndirim: 0,
    maxIndirim: 30,
    gonderebilecegiYetkililer: ["gm_yetkili_2", "gm_yetkili_3"],
    yetkiEtiketi: "%0 - %30 Özel İndirim",
    aciklama: "%0 - %30 arası özel indirim girebilir. Üzeri için GM Yetkili 2 veya GM Yetkili 3 onayına gönderir.",
    badgeCls: "bg-gray-100 text-gray-700 border-gray-200",
  },
  {
    id: "gm_yetkili_2",
    ad: "GM Yetkili 2",
    kisaAd: "GM Yetkili 2",
    minIndirim: 0,
    maxIndirim: 60,
    gonderebilecegiYetkililer: ["gm_yetkili_3"],
    yetkiEtiketi: "%0 - %60 Özel İndirim",
    aciklama: "%0 - %60 arası özel indirim girebilir. Üzeri için GM Yetkili 3 onayına gönderir.",
    badgeCls: "bg-gray-100 text-gray-700 border-gray-200",
  },
  {
    id: "gm_yetkili_3",
    ad: "GM Yetkili 3",
    kisaAd: "GM Yetkili 3",
    minIndirim: 0,
    maxIndirim: 100,
    gonderebilecegiYetkililer: [],
    yetkiEtiketi: "%0 - %100 Özel İndirim",
    aciklama: "%0 - %100 arası tüm özel indirim oranlarını doğrudan girebilir ve onaylayabilir.",
    badgeCls: "bg-gray-100 text-gray-700 border-gray-200",
  },
]

export function getGmYetkiliBilgisi(seviye: GmYetkiliSeviyesi): GmYetkiliBilgisi {
  return GM_YETKILI_LISTESI.find((y) => y.id === seviye) ?? GM_YETKILI_LISTESI[0]
}

export type GmOnayDurumu =
  | "Onay Bekliyor"
  | "Onaycı Onayladı"
  | "Gönderen Onayladı"
  | "Reddedildi"

export interface GmYetkiliOnayTalebi {
  id: number
  gonderenSeviye: GmYetkiliSeviyesi
  gonderenAd: string
  ilkGonderenSeviye: GmYetkiliSeviyesi
  ilkGonderenAd: string
  hedefSeviye: GmYetkiliSeviyesi
  hedefAd: string
  talepEdilenIndirim: number
  sozlesmeMevcutSartlari: string
  kanalAdedi: string
  kanalinTalebi: string
  yorum: string
  durum: GmOnayDurumu
  gonderimTarihi: string
  onayciKararTarihi?: string
  onayciNotu?: string
  onayciAd?: string
  gonderenOnayTarihi?: string
  kaynak?: "prim" | "revizyon" | "sozlesme"
  ekPrimBilgisi?: {
    netPrim?: string
    brutPrim?: string
    komisyonOrani?: string
    aciklama?: string
  }
}

export interface GmOnayFormCiktisi {
  hedefSeviye: GmYetkiliSeviyesi
  sozlesmeMevcutSartlari: string
  kanalAdedi: string
  kanalinTalebi: string
  yorum: string
}

export function parseIndirimOrani(deger?: string | number | null): number | null {
  if (deger === undefined || deger === null) return null
  if (typeof deger === "number") return Number.isFinite(deger) ? deger : null
  const temiz = deger.replace(/%/g, "").replace(/,/g, ".").trim()
  if (!temiz) return null
  const sayi = Number(temiz)
  return Number.isFinite(sayi) ? sayi : null
}

export function indirimYetkiAsimiVarMi(
  oran: number | null,
  seviye: GmYetkiliSeviyesi,
  mevcutOnay?: GmYetkiliOnayTalebi | null,
): boolean {
  if (oran === null || oran <= 0 || oran > 100) return false
  const yetkili = getGmYetkiliBilgisi(seviye)
  if (oran <= yetkili.maxIndirim) return false

  if (
    mevcutOnay &&
    (mevcutOnay.durum === "Onaycı Onayladı" || mevcutOnay.durum === "Gönderen Onayladı") &&
    mevcutOnay.ilkGonderenSeviye === seviye &&
    oran <= mevcutOnay.talepEdilenIndirim
  ) {
    return false
  }

  return true
}

export function onayliIndirimKapsiyorMu(
  oran: number | null,
  seviye: GmYetkiliSeviyesi,
  mevcutOnay?: GmYetkiliOnayTalebi | null,
): boolean {
  if (oran === null || !mevcutOnay) return false
  const yetkili = getGmYetkiliBilgisi(seviye)
  return (
    oran > yetkili.maxIndirim &&
    (mevcutOnay.durum === "Onaycı Onayladı" || mevcutOnay.durum === "Gönderen Onayladı") &&
    mevcutOnay.ilkGonderenSeviye === seviye &&
    oran <= mevcutOnay.talepEdilenIndirim
  )
}

export function gmBekleyenIslemSayisi<T extends { gmYetkiliOnay?: GmYetkiliOnayTalebi }>(
  kayitlar: T[],
  seviye: GmYetkiliSeviyesi,
): { onayimBekleyen: number; sonOnayimBekleyen: number; toplam: number } {
  let onayimBekleyen = 0
  let sonOnayimBekleyen = 0
  for (const k of kayitlar) {
    const o = k.gmYetkiliOnay
    if (!o) continue
    if (o.durum === "Onay Bekliyor" && o.hedefSeviye === seviye) {
      onayimBekleyen += 1
    } else if (o.durum === "Onaycı Onayladı" && o.ilkGonderenSeviye === seviye) {
      sonOnayimBekleyen += 1
    }
  }
  return { onayimBekleyen, sonOnayimBekleyen, toplam: onayimBekleyen + sonOnayimBekleyen }
}

// ── Teklif Revizyon Yetkili Onayı Modalı ──────────────────────────────────
export function YetkiliOnayiModal({
  acik,
  sozlesmeNo,
  sozlesmeAdi,
  musteriAdi,
  aktifGmSeviye,
  talepEdilenIndirim,
  varsayilanMevcutSartlar = "",
  varsayilanKanalAdedi = "",
  varsayilanKanalinTalebi = "",
  varsayilanYorum = "",
  baslik = "Teklif Revizyon Yetkili Onayı",
  onKapat,
  onGonder,
}: {
  acik: boolean
  sozlesmeNo: string
  sozlesmeAdi: string
  musteriAdi?: string
  aktifGmSeviye: GmYetkiliSeviyesi
  talepEdilenIndirim: number
  varsayilanMevcutSartlar?: string
  varsayilanKanalAdedi?: string
  varsayilanKanalinTalebi?: string
  varsayilanYorum?: string
  baslik?: string
  onKapat: () => void
  onGonder: (veri: GmOnayFormCiktisi) => void
}) {
  const gonderenBilgi = getGmYetkiliBilgisi(aktifGmSeviye)
  const hedefSecenekler = gonderenBilgi.gonderebilecegiYetkililer.map((id) => getGmYetkiliBilgisi(id))

  const varsayilanHedef = (): GmYetkiliSeviyesi => {
    if (hedefSecenekler.length === 0) return "gm_yetkili_3"
    const uygun = hedefSecenekler.find((h) => talepEdilenIndirim <= h.maxIndirim)
    return (uygun ?? hedefSecenekler[0]).id
  }

  const [sozlesmeMevcutSartlari, setSozlesmeMevcutSartlari] = useState(varsayilanMevcutSartlar)
  const [kanalAdedi, setKanalAdedi] = useState(varsayilanKanalAdedi)
  const [kanalinTalebi, setKanalinTalebi] = useState(varsayilanKanalinTalebi)
  const [yorum, setYorum] = useState(varsayilanYorum)
  const [hedefSeviye, setHedefSeviye] = useState<GmYetkiliSeviyesi>(varsayilanHedef())
  const [hata, setHata] = useState("")

  useEffect(() => {
    if (!acik) return
    setSozlesmeMevcutSartlari(varsayilanMevcutSartlar)
    setKanalAdedi(varsayilanKanalAdedi)
    setKanalinTalebi(varsayilanKanalinTalebi)
    setYorum(varsayilanYorum)
    const uygun = hedefSecenekler.find((h) => talepEdilenIndirim <= h.maxIndirim)
    setHedefSeviye((uygun ?? hedefSecenekler[0] ?? getGmYetkiliBilgisi("gm_yetkili_3")).id)
    setHata("")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, aktifGmSeviye, talepEdilenIndirim])

  if (!acik) return null

  const secilenHedefBilgi = getGmYetkiliBilgisi(hedefSeviye)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!sozlesmeMevcutSartlari.trim()) {
      setHata("Lütfen \"Sözleşmenin mevcut şartları\" alanını doldurunuz.")
      return
    }
    if (!kanalAdedi.trim() || Number(kanalAdedi) <= 0) {
      setHata("Lütfen geçerli bir \"Sözleşmeye dahil kanal adedi\" giriniz.")
      return
    }
    if (!kanalinTalebi.trim()) {
      setHata("Lütfen \"Kanalın talebi\" alanını doldurunuz.")
      return
    }
    if (!yorum.trim()) {
      setHata("Lütfen \"Yorumunuz\" alanını doldurunuz.")
      return
    }
    if (!hedefSeviye) {
      setHata("Lütfen onaya gönderilecek kullanıcıyı seçiniz.")
      return
    }

    onGonder({
      hedefSeviye,
      sozlesmeMevcutSartlari: sozlesmeMevcutSartlari.trim(),
      kanalAdedi: kanalAdedi.trim(),
      kanalinTalebi: kanalinTalebi.trim(),
      yorum: yorum.trim(),
    })
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      onClick={onKapat}
    >
      <div
        className="w-full max-w-xl bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sade Başlık */}
        <div className="px-6 py-4 bg-white border-b border-gray-200 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-900">{baslik}</h3>
              {sozlesmeNo && (
                <span className="rounded bg-gray-100 border border-gray-200 px-2 py-0.5 text-[11px] font-mono text-gray-600">
                  {sozlesmeNo}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {gonderenBilgi.ad} yetki limitini (%{gonderenBilgi.maxIndirim}) aşan indirim için yetkili onayı talep ediniz.
            </p>
          </div>
          <button
            type="button"
            onClick={onKapat}
            className="w-7 h-7 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center text-sm cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Sade Özet Satırı */}
        <div className="bg-gray-50 border-b border-gray-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
          <div className="truncate">
            <span className="font-semibold text-gray-800">{sozlesmeAdi || "Yeni Sözleşme Teklifi"}</span>
            {musteriAdi && <span className="text-gray-400"> · {musteriAdi}</span>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-gray-500">{gonderenBilgi.ad} (Limit: %{gonderenBilgi.maxIndirim})</span>
            <span className="rounded bg-gray-900 text-white px-2 py-0.5 font-semibold">
              Talep: %{talepEdilenIndirim}
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Sözleşmenin mevcut şartları <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              value={sozlesmeMevcutSartlari}
              onChange={(e) => { setSozlesmeMevcutSartlari(e.target.value); setHata("") }}
              placeholder="Mevcut sözleşme şartlarını giriniz..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Sözleşmeye dahil kanal adedi <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              value={kanalAdedi}
              onChange={(e) => { setKanalAdedi(e.target.value); setHata("") }}
              placeholder="Örn: 3"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Kanalın talebi <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              value={kanalinTalebi}
              onChange={(e) => { setKanalinTalebi(e.target.value); setHata("") }}
              placeholder="Kanalın indirim / revizyon talebini giriniz..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Yorumunuz <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              value={yorum}
              onChange={(e) => { setYorum(e.target.value); setHata("") }}
              placeholder="Değerlendirme ve yorumunuzu yazınız..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div className="pt-1">
            <label className="block text-xs font-semibold text-gray-700 mb-2">
              Onaya Gönderilecek Kullanıcı <span className="text-red-500">*</span>
            </label>
            <div className={`grid grid-cols-1 gap-2.5 ${hedefSecenekler.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {hedefSecenekler.map((yetkili) => {
                const secili = hedefSeviye === yetkili.id
                const limitUstu = talepEdilenIndirim > yetkili.maxIndirim
                return (
                  <label
                    key={yetkili.id}
                    onClick={() => setHedefSeviye(yetkili.id)}
                    className={`cursor-pointer rounded-lg border p-3 transition-colors flex flex-col justify-between ${
                      secili
                        ? "border-slate-800 bg-slate-50"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-gray-900">{yetkili.ad}</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">{yetkili.yetkiEtiketi}</div>
                      </div>
                      <input
                        type="radio"
                        name="gmOnayHedefKullanici"
                        checked={secili}
                        onChange={() => setHedefSeviye(yetkili.id)}
                        className="accent-slate-800 w-4 h-4"
                      />
                    </div>
                    {limitUstu && (
                      <p className="mt-2 text-[11px] text-gray-500 border-t border-gray-200 pt-1.5">
                        %{talepEdilenIndirim} oranı %{yetkili.maxIndirim} limitini aştığı için GM Yetkili 3&apos;e iletilir.
                      </p>
                    )}
                  </label>
                )
              })}
            </div>
          </div>

          {hata && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {hata}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-200">
            <button
              type="button"
              onClick={onKapat}
              className="rounded-lg border border-gray-300 bg-white hover:bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1a2c5e] hover:bg-[#14214a] px-5 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              Onaya Gönder ({secilenHedefBilgi.ad})
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Teklif İçinde Sade Yetkili Onay Durum & Aksiyon Kartı ─────────────────
export function GmYetkiliOnayBanner({
  onay,
  aktifGmSeviye,
  onOnayciOnayla,
  onOnayciReddet,
  onUstYetkiliyeIlet,
  onGonderenTeklifiOnayla,
}: {
  onay: GmYetkiliOnayTalebi
  aktifGmSeviye: GmYetkiliSeviyesi
  onOnayciOnayla: (not: string) => void
  onOnayciReddet: (not: string) => void
  onUstYetkiliyeIlet: () => void
  onGonderenTeklifiOnayla: () => void
}) {
  const [onayciNotu, setOnayciNotu] = useState("")
  const aktifBilgi = getGmYetkiliBilgisi(aktifGmSeviye)

  const onayciBenim = onay.durum === "Onay Bekliyor" && onay.hedefSeviye === aktifGmSeviye
  const gonderenBenim = onay.ilkGonderenSeviye === aktifGmSeviye || onay.gonderenSeviye === aktifGmSeviye
  const sonOnayBende = onay.durum === "Onaycı Onayladı" && onay.ilkGonderenSeviye === aktifGmSeviye
  const onayciLimitUstu = onayciBenim && onay.talepEdilenIndirim > aktifBilgi.maxIndirim

  const solCizgi =
    onay.durum === "Onaycı Onayladı" || onay.durum === "Gönderen Onayladı"
      ? "border-l-emerald-600"
      : onay.durum === "Reddedildi"
      ? "border-l-red-500"
      : "border-l-[#1a2c5e]"

  return (
    <section className={`rounded-xl border border-gray-200 border-l-4 ${solCizgi} bg-white p-5 shadow-2xs space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-bold text-gray-900">
              {onay.durum === "Onay Bekliyor" && onayciBenim
                ? `Yetkili Onayınız Bekleniyor — %${onay.talepEdilenIndirim} Özel İndirim`
                : onay.durum === "Onay Bekliyor"
                ? `Yetkili Onayı Bekleniyor (${onay.hedefAd})`
                : onay.durum === "Onaycı Onayladı" && sonOnayBende
                ? `Yetkili Onayı Alındı — Teklifi Onaylayabilirsiniz (%${onay.talepEdilenIndirim})`
                : onay.durum === "Onaycı Onayladı"
                ? `Onaycı Onayladı — ${onay.ilkGonderenAd} Son Onayı Bekleniyor`
                : onay.durum === "Gönderen Onayladı"
                ? `Teklif Gönderen Tarafından Onaylandı (%${onay.talepEdilenIndirim})`
                : `Yetkili Onay Talebi Reddedildi (%${onay.talepEdilenIndirim})`}
            </h4>
            <span className="rounded bg-gray-100 border border-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-700">
              %{onay.talepEdilenIndirim}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Gönderen: <strong className="text-gray-700">{onay.ilkGonderenAd}</strong>
            {onay.gonderenSeviye !== onay.ilkGonderenSeviye && <> (İleten: {onay.gonderenAd})</>}
            {" · "}Onaycı: <strong className="text-gray-700">{onay.hedefAd}</strong>
            {" · "}Tarih: <span className="font-mono">{onay.gonderimTarihi}</span>
          </p>
        </div>

        {sonOnayBende && (
          <button
            type="button"
            onClick={onGonderenTeklifiOnayla}
            className="rounded-lg bg-[#1a2c5e] hover:bg-[#14214a] px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
          >
            Teklifi Onayla (%{onay.talepEdilenIndirim})
          </button>
        )}
      </div>

      {/* 4 Talep Alanı */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
          <div className="text-[11px] font-medium text-gray-400">Sözleşmenin mevcut şartları</div>
          <div className="text-xs text-gray-800 mt-1 whitespace-pre-wrap">{onay.sozlesmeMevcutSartlari}</div>
        </div>
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
          <div className="text-[11px] font-medium text-gray-400">Sözleşmeye dahil kanal adedi</div>
          <div className="text-sm font-semibold text-gray-900 mt-1">{onay.kanalAdedi}</div>
        </div>
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
          <div className="text-[11px] font-medium text-gray-400">Kanalın talebi</div>
          <div className="text-xs text-gray-800 mt-1 whitespace-pre-wrap">{onay.kanalinTalebi}</div>
        </div>
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
          <div className="text-[11px] font-medium text-gray-400">Gönderen Yorumu</div>
          <div className="text-xs text-gray-800 mt-1 whitespace-pre-wrap">{onay.yorum}</div>
        </div>
      </div>

      {/* Karar Özeti */}
      {onay.onayciKararTarihi && (
        <div className="rounded-lg bg-gray-50 border border-gray-200 px-3.5 py-2 text-xs text-gray-600 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="text-gray-800">{onay.onayciAd || onay.hedefAd}</strong> ({onay.onayciKararTarihi}):
          </span>
          <span className={onay.durum === "Reddedildi" ? "font-semibold text-red-700" : "font-semibold text-emerald-700"}>
            {onay.durum === "Reddedildi" ? "Reddedildi" : "Onaylandı"}
          </span>
          {onay.onayciNotu && <span>· Not: &ldquo;{onay.onayciNotu}&rdquo;</span>}
          {onay.gonderenOnayTarihi && (
            <span className="text-gray-800 font-medium">
              · Nihai Onay: {onay.ilkGonderenAd} ({onay.gonderenOnayTarihi})
            </span>
          )}
        </div>
      )}

      {/* Onaycı Aksiyonu */}
      {onayciBenim && (
        <div className="pt-3 border-t border-gray-100 space-y-2.5">
          {onayciLimitUstu && (
            <p className="text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
              Talep edilen <strong>%{onay.talepEdilenIndirim}</strong> oranı {aktifBilgi.ad} limitinizin (%{aktifBilgi.maxIndirim}) üzerindedir. Talebi <strong>GM Yetkili 3</strong> onayına iletebilirsiniz.
            </p>
          )}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              value={onayciNotu}
              onChange={(e) => setOnayciNotu(e.target.value)}
              placeholder="Değerlendirme notu (isteğe bağlı)..."
              className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-800 outline-none focus:border-slate-600"
            />
            <div className="flex items-center gap-2 shrink-0">
              {onayciLimitUstu ? (
                <button
                  type="button"
                  onClick={onUstYetkiliyeIlet}
                  className="rounded-lg bg-[#1a2c5e] hover:bg-[#14214a] px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  GM Yetkili 3&apos;e İlet
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOnayciOnayla(onayciNotu.trim())}
                  className="rounded-lg bg-[#1a2c5e] hover:bg-[#14214a] px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  Talebi Onayla
                </button>
              )}
              <button
                type="button"
                onClick={() => onOnayciReddet(onayciNotu.trim())}
                className="rounded-lg border border-gray-300 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 px-4 py-2 text-xs font-semibold text-gray-700 cursor-pointer transition-colors"
              >
                Reddet
              </button>
            </div>
          </div>
          {!onayciLimitUstu && (
            <p className="text-[11px] text-gray-500">
              Onayladığınızda teklif, nihai onay için gönderen kullanıcıya ({onay.ilkGonderenAd}) döner.
            </p>
          )}
        </div>
      )}

      {onay.durum === "Onay Bekliyor" && gonderenBenim && !onayciBenim && (
        <p className="text-[11px] text-gray-500">
          {onay.hedefAd} onayladıktan sonra teklifi gönderen olarak son onayınızı buradan verebilirsiniz.
        </p>
      )}
    </section>
  )
}

// ── Sade GM Yetkili Onay Kuyruğu Paneli ───────────────────────────────────
export interface GmOnayKuyrukKayit {
  id: number
  sozlesmeAdi: string
  sozlesmeNo: string
  kontakAdi: string
  durum: string
  gmYetkiliOnay?: GmYetkiliOnayTalebi
}

export function GmYetkiliOnayKuyrugu<T extends GmOnayKuyrukKayit>({
  kayitlar,
  aktifGmSeviye,
  onTeklifiAc,
  onOnayciOnayla,
  onOnayciReddet,
  onUstYetkiliyeIlet,
  onGonderenTeklifiOnayla,
}: {
  kayitlar: T[]
  aktifGmSeviye: GmYetkiliSeviyesi
  onTeklifiAc: (kayit: T) => void
  onOnayciOnayla: (kayit: T, not: string) => void
  onOnayciReddet: (kayit: T, not: string) => void
  onUstYetkiliyeIlet: (kayit: T) => void
  onGonderenTeklifiOnayla: (kayit: T) => void
}) {
  const [notlar, setNotlar] = useState<Record<number, string>>({})
  const aktifBilgi = getGmYetkiliBilgisi(aktifGmSeviye)

  const onayliKayitlar = kayitlar.filter((k) => Boolean(k.gmYetkiliOnay))
  const onayimBekleyenler = onayliKayitlar.filter(
    (k) => k.gmYetkiliOnay?.durum === "Onay Bekliyor" && k.gmYetkiliOnay.hedefSeviye === aktifGmSeviye,
  )
  const sonOnayimBekleyenler = onayliKayitlar.filter(
    (k) => k.gmYetkiliOnay?.durum === "Onaycı Onayladı" && k.gmYetkiliOnay.ilkGonderenSeviye === aktifGmSeviye,
  )
  const digerKayitlar = onayliKayitlar.filter(
    (k) => !onayimBekleyenler.includes(k) && !sonOnayimBekleyenler.includes(k),
  )

  return (
    <div className="space-y-5">
      {/* Sade Üst Bilgi Bandı */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Yetkili Onayları</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Aktif kullanıcı: <strong className="text-gray-800">{aktifBilgi.ad}</strong> ({aktifBilgi.yetkiEtiketi})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {GM_YETKILI_LISTESI.map((y) => (
            <span
              key={y.id}
              className={`rounded-md border px-2.5 py-1 ${
                y.id === aktifGmSeviye
                  ? "border-slate-800 bg-slate-900 text-white font-semibold"
                  : "border-gray-200 bg-gray-50 text-gray-600"
              }`}
            >
              {y.ad}: %{y.minIndirim}-%{y.maxIndirim}
            </span>
          ))}
        </div>
      </div>

      {onayliKayitlar.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white py-12 px-6 text-center space-y-1.5">
          <h4 className="text-sm font-semibold text-gray-700">Henüz yetkili onay talebi bulunmuyor</h4>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            GM Yetkili 1 için %30 üzeri veya GM Yetkili 2 için %60 üzeri özel indirim girildiğinde gönderilen onay talepleri burada listelenir.
          </p>
        </div>
      ) : (
        <>
          {/* 1. Onayımı Bekleyen Talepler */}
          {onayimBekleyenler.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">
                  Onayımı Bekleyen Talepler
                </h3>
                <span className="rounded-full bg-gray-900 text-white px-2 py-0.5 text-[10px] font-semibold">
                  {onayimBekleyenler.length}
                </span>
              </div>

              <div className="space-y-3">
                {onayimBekleyenler.map((kayit) => {
                  const onay = kayit.gmYetkiliOnay!
                  const limitUstu = onay.talepEdilenIndirim > aktifBilgi.maxIndirim
                  return (
                    <div key={kayit.id} className="rounded-xl border border-gray-200 border-l-4 border-l-[#1a2c5e] bg-white p-5 shadow-2xs space-y-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-gray-700 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded">
                              {kayit.sozlesmeNo}
                            </span>
                            <h4 className="text-sm font-bold text-gray-900">{kayit.sozlesmeAdi}</h4>
                            <span className="rounded bg-gray-900 text-white px-2 py-0.5 text-xs font-semibold">
                              %{onay.talepEdilenIndirim} İndirim
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Müşteri: {kayit.kontakAdi} · Gönderen: <strong className="text-gray-700">{onay.ilkGonderenAd}</strong>
                            {onay.gonderenSeviye !== onay.ilkGonderenSeviye && <> (İleten: {onay.gonderenAd})</>}
                            {" · "}Tarih: <span className="font-mono">{onay.gonderimTarihi}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onTeklifiAc(kayit)}
                          className="rounded-lg border border-gray-200 hover:bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 cursor-pointer"
                        >
                          Teklifi İncele
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="rounded-lg bg-gray-50 border border-gray-200 p-2.5">
                          <div className="text-[11px] font-medium text-gray-400">Sözleşmenin mevcut şartları</div>
                          <div className="text-xs text-gray-800 mt-1">{onay.sozlesmeMevcutSartlari}</div>
                        </div>
                        <div className="rounded-lg bg-gray-50 border border-gray-200 p-2.5">
                          <div className="text-[11px] font-medium text-gray-400">Sözleşmeye dahil kanal adedi</div>
                          <div className="text-sm font-semibold text-gray-900 mt-1">{onay.kanalAdedi}</div>
                        </div>
                        <div className="rounded-lg bg-gray-50 border border-gray-200 p-2.5">
                          <div className="text-[11px] font-medium text-gray-400">Kanalın talebi</div>
                          <div className="text-xs text-gray-800 mt-1">{onay.kanalinTalebi}</div>
                        </div>
                        <div className="rounded-lg bg-gray-50 border border-gray-200 p-2.5">
                          <div className="text-[11px] font-medium text-gray-400">Gönderen Yorumu</div>
                          <div className="text-xs text-gray-800 mt-1">{onay.yorum}</div>
                        </div>
                      </div>

                      {limitUstu && (
                        <p className="text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                          %{onay.talepEdilenIndirim} oranı {aktifBilgi.ad} limitinizi (%{aktifBilgi.maxIndirim}) aşıyor. GM Yetkili 3 onayına iletebilirsiniz.
                        </p>
                      )}

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-gray-100">
                        <input
                          type="text"
                          value={notlar[kayit.id] || ""}
                          onChange={(e) => setNotlar((prev) => ({ ...prev, [kayit.id]: e.target.value }))}
                          placeholder="Değerlendirme notu (isteğe bağlı)..."
                          className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-800 outline-none focus:border-slate-500"
                        />
                        <div className="flex items-center gap-2">
                          {limitUstu ? (
                            <button
                              type="button"
                              onClick={() => onUstYetkiliyeIlet(kayit)}
                              className="rounded-lg bg-[#1a2c5e] hover:bg-[#14214a] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                            >
                              GM Yetkili 3&apos;e İlet
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOnayciOnayla(kayit, (notlar[kayit.id] || "").trim())}
                              className="rounded-lg bg-[#1a2c5e] hover:bg-[#14214a] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                            >
                              Talebi Onayla
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOnayciReddet(kayit, (notlar[kayit.id] || "").trim())}
                            className="rounded-lg border border-gray-300 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 px-4 py-2 text-xs font-semibold text-gray-700 cursor-pointer"
                          >
                            Reddet
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* 2. Son Onayımı Bekleyenler */}
          {sonOnayimBekleyenler.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">
                  Onaycı Onayladı — Son Onayınızı Bekliyor
                </h3>
                <span className="rounded-full bg-emerald-700 text-white px-2 py-0.5 text-[10px] font-semibold">
                  {sonOnayimBekleyenler.length}
                </span>
              </div>

              <div className="space-y-3">
                {sonOnayimBekleyenler.map((kayit) => {
                  const onay = kayit.gmYetkiliOnay!
                  return (
                    <div key={kayit.id} className="rounded-xl border border-gray-200 border-l-4 border-l-emerald-600 bg-white p-5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-gray-700 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded">
                              {kayit.sozlesmeNo}
                            </span>
                            <h4 className="text-sm font-bold text-gray-900">{kayit.sozlesmeAdi}</h4>
                            <span className="rounded border border-emerald-200 bg-emerald-50 text-emerald-800 px-2 py-0.5 text-xs font-semibold">
                              {onay.onayciAd || onay.hedefAd} Onayladı (%{onay.talepEdilenIndirim})
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Onay tarihi: {onay.onayciKararTarihi}. Gönderen ({onay.ilkGonderenAd}) olarak teklifi onaylayabilirsiniz.
                            {onay.onayciNotu && <> · Not: &ldquo;{onay.onayciNotu}&rdquo;</>}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onTeklifiAc(kayit)}
                            className="rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2 text-xs font-medium text-gray-700 cursor-pointer"
                          >
                            İncele
                          </button>
                          <button
                            type="button"
                            onClick={() => onGonderenTeklifiOnayla(kayit)}
                            className="rounded-lg bg-[#1a2c5e] hover:bg-[#14214a] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                          >
                            Teklifi Onayla (%{onay.talepEdilenIndirim})
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* 3. Geçmiş & Diğer Talepler */}
          {digerKayitlar.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">
                Gönderilen &amp; Tamamlanan Talepler
              </h3>
              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-2xs">
                <table className="min-w-max w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50 text-gray-600">
                      <th className="px-3.5 py-3 text-left font-semibold">Teklif No</th>
                      <th className="px-3.5 py-3 text-left font-semibold">Sözleşme Adı</th>
                      <th className="px-3.5 py-3 text-left font-semibold">Gönderen</th>
                      <th className="px-3.5 py-3 text-left font-semibold">Onaycı</th>
                      <th className="px-3.5 py-3 text-left font-semibold">Özel İndirim</th>
                      <th className="px-3.5 py-3 text-left font-semibold">Kanal Adedi</th>
                      <th className="px-3.5 py-3 text-left font-semibold">Durum</th>
                      <th className="px-3.5 py-3 text-right font-semibold">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {digerKayitlar.map((kayit) => {
                      const onay = kayit.gmYetkiliOnay!
                      return (
                        <tr key={kayit.id} className="hover:bg-gray-50">
                          <td className="px-3.5 py-3 font-mono font-medium text-gray-800">{kayit.sozlesmeNo}</td>
                          <td className="px-3.5 py-3 font-semibold text-gray-900">{kayit.sozlesmeAdi}</td>
                          <td className="px-3.5 py-3 text-gray-600">{onay.ilkGonderenAd}</td>
                          <td className="px-3.5 py-3 text-gray-600">{onay.hedefAd}</td>
                          <td className="px-3.5 py-3 font-semibold text-gray-900">%{onay.talepEdilenIndirim}</td>
                          <td className="px-3.5 py-3 text-gray-600">{onay.kanalAdedi}</td>
                          <td className="px-3.5 py-3">
                            <span className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-medium ${
                              onay.durum === "Gönderen Onayladı"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : onay.durum === "Reddedildi"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-gray-200 bg-gray-100 text-gray-700"
                            }`}>
                              {onay.durum === "Onaycı Onayladı"
                                ? `Onaycı Onayladı (${onay.ilkGonderenAd} Bekliyor)`
                                : onay.durum === "Gönderen Onayladı"
                                ? `${onay.ilkGonderenAd} Onayladı`
                                : onay.durum}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onTeklifiAc(kayit)}
                              className="rounded-lg border border-gray-200 hover:bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 cursor-pointer"
                            >
                              Görüntüle
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
