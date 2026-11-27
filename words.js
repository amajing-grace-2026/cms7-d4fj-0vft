// Daftar kata untuk generator password acak (setiap kata unik, huruf kecil).
// Panjang daftar menentukan kekuatan: log2(jumlah kata) bit per kata.
window.AMJ_WORDS = (
  'abu adik air akar alam alas angin anggur angsa api apel arah arus atap awan ayam ' +
  'bahu baju balok bambu bantal batu bawang bebek bedak belut benang bendera benih besi bibir ' +
  'bintang bisik bola bulan bulu bumbu bunga buku busur cabai cacing camar candi cangkir cat ' +
  'cermin cerita cicak cincin cokelat cumi dadu dahan daun delima dinding domba dompet duri ' +
  'durian elang embun emas es gajah gamelan garam garpu gasing gelas gema gerimis gigi ' +
  'gitar gula gunung gurun guci hujan harimau hutan ikan ilalang intan jagung jahe jalan ' +
  'jambu jamur jangkar jari jaring jendela jeruk jerami joglo jubah kabut kaca kacang kadal ' +
  'kain kaki kaktus kalung kamar kambing kancil kapal kapur karang kartu katak kayu kebun ' +
  'kecap kelapa kelinci kemeja kendi kenari kepiting kerang kereta kertas kipas kopi koper kuda ' +
  'kuas kubis kucing kumbang kunci kupu kursi labu laci ladang laut layang lebah lemari lilin ' +
  'lumut madu mangga manggis marmer meja melati merak merpati mutiara nanas naga nasi nangka ' +
  'obor ombak opor padi pagar pantai panah papan pasir payung pelangi pena pensil perahu perak ' +
  'pintu piring pohon pulau puncak radio rajut rambutan rantai rebana rotan roti rumput rusa ' +
  'sabun sagu salak sambal sandal sapu sarung sate sawah sayap selimut semut sendok senter ' +
  'serbuk sepatu seruling siput sisir sirih sumur sungai surat susu tahu tali tambang tangga ' +
  'tanah tapir tas teh tebu telur tembok tempe tenda terang teras terompet tiang tikar timun ' +
  'tinta topi tomat tongkat tulip tupai ubi udang ular umbi unta urat wajan wayang zaitun ' +
  'akasia bakau beringin cemara jati kamboja kenanga mawar pinus teratai anggrek ' +
  'badai fajar senja petir salju kemarau samudra lembah tebing goa muara delta'
).split(/\s+/).filter(Boolean);
