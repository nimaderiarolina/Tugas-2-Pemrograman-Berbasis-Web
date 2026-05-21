var trackingApp = new Vue({
  el: '#tracking-app',

  data: {
    paketList:      dataBahanAjar.paket,
    pengirimanList: dataBahanAjar.pengirimanList,
    stokList:       dataBahanAjar.stok,

    doList: Object.keys(dataBahanAjar.tracking).map(key => {
      return Object.assign({ nomorDO: key }, dataBahanAjar.tracking[key]);
    }),

    selectedDO: null,

    searchDO: '',

    showAddModal: false,
    form: {
      nim: '',
      nama: '',
      ekspedisi: '',
      paketKode: '',
      tanggalKirim: '',
    },
    formErrors: {},

    toast: {
      show: false,
      message: '',
      type: 'success',
      _timer: null,
    },
  },

  computed: {
    nextNomorDO() {
      const year = new Date().getFullYear();
      const seq  = this.doList.length + 1;
      return 'DO' + year + '-' + String(seq).padStart(4, '0');
    },

    selectedPaketDetail() {
      if (!this.form.paketKode) return null;
      const p = this.paketList.find(p => p.kode === this.form.paketKode);
      if (!p) return null;
      const items = p.isi.map(kode => {
        const s = this.stokList.find(s => s.kode === kode);
        return s ? s.judul : kode;
      });
      return { paket: p, items };
    },

    formTotal() {
      if (!this.form.paketKode) return 0;
      const p = this.paketList.find(p => p.kode === this.form.paketKode);
      return p ? p.harga : 0;
    },

    filteredDoList() {
      const q = this.searchDO.trim().toLowerCase();
      if (!q) return this.doList;
      return this.doList.filter(d =>
        d.nomorDO.toLowerCase().includes(q) ||
        d.nama.toLowerCase().includes(q) ||
        d.nim.toLowerCase().includes(q)
      );
    },

    ekspedisiLabel() {
      if (!this.selectedDO) return '';
      const found = this.pengirimanList.find(p => p.kode === this.selectedDO.ekspedisi);
      return found ? found.nama : this.selectedDO.ekspedisi;
    },

    toastIcon() {
      return this.toast.type === 'error' ? 'fa-circle-xmark' : 'fa-circle-check';
    },

    toastColor() {
      return this.toast.type === 'error' ? '#e05353' : '#56a472';
    },
  },

  watch: {
    'form.paketKode'(newVal) {
      if (newVal && !this.form.tanggalKirim) {
        this.form.tanggalKirim = new Date().toISOString().split('T')[0];
      }
      console.log('[WATCHER] Paket dipilih:', newVal);
    },

    selectedDO(newVal) {
      if (newVal) {
        console.log('[WATCHER] Tracking DO dibuka:', newVal.nomorDO, '| Status:', newVal.status);
      }
    },

    'doList.length'(newVal, oldVal) {
      if (newVal > oldVal) {
        console.log('[WATCHER] DO baru ditambahkan. Total DO:', newVal);
      }
    },
  },

  methods: {
    showToast(message, type) {
      if (this.toast._timer) clearTimeout(this.toast._timer);
      this.toast.message = message;
      this.toast.type    = type || 'success';
      this.toast.show    = true;
      this.toast._timer  = setTimeout(() => { this.toast.show = false; }, 3000);
    },
    selectDO(doItem) {
      this.selectedDO = doItem;
    },

    formatRupiah(n) {
      return 'Rp ' + Number(n).toLocaleString('id-ID');
    },

    statusBadgeCls(status) {
      if (status === 'Terkirim')           return 'badge-green';
      if (status === 'Dalam Perjalanan')   return 'badge-orange';
      if (status === 'Menunggu Pengiriman') return 'badge-blue';
      return 'badge-blue';
    },

    openAddModal() {
      this.form = {
        nim: '', nama: '', ekspedisi: '', paketKode: '',
        tanggalKirim: new Date().toISOString().split('T')[0],
      };
      this.formErrors = {};
      this.showAddModal = true;
    },

    validateForm() {
      const e = {};
      if (!this.form.nim.trim())       e.nim       = 'NIM tidak boleh kosong';
      else if (!/^\d{6,12}$/.test(this.form.nim.trim())) e.nim = 'NIM harus 6–12 digit angka';
      if (!this.form.nama.trim())      e.nama      = 'Nama tidak boleh kosong';
      if (!this.form.ekspedisi)        e.ekspedisi = 'Pilih jenis ekspedisi';
      if (!this.form.paketKode)        e.paketKode = 'Pilih paket bahan ajar';
      if (!this.form.tanggalKirim)     e.tanggalKirim = 'Tanggal kirim harus diisi';
      this.formErrors = e;
      return Object.keys(e).length === 0;
    },

    submitDO() {
      if (!this.validateForm()) return;

      const paketObj = this.paketList.find(p => p.kode === this.form.paketKode);
      const nomorDO  = this.nextNomorDO;
      const now      = new Date().toISOString().replace('T', ' ').slice(0, 19);

      const newDO = {
        nomorDO:      nomorDO,
        nim:          this.form.nim.trim(),
        nama:         this.form.nama.trim(),
        status:       'Menunggu Pengiriman',
        ekspedisi:    this.form.ekspedisi,
        tanggalKirim: this.form.tanggalKirim,
        paket:        this.form.paketKode,
        total:        paketObj ? paketObj.harga : 0,
        perjalanan: [
          { waktu: now, keterangan: 'DO berhasil dibuat, menunggu pickup ekspedisi' }
        ]
      };
      this.doList.push(newDO);
      this.selectedDO = newDO;
      this.showAddModal = false;
      this.showToast('Delivery Order "' + nomorDO + '" berhasil ditambahkan.', 'success');
    },

    paketNama(kode) {
      const p = this.paketList.find(p => p.kode === kode);
      return p ? p.nama : kode;
    },

    useToday() {
      this.form.tanggalKirim = new Date().toISOString().split('T')[0];
    },
  },

  mounted() {
    if (this.doList.length) this.selectedDO = this.doList[0];
  }
});
