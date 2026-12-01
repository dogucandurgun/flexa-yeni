/* Konsept 17 — 12 yazı. 1–3 gerçek, 4–12 ÖRNEK (özetlerde rakam/süre/fiyat/müşteri adı yok). */
export const KAT = { urun: 'Ürün', rehber: 'Rehber', saha: 'Saha' };
export const YAZILAR = [
  { no: 1, kat: 'urun', tarih: '22 Kasım 2026', dk: 2, baslik: 'Üç boy, tek sistem: FLEXA 240, 480 ve 600', ozet: 'En ve yükseklik hep aynı; değişen yalnızca uzunluk. Hangi boyun hangi işe yaradığını tek sayfada anlattık.', img: 'kabin-4k.webp', ornek: false },
  { no: 2, kat: 'rehber', tarih: '20 Kasım 2026', dk: 2, baslik: 'Kiralamak mı, satın almak mı?', ozet: 'Tek bir proje mi yapıyorsunuz, yoksa her sezon yeni bir adres mi açıyorsunuz? Kararı kolaylaştıran dört soru.', img: 'yer-bogaz-poster.webp', ornek: false },
  { no: 3, kat: 'saha', tarih: '18 Kasım 2026', dk: 2, baslik: 'Kabin gelmeden önce sahada sorulacak beş soru', ozet: 'Zemin, erişim, elektrik, izin ve görünürlük. Kurulum gününü sorunsuz yapan hazırlık listesi.', img: 'yer-03-santiye.webp', ornek: false },
  { no: 4, kat: 'urun', tarih: '14 Kasım 2026', dk: 3, baslik: 'Cepheyi markanızın rengine giydirmek', ozet: 'Bantlar markanın rengini taşır; profil ve cam aynı kalır. Renk seçerken nelere bakılır?', img: 'renk-sari.webp', ornek: true },
  { no: 5, kat: 'saha', tarih: '11 Kasım 2026', dk: 3, baslik: 'AVM koridorunda pop-up: yer seçimi için notlar', ozet: 'Akış, görünürlük ve komşu mağazalar. Koridorda doğru noktayı bulmak için bakılacaklar.', img: 'yer-02-avm.webp', ornek: true },
  { no: 6, kat: 'rehber', tarih: '7 Kasım 2026', dk: 3, baslik: 'Fuar alanında kabin: planı kurulumdan önce yapın', ozet: 'Stant planı, giriş yönü ve ziyaretçi akışı. Fuar haftasından önce netleşmesi gerekenler.', img: 'yer-06-fuar.webp', ornek: true },
  { no: 7, kat: 'saha', tarih: '4 Kasım 2026', dk: 3, baslik: 'Kayak merkezinde bir kış: soğukta dikkat edilecekler', ozet: 'Kar, rüzgâr ve ısıtma. Dağda bir sezon geçirecek kabin için hazırlık notları.', img: 'yer-01-kayak.webp', ornek: true },
  { no: 8, kat: 'urun', tarih: '31 Ekim 2026', dk: 3, baslik: 'Cam mı, kapalı panel mi? Cephe modüllerini seçmek', ozet: 'Her modül cam ya da kapalı panel olabilir. Vitrin, depo ve mahremiyet arasında denge kurmak.', img: 'renk-petrol.webp', ornek: true },
  { no: 9, kat: 'saha', tarih: '28 Ekim 2026', dk: 3, baslik: 'Otoyol istasyonunda geçici market', ozet: 'Akaryakıt istasyonunda geçici bir market kurmak: yerleşim, giriş ve gece görünürlüğü.', img: 'yer-05-istasyon.webp', ornek: true },
  { no: 10, kat: 'rehber', tarih: '24 Ekim 2026', dk: 3, baslik: 'Teklif istemeden önce hazırlayacağınız beş bilgi', ozet: 'Yer, dönem, boy, cephe ve marka rengi. Teklifi hızlandıran kısa bir hazırlık listesi.', img: 'uc-boy-yan-yana.webp', ornek: true },
  { no: 11, kat: 'urun', tarih: '20 Ekim 2026', dk: 3, baslik: 'Bir kabin, dört renk', ozet: 'Aynı kabin; sarı, petrol, yeşil ve krem bantlarla. Rengin kabinin karakterini nasıl değiştirdiği.', img: 'renk-yesil.webp', ornek: true },
  { no: 12, kat: 'saha', tarih: '16 Ekim 2026', dk: 3, baslik: 'Alışveriş merkezinde bir sezonluk mağaza', ozet: 'Bir sezon için açılan mağaza: kurulum günü, sezon boyunca kullanım ve sökülüş.', img: 'yer-avm-poster.webp', ornek: true }
];
export const pad = n => String(n).padStart(2, '0');
